import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ConflictNotice, PresenceAvatarStack, ReconnectBanner, ViewerMode } from "@/features/live/live-editor";

const note = { id: "67c000000000000000000001", projectId: "67b000000000000000000001", title: "Launch room brief", content: "Latest shared copy.", revision: 3, updatedBy: "67a000000000000000000002", updatedAt: "2026-09-03T09:15:00.000Z" };

describe("realtime state components", () => {
  it("keeps viewer, reconnect, conflict, and stale-participant states mounted and explicit", () => {
    render(<div><ViewerMode /><ReconnectBanner connection="reconnecting" /><ConflictNotice latest={note} onKeepDraft={() => undefined} onUseLatest={() => undefined} /><PresenceAvatarStack participants={[{ id: "67a000000000000000000002", name: "Lin Chen", initials: "LC", color: "amber", permission: "editor", stale: true }]} /></div>);
    expect(screen.getByText("Viewer mode.")).toBeVisible();
    expect(screen.getByText(/Rejoining with your last revision/)).toBeVisible();
    expect(screen.getByText("A newer revision arrived")).toBeVisible();
    expect(screen.getByLabelText("Lin Chen, editor, stale")).toBeVisible();
  });
});
