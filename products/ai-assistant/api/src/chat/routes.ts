import { Router, type Response } from "express";

import { validate } from "../middleware/validate.js";
import { conversationParamsSchema, createConversationSchema, regenerateSchema, sendMessageSchema } from "./schema.js";
import type { ChatService, ChatStreamEvent } from "./service.js";

function beginStream(response: Response) {
  response.status(200);
  response.set({
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
  response.flushHeaders();
  return (event: ChatStreamEvent) => {
    response.write(`event: ${event.event}\ndata: ${JSON.stringify(event.data)}\n\n`);
  };
}

export function createChatRoutes(service: ChatService): Router {
  const router = Router();
  router.get("/prompts", (_request, response) => response.json({ data: service.prompts() }));
  router.get("/conversations", async (_request, response, next) => {
    try { response.json({ data: await service.list() }); } catch (error) { next(error); }
  });
  router.post("/conversations", validate({ body: createConversationSchema }), async (_request, response, next) => {
    try { response.status(201).json({ data: await service.create() }); } catch (error) { next(error); }
  });
  router.get("/conversations/:id", validate({ params: conversationParamsSchema }), async (request, response, next) => {
    try { response.json({ data: await service.get(String(request.params.id)) }); } catch (error) { next(error); }
  });
  router.post("/conversations/:id/messages", validate({ params: conversationParamsSchema, body: sendMessageSchema }), async (request, response, next) => {
    const emit = beginStream(response);
    try {
      await service.send(String(request.params.id), request.body, emit);
      response.end();
    } catch (error) {
      if (response.headersSent) response.destroy(error as Error);
      else next(error);
    }
  });
  router.post("/conversations/:id/regenerate", validate({ params: conversationParamsSchema, body: regenerateSchema }), async (request, response, next) => {
    const emit = beginStream(response);
    try {
      await service.regenerate(String(request.params.id), request.body, emit);
      response.end();
    } catch (error) {
      if (response.headersSent) response.destroy(error as Error);
      else next(error);
    }
  });
  router.post("/conversations/:id/stop", validate({ params: conversationParamsSchema }), async (request, response, next) => {
    try { response.json({ data: await service.stop(String(request.params.id)) }); } catch (error) { next(error); }
  });
  return router;
}
