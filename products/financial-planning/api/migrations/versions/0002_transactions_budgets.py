"""Add signed financial transactions and versioned budgets."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_transactions_budgets"
down_revision: str | None = "0001_events_and_runs"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "transactions",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("external_id", sa.Text(), nullable=False, unique=True),
        sa.Column("posted_on", sa.Date(), nullable=False),
        sa.Column("category", sa.Text(), nullable=False),
        sa.Column("amount", sa.Numeric(14, 2), nullable=False),
        sa.Column("account", sa.Text(), nullable=False),
    )
    op.create_index("transactions_date_id_idx", "transactions", [sa.text("posted_on DESC"), "id"])
    op.create_index("transactions_category_account_idx", "transactions", ["category", "account"])
    op.create_table(
        "budgets",
        sa.Column("month", sa.Text(), primary_key=True),
        sa.Column("category", sa.Text(), primary_key=True),
        sa.Column("amount", sa.Numeric(14, 2), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.CheckConstraint("amount >= 0", name="budgets_amount_nonnegative"),
        sa.CheckConstraint("version >= 1", name="budgets_version_positive"),
    )


def downgrade() -> None:
    op.drop_table("budgets")
    op.drop_table("transactions")
