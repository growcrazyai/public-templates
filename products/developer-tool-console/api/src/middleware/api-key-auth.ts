import type { RequestHandler } from "express";
import { AppError } from "../errors/app-error.js";
import type { KeyRepository } from "../keys/repository.js";
import type { ApiScope } from "../keys/schema.js";

export function requireApiKey(
  repository: KeyRepository,
  scope: ApiScope,
  endpoint: string,
): RequestHandler {
  return async (request, response, next) => {
    try {
      const match = /^Bearer (.+)$/.exec(request.header("authorization") ?? "");
      if (!match?.[1])
        throw new AppError(
          401,
          "INVALID_API_KEY",
          "The API key is missing, invalid, or revoked.",
        );
      response.locals.apiKey = await repository.verifyAndRecord(
        match[1],
        scope,
        endpoint,
        request.method as "GET" | "POST",
      );
      next();
    } catch (error) {
      next(error);
    }
  };
}
