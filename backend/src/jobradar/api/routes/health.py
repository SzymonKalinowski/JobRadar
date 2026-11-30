from typing import Annotated

import structlog
from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from jobradar import __version__
from jobradar.core.db import get_session
from jobradar.core.schemas import HealthResponse

router = APIRouter()
log = structlog.get_logger()


@router.get("/healthz")
async def healthz(session: Annotated[AsyncSession, Depends(get_session)]) -> HealthResponse:
    try:
        await session.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        log.warning("healthz_db_failed", exc_info=True)
        db_ok = False
    return HealthResponse(status="ok" if db_ok else "degraded", db=db_ok, version=__version__)
