from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.alarm import AlarmRecord, AlarmRule
from app.models.user import User
from app.schemas.alarm import AlarmRecordOut, AlarmRuleCreate, AlarmRuleOut, AlarmRuleUpdate
from app.services.operation import add_operation_log

router = APIRouter(prefix="/alarms", tags=["报警"])


@router.get("/rules", response_model=list[AlarmRuleOut])
def list_rules(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[AlarmRuleOut]:
    rows = db.scalars(select(AlarmRule).order_by(desc(AlarmRule.id))).all()
    return [AlarmRuleOut.model_validate(item) for item in rows]


@router.post("/rules", response_model=AlarmRuleOut)
def create_rule(
    payload: AlarmRuleCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AlarmRuleOut:
    if payload.min_value is None and payload.max_value is None:
        raise HTTPException(status_code=400, detail="最小值和最大值不能同时为空")

    rule = AlarmRule(**payload.model_dump())
    db.add(rule)

    add_operation_log(
        db,
        operator=current_user.username,
        action="新增报警规则",
        target="报警中心",
        detail=f"规则名称={payload.name}",
    )

    db.commit()
    db.refresh(rule)
    return AlarmRuleOut.model_validate(rule)


@router.put("/rules/{rule_id}", response_model=AlarmRuleOut)
def update_rule(
    rule_id: int,
    payload: AlarmRuleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> AlarmRuleOut:
    rule = db.get(AlarmRule, rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="报警规则不存在")
    if payload.min_value is None and payload.max_value is None:
        raise HTTPException(status_code=400, detail="最小值和最大值不能同时为空")

    for key, value in payload.model_dump().items():
        setattr(rule, key, value)

    add_operation_log(
        db,
        operator=current_user.username,
        action="更新报警规则",
        target="报警中心",
        detail=f"规则ID={rule_id}",
    )

    db.commit()
    db.refresh(rule)
    return AlarmRuleOut.model_validate(rule)


@router.delete("/rules/{rule_id}")
def delete_rule(
    rule_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, str]:
    rule = db.get(AlarmRule, rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="报警规则不存在")

    db.delete(rule)
    add_operation_log(
        db,
        operator=current_user.username,
        action="删除报警规则",
        target="报警中心",
        detail=f"规则ID={rule_id}",
    )
    db.commit()
    return {"message": "报警规则已删除"}


@router.get("/records", response_model=list[AlarmRecordOut])
def list_records(
    status: str | None = Query(default=None, pattern="^(未处理|已确认)$"),
    limit: int = Query(default=100, ge=1, le=500),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[AlarmRecordOut]:
    stmt = select(AlarmRecord).order_by(desc(AlarmRecord.created_at)).limit(limit)
    if status:
        stmt = select(AlarmRecord).where(AlarmRecord.status == status).order_by(desc(AlarmRecord.created_at)).limit(limit)

    rows = db.scalars(stmt).all()
    return [AlarmRecordOut.model_validate(item) for item in rows]


@router.post("/records/{record_id}/ack")
def ack_record(
    record_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict[str, str]:
    record = db.get(AlarmRecord, record_id)
    if not record:
        raise HTTPException(status_code=404, detail="报警记录不存在")

    record.status = "已确认"
    record.acknowledged_at = datetime.utcnow()

    add_operation_log(
        db,
        operator=current_user.username,
        action="确认报警",
        target="报警中心",
        detail=f"报警记录ID={record_id}",
    )

    db.commit()
    return {"message": "报警已确认"}
