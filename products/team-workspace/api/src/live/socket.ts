import type { Server } from "node:http";

import { WebSocket, WebSocketServer } from "ws";

import type { ChannelClaims, LiveService } from "./service.js";

type Peer = { socket: WebSocket; claims: ChannelClaims; lastSeen: number };

export function attachLiveWebSocket(server: Server, service: LiveService) {
  const socketServer = new WebSocketServer({ noServer: true });
  const rooms = new Map<string, Set<Peer>>();

  server.on("upgrade", async (request, socket, head) => {
    const url = new URL(request.url ?? "/", "http://localhost");
    if (url.pathname !== "/live") { socket.destroy(); return; }
    const claims = await service.consumeToken(url.searchParams.get("token") ?? "");
    if (!claims) { socket.destroy(); return; }
    socketServer.handleUpgrade(request, socket, head, (webSocket) => {
      const resumedFrom = Number(url.searchParams.get("resume") ?? 0);
      void join(webSocket, claims, Number.isFinite(resumedFrom) ? resumedFrom : 0);
    });
  });

  async function join(socket: WebSocket, claims: ChannelClaims, resumedFrom: number) {
    const room = rooms.get(claims.noteId) ?? new Set<Peer>();
    rooms.set(claims.noteId, room);
    const peer = { socket, claims, lastSeen: Date.now() };
    room.add(peer);
    const note = await service.currentNote(claims);
    send(socket, { type: "snapshot", note, permission: claims.permission, resumedFrom });
    broadcastPresence(room);

    socket.on("message", async (raw) => {
      peer.lastSeen = Date.now();
      let message: { type?: string; active?: boolean; content?: string; revision?: number; position?: number };
      try { message = JSON.parse(raw.toString()); } catch { return; }
      if (message.type === "typing") {
        broadcast(room, { type: "typing", user: claims.user, active: Boolean(message.active) }, socket);
      }
      if (message.type === "cursor" && typeof message.position === "number") {
        broadcast(room, { type: "cursor", user: claims.user, position: Math.max(0, Math.floor(message.position)) }, socket);
      }
      if (message.type === "edit" && typeof message.content === "string" && typeof message.revision === "number") {
        try {
          const result = await service.edit(claims, message.content, message.revision);
          if (result.kind === "conflict") send(socket, { type: "conflict", note: result.note, attemptedRevision: message.revision });
          else broadcast(room, { type: "note.updated", note: result.note, sequence: result.note.revision });
        } catch (error) {
          send(socket, { type: "error", code: error instanceof Error ? error.message : "LIVE_ERROR" });
        }
      }
    });
    socket.on("pong", () => { peer.lastSeen = Date.now(); });
    socket.on("close", () => { room.delete(peer); broadcastPresence(room); if (room.size === 0) rooms.delete(claims.noteId); });
  }

  service.onRevoke((projectId, userId) => {
    for (const room of rooms.values()) {
      for (const peer of room) {
        if (peer.claims.projectId === projectId && peer.claims.user.id === userId) {
          send(peer.socket, { type: "access.revoked", userId });
          peer.socket.close(4003, "Access revoked");
        }
      }
    }
  });

  const timer = setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      for (const peer of room) {
        if (now - peer.lastSeen > service.staleAfterMs) peer.socket.close(4001, "Participant stale");
        else peer.socket.ping();
      }
    }
  }, Math.min(service.staleAfterMs, 5_000));
  timer.unref();

  return socketServer;
}

function send(socket: WebSocket, value: unknown) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value));
}

function broadcast(room: Set<Peer>, value: unknown, except?: WebSocket) {
  for (const peer of room) if (peer.socket !== except) send(peer.socket, value);
}

function broadcastPresence(room: Set<Peer>) {
  broadcast(room, { type: "presence", participants: [...room].map((peer) => ({ ...peer.claims.user, permission: peer.claims.permission })) });
}
