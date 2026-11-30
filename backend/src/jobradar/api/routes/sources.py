from typing import Annotated

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from jobradar.core.db import get_session
from jobradar.core.repo import sources as repo
from jobradar.core.schemas import SourceRead

router = APIRouter(prefix="/sources")


@router.get("")
async def list_sources(
    session: Annotated[AsyncSession, Depends(get_session)],
) -> list[SourceRead]:
    return [SourceRead.model_validate(s) for s in await repo.list_sources(session)]
