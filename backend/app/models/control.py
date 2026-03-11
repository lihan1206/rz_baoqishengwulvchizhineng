from sqlalchemy import DateTime, Float, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ControlConfig(Base):
    __tablename__ = "control_configs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    mode: Mapped[str] = mapped_column(String(20), default="auto", nullable=False)
    strategy: Mapped[str] = mapped_column(String(30), default="节能模式", nullable=False)
    target_do: Mapped[float] = mapped_column(Float, default=2.5, nullable=False)
    max_airflow: Mapped[float] = mapped_column(Float, default=2400, nullable=False)
    manual_airflow: Mapped[float] = mapped_column(Float, default=1200, nullable=False)
    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )


class ProcessConfig(Base):
    __tablename__ = "process_configs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    backwash_mode: Mapped[str] = mapped_column(String(20), default="定时触发", nullable=False)
    backwash_interval_minutes: Mapped[int] = mapped_column(Integer, default=360, nullable=False)
    pressure_diff_threshold: Mapped[float] = mapped_column(Float, default=15.0, nullable=False)
    clogging_level: Mapped[float] = mapped_column(Float, default=25.0, nullable=False)
    sludge_concentration: Mapped[float] = mapped_column(Float, default=3200.0, nullable=False)
    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
    last_backwash_at: Mapped[DateTime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class SystemConfig(Base):
    __tablename__ = "system_configs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    sampling_seconds: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    updated_at: Mapped[DateTime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
