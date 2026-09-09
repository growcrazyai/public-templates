import re
import time
from collections.abc import Callable
from typing import Any
from urllib.parse import unquote, urlsplit
from uuid import uuid4

import psycopg
from psycopg import sql
from psycopg.conninfo import make_conninfo

PROTOCOL = "sdlc-first-use-v1"
CONTROL_SCHEMA = "_sdlc_bootstrap"
CONTROL_TABLE = "first_use"
OBJECT_CATALOGUES = (
    ("pg_class", "relnamespace"),
    ("pg_proc", "pronamespace"),
    ("pg_type", "typnamespace"),
    ("pg_collation", "collnamespace"),
    ("pg_conversion", "connamespace"),
    ("pg_operator", "oprnamespace"),
    ("pg_opclass", "opcnamespace"),
    ("pg_opfamily", "opfnamespace"),
    ("pg_ts_config", "cfgnamespace"),
    ("pg_ts_dict", "dictnamespace"),
    ("pg_ts_parser", "prsnamespace"),
    ("pg_ts_template", "tmplnamespace"),
)


def owned_database(uri: str) -> tuple[str, str]:
    try:
        parsed = urlsplit(uri)
        name = unquote(parsed.path.removeprefix("/"))
        if (
            parsed.scheme not in {"postgresql", "postgresql+psycopg"}
            or parsed.hostname not in {"127.0.0.1", "localhost", "::1"}
            or not parsed.username
            or not re.fullmatch(r"[a-zA-Z][a-zA-Z0-9_]*", name)
            or name in {"postgres", "template0", "template1"}
            or parsed.query
            or parsed.fragment
        ):
            raise ValueError
        connection = make_conninfo(
            host=parsed.hostname,
            port=parsed.port or 5432,
            user=unquote(parsed.username),
            password=unquote(parsed.password or ""),
            dbname=name,
            connect_timeout=2,
        )
        return name, connection
    except (ValueError, psycopg.Error) as error:
        raise RuntimeError("bootstrap-scope-unproven") from error


def connect(conninfo: str, **overrides: Any) -> psycopg.Connection[Any]:
    deadline = time.monotonic() + 30
    while True:
        try:
            return psycopg.connect(conninfo, autocommit=True, **overrides)
        except psycopg.OperationalError:
            if time.monotonic() >= deadline:
                raise RuntimeError("bootstrap-database-unavailable") from None
            time.sleep(0.25)


def prepare_database(name: str, conninfo: str) -> None:
    with connect(conninfo, dbname="postgres") as connection:
        exists = connection.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s", (name,)
        ).fetchone()
        if exists:
            return
        try:
            connection.execute(
                sql.SQL("CREATE DATABASE {} TEMPLATE template0").format(sql.Identifier(name))
            )
        except psycopg.Error:
            if not connection.execute(
                "SELECT 1 FROM pg_database WHERE datname = %s", (name,)
            ).fetchone():
                raise RuntimeError("bootstrap-database-create-denied") from None


def pristine(connection: psycopg.Connection[Any], claimed: bool = False) -> None:
    allowed = ["public", CONTROL_SCHEMA] if claimed else ["public"]
    try:
        if connection.execute(
            "SELECT 1 FROM pg_namespace WHERE nspname !~ '^pg_' "
            "AND nspname <> 'information_schema' AND NOT (nspname = ANY(%s)) LIMIT 1",
            (allowed,),
        ).fetchone():
            raise RuntimeError("bootstrap-existing-unmanaged")
        for catalogue, namespace in OBJECT_CATALOGUES:
            query = sql.SQL(
                "SELECT 1 FROM {} c JOIN pg_namespace n ON n.oid = c.{} "
                "WHERE n.nspname !~ '^pg_' AND n.nspname <> 'information_schema' "
                "AND n.nspname <> %s LIMIT 1"
            ).format(sql.Identifier(catalogue), sql.Identifier(namespace))
            if connection.execute(query, (CONTROL_SCHEMA if claimed else "",)).fetchone():
                raise RuntimeError("bootstrap-existing-unmanaged")
        for catalogue in (
            "pg_largeobject_metadata",
            "pg_foreign_server",
            "pg_event_trigger",
            "pg_publication",
            "pg_subscription",
            "pg_default_acl",
        ):
            if connection.execute(
                sql.SQL("SELECT 1 FROM {} LIMIT 1").format(sql.Identifier(catalogue))
            ).fetchone():
                raise RuntimeError("bootstrap-existing-unmanaged")
        if connection.execute("SELECT 1 FROM pg_extension WHERE extname <> 'plpgsql'").fetchone():
            raise RuntimeError("bootstrap-existing-unmanaged")
        if connection.execute(
            "SELECT 1 FROM pg_language WHERE lanname NOT IN ('internal', 'c', 'sql', 'plpgsql')"
        ).fetchone():
            raise RuntimeError("bootstrap-existing-unmanaged")
    except psycopg.Error:
        raise RuntimeError("bootstrap-inventory-unavailable") from None


