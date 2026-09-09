"""Create event ingestion schema and query indexes."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0001_events_and_runs"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "events",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("external_id", sa.Text(), nullable=False, unique=True),
        sa.Column("occurred_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("category", sa.Text(), nullable=False),
        sa.Column("region", sa.Text(), nullable=False),
        sa.Column("value", sa.Numeric(14, 4), nullable=False),
        sa.CheckConstraint("value >= 0", name="events_value_nonnegative"),
    )
    op.create_index("events_occurred_at_id_idx", "events", [sa.text("occurred_at DESC"), "id"])
    op.create_index("events_value_id_idx", "events", [sa.text("value DESC"), "id"])
    op.create_index("events_category_region_idx", "events", ["category", "region"])
    op.create_table(
        "import_runs",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("idempotency_key", sa.Text(), nullable=False, unique=True),
        sa.Column("file_name", sa.Text(), nullable=False),
        sa.Column("status", sa.Text(), nullable=False),
        sa.Column("total_count", sa.Integer(), nullable=False),
        sa.Column("accepted_count", sa.Integer(), nullable=False),
        sa.Column("rejected_count", sa.Integer(), nullable=False),
        sa.Column("duplicate_count", sa.Integer(), nullable=False),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("completed_at", sa.DateTime(timezone=True)),
        sa.Column("stages", postgresql.JSONB(), nullable=False),
    )
    op.create_index("import_runs_started_at_idx", "import_runs", [sa.text("started_at DESC")])
    op.create_table(
        "rejected_rows",
        sa.Column("id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column(
            "run_id", sa.Text(), sa.ForeignKey("import_runs.id", ondelete="CASCADE"), nullable=False
        ),
        sa.Column("row_number", sa.Integer(), nullable=False),
        sa.Column("field", sa.Text(), nullable=False),
        sa.Column("code", sa.Text(), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("raw", postgresql.JSONB(), nullable=False),
    )
    op.create_index("rejected_rows_run_id_idx", "rejected_rows", ["run_id"])


def downgrade() -> None:
    op.drop_table("rejected_rows")
    op.drop_table("import_runs")
    op.drop_table("events")
