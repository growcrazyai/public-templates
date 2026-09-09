"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { api, type ChatStreamEvent, type Conversation, type PromptTemplate } from "@/lib/api/client";
import { cn } from "@/lib/cn";

const suggestions = [
  "Turn these rough notes into a concise launch brief.",
  "Plan a customer interview in five useful questions.",
  "Draft a calm update about a delayed milestone.",
];

const defaultPrompts: PromptTemplate[] = [
  { id: "answer", label: "Answer clearly", instruction: "Answer directly, then explain the useful detail." },
  { id: "draft", label: "Draft for me", instruction: "Write a polished draft that is ready to adapt." },
  { id: "plan", label: "Make a plan", instruction: "Turn the request into concrete actions." },
];

export function ChatWorkspace({
  initialConversations,
  initialConversation = null,
  prompts = defaultPrompts,
}: {
  initialConversations: Conversation[];
  initialConversation?: Conversation | null;
  prompts?: PromptTemplate[];
}) {
  const router = useRouter();
  const [history, setHistory] = useState(initialConversations);
  const [conversation, setConversation] = useState(initialConversation);
  const [draft, setDraft] = useState("");
  const [promptTemplateId, setPromptTemplateId] = useState<PromptTemplate["id"]>("answer");
  const [failure, setFailure] = useState<string | null>(null);
  const tail = useRef<HTMLDivElement>(null);
  const busy = conversation?.status === "submitted" || conversation?.status === "streaming";

  useEffect(() => tail.current?.scrollIntoView?.({ block: "nearest" }), [conversation?.messages]);

  function updateFromEvent(event: ChatStreamEvent) {
    if (event.event === "status") {
      setConversation((current) => current ? { ...current, status: event.data.status } : current);
      return;
    }
    if (event.event === "delta") {
      setConversation((current) => {
        if (!current) return current;
        const last = current.messages.at(-1);
        const messages = last?.role === "assistant"
          ? [...current.messages.slice(0, -1), { ...last, content: last.content + event.data.content }]
          : [...current.messages, { id: "streaming-answer", role: "assistant" as const, content: event.data.content, createdAt: new Date().toISOString() }];
        return { ...current, status: "streaming", messages };
      });
      return;
    }
    if (event.event === "complete" || event.event === "stopped") {
      setConversation(event.data.conversation);
      setHistory((current) => [event.data.conversation, ...current.filter((item) => item.id !== event.data.conversation.id)]);
      return;
    }
    setFailure(event.data.message);
    setConversation((current) => current ? { ...current, status: event.data.status } : current);
  }

  async function ensureConversation(): Promise<Conversation> {
    if (conversation) return conversation;
    const created = (await api.createConversation()).data;
    setConversation(created);
    setHistory((current) => [created, ...current]);
    router.replace(`/chat/${created.id}`);
    return created;
  }

  async function submit(content = draft) {
    const value = content.trim();
    if (!value || busy) return;
    setFailure(null);
    const current = await ensureConversation();
    const userMessage: Conversation["messages"][number] = {
      id: `optimistic-${Date.now()}`,
      role: "user",
      content: value,
      createdAt: new Date().toISOString(),
    };
    setConversation({ ...current, status: "submitted", messages: [...current.messages, userMessage] });
    setDraft("");
    try {
      await api.sendMessage(current.id, { content: value, promptTemplateId }, updateFromEvent);
    } catch {
      setFailure("The request could not be completed. Your prompt is still visible, so you can retry.");
      setConversation((item) => item ? { ...item, status: "error" } : item);
    }
  }

  async function regenerate() {
    if (!conversation || busy) return;
    setFailure(null);
    setConversation({ ...conversation, status: "submitted" });
    try {
      await api.regenerate(conversation.id, promptTemplateId, updateFromEvent);
    } catch {
      setFailure("The answer could not be regenerated. Try again when the provider is available.");
      setConversation((item) => item ? { ...item, status: "error" } : item);
    }
  }

  async function stop() {
    if (!conversation) return;
    const stopped = (await api.stopConversation(conversation.id)).data;
    setConversation(stopped);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Conversational workspace"
        title={conversation?.title === "New conversation" || !conversation ? "What can we work through?" : conversation.title}
        description="Ask, draft, or plan. Every answer streams into a conversation you can return to."
        actions={<NewChatButton />}
      />
      <div className="grid min-h-[38rem] overflow-hidden rounded-xl border border-border bg-surface lg:grid-cols-[17rem_minmax(0,1fr)]">
        <ChatHistory conversations={history} currentId={conversation?.id} />
        <section className="flex min-h-[38rem] min-w-0 flex-col" aria-label="Conversation">
          <MessageList conversation={conversation} failure={failure} onSuggestion={(value) => void submit(value)} onRetry={() => void regenerate()} />
          <div ref={tail} />
          <PromptComposer
            busy={busy}
            draft={draft}
            onDraftChange={setDraft}
            onSubmit={() => void submit()}
            onStop={() => void stop()}
            promptTemplateId={promptTemplateId}
            prompts={prompts}
            setPromptTemplateId={setPromptTemplateId}
          />
        </section>
      </div>
    </div>
  );
}

