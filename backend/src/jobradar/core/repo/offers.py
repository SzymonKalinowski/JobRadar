import base64
import uuid
from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobradar.core.models import Offer, OfferStatus, Score, SourceKind

S = OfferStatus

# §8: dozwolone przejścia statusów. Statusy końcowe nie mają wpisu.
ALLOWED_TRANSITIONS: dict[OfferStatus, frozenset[OfferStatus]] = {
    S.NEW: frozenset({S.FILTERED_OUT, S.QUEUED_FOR_SCORING, S.DUPLICATE, S.EXPIRED}),
    S.QUEUED_FOR_SCORING: frozenset({S.SCORED, S.DUPLICATE, S.EXPIRED}),
    S.SCORED: frozenset({S.REJECTED, S.APPROVED, S.APPLIED_MANUALLY, S.EXPIRED}),
    S.APPROVED: frozenset({S.SUBMITTED, S.SUBMIT_FAILED, S.EXPIRED}),
}


class InvalidTransition(Exception):
    pass


class OfferNotFound(LookupError):
    pass


def check_transition(offer: Offer, new_status: OfferStatus) -> None:
    if new_status not in ALLOWED_TRANSITIONS.get(offer.status, frozenset()):
        raise InvalidTransition(f"{offer.status.value} -> {new_status.value}")
    # A1: wysyłka tylko dla freelance; etaty tylko oznaczamy ręcznie.
    if new_status is S.APPROVED and offer.kind is not SourceKind.FREELANCE:
        raise InvalidTransition("approve requires kind=freelance")
    if new_status is S.APPLIED_MANUALLY and offer.kind is not SourceKind.JOB:
        raise InvalidTransition("applied_manually requires kind=job")


async def transition(session: AsyncSession, offer_id: uuid.UUID, new_status: OfferStatus) -> Offer:
    offer = await session.get(Offer, offer_id, with_for_update=True)
    if offer is None:
        raise OfferNotFound(str(offer_id))
    check_transition(offer, new_status)
    offer.status = new_status
    await session.flush()
    return offer


async def mark_filtered_out(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.FILTERED_OUT)


async def mark_queued_for_scoring(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.QUEUED_FOR_SCORING)


async def mark_scored(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.SCORED)


async def reject(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.REJECTED)


async def approve(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    """Wołać wyłącznie z endpointu approve (A1)."""
    return await transition(session, offer_id, S.APPROVED)


async def mark_submitted(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.SUBMITTED)


async def mark_submit_failed(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.SUBMIT_FAILED)


async def mark_applied_manually(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.APPLIED_MANUALLY)


async def mark_duplicate(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.DUPLICATE)


async def mark_expired(session: AsyncSession, offer_id: uuid.UUID) -> Offer:
    return await transition(session, offer_id, S.EXPIRED)


async def get_offer(session: AsyncSession, offer_id: uuid.UUID) -> Offer | None:
    return await session.get(Offer, offer_id)


def encode_cursor(created_at: datetime, offer_id: uuid.UUID) -> str:
    return base64.urlsafe_b64encode(f"{created_at.isoformat()}|{offer_id}".encode()).decode()


def decode_cursor(cursor: str) -> tuple[datetime, uuid.UUID]:
    try:
        ts, oid = base64.urlsafe_b64decode(cursor.encode()).decode().split("|")
        return datetime.fromisoformat(ts), uuid.UUID(oid)
    except ValueError as e:
        raise ValueError("invalid cursor") from e


async def list_offers(
    session: AsyncSession,
    *,
    kind: SourceKind | None = None,
    source: str | None = None,
    status: OfferStatus | None = None,
    min_score: int | None = None,
    q: str | None = None,
    limit: int = 30,
    cursor: str | None = None,
) -> tuple[Sequence[Offer], str | None]:
    stmt = select(Offer).order_by(Offer.created_at.desc(), Offer.id.desc()).limit(limit + 1)
    if kind:
        stmt = stmt.where(Offer.kind == kind)
    if source:
        stmt = stmt.where(Offer.source_id == source)
    if status:
        stmt = stmt.where(Offer.status == status)
    if min_score is not None:
        stmt = stmt.where(Offer.score.has(Score.score >= min_score))
    if q:
        stmt = stmt.where(
            or_(
                Offer.title.icontains(q, autoescape=True),
                Offer.description.icontains(q, autoescape=True),
            )
        )
    if cursor:
        ts, oid = decode_cursor(cursor)
        stmt = stmt.where(or_(Offer.created_at < ts, and_(Offer.created_at == ts, Offer.id < oid)))
    rows = (await session.scalars(stmt)).all()
    if len(rows) > limit:
        rows = rows[:limit]
        return rows, encode_cursor(rows[-1].created_at, rows[-1].id)
    return rows, None
