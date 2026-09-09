import { z } from "zod";

const envSchema = z
  .object({
    PORT: z.coerce.number().int().min(1).max(65_535).default(4000),
    MONGO_URL: z.string().url().default("mongodb://127.0.0.1:27017/notes"),
    LOG_LEVEL: z
      .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
      .default("info"),
  })
  .passthrough();

export const env = envSchema.parse(process.env);
