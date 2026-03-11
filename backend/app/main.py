import asyncio
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.router import api_router
from app.core.config import get_settings
from app.core.logging import setup_logging
from app.db.base import Base
from app.db.session import SessionLocal, engine
from app import models  # noqa: F401
from app.services.seed import seed_initial_data
from app.services.simulator import run_simulation_loop

setup_logging()
logger = logging.getLogger("app.main")
settings = get_settings()

app = FastAPI(title=settings.app_name, version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def global_exception_handler(_: Request, exc: Exception) -> JSONResponse:
    logger.exception("未捕获异常", exc_info=exc)
    return JSONResponse(status_code=500, content={"detail": "服务异常，请稍后重试"})


@app.on_event("startup")
async def startup_event() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_initial_data(db)
    app.state.simulator_task = asyncio.create_task(run_simulation_loop())
    logger.info("系统启动完成，实时采样任务已启动")


@app.on_event("shutdown")
async def shutdown_event() -> None:
    task: asyncio.Task | None = getattr(app.state, "simulator_task", None)
    if task:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)
    logger.info("系统已停止")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(api_router, prefix=settings.api_prefix)
