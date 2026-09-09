import json
from pathlib import Path
from sys import argv

from src.db.engine import MemoryRepository
from src.main import create_app


def emit(destination: Path) -> None:
    contract = create_app(MemoryRepository()).openapi()
    destination.write_text(json.dumps(contract, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    emit(Path(argv[1] if len(argv) > 1 else "contracts/openapi.json"))
