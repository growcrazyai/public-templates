"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { api, type SharedNote } from "@/lib/api/client";
import { cn } from "@/lib/cn";

type Connection = "connecting" | "online" | "reconnecting" | "offline" | "revoked";
type Participant = { id: string; name: string; initials: string; color: string; permission: "viewer" | "editor"; stale?: boolean };
type Cursor = { user: Participant; position: number };
type LiveMessage = {
  type: string;
  note?: SharedNote;
  participants?: Participant[];
  user?: Participant;
  active?: boolean;
  position?: number;
};

export function LiveEditor({ initialNote, permission, projectId, userId, webSocketBase }: {
  initialNote: SharedNote;
  permission: "viewer" | "editor";
  projectId: string;
  userId: string;
  webSocketBase: string;
}) {
  const [note, setNote] = useState(initialNote);
  const [draft, setDraft] = useState(initialNote.content);
  const [connection, setConnection] = useState<Connection>("connecting");
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [typing, setTyping] = useState<Participant[]>([]);
  const [cursors, setCursors] = useState<Cursor[]>([]);
  const [conflict, setConflict] = useState<SharedNote | null>(null);
  const [dirty, setDirty] = useState(false);
  const socket = useRef<WebSocket | null>(null);
  const revision = useRef(initialNote.revision);
  const draftRef = useRef(initialNote.content);
  const dirtyRef = useRef(false);
  const revoked = useRef(false);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let disposed = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;

    async function connect() {
      setConnection((current) => current === "connecting" ? current : "reconnecting");
      try {
        const token = (await api.issueLiveToken(userId, projectId, initialNote.id)).data.token;
        if (disposed) return;
        const channel = new WebSocket(`${webSocketBase}/live?token=${token}&resume=${revision.current}`);
        socket.current = channel;
        channel.addEventListener("open", () => setConnection("online"));
        channel.addEventListener("message", (event) => {
          const message = JSON.parse(String(event.data)) as LiveMessage;
          if (message.type === "snapshot" && message.note) {
            const incoming = message.note;
            if (dirtyRef.current && incoming.revision !== revision.current) setConflict(incoming);
            else { setNote(incoming); setDraft(incoming.content); draftRef.current = incoming.content; revision.current = incoming.revision; }
          }
          if (message.type === "presence") setParticipants(message.participants ?? []);
          if (message.type === "typing" && message.user) setTyping((current) => message.active ? [...current.filter((item) => item.id !== message.user!.id), message.user!] : current.filter((item) => item.id !== message.user!.id));
          if (message.type === "cursor" && message.user && message.position !== undefined) setCursors((current) => [...current.filter((item) => item.user.id !== message.user!.id), { user: message.user!, position: message.position! }]);
          if (message.type === "note.updated" && message.note) {
            const incoming = message.note;
            if (dirtyRef.current && incoming.content !== draftRef.current) setConflict(incoming);
            else {
              setNote(incoming); setDraft(incoming.content); draftRef.current = incoming.content; revision.current = incoming.revision;
              dirtyRef.current = false; setDirty(false); setConflict(null);
            }
          }
          if (message.type === "conflict" && message.note) setConflict(message.note);
          if (message.type === "access.revoked") { revoked.current = true; setConnection("revoked"); }
        });
        channel.addEventListener("close", (event) => {
          if (disposed || event.code === 1000 || revoked.current) return;
          setConnection(event.code === 4001 ? "offline" : "reconnecting");
          reconnectTimer = setTimeout(() => void connect(), 650);
        });
        channel.addEventListener("error", () => setConnection("offline"));
      } catch {
        if (!disposed) { setConnection("offline"); reconnectTimer = setTimeout(() => void connect(), 1_000); }
      }
    }

    void connect();
    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (typingTimer.current) clearTimeout(typingTimer.current);
      socket.current?.close(1000, "Route changed");
    };
  }, [initialNote.id, projectId, userId, webSocketBase]);

  function change(value: string) {
    setDraft(value); draftRef.current = value; setDirty(true); dirtyRef.current = true;
    socket.current?.send(JSON.stringify({ type: "typing", active: true }));
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.current?.send(JSON.stringify({ type: "typing", active: false })), 900);
  }

  function save() {
    socket.current?.send(JSON.stringify({ type: "edit", content: draftRef.current, revision: revision.current }));
  }

  function sendCursor(target: HTMLTextAreaElement) {
    socket.current?.send(JSON.stringify({ type: "cursor", position: target.selectionStart }));
  }

  return (
    <div className="space-y-4">
      <ReconnectBanner connection={connection} />
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-3"><ConnectionBadge connection={connection} /><TypingIndicator users={typing} /></div>
        <PresenceAvatarStack participants={participants} />
      </div>
      {permission === "viewer" ? <ViewerMode /> : null}
      {conflict ? <ConflictNotice latest={conflict} onKeepDraft={() => { setNote(conflict); revision.current = conflict.revision; setConflict(null); }} onUseLatest={() => { setNote(conflict); setDraft(conflict.content); draftRef.current = conflict.content; revision.current = conflict.revision; dirtyRef.current = false; setDirty(false); setConflict(null); }} /> : null}
      <section className="relative overflow-hidden rounded-xl border border-border bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div><h2 className="font-semibold">{note.title}</h2><p className="mt-1 text-xs text-muted-foreground">Revision {note.revision} · saved {new Date(note.updatedAt).toLocaleString()}</p></div>
          <Button disabled={permission === "viewer" || !dirty || connection !== "online"} onClick={save}><Icon className="size-4" name="save" />Save shared note</Button>
        </div>
        <div className="relative p-5 md:p-8">
          <textarea aria-label="Shared note content" className="min-h-96 w-full resize-y bg-transparent text-base leading-8 outline-none" onChange={(event) => change(event.target.value)} onKeyUp={(event) => sendCursor(event.currentTarget)} onSelect={(event) => sendCursor(event.currentTarget)} readOnly={permission === "viewer" || connection === "revoked"} value={draft} />
          <LiveCursorLayer cursors={cursors} contentLength={draft.length} />
        </div>
      </section>
    </div>
  );
}

