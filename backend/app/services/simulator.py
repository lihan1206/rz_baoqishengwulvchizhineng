import asyncio
import logging
import random
from datetime import datetime, timedelta

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.models.alarm import AlarmRecord, AlarmRule
from app.models.control import ControlConfig, ProcessConfig, SystemConfig
from app.models.sensor import SensorReading

logger = logging.getLogger("app.simulator")

METRIC_LABEL = {
    "do_value": "溶解氧",
    "temperature": "水温",
    "water_level": "液位",
    "pressure": "压力",
    "airflow": "空气流量",
    "ph": "pH",
    "nh3n": "氨氮",
    "cod": "COD",
}


def _clamp(value: float, min_value: float, max_value: float) -> float:
    return max(min_value, min(max_value, value))


def _gen_reading(db: Session) -> SensorReading:
    control = db.get(ControlConfig, 1)
    process = db.get(ProcessConfig, 1)
    latest = db.scalar(select(SensorReading).order_by(desc(SensorReading.created_at)).limit(1))

    prev_do = latest.do_value if latest else 2.4
    prev_temp = latest.temperature if latest else 24.5
    prev_airflow = latest.airflow if latest else 1400

    target_do = control.target_do if control else 2.5
    max_airflow = control.max_airflow if control else 2400

    if control and control.mode == "manual":
        airflow = _clamp(control.manual_airflow + random.uniform(-20, 20), 300, max_airflow)
        reference_do = _clamp(airflow / max_airflow * 4.2, 1.2, 6.0)
    else:
        gap = target_do - prev_do
        airflow = _clamp(prev_airflow + gap * 220 + random.uniform(-30, 30), 300, max_airflow)
        reference_do = target_do

    do_value = _clamp(prev_do + (reference_do - prev_do) * 0.35 + random.uniform(-0.08, 0.08), 0.8, 8.0)
    temperature = _clamp(prev_temp + random.uniform(-0.18, 0.18), 8.0, 40.0)
    pressure = _clamp(10 + airflow / 280 + random.uniform(-0.9, 0.9), 5.0, 40.0)
    water_level = _clamp(2.1 + random.uniform(-0.05, 0.05), 1.0, 3.5)
    ph = _clamp(7.0 + random.uniform(-0.12, 0.12), 5.0, 9.5)
    nh3n = _clamp(2.8 - do_value * 0.32 + random.uniform(-0.15, 0.15), 0.2, 8.0)
    cod = _clamp(50 - do_value * 3.4 + random.uniform(-2.2, 2.2), 10.0, 140.0)
    blower_running = airflow > 60
    blower_frequency = _clamp(airflow / max_airflow * 100, 0.0, 100.0)

    if process:
        process.clogging_level = _clamp(process.clogging_level + random.uniform(-0.3, 0.5), 5.0, 95.0)
        process.sludge_concentration = _clamp(
            process.sludge_concentration + random.uniform(-60, 65), 1200.0, 6000.0
        )
        if process.backwash_mode == "压差触发" and pressure > process.pressure_diff_threshold:
            process.last_backwash_at = datetime.utcnow()
            process.clogging_level = _clamp(process.clogging_level - random.uniform(10, 18), 5.0, 95.0)

    return SensorReading(
        do_value=round(do_value, 2),
        temperature=round(temperature, 2),
        water_level=round(water_level, 2),
        pressure=round(pressure, 2),
        airflow=round(airflow, 2),
        ph=round(ph, 2),
        nh3n=round(nh3n, 2),
        cod=round(cod, 2),
        blower_running=blower_running,
        blower_frequency=round(blower_frequency, 2),
    )


def _should_alarm(rule: AlarmRule, value: float) -> bool:
    if rule.min_value is not None and value < rule.min_value:
        return True
    if rule.max_value is not None and value > rule.max_value:
        return True
    return False


def _upsert_alarms(db: Session, reading: SensorReading) -> None:
    rules = db.scalars(select(AlarmRule).where(AlarmRule.enabled == "是")).all()
    now = datetime.utcnow()
    for rule in rules:
        value = getattr(reading, rule.metric, None)
        if value is None or not _should_alarm(rule, float(value)):
            continue

        latest_alarm = db.scalar(
            select(AlarmRecord)
            .where(AlarmRecord.rule_id == rule.id, AlarmRecord.status == "未处理")
            .order_by(desc(AlarmRecord.created_at))
            .limit(1)
        )
        if latest_alarm and latest_alarm.created_at and latest_alarm.created_at > now - timedelta(minutes=30):
            continue

        db.add(
            AlarmRecord(
                rule_id=rule.id,
                metric=rule.metric,
                value=float(value),
                level=rule.level,
                message=f"{rule.name}：{METRIC_LABEL.get(rule.metric, rule.metric)}当前值 {value}",
                status="未处理",
            )
        )


def run_once() -> int:
    with SessionLocal() as db:
        reading = _gen_reading(db)
        db.add(reading)
        db.flush()
        _upsert_alarms(db, reading)
        db.commit()

        system = db.get(SystemConfig, 1)
        interval = system.sampling_seconds if system else 30
        logger.info("完成一次采集与控制计算，当前 DO=%s, 风量=%s", reading.do_value, reading.airflow)
        return max(10, min(300, interval))


async def run_simulation_loop() -> None:
    while True:
        try:
            interval = run_once()
            await asyncio.sleep(interval)
        except asyncio.CancelledError:
            logger.info("实时采集任务已停止")
            raise
        except Exception:
            logger.exception("实时采集任务执行失败，将在 10 秒后重试")
            await asyncio.sleep(10)
