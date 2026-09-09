---
title: Import existing records
description: Prepare a comma-separated file, map its columns, and review validation errors before committing an import.
summary: Export a UTF-8 comma-separated file, map required columns in preview, and fix rejected rows before committing the accepted records.
section: guides
order: 2
updatedAt: 2026-08-22
---

<div class="summary">Prepare a UTF-8 comma-separated file, upload it to import preview, map the required fields, and fix rejected rows before committing accepted records.</div>

## What should the file contain?

Include one header row and one record per line. Cairn requires a title; owner email, status, due date, and description are optional.

![A record map showing rows moving through review into a shared ledger.](../../../assets/editorial/repair-map.png)

### How does preview protect existing work?

Preview validates every row without writing it. It reports the source row, affected field, and a suggested correction. Nothing is created until you choose **Commit import**.

## Can you undo an import?

The confirmation screen provides an import reference and a **Remove imported records** action for twenty-four hours, provided none of those records has since been edited.
