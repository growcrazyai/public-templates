import { z } from "zod";

const serverEnvironment = z.object({
  API_URL: z.string().url().default("http://127.0.0.1:4000"),
});

let cached: z.infer<typeof serverEnvironment> | undefined;

export function getWebEnv() {
  cached ??= serverEnvironment.parse({ API_URL: process.env.API_URL });
  return cached;
}
