from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=32)
    full_name: str = Field(min_length=2, max_length=64)
    role: str = Field(pattern="^(管理员|操作员|运维员)$")
    password: str = Field(min_length=6, max_length=64)


class UserUpdate(BaseModel):
    full_name: str = Field(min_length=2, max_length=64)
    role: str = Field(pattern="^(管理员|操作员|运维员)$")
    password: str | None = Field(default=None, min_length=6, max_length=64)
    is_active: bool


class UserOut(BaseModel):
    id: int
    username: str
    full_name: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OperationLogOut(BaseModel):
    id: int
    operator: str
    action: str
    target: str
    detail: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
