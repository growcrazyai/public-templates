import { Router } from "express";

import { validate } from "../middleware/validate.js";
import {
  createNoteSchema,
  listNotesQuerySchema,
  noteParamsSchema,
  updateNoteSchema,
} from "./schema.js";
import type { NoteService } from "./service.js";

export function createNoteRoutes(service: NoteService): Router {
  const router = Router();

  router.get(
    "/",
    validate({ query: listNotesQuerySchema }),
    async (request, response, next) => {
      try {
        response.json(await service.list(request.query as never));
      } catch (error) {
        next(error);
      }
    },
  );

  router.post(
    "/",
    validate({ body: createNoteSchema }),
    async (request, response, next) => {
      try {
        response.status(201).json({ data: await service.create(request.body) });
      } catch (error) {
        next(error);
      }
    },
  );

  router.get(
    "/:id",
    validate({ params: noteParamsSchema }),
    async (request, response, next) => {
      try {
        response.json({ data: await service.get(String(request.params.id)) });
      } catch (error) {
        next(error);
      }
    },
  );

  router.patch(
    "/:id",
    validate({ params: noteParamsSchema, body: updateNoteSchema }),
    async (request, response, next) => {
      try {
        response.json({
          data: await service.update(String(request.params.id), request.body),
        });
      } catch (error) {
        next(error);
      }
    },
  );

  router.delete(
    "/:id",
    validate({ params: noteParamsSchema }),
    async (request, response, next) => {
      try {
        await service.delete(String(request.params.id));
        response.status(204).end();
      } catch (error) {
        next(error);
      }
    },
  );

  return router;
}
