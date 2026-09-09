import type { RequestHandler } from "express";

import { AppError } from "../errors/app-error.js";

const unsafeMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export const originGuard: RequestHandler = (request, _response, next) => {
  if (!unsafeMethods.has(request.method)) return next();
  if (request.method !== "DELETE" && !request.is("application/json")) {
    return next(new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Send the request as application/json."));
  }
  const site = request.header("sec-fetch-site");
  if (site && !["same-origin", "same-site", "none"].includes(site)) {
    return next(new AppError(403, "ORIGIN_REJECTED", "This request must come from the application origin."));
  }
  next();
};
