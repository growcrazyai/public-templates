---
title: How do I fix import errors?
description: Read row-level validation messages, correct common date and identity problems, and retry safely.
summary: Download the rejected-row report, correct the named cells in the source file, and upload again; accepted preview rows have not yet been written.
section: troubleshooting
order: 2
updatedAt: 2026-08-23
faq:
  - question: Does a failed preview create any records?
    answer: No. Preview performs validation without writing records, so you can correct the source file and upload it again safely.
  - question: Why is a valid-looking date rejected?
    answer: Cairn accepts calendar dates in YYYY-MM-DD form. Spreadsheet display formatting can hide a different underlying value.
---

<div class="summary">Download the rejected-row report and correct the named source cells. Import preview writes nothing, so you can upload a revised file without creating duplicates.</div>

## Where is the exact error shown?

Each rejection names a source row, field, received value, and correction. Download the report if more than a few rows need attention.

### Which errors occur most often?

| Error          | Correction                                          |
| -------------- | --------------------------------------------------- |
| Missing title  | Add a non-empty title                               |
| Unknown owner  | Invite the email or remove the value                |
| Invalid date   | Use `YYYY-MM-DD`                                    |
| Unknown status | Use `exploring`, `active`, `waiting`, or `complete` |

## Can accepted rows be imported separately?

Yes. Filter preview to accepted rows and commit them, or correct the full source and preview again.
