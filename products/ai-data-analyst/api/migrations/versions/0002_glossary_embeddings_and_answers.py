"""Add vector-backed glossary grounding and persisted analysis answers."""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002_glossary_and_answers"
down_revision: str | None = "0001_events_and_runs"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        """
        DO $migration$
        BEGIN
          BEGIN
            CREATE EXTENSION IF NOT EXISTS vector;
          EXCEPTION WHEN OTHERS THEN
            IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'vector') THEN
              CREATE DOMAIN vector AS jsonb
                CHECK (jsonb_typeof(VALUE) = 'array');
            END IF;
          END;
          IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
            EXECUTE $vector_function$
              CREATE FUNCTION metric_similarity(vector, text) RETURNS double precision
              LANGUAGE SQL IMMUTABLE PARALLEL SAFE
              RETURN 1 - ($1 <=> $2::vector)
            $vector_function$;
          ELSE
            EXECUTE $fallback_function$
              CREATE FUNCTION metric_similarity(vector, text) RETURNS double precision
              LANGUAGE SQL IMMUTABLE PARALLEL SAFE AS $body$
              WITH left_values AS (
                SELECT value::double precision AS value, ordinality
                FROM jsonb_array_elements_text($1::jsonb) WITH ORDINALITY
              ), right_values AS (
                SELECT value::double precision AS value, ordinality
                FROM jsonb_array_elements_text($2::jsonb) WITH ORDINALITY
              ), totals AS (
                SELECT SUM(left_values.value * right_values.value) AS dot,
                       SQRT(SUM(left_values.value * left_values.value)) AS left_norm,
                       SQRT(SUM(right_values.value * right_values.value)) AS right_norm
                FROM left_values JOIN right_values USING (ordinality)
              )
              SELECT COALESCE(dot / NULLIF(left_norm * right_norm, 0), 0) FROM totals
              $body$
            $fallback_function$;
          END IF;
        END
        $migration$;
        """
    )
    op.execute(
        """CREATE TABLE metric_glossary (
          id text PRIMARY KEY,
          term text NOT NULL UNIQUE,
          definition text NOT NULL,
          measure text NOT NULL,
          aliases jsonb NOT NULL,
          embedding vector NOT NULL
        )"""
    )
    op.create_table(
        "analysis_answers",
        sa.Column("id", sa.Text(), primary_key=True),
        sa.Column("question", sa.Text(), nullable=False),
        sa.Column("status", sa.Text(), nullable=False),
        sa.Column("narrative", sa.Text(), nullable=False),
        sa.Column("query_text", sa.Text(), nullable=False),
        sa.Column("chart_type", sa.Text(), nullable=False),
        sa.Column("chart_data", sa.JSON(), nullable=False),
        sa.Column("citations", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index(
        "analysis_answers_created_at_idx",
        "analysis_answers",
        [sa.text("created_at DESC")],
    )


def downgrade() -> None:
    op.drop_table("analysis_answers")
    op.drop_table("metric_glossary")
    op.execute("DROP FUNCTION metric_similarity(vector, text)")
    op.execute(
        """DO $migration$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname='vector') THEN
          DROP DOMAIN vector;
        END IF;
        END $migration$"""
    )
