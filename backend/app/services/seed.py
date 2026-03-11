from datetime import datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.security import get_password_hash
from app.models.alarm import AlarmRule
from app.models.control import ControlConfig, ProcessConfig, SystemConfig
from app.models.sensor import SensorReading
from app.models.user import User


def _seed_users(db: Session) -> None:
    user_count = db.scalar(select(func.count(User.id)))
    if user_count and user_count > 0:
        return

    db.add_all(
        [
            User(
                username="admin",
                full_name="系统管理员",
                role="管理员",
                hashed_password=get_password_hash("123456"),
                is_active=True,
            ),
            User(
                username="operator",
                full_name="值班操作员",
                role="操作员",
                hashed_password=get_password_hash("123456"),
                is_active=True,
            ),
            User(
                username="maintainer",
                full_name="运维工程师",
                role="运维员",
                hashed_password=get_password_hash("123456"),
                is_active=True,
            ),
        ]
    )


def _seed_configs(db: Session) -> None:
    if db.get(ControlConfig, 1) is None:
        db.add(
            ControlConfig(
                id=1,
                mode="auto",
                strategy="节能模式",
                target_do=2.5,
                max_airflow=2400,
                manual_airflow=1200,
            )
        )

    if db.get(ProcessConfig, 1) is None:
        db.add(
            ProcessConfig(
                id=1,
                backwash_mode="定时触发",
                backwash_interval_minutes=360,
                pressure_diff_threshold=15.0,
                clogging_level=20.0,
                sludge_concentration=3200.0,
            )
        )

    if db.get(SystemConfig, 1) is None:
        db.add(SystemConfig(id=1, sampling_seconds=30))


def _seed_alarm_rules(db: Session) -> None:
    rule_count = db.scalar(select(func.count(AlarmRule.id)))
    if rule_count and rule_count > 0:
        return

    db.add_all(
        [
            AlarmRule(
                name="DO 过低报警",
                metric="do_value",
                min_value=2.0,
                max_value=None,
                level="严重",
                enabled="是",
            ),
            AlarmRule(
                name="压力过高报警",
                metric="pressure",
                min_value=None,
                max_value=22.0,
                level="警告",
                enabled="是",
            ),
            AlarmRule(
                name="出水 COD 偏高",
                metric="cod",
                min_value=None,
                max_value=60.0,
                level="警告",
                enabled="是",
            ),
        ]
    )


def _seed_sensor_data(db: Session) -> None:
    reading_count = db.scalar(select(func.count(SensorReading.id)))
    if reading_count and reading_count > 0:
        return

    now = datetime.utcnow()
    rows: list[SensorReading] = []
    do_base = 2.4
    for idx in range(120):
        do_value = round(do_base + ((idx % 7) - 3) * 0.06, 2)
        airflow = round(1400 + ((idx % 11) - 5) * 35, 2)
        rows.append(
            SensorReading(
                do_value=do_value,
                temperature=24.0 + ((idx % 9) - 4) * 0.12,
                water_level=2.1 + ((idx % 5) - 2) * 0.02,
                pressure=12.8 + ((idx % 8) - 4) * 0.18,
                airflow=airflow,
                ph=7.0 + ((idx % 6) - 3) * 0.03,
                nh3n=2.6 + ((idx % 7) - 3) * 0.08,
                cod=45 + ((idx % 10) - 5) * 0.9,
                blower_running=True,
                blower_frequency=max(15.0, min(100.0, airflow / 2400 * 100)),
                created_at=now - timedelta(minutes=5 * (120 - idx)),
            )
        )

    db.add_all(rows)


def seed_initial_data(db: Session) -> None:
    _seed_users(db)
    _seed_configs(db)
    _seed_alarm_rules(db)
    _seed_sensor_data(db)
    db.commit()