def verify_control(connection: psycopg.Connection[Any]) -> None:
    relations = connection.execute(
        "SELECT c.relname, c.relkind FROM pg_class c JOIN pg_namespace n "
        "ON n.oid = c.relnamespace WHERE n.nspname = %s",
        (CONTROL_SCHEMA,),
    ).fetchall()
    if set(relations) != {("first_use", "r"), ("first_use_pkey", "i")}:
        raise RuntimeError("bootstrap-incomplete")
    columns = connection.execute(
        "SELECT column_name, data_type, is_nullable FROM information_schema.columns "
        "WHERE table_schema = %s AND table_name = %s",
        (CONTROL_SCHEMA, CONTROL_TABLE),
    ).fetchall()
    if set(columns) != {
        (name, "text", "NO") for name in ("application", "protocol", "state", "owner_nonce")
    }:
        raise RuntimeError("bootstrap-incomplete")
    for catalogue, namespace in OBJECT_CATALOGUES:
        if catalogue in {"pg_class", "pg_type"}:
            continue
        query = sql.SQL(
            "SELECT 1 FROM {} c JOIN pg_namespace n ON n.oid = c.{} WHERE n.nspname = %s LIMIT 1"
        ).format(sql.Identifier(catalogue), sql.Identifier(namespace))
        if connection.execute(query, (CONTROL_SCHEMA,)).fetchone():
            raise RuntimeError("bootstrap-incomplete")
    types = connection.execute(
        "SELECT t.typname FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace "
        "WHERE n.nspname = %s",
        (CONTROL_SCHEMA,),
    ).fetchall()
    if {row[0] for row in types} != {"first_use", "_first_use"}:
        raise RuntimeError("bootstrap-incomplete")
    if connection.execute(
        "SELECT 1 FROM pg_trigger WHERE tgrelid = '_sdlc_bootstrap.first_use'::regclass "
        "AND NOT tgisinternal"
    ).fetchone():
        raise RuntimeError("bootstrap-incomplete")


def standing(connection: psycopg.Connection[Any]) -> tuple[str, str] | None:
    if not connection.execute(
        "SELECT 1 FROM pg_namespace WHERE nspname = %s", (CONTROL_SCHEMA,)
    ).fetchone():
        return None
    try:
        verify_control(connection)
        rows = connection.execute(
            "SELECT application, protocol, state, owner_nonce FROM _sdlc_bootstrap.first_use"
        ).fetchall()
        if (
            len(rows) != 1
            or rows[0][0] != "application"
            or rows[0][1] != PROTOCOL
            or rows[0][2] not in {"initializing", "ready"}
            or not isinstance(rows[0][3], str)
            or not rows[0][3]
        ):
            raise RuntimeError("bootstrap-incomplete")
        return str(rows[0][2]), str(rows[0][3])
    except psycopg.Error:
        raise RuntimeError("bootstrap-incomplete") from None


def verify_schema(connection: psycopg.Connection[Any], seeded: bool) -> None:
    try:
        for table in ("events", "import_runs", "rejected_rows", "alembic_version"):
            result = connection.execute("SELECT to_regclass(%s)", (f"public.{table}",)).fetchone()
            if result is None or not result[0]:
                raise RuntimeError("bootstrap-schema-incompatible")
        if seeded and not connection.execute("SELECT 1 FROM public.events LIMIT 1").fetchone():
            raise RuntimeError("bootstrap-seed-unproven")
    except psycopg.Error:
        raise RuntimeError("bootstrap-schema-incompatible") from None


def initialize_database(uri: str, seed: Callable[[], None]) -> None:
    name, conninfo = owned_database(uri)
    prepare_database(name, conninfo)
    with connect(conninfo) as connection:
        deadline = time.monotonic() + 30
        while True:
            locked = connection.execute("SELECT pg_try_advisory_lock(1935961187, 1)").fetchone()
            if locked is not None and locked[0]:
                break
            if time.monotonic() >= deadline:
                raise RuntimeError("bootstrap-incomplete")
            time.sleep(0.05)
        previous = standing(connection)
        if previous and previous[0] == "ready":
            verify_schema(connection, False)
            return
        if previous:
            raise RuntimeError("bootstrap-incomplete")
        pristine(connection)
        owner = str(uuid4())
        with connection.transaction():
            connection.execute("CREATE SCHEMA _sdlc_bootstrap")
            connection.execute(
                "CREATE TABLE _sdlc_bootstrap.first_use (application text PRIMARY KEY, "
                "protocol text NOT NULL, state text NOT NULL, owner_nonce text NOT NULL)"
            )
            connection.execute(
                "INSERT INTO _sdlc_bootstrap.first_use VALUES (%s, %s, %s, %s)",
                ("application", PROTOCOL, "initializing", owner),
            )
        verify_control(connection)
        pristine(connection, claimed=True)
        seed()
        verify_schema(connection, True)
        try:
            changed = connection.execute(
                "UPDATE _sdlc_bootstrap.first_use SET state = 'ready' "
                "WHERE application = 'application' AND protocol = %s "
                "AND state = 'initializing' AND owner_nonce = %s",
                (PROTOCOL, owner),
            ).rowcount
            if changed != 1:
                raise RuntimeError("bootstrap-incomplete")
        except psycopg.Error:
            if standing(connection) != ("ready", owner):
                raise RuntimeError("bootstrap-incomplete") from None
