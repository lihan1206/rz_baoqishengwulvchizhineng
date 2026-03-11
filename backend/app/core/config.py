from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_name: str = "曝气生物滤池智能控制系统"
    api_prefix: str = "/api"
    database_url: str = "mysql+pymysql://baf_user:baf_pass@db:3306/baf_control"
    jwt_secret_key: str = "change_me_in_production"
    access_token_expire_minutes: int = 480
    timezone: str = "Asia/Shanghai"

    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False,
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
