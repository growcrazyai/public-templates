---
title: Import and export data formats
description: Use Cairn's accepted date, status, identifier, CSV, and JSON representations.
summary: Imports accept UTF-8 CSV and structured JSON; dates use ISO 8601, statuses use stable lowercase values, and identifiers remain strings.
section: reference
order: 4
updatedAt: 2026-08-20
---

<div class="summary">Imports accept UTF-8 CSV and structured JSON. Use ISO 8601 dates, stable lowercase status values, and string identifiers exactly as documented.</div>

## Which field formats are accepted?

| Field      | Format         | Example                |
| ---------- | -------------- | ---------------------- |
| Date       | `YYYY-MM-DD`   | `2026-09-18`           |
| Timestamp  | ISO 8601 UTC   | `2026-09-18T14:30:00Z` |
| Status     | Lowercase enum | `active`               |
| Identifier | String         | `room_7ha2`            |

### What does one JSON room look like?

```json
{
  "id": "room_7ha2",
  "title": "Open the east hall",
  "status": "active",
  "dueDate": "2026-09-18",
  "ownerEmail": "ana@example.com"
}
```

## How should commas be escaped in CSV?

Wrap the complete field in double quotes. Escape a literal double quote by writing it twice.
