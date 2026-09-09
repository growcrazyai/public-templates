import { Router } from "express";
import multer from "multer";

import { AppError } from "../errors/app-error.js";
import { captureFieldsSchema } from "./schema.js";
import type { CaptureService } from "./service.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5_000_000, files: 1 },
});

export function createCaptureRoutes(service: CaptureService): Router {
  const router = Router();
  router.post("/", (request, response, next) => {
    upload.single("photo")(request, response, async (uploadError) => {
      try {
        if (uploadError)
          throw new AppError(
            400,
            "PHOTO_INVALID",
            "Use one JPEG or PNG photo up to 5 MB.",
            { photo: ["Use one JPEG or PNG photo up to 5 MB."] },
          );
        if (
          !request.file ||
          !hasExpectedSignature(request.file.mimetype, request.file.buffer)
        )
          throw new AppError(
            400,
            "PHOTO_INVALID",
            "Use one JPEG or PNG photo up to 5 MB.",
            { photo: ["Use one JPEG or PNG photo up to 5 MB."] },
          );
        const fields = captureFieldsSchema.parse(request.body);
        const data = await service.create(fields, {
          fileName: request.file.originalname,
          mimeType: request.file.mimetype as "image/jpeg" | "image/png",
          size: request.file.size,
          data: request.file.buffer,
        });
        response.status(201).json({ data });
      } catch (error) {
        next(error);
      }
    });
  });
  return router;
}

function hasExpectedSignature(mimeType: string, bytes: Buffer) {
  if (mimeType === "image/jpeg")
    return (
      bytes.length >= 4 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  if (mimeType === "image/png")
    return (
      bytes.length >= 8 &&
      bytes
        .subarray(0, 8)
        .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    );
  return false;
}
