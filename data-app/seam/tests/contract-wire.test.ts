import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const base = process.env.API_URL;
if (!base) throw new Error("API_URL is required");

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => [key, canonical(item)]));
  return value;
}

test("live OpenAPI is byte-equivalent after canonicalization", async () => {
  const liveResponse = await fetch(`${base}/openapi.json`);
  assert.equal(liveResponse.status, 200);
  const live = canonical(await liveResponse.json());
  const committed = canonical(JSON.parse(await readFile(new URL("../../api/contracts/openapi.json", import.meta.url), "utf8")));
  assert.equal(JSON.stringify(live), JSON.stringify(committed));
});