export function ChatHistory({ conversations, currentId }: { conversations: Conversation[]; currentId: string | undefined }) {
  return (
    <aside className="border-b border-border bg-canvas/55 p-3 lg:border-r lg:border-b-0" aria-label="Chat history">
      <p className="px-2 py-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">Recent</p>
      <div className="flex gap-1 overflow-x-auto lg:grid lg:overflow-visible">
        {conversations.map((item) => (
          <Link
            aria-current={item.id === currentId ? "page" : undefined}
            className={cn("min-w-56 rounded-lg px-3 py-3 text-left hover:bg-surface-raised lg:min-w-0", item.id === currentId && "bg-accent-soft")}
            href={`/chat/${item.id}`}
            key={item.id}
          >
            <span className="block truncate text-sm font-medium">{item.title}</span>
            <span className="mt-1 block text-xs capitalize text-muted-foreground">{item.status.replace("_", " ")}</span>
          </Link>
        ))}
      </div>
    </aside>
  );
}

export function MessageList({
  conversation,
  failure,
  onSuggestion,
  onRetry,
}: {
  conversation: Conversation | null;
  failure: string | null;
  onSuggestion: (value: string) => void;
  onRetry: () => void;
}) {
  const messages = conversation?.messages ?? [];
  if (messages.length === 0) {
    return (
      <div className="grid flex-1 place-items-center px-5 py-10">
        <div className="w-full max-w-2xl text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-accent-soft text-accent-strong"><Icon className="size-6" name="message" /></span>
          <h2 className="mt-5 text-2xl font-semibold">Start with a useful first move</h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-muted-foreground">Choose a starting point or write your own prompt below.</p>
          <div className="mt-7 grid gap-2 sm:grid-cols-3">
            {suggestions.map((suggestion) => <button className="rounded-lg border border-border p-4 text-left text-sm leading-5 hover:bg-surface-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus" key={suggestion} onClick={() => onSuggestion(suggestion)}>{suggestion}</button>)}
          </div>
        </div>
      </div>
    );
  }
  return (
    <div aria-live="polite" className="flex-1 space-y-7 overflow-y-auto px-5 py-7 md:px-10">
      {messages.map((item, index) => (
        <article className={cn("mx-auto max-w-3xl", item.role === "user" && "flex justify-end")} key={item.id}>
          <div className={cn("max-w-[88%] text-sm leading-7", item.role === "user" ? "rounded-2xl rounded-br-md bg-accent-soft px-4 py-3" : "w-full")}>
            <p className="whitespace-pre-wrap">{item.content}</p>
            {item.role === "assistant" ? <MessageActions content={item.content} onRetry={index === messages.length - 1 ? onRetry : undefined} /> : null}
          </div>
        </article>
      ))}
      {conversation?.status === "submitted" ? <p className="mx-auto max-w-3xl text-sm text-muted-foreground">Preparing a response…</p> : null}
      {conversation?.status === "streaming" ? <p className="mx-auto max-w-3xl text-sm text-muted-foreground">Streaming response…</p> : null}
      {failure || conversation?.status === "rate_limited" || conversation?.status === "error" ? (
        <div className="mx-auto max-w-3xl rounded-lg border border-destructive/35 bg-canvas p-4">
          <p className="font-medium">{conversation?.status === "rate_limited" ? "The demo limit was reached" : "The provider could not finish"}</p>
          <p className="mt-1 text-sm text-muted-foreground">{failure ?? "Your conversation is saved. Retry the last response when you are ready."}</p>
          <RetryButton className="mt-3" onClick={onRetry} />
        </div>
      ) : null}
      {conversation?.status === "stopped" ? <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 rounded-lg border border-border bg-canvas p-4"><p className="text-sm text-muted-foreground">Generation stopped. The partial answer is saved.</p><RetryButton onClick={onRetry} /></div> : null}
      {conversation ? <UsageMeter conversation={conversation} /> : null}
    </div>
  );
}

export function MessageActions({ content, onRetry }: { content: string; onRetry: (() => void) | undefined }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="mt-2 flex items-center gap-1 text-muted-foreground">
      <Button onClick={() => { void navigator.clipboard?.writeText(content); setCopied(true); }} size="compact" variant="ghost"><Icon className="size-3.5" name={copied ? "check" : "copy"} />{copied ? "Copied" : "Copy"}</Button>
      {onRetry ? <RetryButton onClick={onRetry} /> : null}
    </div>
  );
}

