---
title: Workspace configuration reference
description: Review every workspace setting, its accepted value, default, and effect on dates or access.
summary: Workspace owners control name, time zone, week start, default room access, and digest time from one settings screen.
section: reference
order: 1
updatedAt: 2026-08-31
---

<div class="summary">Workspace owners control the name, time zone, first weekday, default room access, and digest time. Changes affect future displays and defaults, not stored historical timestamps.</div>

## Which workspace settings are available?

| Setting     | Accepted value       | Default      |
| ----------- | -------------------- | ------------ |
| Name        | 2–80 characters      | From setup   |
| Time zone   | IANA zone name       | Browser zone |
| Week starts | Monday or Sunday     | Monday       |
| Room access | Workspace or invited | Workspace    |
| Digest time | Local hour           | 09:00        |

### How is configuration represented in an export?

```json
{
  "name": "Northbank Team",
  "timeZone": "Europe/London",
  "weekStartsOn": "monday",
  "defaultRoomAccess": "workspace",
  "digestHour": 9
}
```

## When do time-zone changes take effect?

The interface immediately renders stored timestamps in the new zone. Original UTC timestamps remain unchanged.
