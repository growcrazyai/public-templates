"use client";

import { useState } from "react";

import { EmptyState } from "@/components/states/empty-state";
import { ErrorState } from "@/components/states/error-state";
import { PageSkeleton } from "@/components/states/page-skeleton";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { NoteForm } from "@/features/notes/note-form";
import { NotesTable } from "@/features/notes/notes-table";
import { MessageList } from "@/features/chat/chat-workspace";
import type { Conversation, Note } from "@/lib/api/client";

const fixture: Note = {
  id: "68b815cc0000000000000001",
  title: "Release readiness notes",
  body: "Confirm the final checks and keep the rollback path visible.",
  pinned: true,
  createdAt: "2026-09-01T09:00:00.000Z",
  updatedAt: "2026-09-03T08:45:00.000Z",
};

const queryStates = ["InitialLoading", "Populated", "Empty", "FilteredEmpty", "RecoverableError", "Refreshing"] as const;
const mutationStates = ["Idle", "Submitting", "Success", "ValidationError", "ServerError", "Conflict"] as const;
const routeStates = ["NotFound", "ErrorBoundary"] as const;
const chatStates = ["EmptyWithSuggestions", "Submitted", "Streaming", "Stopped", "Complete", "RateLimited", "ProviderError", "RetryRegenerate"] as const;

const chatFixture: Conversation = {
  id: "66a000000000000000000001",
  title: "Launch brief review",
  status: "complete",
  messages: [
    { id: "message-user", role: "user", content: "Turn these rough notes into a concise launch brief.", createdAt: "2026-09-03T08:55:00.000Z" },
    { id: "message-assistant", role: "assistant", content: "Start with the audience, the promise, and one measurable next step.", createdAt: "2026-09-03T08:55:02.000Z" },
  ],
  usage: { inputTokens: 14, outputTokens: 18, totalTokens: 32 },
  createdAt: "2026-09-03T08:55:00.000Z",
  updatedAt: "2026-09-03T08:55:02.000Z",
};

export default function StateGalleryPage() {
  const [queryState, setQueryState] = useState<(typeof queryStates)[number]>("Populated");
  const [mutationState, setMutationState] = useState<(typeof mutationStates)[number]>("Idle");
  const [routeState, setRouteState] = useState<(typeof routeStates)[number]>("NotFound");
  const [chatState, setChatState] = useState<(typeof chatStates)[number]>("Complete");

  return (
    <div className="space-y-10">
      <PageHeader eyebrow="Development route" title="State gallery" description="Deterministic specimens for every required query, mutation, and route state." />
      <Specimen title="Query states" options={queryStates} value={queryState} onChange={(value) => setQueryState(value as typeof queryState)}>
        <QuerySpecimen state={queryState} />
      </Specimen>
      <Specimen title="Mutation states" options={mutationStates} value={mutationState} onChange={(value) => setMutationState(value as typeof mutationState)}>
        <MutationSpecimen state={mutationState} />
      </Specimen>
      <Specimen title="AI conversation states" options={chatStates} value={chatState} onChange={(value) => setChatState(value as typeof chatState)}>
        <ChatSpecimen state={chatState} />
      </Specimen>
      <Specimen title="Route states" options={routeStates} value={routeState} onChange={(value) => setRouteState(value as typeof routeState)}>
        {routeState === "NotFound" ? <RoutePanel eyebrow="Not found" title="That note is no longer available" body="Return to the collection and choose another note." /> : <RoutePanel eyebrow="Page error" title="This page could not be loaded" body="Retry without losing the current application shell." retry />}
      </Specimen>
    </div>
  );
}

function ChatSpecimen({ state }: { state: (typeof chatStates)[number] }) {
  const empty = state === "EmptyWithSuggestions";
  const status: Conversation["status"] = {
    EmptyWithSuggestions: "empty",
    Submitted: "submitted",
    Streaming: "streaming",
    Stopped: "stopped",
    Complete: "complete",
    RateLimited: "rate_limited",
    ProviderError: "error",
    RetryRegenerate: "stopped",
  }[state] as Conversation["status"];
  const messages = empty ? [] : status === "submitted" || status === "rate_limited" || status === "error"
    ? chatFixture.messages.slice(0, 1)
    : status === "streaming"
      ? [{ ...chatFixture.messages[0]! }, { ...chatFixture.messages[1]!, content: "Start with the audience…" }]
      : chatFixture.messages;
  return (
    <div className="min-h-80 overflow-hidden rounded-lg border border-border bg-surface">
      <MessageList conversation={{ ...chatFixture, status, messages }} failure={null} onRetry={() => undefined} onSuggestion={() => undefined} />
    </div>
  );
}

function Specimen({ title, options, value, onChange, children }: { title: string; options: readonly string[]; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <section className="space-y-4" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{title}</h2>
        <label className="flex items-center gap-3 text-sm font-medium">View state<select className="control" onChange={(event) => onChange(event.target.value)} value={value}>{options.map((option) => <option key={option}>{option}</option>)}</select></label>
      </div>
      <div className="rounded-xl border border-border bg-canvas p-4 md:p-6">{children}</div>
    </section>
  );
}

function QuerySpecimen({ state }: { state: (typeof queryStates)[number] }) {
  if (state === "InitialLoading") return <PageSkeleton />;
  if (state === "Empty") return <EmptyState />;
  if (state === "FilteredEmpty") return <EmptyState filtered />;
  if (state === "RecoverableError") return <ErrorState retry={() => undefined} />;
  return (
    <div className="space-y-4">
      {state === "Refreshing" ? <p className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4 animate-spin" name="refresh" />Refreshing notes</p> : null}
      <NotesTable notes={[fixture]} pageInfo={{ page: 1, pageSize: 10, total: 1, hasNext: false }} query={{ q: "", sort: "updated-desc", page: 1 }} />
    </div>
  );
}

function MutationSpecimen({ state }: { state: (typeof mutationStates)[number] }) {
  if (state === "Idle") return <NoteForm mode="create" save={async () => undefined} />;
  const copy = {
    Submitting: ["Saving note", "The submit action stays disabled while the request is pending."],
    Success: ["Note created", "A toast confirms the mutation and the collection refreshes."],
    ValidationError: ["Check the title", "Field-level feedback points to the exact correction."],
    ServerError: ["The note could not be saved", "The draft remains in the form for another attempt."],
    Conflict: ["A newer version exists", "Reload the latest note before applying these edits."],
  }[state];
  return (
    <div className="flex min-h-52 items-center justify-center">
      <div className="max-w-md rounded-xl border border-border bg-surface p-5 text-center">
        <Icon className="mx-auto size-6 text-accent-strong" name={state === "Success" ? "check" : state === "Submitting" ? "refresh" : "alert"} />
        <h3 className="mt-3 font-semibold">{copy[0]}</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy[1]}</p>
        {state === "Submitting" ? <Button className="mt-4" disabled>Saving note</Button> : null}
      </div>
    </div>
  );
}

function RoutePanel({ eyebrow, title, body, retry = false }: { eyebrow: string; title: string; body: string; retry?: boolean }) {
  return (
    <div className="grid min-h-52 place-items-center text-center">
      <div className="max-w-md"><p className="text-xs font-bold uppercase tracking-widest text-accent-strong">{eyebrow}</p><h3 className="mt-3 text-2xl font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>{retry ? <Button className="mt-5" variant="secondary">Try again</Button> : null}</div>
    </div>
  );
}
