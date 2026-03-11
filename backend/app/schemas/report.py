from pydantic import BaseModel


class TrendPoint(BaseModel):
    date: str
    avg_do: float
    avg_cod: float
    energy: float


class ReportOverview(BaseModel):
    period_days: int
    avg_do: float
    avg_airflow: float
    total_energy_kwh: float
    avg_cod: float
    avg_nh3n: float
    estimated_efficiency: float
