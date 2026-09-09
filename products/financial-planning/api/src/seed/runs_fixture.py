from datetime import UTC, datetime, timedelta

RUN_STATUSES = [
    "queued",
    "processing",
    "succeeded",
    "partially-succeeded",
    "failed",
    "retrying",
    "succeeded",
]


def run_fixtures() -> list[dict[str, object]]:
    start = datetime(2026, 9, 3, 8, tzinfo=UTC)
    fixtures: list[dict[str, object]] = []
    for index, status in enumerate(RUN_STATUSES, start=1):
        at = start - timedelta(days=index - 1)
        total = 600 if index == 3 else 40 + index
        rejected = 5 if status == "partially-succeeded" else 8 if status == "failed" else 0
        duplicates = 3 if status == "partially-succeeded" else 0
        accepted = (
            total - rejected - duplicates if status in {"succeeded", "partially-succeeded"} else 0
        )
        fixtures.append(
            {
                "id": f"seed-run-{index}",
                "idempotency_key": f"seed-key-{index}",
                "file_name": "sample-events.csv" if index == 3 else f"field-batch-{index}.csv",
                "status": status,
                "total_count": total,
                "accepted_count": accepted,
                "rejected_count": rejected,
                "duplicate_count": duplicates,
                "started_at": at,
                "completed_at": at + timedelta(seconds=18)
                if status in {"succeeded", "partially-succeeded", "failed"}
                else None,
                "stages": [
                    {"name": "Upload", "status": "complete", "at": at.isoformat()},
                    {
                        "name": "Validate",
                        "status": "failed" if status == "failed" else "complete",
                        "at": at.isoformat(),
                    },
                    {
                        "name": "Persist",
                        "status": "complete"
                        if status in {"succeeded", "partially-succeeded"}
                        else "pending",
                        "at": at.isoformat(),
                    },
                    {
                        "name": "Aggregate",
                        "status": "complete"
                        if status in {"succeeded", "partially-succeeded"}
                        else "pending",
                        "at": at.isoformat(),
                    },
                ],
            }
        )
    return fixtures
