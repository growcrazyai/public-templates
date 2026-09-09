import { readFile } from "node:fs/promises";

import { expect, test } from "vitest";

const baseUrl = process.env.SEAM_API_URL;
if (!baseUrl) throw new Error("SEAM_API_URL must point to the API started by gate-seams");

test("the live contract is canonically identical to the provider contract", async () => {
  const response = await fetch(new URL("/openapi.json", baseUrl));
  expect(response.status).toBe(200);
  const live = canonicalize(await response.json());
  const committed = canonicalize(JSON.parse(await readFile(new URL("../../api/contracts/openapi.json", import.meta.url), "utf8")));
  expect(JSON.stringify(live)).toBe(JSON.stringify(committed));
});

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => [key, canonicalize(item)]));
  }
  return value;
}
