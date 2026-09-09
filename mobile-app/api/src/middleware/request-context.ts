import { randomUUID } from "node:crypto";

import type { RequestHandler } from "express";

export const requestContext: RequestHandler = (request, response, next) => {
  const inbound = request.header("x-request-id")?.trim();
  const requestId = inbound && inbound.length <= 128 ? inbound : randomUUID();
  response.locals.requestId = requestId;
  response.setHeader("x-request-id", requestId);
  next();
};
