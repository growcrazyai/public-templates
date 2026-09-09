import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

import { openApiDocument } from "./registry.js";

export const serializeOpenApi = () =>
  `${JSON.stringify(openApiDocument, null, 2)}\n`;

async function main() {
  const argument = process.argv[2];
  if (argument === "--check") {
    const directory = await mkdtemp(join(tmpdir(), "web-app-openapi-"));
    const generated = join(directory, "openapi.json");
    try {
      await writeFile(generated, serializeOpenApi());
      const committed = resolve("contracts/openapi.json");
      await readFile(committed);
      const result = spawnSync("cmp", [generated, committed], {
        stdio: "inherit",
      });
      if (result.status !== 0) process.exitCode = 1;
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
    return;
  }
  await writeFile(
    resolve(argument ?? "contracts/openapi.json"),
    serializeOpenApi(),
  );
}

if (process.argv[1]?.endsWith("generate.ts")) {
  await main();
}
