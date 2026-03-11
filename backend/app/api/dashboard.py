from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.alarm import AlarmRecord
from app.models.control import ControlConfig, SystemConfig
from app.models.sensor import SensorReading
from app.models.user import User
from app.schemas.control import SystemConfigOut, SystemConfigUpdate
from app.schemas.sensor import DashboardRealtime, SensorHistoryResponse, SensorReadingOut

router = APIRouter(prefix="/dashboard", tags=["监控"])


@router.get("/realtime", response_model=DashboardRealtime)
def get_realtime(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> DashboardRealtime:
    latest = db.scalar(select(SensorReading).order_by(desc(SensorReading.created_at)).limit(1))
    if not latest:
        raise HTTPException(status_code=404, detail="暂无实时数据")

    control = db.get(ControlConfig, 1)
    pending_count = db.scalar(
        select(func.count(AlarmRecord.id)).where(AlarmRecord.status == "未处理")
    ) or 0

    return DashboardRealtime(
        reading=SensorReadingOut.model_validate(latest),
        pending_alarm_count=int(pending_count),
        control_mode=control.mode if control else "auto",
        strategy=control.strategy if control else "节能模式",
    )


@router.get("/history", response_model=SensorHistoryResponse)
def get_history(
    hours: int = Query(default=24, ge=1, le=168),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> SensorHistoryResponse:
    limit = min(hours * 12, 3000)
    readings = db.scalars(
        select(SensorReading).order_by(desc(SensorReading.created_at)).limit(limit)
    ).all()
    readings.reverse()
    return SensorHistoryResponse(items=[SensorReadingOut.model_validate(item) for item in readings])


@router.get("/sampling-config", response_model=SystemConfigOut)
def get_sampling_config(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> SystemConfigOut:
    config = db.get(SystemConfig, 1)
    if not config:
        raise HTTPException(status_code=404, detail="采集配置不存在")
    return SystemConfigOut.model_validate(config)


@router.put("/sampling-config", response_model=SystemConfigOut)
def update_sampling_config(
    payload: SystemConfigUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> SystemConfigOut:
    config = db.get(SystemConfig, 1)
    if not config:
        raise HTTPException(status_code=404, detail="采集配置不存在")

    config.sampling_seconds = payload.sampling_seconds
    db.commit()
    db.refresh(config)
    return SystemConfigOut.model_validate(config)
