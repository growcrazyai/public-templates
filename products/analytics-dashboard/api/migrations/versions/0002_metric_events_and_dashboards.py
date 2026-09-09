"""Add business metric events and persisted dashboard views."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "0002_metrics_dashboards"
down_revision: str | None = "0001_events_and_runs"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "metric_events",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("external_id", sa.Text(), nullable=False, unique=True),
        sa.Column("occurred_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("metric", sa.Text(), nullable=False),
        sa.Column("value", sa.Numeric(16, 4), nullable=False),
        sa.Column("channel", sa.Text(), nullable=False),
        sa.Column("region", sa.Text(), nullable=False),
        sa.CheckConstraint("value >= 0", name="metric_events_value_nonnegative"),
        sa.CheckConstraint(
            "metric IN ('sessions','signups','orders','revenue')",
            name="metric_events_metric_allowed",
        ),
    )
    op.create_index(
        "metric_events_metric_time_idx",
        "metric_events",
        ["metric", sa.text("occurred_at DESC")],
    )
    op.create_index(
        "metric_events_dimensions_idx", "metric_events", ["channel", "region", "metric"]
    )
    op.create_table(
        "dashboards",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("start_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("end_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("compare", sa.Text(), nullable=False),
        sa.Column("channel", sa.Text()),
        sa.Column("region", sa.Text()),
        sa.Column("layout", postgresql.JSONB(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.CheckConstraint("end_at >= start_at", name="dashboards_date_order"),
        sa.CheckConstraint("version >= 1", name="dashboards_version_positive"),
    )
    op.create_index("dashboards_name_idx", "dashboards", ["name"])


def downgrade() -> None:
    op.drop_table("dashboards")
    op.drop_table("metric_events")
