import json
from uuid import uuid4

from sqlalchemy import Engine, text
from sqlalchemy.engine import RowMapping

from src.dashboards.models import DashboardCreate, DashboardPublic, DashboardUpdate
from src.errors import AppError


def sql_list_dashboards(engine: Engine) -> list[DashboardPublic]:
    with engine.connect() as connection:
        rows = (
            connection.execute(text("SELECT * FROM dashboards ORDER BY name, id")).mappings().all()
        )
    return [_from_row(row) for row in rows]


def sql_get_dashboard(engine: Engine, dashboard_id: str) -> DashboardPublic | None:
    with engine.connect() as connection:
        row = (
            connection.execute(text("SELECT * FROM dashboards WHERE id=:id"), {"id": dashboard_id})
            .mappings()
            .one_or_none()
        )
    return _from_row(row) if row else None


def sql_create_dashboard(engine: Engine, create: DashboardCreate) -> DashboardPublic:
    dashboard = DashboardPublic(id=f"dashboard-{uuid4()}", version=1, **create.model_dump())
    with engine.begin() as connection:
        connection.execute(
            text(
                """INSERT INTO dashboards
                (id, name, description, start_at, end_at, compare, channel, region, layout, version)
                VALUES (:id, :name, :description, :start, :end, :compare, :channel, :region,
                        CAST(:layout AS jsonb), :version)"""
            ),
            {**dashboard.model_dump(exclude={"layout"}), "layout": json.dumps(dashboard.layout)},
        )
    return dashboard


def sql_update_dashboard(
    engine: Engine, dashboard_id: str, update: DashboardUpdate
) -> DashboardPublic | None:
    with engine.begin() as connection:
        row = (
            connection.execute(
                text(
                    """UPDATE dashboards SET name=:name, description=:description, start_at=:start,
                end_at=:end, compare=:compare, channel=:channel, region=:region,
                layout=CAST(:layout AS jsonb), version=version + 1
                WHERE id=:id AND version=:expected_version RETURNING *"""
                ),
                {
                    "id": dashboard_id,
                    **update.model_dump(exclude={"layout"}),
                    "layout": json.dumps(update.layout),
                },
            )
            .mappings()
            .one_or_none()
        )
        if row:
            return _from_row(row)
        exists = connection.execute(
            text("SELECT version FROM dashboards WHERE id=:id"), {"id": dashboard_id}
        ).scalar_one_or_none()
    if exists is not None:
        raise AppError(409, "concurrent_edit", "This dashboard changed in another session")
    return None


def sql_delete_dashboard(engine: Engine, dashboard_id: str, expected_version: int) -> bool:
    with engine.begin() as connection:
        deleted = connection.execute(
            text("DELETE FROM dashboards WHERE id=:id AND version=:version RETURNING id"),
            {"id": dashboard_id, "version": expected_version},
        ).scalar_one_or_none()
        if deleted:
            return True
        exists = connection.execute(
            text("SELECT version FROM dashboards WHERE id=:id"), {"id": dashboard_id}
        ).scalar_one_or_none()
    if exists is not None:
        raise AppError(409, "concurrent_edit", "This dashboard changed in another session")
    return False


def _from_row(row: RowMapping) -> DashboardPublic:
    values = dict(row)
    return DashboardPublic(
        id=values["id"],
        name=values["name"],
        description=values["description"],
        start=values["start_at"],
        end=values["end_at"],
        compare=values["compare"],
        channel=values["channel"],
        region=values["region"],
        layout=values["layout"],
        version=values["version"],
    )
