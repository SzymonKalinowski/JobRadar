import uuid
from datetime import datetime
from decimal import Decimal
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer

from jobradar.core.models import (
    OfferStatus,
    SalaryPeriod,
    SourceKind,
    SubmissionResult,
)

__all__ = [
    "HealthResponse",
    "OfferDetail",
    "OfferList",
    "OfferRead",
    "OfferStatus",
    "RawOffer",
    "SalaryPeriod",
    "ScoreRead",
    "SourceKind",
    "SourceRead",
    "StatsResponse",
    "SubmissionRead",
    "SubmissionResult",
]

# Kwoty w bazie to Decimal; w JSON idą jako liczby, nie stringi.
Money = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]


class _ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class RawOffer(BaseModel):
    """Wynik collectora (§7), przed zapisem do bazy."""

    source_id: str
    external_id: str
    kind: SourceKind
    title: str
    description: str = ""
    company: str | None = None
    budget_min: Decimal | None = None
    budget_max: Decimal | None = None
    currency: str | None = None
    salary_period: SalaryPeriod | None = None
    location: str | None = None
    remote: bool | None = None
    url: str
    posted_at: datetime | None = None
    raw: dict[str, Any] = Field(default_factory=dict)


class ScoreRead(_ORM):
    score: int
    worth_it: bool
    est_hours: Money | None
    suggested_price: Money | None
    currency: str | None
    missing_skills: list[str]
    red_flags: list[str]
    reasoning: str
    draft: str


class SubmissionRead(_ORM):
    id: uuid.UUID
    final_text: str
    price: Money
    dry_run: bool
    screenshot_path: str | None
    result: SubmissionResult
    error: str | None
    created_at: datetime


class OfferRead(_ORM):
    id: uuid.UUID
    source_id: str
    external_id: str
    kind: SourceKind
    title: str
    description: str
    company: str | None
    budget_min: Money | None
    budget_max: Money | None
    currency: str | None
    salary_period: SalaryPeriod | None
    location: str | None
    remote: bool | None
    url: str
    posted_at: datetime | None
    status: OfferStatus
    created_at: datetime
    score: ScoreRead | None


class OfferDetail(OfferRead):
    submissions: list[SubmissionRead]


class OfferList(BaseModel):
    items: list[OfferRead]
    next_cursor: str | None


class SourceRead(_ORM):
    id: str
    kind: SourceKind
    enabled: bool
    interval_minutes: int
    last_run_at: datetime | None
    last_success_at: datetime | None
    last_error: str | None
    consecutive_empty_runs: int


class SourceOffersToday(BaseModel):
    source_id: str
    offers_today: int


class StatsResponse(BaseModel):
    offers_today: int = 0
    offers_total: int = 0
    ai_cost_today_usd: float = 0.0
    ai_daily_budget_usd: float = 0.0
    submitted_count: int = 0
    success_rate: float | None = None
    per_source: list[SourceOffersToday] = Field(default_factory=list)


class HealthResponse(BaseModel):
    status: str
    db: bool
    version: str
