from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.control import ProcessConfig
from app.models.user import User
from app.schemas.control import ProcessConfigOut, ProcessConfigUpdate
from app.services.operation import add_operation_log

router = APIRouter(prefix="/process", tags=["工艺控制"])


@router.get("/config", response_model=ProcessConfigOut)
def get_process_config(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> ProcessConfigOut:
    config = db.get(ProcessConfig, 1)
    if not config:
        raise HTTPException(status_code=404, detail="工艺配置不存在")
    return ProcessConfigOut.model_validate(config)


@router.put("/config", response_model=ProcessConfigOut)
def update_process_config(
    payload: ProcessConfigUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> ProcessConfigOut:
    config = db.get(ProcessConfig, 1)
    if not config:
        raise HTTPException(status_code=404, detail="工艺配置不存在")

    config.backwash_mode = payload.backwash_mode
    config.backwash_interval_minutes = payload.backwash_interval_minutes
    config.pressure_diff_threshold = payload.pressure_diff_threshold

    add_operation_log(
        db,
        operator=current_user.username,
        action="更新工艺参数",
        target="工艺控制",
        detail=f"反冲洗={payload.backwash_mode}, 周期={payload.backwash_interval_minutes}分钟",
    )

    db.commit()
    db.refresh(config)
    return ProcessConfigOut.model_validate(config)


@router.post("/backwash/trigger")
def trigger_backwash(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, str]:
    config = db.get(ProcessConfig, 1)
    if not config:
        raise HTTPException(status_code=404, detail="工艺配置不存在")

    config.last_backwash_at = datetime.utcnow()
    config.clogging_level = max(5.0, config.clogging_level - 18)

    add_operation_log(
        db,
        operator=current_user.username,
        action="手动执行反冲洗",
        target="工艺控制",
        detail="已执行一次人工触发反冲洗",
    )

    db.commit()
    return {"message": "反冲洗操作已触发"}
