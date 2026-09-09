import { Router, type Request } from "express";

import { validate } from "../middleware/validate.js";
import { channelTokenSchema, liveIdParamsSchema, liveNoteParamsSchema, revokeParamsSchema } from "./schema.js";
import type { LiveService } from "./service.js";

function demoUser(service: LiveService, request: Request): string {
  return service.authenticate(request.header("authorization"));
}

export function createLiveRoutes(service: LiveService): Router {
  const router = Router();
  router.get("/projects", async (request, response, next) => {
    try { response.json({ data: await service.listProjects(demoUser(service, request)) }); } catch (error) { next(error); }
  });
  router.get("/projects/:projectId/notes", validate({ params: liveIdParamsSchema }), async (request, response, next) => {
    try { response.json({ data: await service.listNotes(demoUser(service, request), String(request.params.projectId)) }); } catch (error) { next(error); }
  });
  router.get("/notes/:noteId", validate({ params: liveNoteParamsSchema }), async (request, response, next) => {
    try { response.json({ data: await service.getNote(demoUser(service, request), String(request.params.noteId)) }); } catch (error) { next(error); }
  });
  router.post("/channel-token", validate({ body: channelTokenSchema }), async (request, response, next) => {
    try { response.status(201).json({ data: await service.issueToken(demoUser(service, request), request.body.projectId, request.body.noteId) }); } catch (error) { next(error); }
  });
  router.post("/projects/:projectId/members/:userId/revoke", validate({ params: revokeParamsSchema }), async (request, response, next) => {
    try { response.json({ data: await service.revoke(demoUser(service, request), String(request.params.projectId), String(request.params.userId)) }); } catch (error) { next(error); }
  });
  return router;
}
