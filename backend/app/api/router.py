from fastapi import APIRouter

from app.api import alarms, auth, control, dashboard, process, reports, users

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(control.router)
api_router.include_router(process.router)
api_router.include_router(alarms.router)
api_router.include_router(reports.router)
api_router.include_router(users.router)
