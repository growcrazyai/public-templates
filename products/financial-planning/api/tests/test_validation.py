from pathlib import Path

from src.ingestions.validation import parse_events_csv

FIXTURES = Path(__file__).parents[1] / "src" / "seed"


def test_valid_fixture_has_600_normalized_rows() -> None:
    result = parse_events_csv((FIXTURES / "sample-events.csv").read_bytes())
    assert len(result.rows) == 600
    assert result.rejected == []
    assert result.duplicates == 0
    assert {row.category for row in result.rows} == {
        "handoff",
        "inspection",
        "repair",
        "review",
    }
    assert {row.region for row in result.rows} == {"north", "south", "west"}


def test_mixed_fixture_has_exact_failure_shape() -> None:
    result = parse_events_csv((FIXTURES / "sample-events-mixed.csv").read_bytes())
    assert len(result.rows) == 32
    assert len(result.rejected) == 5
    assert result.duplicates == 3
    assert {item.code for item in result.rejected} >= {
        "invalid_datetime",
        "invalid_number",
        "missing_value",
    }
