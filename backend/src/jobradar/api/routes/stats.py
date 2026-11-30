from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from jobradar.core.config import get_settings
from jobradar.core.db import get_session
from jobradar.core.repo import stats as repo
from jobradar.core.schemas import StatsResponse

router = APIRouter(prefix="/stats")


@router.get("")
async def get_stats(session: Annotated[AsyncSession, Depends(get_session)]) -> StatsResponse:
    return await repo.get_stats(session, get_settings().ai_daily_budget_usd)
