import enum
import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    ARRAY,
    BigInteger,
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class SourceKind(enum.StrEnum):
    FREELANCE = "freelance"
    JOB = "job"


class SalaryPeriod(enum.StrEnum):
    HOUR = "hour"
    MONTH = "month"
    FIXED = "fixed"


class OfferStatus(enum.StrEnum):
    NEW = "new"
    FILTERED_OUT = "filtered_out"
    QUEUED_FOR_SCORING = "queued_for_scoring"
    SCORED = "scored"
    REJECTED = "rejected"
    APPROVED = "approved"
    SUBMITTED = "submitted"
    SUBMIT_FAILED = "submit_failed"
    APPLIED_MANUALLY = "applied_manually"
    DUPLICATE = "duplicate"
    EXPIRED = "expired"


class SubmissionResult(enum.StrEnum):
    SUCCESS = "success"
    FAILED = "failed"


class JobStatus(enum.StrEnum):
    QUEUED = "queued"
    RUNNING = "running"
    DONE = "done"
    FAILED = "failed"


def _enum(cls: type[enum.StrEnum], name: str) -> Enum:
    return Enum(cls, name=name, values_callable=lambda e: [m.value for m in e])


_TZ = DateTime(timezone=True)
_NOW = func.now()
_MONEY = Numeric(14, 2)
_EMPTY_JSON = text("'{}'::jsonb")
_EMPTY_ARRAY = text("'{}'::text[]")


class Base(DeclarativeBase):
    pass


class Source(Base):
    __tablename__ = "sources"

    id: Mapped[str] = mapped_column(Text, primary_key=True)
    kind: Mapped[SourceKind] = mapped_column(_enum(SourceKind, "source_kind"))
    enabled: Mapped[bool] = mapped_column(Boolean, server_default=text("false"))
    interval_minutes: Mapped[int] = mapped_column(Integer, server_default=text("15"))
    last_run_at: Mapped[datetime | None] = mapped_column(_TZ)
    last_success_at: Mapped[datetime | None] = mapped_column(_TZ)
    last_error: Mapped[str | None] = mapped_column(Text)
    consecutive_empty_runs: Mapped[int] = mapped_column(Integer, server_default=text("0"))


class Offer(Base):
    __tablename__ = "offers"
    __table_args__ = (
        UniqueConstraint("source_id", "external_id", name="uq_offers_source_external"),
        Index("ix_offers_fingerprint", "fingerprint"),
        Index("ix_offers_created_at_id", "created_at", "id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"))
    external_id: Mapped[str] = mapped_column(Text)
    kind: Mapped[SourceKind] = mapped_column(_enum(SourceKind, "source_kind"))
    title: Mapped[str] = mapped_column(Text)
    description: Mapped[str] = mapped_column(Text)
    company: Mapped[str | None] = mapped_column(Text)
    budget_min: Mapped[Decimal | None] = mapped_column(_MONEY)
    budget_max: Mapped[Decimal | None] = mapped_column(_MONEY)
    currency: Mapped[str | None] = mapped_column(Text)
    salary_period: Mapped[SalaryPeriod | None] = mapped_column(_enum(SalaryPeriod, "salary_period"))
    location: Mapped[str | None] = mapped_column(Text)
    remote: Mapped[bool | None] = mapped_column(Boolean)
    url: Mapped[str] = mapped_column(Text)
    posted_at: Mapped[datetime | None] = mapped_column(_TZ)
    raw: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default=_EMPTY_JSON)
    fingerprint: Mapped[str] = mapped_column(Text)
    canonical_offer_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("offers.id"))
    status: Mapped[OfferStatus] = mapped_column(
        _enum(OfferStatus, "offer_status"), server_default=OfferStatus.NEW.value, index=True
    )
    created_at: Mapped[datetime] = mapped_column(_TZ, server_default=_NOW)
    updated_at: Mapped[datetime] = mapped_column(_TZ, server_default=_NOW, onupdate=_NOW)

    score: Mapped["Score | None"] = relationship(back_populates="offer", lazy="selectin")
    submissions: Mapped[list["Submission"]] = relationship(
        back_populates="offer", order_by="Submission.created_at", lazy="selectin"
    )


class Score(Base):
    __tablename__ = "scores"

    offer_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("offers.id"), primary_key=True)
    model: Mapped[str] = mapped_column(Text)
    score: Mapped[int] = mapped_column(Integer)
    worth_it: Mapped[bool] = mapped_column(Boolean)
    est_hours: Mapped[Decimal | None] = mapped_column(Numeric(8, 2))
    suggested_price: Mapped[Decimal | None] = mapped_column(_MONEY)
    currency: Mapped[str | None] = mapped_column(Text)
    missing_skills: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default=_EMPTY_ARRAY)
    red_flags: Mapped[list[str]] = mapped_column(ARRAY(Text), server_default=_EMPTY_ARRAY)
    reasoning: Mapped[str] = mapped_column(Text, server_default="")
    draft: Mapped[str] = mapped_column(Text, server_default="")
    input_tokens: Mapped[int] = mapped_column(Integer, server_default=text("0"))
    output_tokens: Mapped[int] = mapped_column(Integer, server_default=text("0"))
    cost_usd: Mapped[Decimal] = mapped_column(Numeric(12, 6), server_default=text("0"))
    created_at: Mapped[datetime] = mapped_column(_TZ, server_default=_NOW)

    offer: Mapped[Offer] = relationship(back_populates="score")


class Submission(Base):
    __tablename__ = "submissions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    offer_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("offers.id"), index=True)
    final_text: Mapped[str] = mapped_column(Text)
    price: Mapped[Decimal] = mapped_column(_MONEY)
    dry_run: Mapped[bool] = mapped_column(Boolean)
    screenshot_path: Mapped[str | None] = mapped_column(Text)
    result: Mapped[SubmissionResult] = mapped_column(_enum(SubmissionResult, "submission_result"))
    error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(_TZ, server_default=_NOW)

    offer: Mapped[Offer] = relationship(back_populates="submissions")


class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = (Index("ix_jobs_status_run_after", "status", "run_after"),)

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True, autoincrement=True)
    type: Mapped[str] = mapped_column(Text)
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default=_EMPTY_JSON)
    status: Mapped[JobStatus] = mapped_column(
        _enum(JobStatus, "job_status"), server_default=JobStatus.QUEUED.value
    )
    attempts: Mapped[int] = mapped_column(Integer, server_default=text("0"))
    run_after: Mapped[datetime] = mapped_column(_TZ, server_default=_NOW)
    locked_at: Mapped[datetime | None] = mapped_column(_TZ)
    error: Mapped[str | None] = mapped_column(Text)


class UsageDaily(Base):
    __tablename__ = "usage_daily"

    date: Mapped[date] = mapped_column(Date, primary_key=True)
    input_tokens: Mapped[int] = mapped_column(BigInteger, server_default=text("0"))
    output_tokens: Mapped[int] = mapped_column(BigInteger, server_default=text("0"))
    cost_usd: Mapped[Decimal] = mapped_column(Numeric(12, 6), server_default=text("0"))
