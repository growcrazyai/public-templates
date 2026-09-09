---
title: Why am I missing notifications?
description: Check room mute state, event preferences, digest timing, browser permission, and email filtering.
summary: Confirm the event is enabled, the room is not muted, and the browser or mail provider is allowing Cairn messages.
section: troubleshooting
order: 3
updatedAt: 2026-08-18
faq:
  - question: Do muted rooms still send direct mentions?
    answer: Yes. Muting removes general room activity from notifications, but direct mentions and assignments follow your global preferences.
  - question: Why has my daily digest not arrived yet?
    answer: Digests use the workspace time zone and configured delivery hour. New activity after that hour appears in the next digest.
---

<div class="summary">Check the event preference, room mute state, and delivery permission in that order. Direct mentions and assignments can remain enabled even when general room activity is muted.</div>

## Is the event enabled?

Open **Settings → Notifications** and check the relevant event under email and browser columns.

### Is the room muted?

Open the room menu. If **Unmute activity** appears, general changes from that room are currently excluded.

## What should you check outside Cairn?

For browser alerts, confirm site permission in the browser. For email, search spam and filtering rules for <code>notify@cairn.example</code>.
