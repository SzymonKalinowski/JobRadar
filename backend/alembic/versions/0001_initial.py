"""initial schema

Revision ID: 0001
Revises:
Create Date: 2026-11-30
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql as pg

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ENUMS: dict[str, list[str]] = {
    "source_kind": ["freelance", "job"],
    "salary_period": ["hour", "month", "fixed"],
    "offer_status": [
        "new",
        "filtered_out",
        "queued_for_scoring",
        "scored",
        "rejected",
        "approved",
        "submitted",
        "submit_failed",
        "applied_manually",
        "duplicate",
        "expired",
    ],
    "submission_result": ["success", "failed"],
    "job_status": ["queued", "running", "done", "failed"],
}


def _e(name: str) -> pg.ENUM:
    return pg.ENUM(*ENUMS[name], name=name, create_type=False)


def _tz() -> sa.DateTime:
    return sa.DateTime(timezone=True)


def upgrade() -> None:
    for name, values in ENUMS.items():
        pg.ENUM(*values, name=name).create(op.get_bind())

    op.create_table(
        "sources",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("kind", _e("source_kind"), nullable=False),
        sa.Column("enabled", sa.Boolean(), server_default=sa.text("false"), nullable=False),
        sa.Column("interval_minutes", sa.Integer(), server_default=sa.text("15"), nullable=False),
        sa.Column("last_run_at", _tz()),
        sa.Column("last_success_at", _tz()),
        sa.Column("last_error", sa.Text()),
        sa.Column(
            "consecutive_empty_runs", sa.Integer(), server_default=sa.text("0"), nullable=False
        ),
    )

    op.create_table(
        "offers",
        sa.Column("id", pg.UUID(as_uuid=True), primary_key=True),
        sa.Column("source_id", sa.Text(), sa.ForeignKey("sources.id"), nullable=False),
        sa.Column("external_id", sa.Text(), nullable=False),
        sa.Column("kind", _e("source_kind"), nullable=False),
        sa.Column("title", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("company", sa.Text()),
        sa.Column("budget_min", sa.Numeric(14, 2)),
        sa.Column("budget_max", sa.Numeric(14, 2)),
        sa.Column("currency", sa.Text()),
        sa.Column("salary_period", _e("salary_period")),
        sa.Column("location", sa.Text()),
        sa.Column("remote", sa.Boolean()),
        sa.Column("url", sa.Text(), nullable=False),
        sa.Column("posted_at", _tz()),
        sa.Column("raw", pg.JSONB(), server_default=sa.text("'{}'::jsonb"), nullable=False),
        sa.Column("fingerprint", sa.Text(), nullable=False),
        sa.Column("canonical_offer_id", pg.UUID(as_uuid=True), sa.ForeignKey("offers.id")),
        sa.Column("status", _e("offer_status"), server_default="new", nullable=False),
        sa.Column("created_at", _tz(), server_default=sa.func.now(), nullable=False),
        sa.Column("updated_at", _tz(), server_default=sa.func.now(), nullable=False),
        sa.UniqueConstraint("source_id", "external_id", name="uq_offers_source_external"),
    )
    op.create_index("ix_offers_fingerprint", "offers", ["fingerprint"])
    op.create_index("ix_offers_created_at_id", "offers", ["created_at", "id"])
    op.create_index("ix_offers_status", "offers", ["status"])

    op.create_table(
        "scores",
        sa.Column("offer_id", pg.UUID(as_uuid=True), sa.ForeignKey("offers.id"), primary_key=True),
        sa.Column("model", sa.Text(), nullable=False),
        sa.Column("score", sa.Integer(), nullable=False),
        sa.Column("worth_it", sa.Boolean(), nullable=False),
        sa.Column("est_hours", sa.Numeric(8, 2)),
        sa.Column("suggested_price", sa.Numeric(14, 2)),
        sa.Column("currency", sa.Text()),
        sa.Column(
            "missing_skills",
            pg.ARRAY(sa.Text()),
            server_default=sa.text("'{}'::text[]"),
            nullable=False,
        ),
        sa.Column(
            "red_flags", pg.ARRAY(sa.Text()), server_default=sa.text("'{}'::text[]"), nullable=False
        ),
        sa.Column("reasoning", sa.Text(), server_default="", nullable=False),
        sa.Column("draft", sa.Text(), server_default="", nullable=False),
        sa.Column("input_tokens", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("output_tokens", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("cost_usd", sa.Numeric(12, 6), server_default=sa.text("0"), nullable=False),
        sa.Column("created_at", _tz(), server_default=sa.func.now(), nullable=False),
    )

    op.create_table(
        "submissions",
        sa.Column("id", pg.UUID(as_uuid=True), primary_key=True),
        sa.Column("offer_id", pg.UUID(as_uuid=True), sa.ForeignKey("offers.id"), nullable=False),
        sa.Column("final_text", sa.Text(), nullable=False),
        sa.Column("price", sa.Numeric(14, 2), nullable=False),
        sa.Column("dry_run", sa.Boolean(), nullable=False),
        sa.Column("screenshot_path", sa.Text()),
        sa.Column("result", _e("submission_result"), nullable=False),
        sa.Column("error", sa.Text()),
        sa.Column("created_at", _tz(), server_default=sa.func.now(), nullable=False),
    )
    op.create_index("ix_submissions_offer_id", "submissions", ["offer_id"])

    op.create_table(
        "jobs",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("type", sa.Text(), nullable=False),
        sa.Column("payload", pg.JSONB(), server_default=sa.text("'{}'::jsonb"), nullable=False),
        sa.Column("status", _e("job_status"), server_default="queued", nullable=False),
        sa.Column("attempts", sa.Integer(), server_default=sa.text("0"), nullable=False),
        sa.Column("run_after", _tz(), server_default=sa.func.now(), nullable=False),
        sa.Column("locked_at", _tz()),
        sa.Column("error", sa.Text()),
    )
    op.create_index("ix_jobs_status_run_after", "jobs", ["status", "run_after"])

    op.create_table(
        "usage_daily",
        sa.Column("date", sa.Date(), primary_key=True),
        sa.Column("input_tokens", sa.BigInteger(), server_default=sa.text("0"), nullable=False),
        sa.Column("output_tokens", sa.BigInteger(), server_default=sa.text("0"), nullable=False),
        sa.Column("cost_usd", sa.Numeric(12, 6), server_default=sa.text("0"), nullable=False),
    )


def downgrade() -> None:
    for table in ("usage_daily", "jobs", "submissions", "scores", "offers", "sources"):
        op.drop_table(table)
    for name in ENUMS:
        pg.ENUM(name=name).drop(op.get_bind())
