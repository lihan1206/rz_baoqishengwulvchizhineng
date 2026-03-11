from collections import defaultdict
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, Query
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.control import SystemConfig
from app.models.sensor import SensorReading
from app.models.user import User
from app.schemas.report import ReportOverview, TrendPoint

router = APIRouter(prefix="/reports", tags=["报表"])


def _calc_energy(readings: list[SensorReading], sampling_seconds: int) -> float:
    if not readings:
        return 0.0
    per_item_hour = sampling_seconds / 3600
    total = 0.0
    for item in readings:
        blower_kw = item.airflow * 0.0035
        total += blower_kw * per_item_hour
    return round(total, 2)


@router.get("/overview", response_model=ReportOverview)
def get_overview(
    days: int = Query(default=7, ge=1, le=30),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> ReportOverview:
    since = datetime.utcnow() - timedelta(days=days)
    readings = db.scalars(
        select(SensorReading)
        .where(SensorReading.created_at >= since)
        .order_by(SensorReading.created_at)
    ).all()
    system = db.get(SystemConfig, 1)
    sampling_seconds = system.sampling_seconds if system else 30

    if not readings:
        return ReportOverview(
            period_days=days,
            avg_do=0,
            avg_airflow=0,
            total_energy_kwh=0,
            avg_cod=0,
            avg_nh3n=0,
            estimated_efficiency=0,
        )

    avg_do = sum(r.do_value for r in readings) / len(readings)
    avg_airflow = sum(r.airflow for r in readings) / len(readings)
    avg_cod = sum(r.cod for r in readings) / len(readings)
    avg_nh3n = sum(r.nh3n for r in readings) / len(readings)
    efficiency = max(0.0, min(100.0, (1 - avg_cod / 120) * 100))

    return ReportOverview(
        period_days=days,
        avg_do=round(avg_do, 2),
        avg_airflow=round(avg_airflow, 2),
        total_energy_kwh=_calc_energy(readings, sampling_seconds),
        avg_cod=round(avg_cod, 2),
        avg_nh3n=round(avg_nh3n, 2),
        estimated_efficiency=round(efficiency, 2),
    )


@router.get("/trend", response_model=list[TrendPoint])
def get_trend(
    days: int = Query(default=7, ge=1, le=30),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[TrendPoint]:
    since = datetime.utcnow() - timedelta(days=days)
    readings = db.scalars(
        select(SensorReading)
        .where(SensorReading.created_at >= since)
        .order_by(SensorReading.created_at)
    ).all()

    groups: dict[str, list[SensorReading]] = defaultdict(list)
    for item in readings:
        date_key = item.created_at.strftime("%Y-%m-%d")
        groups[date_key].append(item)

    result: list[TrendPoint] = []
    for date_key in sorted(groups.keys()):
        items = groups[date_key]
        avg_do = sum(x.do_value for x in items) / len(items)
        avg_cod = sum(x.cod for x in items) / len(items)
        energy = sum(x.airflow * 0.0035 * (30 / 3600) for x in items)
        result.append(
            TrendPoint(
                date=date_key,
                avg_do=round(avg_do, 2),
                avg_cod=round(avg_cod, 2),
                energy=round(energy, 2),
            )
        )

    return result