export function ConnectionBadge({ connection }: { connection: Connection }) {
  const online = connection === "online";
  return <span className={cn("inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold capitalize", online ? "border-success/40 text-success" : "border-border text-muted-foreground")}><Icon className="size-3.5" name={online ? "wifi" : "wifiOff"} />{connection}</span>;
}

export function PresenceAvatarStack({ participants }: { participants: Participant[] }) {
  return <div className="flex items-center"><span className="mr-2 text-xs text-muted-foreground">{participants.length} present</span>{participants.map((participant, index) => <span aria-label={`${participant.name}, ${participant.permission}${participant.stale ? ", stale" : ""}`} className={cn("grid size-8 place-items-center rounded-full border-2 border-surface bg-accent-soft text-xs font-bold text-accent-strong", index > 0 && "-ml-2", participant.stale && "opacity-45")} key={participant.id} title={participant.stale ? `${participant.name} · stale` : participant.name}>{participant.initials}</span>)}</div>;
}

export function TypingIndicator({ users }: { users: Participant[] }) {
  return <span className="text-xs text-muted-foreground" aria-live="polite">{users.length ? `${users.map((user) => user.name).join(", ")} typing…` : "Changes sync when saved"}</span>;
}

export function ReconnectBanner({ connection }: { connection: Connection }) {
  if (connection === "online" || connection === "connecting") return null;
  const copy = connection === "revoked" ? "Access revoked. This editor is now read-only." : connection === "reconnecting" ? "Connection interrupted. Rejoining with your last revision…" : "Offline. Your draft stays here while the room reconnects.";
  return <div className="rounded-lg border border-border bg-accent-soft px-4 py-3 text-sm">{copy}</div>;
}

export function ViewerMode() {
  return <div className="flex items-center gap-2 rounded-lg border border-border bg-canvas px-4 py-3 text-sm"><Icon className="size-4 text-muted-foreground" name="eye" /><strong>Viewer mode.</strong><span className="text-muted-foreground">You can follow updates but cannot save edits.</span></div>;
}

export function ConflictNotice({ latest, onKeepDraft, onUseLatest }: { latest: SharedNote; onKeepDraft: () => void; onUseLatest: () => void }) {
  return <div className="rounded-lg border border-destructive/40 bg-surface p-4"><p className="font-semibold">A newer revision arrived</p><p className="mt-1 text-sm text-muted-foreground">Revision {latest.revision} was saved while this draft was open. Compare it before overwriting.</p><div className="mt-3 flex flex-wrap gap-2"><Button onClick={onUseLatest} size="compact" variant="secondary">Use latest</Button><Button onClick={onKeepDraft} size="compact">Keep my draft</Button></div></div>;
}

export function LiveCursorLayer({ cursors, contentLength }: { cursors: Cursor[]; contentLength: number }) {
  return <div aria-hidden className="pointer-events-none absolute inset-y-8 right-2 w-1">{cursors.map((cursor) => <span className="absolute right-0 h-4 w-0.5 bg-accent" key={cursor.user.id} style={{ top: `${Math.min(92, (cursor.position / Math.max(1, contentLength)) * 92)}%` }}><span className="absolute right-1 rounded bg-accent px-1.5 py-0.5 text-[10px] whitespace-nowrap text-accent-foreground">{cursor.user.name}</span></span>)}</div>;
}