export function PromptComposer({ busy, draft, onDraftChange, onSubmit, onStop, promptTemplateId, prompts, setPromptTemplateId }: {
  busy: boolean;
  draft: string;
  onDraftChange: (value: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  promptTemplateId: PromptTemplate["id"];
  prompts: PromptTemplate[];
  setPromptTemplateId: (value: PromptTemplate["id"]) => void;
}) {
  return (
    <form className="border-t border-border bg-canvas/70 p-4 md:p-5" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
      <div className="mx-auto max-w-3xl rounded-xl border border-border bg-surface p-2 focus-within:ring-2 focus-within:ring-focus">
        <label className="sr-only" htmlFor="chat-prompt">Message Arc Assistant</label>
        <textarea className="min-h-20 w-full resize-none bg-transparent p-2 text-sm outline-none placeholder:text-muted-foreground" disabled={busy} id="chat-prompt" onChange={(event) => onDraftChange(event.target.value)} placeholder="Ask a question, request a draft, or make a plan…" value={draft} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <select aria-label="Prompt style" className="control min-h-9 text-sm" disabled={busy} onChange={(event) => setPromptTemplateId(event.target.value as PromptTemplate["id"])} value={promptTemplateId}>{prompts.map((prompt) => <option key={prompt.id} value={prompt.id}>{prompt.label}</option>)}</select>
          {busy ? <StopButton onClick={onStop} /> : <Button disabled={!draft.trim()} size="compact" type="submit"><Icon className="size-4" name="send" />Send</Button>}
        </div>
      </div>
      <p className="mx-auto mt-2 max-w-3xl text-center text-xs text-muted-foreground">Demo responses are deterministic and may need review.</p>
    </form>
  );
}

export function StopButton({ onClick }: { onClick: () => void }) {
  return <Button onClick={onClick} size="compact" type="button" variant="secondary"><Icon className="size-3.5" name="stop" />Stop</Button>;
}

export function RetryButton({ className, onClick }: { className?: string; onClick: () => void }) {
  return <Button className={className} onClick={onClick} size="compact" type="button" variant="secondary"><Icon className="size-3.5" name="retry" />Regenerate</Button>;
}

export function NewChatButton() {
  return <Button asChild><Link href="/chat"><Icon className="size-4" name="plus" />New chat</Link></Button>;
}

export function UsageMeter({ conversation }: { conversation: Conversation }) {
  if (conversation.usage.totalTokens === 0) return null;
  return <p className="mx-auto max-w-3xl text-right text-xs text-muted-foreground">{conversation.usage.inputTokens} input · {conversation.usage.outputTokens} output · {conversation.usage.totalTokens} total tokens</p>;
}
