from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class ControlConfigUpdate(BaseModel):
    mode: str = Field(pattern="^(auto|manual)$")
    strategy: str = Field(pattern="^(节能模式|高负荷模式|稳定优先模式)$")
    target_do: float = Field(ge=0.5, le=8.0)
    max_airflow: float = Field(ge=300, le=10000)
    manual_airflow: float = Field(ge=0, le=10000)


class ControlConfigOut(BaseModel):
    id: int
    mode: str
    strategy: str
    target_do: float
    max_airflow: float
    manual_airflow: float
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ProcessConfigUpdate(BaseModel):
    backwash_mode: str = Field(pattern="^(定时触发|压差触发)$")
    backwash_interval_minutes: int = Field(ge=30, le=1440)
    pressure_diff_threshold: float = Field(ge=1.0, le=100.0)


class ProcessConfigOut(BaseModel):
    id: int
    backwash_mode: str
    backwash_interval_minutes: int
    pressure_diff_threshold: float
    clogging_level: float
    sludge_concentration: float
    last_backwash_at: datetime | None
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class SystemConfigUpdate(BaseModel):
    sampling_seconds: int = Field(ge=10, le=300)


class SystemConfigOut(BaseModel):
    id: int
    sampling_seconds: int
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
