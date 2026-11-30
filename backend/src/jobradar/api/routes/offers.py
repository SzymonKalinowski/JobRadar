import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from jobradar.core.db import get_session
from jobradar.core.repo import offers as repo
from jobradar.core.schemas import OfferDetail, OfferList, OfferRead, OfferStatus, SourceKind

router = APIRouter(prefix="/offers")

Session = Annotated[AsyncSession, Depends(get_session)]


@router.get("")
async def list_offers(
    session: Session,
    kind: SourceKind | None = None,
    source: str | None = None,
    status: OfferStatus | None = None,
    min_score: Annotated[int | None, Query(ge=0, le=100)] = None,
    q: str | None = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
    cursor: str | None = None,
) -> OfferList:
    try:
        rows, next_cursor = await repo.list_offers(
            session,
            kind=kind,
            source=source,
            status=status,
            min_score=min_score,
            q=q,
            limit=limit,
            cursor=cursor,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail="invalid cursor") from e
    return OfferList(items=[OfferRead.model_validate(r) for r in rows], next_cursor=next_cursor)


@router.get("/{offer_id}")
async def get_offer(offer_id: uuid.UUID, session: Session) -> OfferDetail:
    offer = await repo.get_offer(session, offer_id)
    if offer is None:
        raise HTTPException(status_code=404, detail="offer not found")
    return OfferDetail.model_validate(offer)
