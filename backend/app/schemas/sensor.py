from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SensorReadingOut(BaseModel):
    id: int
    do_value: float
    temperature: float
    water_level: float
    pressure: float
    airflow: float
    ph: float
    nh3n: float
    cod: float
    blower_running: bool
    blower_frequency: float
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DashboardRealtime(BaseModel):
    reading: SensorReadingOut
    pending_alarm_count: int
    control_mode: str
    strategy: str


class SensorHistoryResponse(BaseModel):
    items: list[SensorReadingOut]
