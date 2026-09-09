import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { ChatWorkspace, MessageList } from "@/features/chat/chat-workspace";
import type { Conversation } from "@/lib/api/client";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const empty: Conversation = {
  id: "66a000000000000000000099",
  title: "New conversation",
  status: "empty",
  messages: [],
  usage: { inputTokens: 0, outputTokens: 0, totalTokens: 0 },
  createdAt: "2026-09-03T09:00:00.000Z",
  updatedAt: "2026-09-03T09:00:00.000Z",
};

const complete: Conversation = {
  ...empty,
  title: "Turn these rough notes into",
  status: "complete",
  messages: [
    { id: "user-1", role: "user", content: "Turn these rough notes into a concise launch brief.", createdAt: empty.createdAt },
    { id: "assistant-1", role: "assistant", content: "The launch brief now has a clear audience and next step.", createdAt: empty.createdAt },
  ],
  usage: { inputTokens: 14, outputTokens: 18, totalTokens: 32 },
};

const server = setupServer(
  http.post("*/api/chat/conversations/:id/messages", () => new HttpResponse(
    [
      'event: status\ndata: {"status":"submitted"}',
      'event: status\ndata: {"status":"streaming"}',
      'event: delta\ndata: {"content":"The launch brief now has a clear audience and next step."}',
      `event: complete\ndata: ${JSON.stringify({ status: "complete", conversation: complete })}`,
      "",
    ].join("\n\n"),
    { headers: { "content-type": "text/event-stream" } },
  )),
);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

describe("ChatWorkspace", () => {
  it("moves from the suggestion-led empty state through streaming to a persisted complete answer", async () => {
    const user = userEvent.setup();
    render(<ChatWorkspace initialConversation={empty} initialConversations={[empty]} />);

    await user.click(screen.getByRole("button", { name: "Turn these rough notes into a concise launch brief." }));

    expect(await screen.findByText("The launch brief now has a clear audience and next step.")).toBeVisible();
    expect(screen.getByText("14 input · 18 output · 32 total tokens")).toBeVisible();
    expect(screen.getByRole("button", { name: /Regenerate/ })).toBeEnabled();
  });

  it("keeps provider errors recoverable with the prompt and retry action mounted", () => {
    const failed: Conversation = { ...complete, status: "error", messages: complete.messages.slice(0, 1) };
    render(<MessageList conversation={failed} failure={null} onRetry={() => undefined} onSuggestion={() => undefined} />);

    expect(screen.getByText("The provider could not finish")).toBeVisible();
    expect(screen.getByRole("button", { name: /Regenerate/ })).toBeEnabled();
    expect(screen.getByText(complete.messages[0]!.content)).toBeVisible();
  });
});
