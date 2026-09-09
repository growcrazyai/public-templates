from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from src.db.engine import MemoryRepository
from src.main import create_app


@pytest.fixture
def repository() -> MemoryRepository:
    return MemoryRepository()


@pytest.fixture
def client(repository: MemoryRepository) -> Iterator[TestClient]:
    with TestClient(create_app(repository)) as test_client:
        yield test_client
