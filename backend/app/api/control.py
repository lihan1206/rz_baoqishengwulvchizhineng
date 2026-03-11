from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.control import ControlConfig
from app.models.user import User
from app.schemas.control import ControlConfigOut, ControlConfigUpdate
from app.services.operation import add_operation_log

router = APIRouter(prefix="/control", tags=["智能曝气"])


@router.get("/config", response_model=ControlConfigOut)
def get_control_config(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> ControlConfigOut:
    config = db.get(ControlConfig, 1)
    if not config:
        raise HTTPException(status_code=404, detail="控制配置不存在")
    return ControlConfigOut.model_validate(config)


@router.put("/config", response_model=ControlConfigOut)
def update_control_config(
    payload: ControlConfigUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ControlConfigOut:
    config = db.get(ControlConfig, 1)
    if not config:
        raise HTTPException(status_code=404, detail="控制配置不存在")

    config.mode = payload.mode
    config.strategy = payload.strategy
    config.target_do = payload.target_do
    config.max_airflow = payload.max_airflow
    config.manual_airflow = payload.manual_airflow

    add_operation_log(
        db,
        operator=current_user.username,
        action="更新曝气控制参数",
        target="智能曝气控制",
        detail=f"模式={payload.mode}, 目标DO={payload.target_do}, 最大风量={payload.max_airflow}",
    )

    db.commit()
    db.refresh(config)
    return ControlConfigOut.model_validate(config)
