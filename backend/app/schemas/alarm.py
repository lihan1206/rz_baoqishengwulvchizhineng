from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class AlarmRuleCreate(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    metric: str = Field(pattern="^(do_value|temperature|water_level|pressure|airflow|ph|nh3n|cod)$")
    min_value: float | None = Field(default=None)
    max_value: float | None = Field(default=None)
    level: str = Field(pattern="^(警告|严重)$")
    enabled: str = Field(pattern="^(是|否)$")


class AlarmRuleUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    metric: str = Field(pattern="^(do_value|temperature|water_level|pressure|airflow|ph|nh3n|cod)$")
    min_value: float | None = Field(default=None)
    max_value: float | None = Field(default=None)
    level: str = Field(pattern="^(警告|严重)$")
    enabled: str = Field(pattern="^(是|否)$")


class AlarmRuleOut(BaseModel):
    id: int
    name: str
    metric: str
    min_value: float | None
    max_value: float | None
    level: str
    enabled: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AlarmRecordOut(BaseModel):
    id: int
    rule_id: int | None
    metric: str
    value: float
    level: str
    message: str
    status: str
    created_at: datetime
    acknowledged_at: datetime | None

    model_config = ConfigDict(from_attributes=True)
