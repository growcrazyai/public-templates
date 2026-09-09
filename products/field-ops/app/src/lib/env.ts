import { z } from "zod";

const publicEnvironment = z.object({
  EXPO_PUBLIC_API_BASE_URL: z
    .string()
    .url()
    .superRefine((value, context) => {
      const url = new URL(value);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        context.addIssue({ code: "custom", message: "Use an HTTP(S) API URL." });
      }
      if (url.username || url.password) {
        context.addIssue({
          code: "custom",
          message: "Public API URLs cannot contain credentials.",
        });
      }
    })
    .transform((value) => value.replace(/\/+$/, "")),
});

export function apiBaseUrl(hasDocument: boolean, browserOrigin: string | undefined, configured: string | undefined): string {
  return publicEnvironment.shape.EXPO_PUBLIC_API_BASE_URL.parse(
    hasDocument && browserOrigin ? browserOrigin : configured ?? "http://127.0.0.1:4000",
  );
}

const browser = globalThis as typeof globalThis & { document?: unknown; window?: { location?: { origin?: string } } };
export const env = publicEnvironment.parse({
  EXPO_PUBLIC_API_BASE_URL: apiBaseUrl(browser.document !== undefined, browser.window?.location?.origin, process.env.EXPO_PUBLIC_API_BASE_URL),
});
