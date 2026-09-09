---
title: API basics reference
description: Authenticate a server request, use versionless resource paths, and interpret Cairn's standard error envelope.
summary: Send a scoped bearer token over HTTPS, use versionless paths under /api, and handle the documented JSON error envelope.
section: reference
order: 5
updatedAt: 2026-08-16
---

<div class="summary">Send a scoped bearer token over HTTPS, use versionless resource paths under <code>/api</code>, and handle the standard JSON error envelope for every failed request.</div>

## How do you authenticate a request?

![A versionless request path moving through one documented interface.](../../../assets/editorial/river-grid.png)

```bash
curl https://workspace.cairn.example/api/rooms \
  --header "Authorization: Bearer cairn_test_example"
```

### Which response fields are stable?

| Field             | Type            | Meaning                   |
| ----------------- | --------------- | ------------------------- |
| `data`            | object or array | Successful result         |
| `error.code`      | string          | Machine-readable failure  |
| `error.message`   | string          | Concise human explanation |
| `error.requestId` | string          | Support correlation value |

> Treat the request identifier as a support reference. It is not an authentication token.

<div class="callout"><p><strong>Path rule:</strong> Cairn resource URLs remain versionless. Never add a version segment to a documented API path.</p></div>

## What does a validation error look like?

```json
{
  "error": {
    "code": "validation_error",
    "message": "Review the highlighted fields.",
    "fields": { "title": ["Add a room title."] },
    "requestId": "req_example"
  }
}
```

Keep field-level messages beside the field they describe and log the request identifier for diagnosis.[^1]

[^1]: Support can correlate a request identifier for seven days.
