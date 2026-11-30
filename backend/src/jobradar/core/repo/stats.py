from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from jobradar.core.models import Offer, OfferStatus, Submission, SubmissionResult, UsageDaily
from jobradar.core.schemas import SourceOffersToday, StatsResponse


async def get_stats(session: AsyncSession, daily_budget_usd: float) -> StatsResponse:
    now = datetime.now(UTC)
    day_start = now.replace(hour=0, minute=0, second=0, microsecond=0)

    offers_total = await session.scalar(select(func.count()).select_from(Offer)) or 0
    per_source_rows = (
        await session.execute(
            select(Offer.source_id, func.count())
            .where(Offer.created_at >= day_start)
            .group_by(Offer.source_id)
            .order_by(Offer.source_id)
        )
    ).all()
    cost = await session.scalar(select(UsageDaily.cost_usd).where(UsageDaily.date == now.date()))
    submitted = (
        await session.scalar(
            select(func.count()).select_from(Offer).where(Offer.status == OfferStatus.SUBMITTED)
        )
        or 0
    )
    total_sub = await session.scalar(select(func.count()).select_from(Submission)) or 0
    ok_sub = (
        await session.scalar(
            select(func.count())
            .select_from(Submission)
            .where(Submission.result == SubmissionResult.SUCCESS)
        )
        or 0
    )
    return StatsResponse(
        offers_today=sum(n for _, n in per_source_rows),
        offers_total=offers_total,
        ai_cost_today_usd=float(cost or 0),
        ai_daily_budget_usd=daily_budget_usd,
        submitted_count=submitted,
        success_rate=ok_sub / total_sub if total_sub else None,
        per_source=[SourceOffersToday(source_id=s, offers_today=n) for s, n in per_source_rows],
    )
