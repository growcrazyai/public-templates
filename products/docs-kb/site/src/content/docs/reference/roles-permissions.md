---
title: Roles and permissions reference
description: Compare owner, member, guest, and link-viewer access across workspace actions.
summary: Owners control the workspace, members create shared work, guests access invited rooms, and link viewers see only published fields.
section: reference
order: 3
updatedAt: 2026-08-25
---

<div class="summary">Owners control workspace-wide settings. Members create shared work, guests access only invited rooms, and link viewers see only fields included in a published view.</div>

## What can each role do?

| Action            | Owner | Member | Guest | Link viewer |
| ----------------- | :---: | :----: | :---: | :---------: |
| Create room       |  Yes  |  Yes   |  No   |     No      |
| Edit invited room |  Yes  |  Yes   |  Yes  |     No      |
| Manage people     |  Yes  |   No   |  No   |     No      |
| Create export     |  Yes  |   No   |  No   |     No      |
| Read public view  |  Yes  |  Yes   |  Yes  |     Yes     |

### How is a role changed?

```text
Settings → People → Person menu → Change role
```

## What prevents the last owner from leaving?

Cairn blocks the action and asks the owner to promote another member first. A workspace must always have at least one owner.
