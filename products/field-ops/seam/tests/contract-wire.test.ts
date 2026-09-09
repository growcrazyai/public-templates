import { readFile } from "node:fs/promises";

import { expect, test } from "vitest";

const baseUrl = requiredApiUrl();

test("the app copy and live provider are canonically identical", async () => {
  const response = await fetch(new URL("/openapi.json", baseUrl), {
    signal: AbortSignal.timeout(5_000),
  });
  expect(response.status).toBe(200);
  const live = canonicalize(await response.json());
  const appCopy = canonicalize(
    JSON.parse(
      await readFile(
        new URL("../../app/contracts/api.openapi.json", import.meta.url),
        "utf8",
      ),
    ),
  );
  expect(JSON.stringify(live)).toBe(JSON.stringify(appCopy));
});

function requiredApiUrl() {
  const value = process.env.SEAM_API_URL;
  if (!value)
    throw new Error("SEAM_API_URL must point to the API started by gate-seams");
  return value;
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([key, item]) => [key, canonicalize(item)]),
    );
  }
  return value;
}
