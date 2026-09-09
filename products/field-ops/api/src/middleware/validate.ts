import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodType } from "zod";

type RequestSchemas = {
  params?: ZodType;
  query?: ZodType;
  body?: ZodType;
};

export function validate(schemas: RequestSchemas): RequestHandler {
  return (request: Request, _response: Response, next: NextFunction) => {
    try {
      if (schemas.params)
        request.params = schemas.params.parse(
          request.params,
        ) as Request["params"];
      if (schemas.query) {
        Object.defineProperty(request, "query", {
          value: schemas.query.parse(request.query),
          configurable: true,
          enumerable: true,
          writable: true,
        });
      }
      if (schemas.body) request.body = schemas.body.parse(request.body);
      next();
    } catch (error) {
      next(error);
    }
  };
}
