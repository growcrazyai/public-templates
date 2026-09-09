import pytest

from src.bootstrap.first_use import owned_database


def test_named_owned_namespace() -> None:
    name, connection = owned_database("postgresql+psycopg://postgres@127.0.0.1:5432/data_app")
    assert name == "data_app"
    assert "dbname=data_app" in connection


@pytest.mark.parametrize(
    "uri",
    [
        "postgresql://postgres@remote.example/application",
        "postgresql://localhost/application",
        "postgresql://postgres@localhost/postgres",
        "postgresql://postgres@localhost/",
        "postgresql://postgres@localhost/app?host=other",
        "postgresql://postgres@localhost/app#fragment",
    ],
)
def test_unproven_target_refuses(uri: str) -> None:
    with pytest.raises(RuntimeError, match="bootstrap-scope-unproven"):
        owned_database(uri)
