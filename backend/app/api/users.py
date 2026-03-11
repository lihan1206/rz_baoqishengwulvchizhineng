from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_admin
from app.core.security import get_password_hash
from app.db.session import get_db
from app.models.log import OperationLog
from app.models.user import User
from app.schemas.user import OperationLogOut, UserCreate, UserOut, UserUpdate
from app.services.operation import add_operation_log

router = APIRouter(prefix="/users", tags=["用户管理"])


@router.get("", response_model=list[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[UserOut]:
    rows = db.scalars(select(User).order_by(User.id)).all()
    return [UserOut.model_validate(item) for item in rows]


@router.post("", response_model=UserOut)
def create_user(
    payload: UserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> UserOut:
    exists = db.scalar(select(User).where(User.username == payload.username))
    if exists:
        raise HTTPException(status_code=400, detail="用户名已存在")

    user = User(
        username=payload.username,
        full_name=payload.full_name,
        role=payload.role,
        hashed_password=get_password_hash(payload.password),
        is_active=True,
    )
    db.add(user)

    add_operation_log(
        db,
        operator=current_user.username,
        action="创建用户",
        target="用户管理",
        detail=f"用户名={payload.username}, 角色={payload.role}",
    )

    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.get("/operation-logs", response_model=list[OperationLogOut])
def list_operation_logs(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
) -> list[OperationLogOut]:
    rows = db.scalars(select(OperationLog).order_by(desc(OperationLog.created_at)).limit(200)).all()
    return [OperationLogOut.model_validate(item) for item in rows]


@router.put("/{user_id}", response_model=UserOut)
def update_user(
    user_id: int,
    payload: UserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> UserOut:
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")

    user.full_name = payload.full_name
    user.role = payload.role
    user.is_active = payload.is_active
    if payload.password:
        user.hashed_password = get_password_hash(payload.password)

    add_operation_log(
        db,
        operator=current_user.username,
        action="更新用户",
        target="用户管理",
        detail=f"用户ID={user_id}",
    )

    db.commit()
    db.refresh(user)
    return UserOut.model_validate(user)


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> dict[str, str]:
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=404, detail="用户不存在")
    if user.username == current_user.username:
        raise HTTPException(status_code=400, detail="不能删除当前登录账号")

    db.delete(user)

    add_operation_log(
        db,
        operator=current_user.username,
        action="删除用户",
        target="用户管理",
        detail=f"用户ID={user_id}, 用户名={user.username}",
    )

    db.commit()
    return {"message": "用户已删除"}
