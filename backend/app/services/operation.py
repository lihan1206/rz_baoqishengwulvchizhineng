from sqlalchemy.orm import Session

from app.models.log import OperationLog


def add_operation_log(db: Session, operator: str, action: str, target: str, detail: str) -> None:
    db.add(OperationLog(operator=operator, action=action, target=target, detail=detail))
