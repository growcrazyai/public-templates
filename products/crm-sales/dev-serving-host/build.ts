import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const COMPONENT_TYPE_NAME = "execution-environment-serving-host";
const DIST_DIR_NAME = "dist";
const BUNDLE_FILE_NAME = "dist.tgz";
const PACKAGE_MANIFEST_FILE_NAME = "package.json";

const SHARED_ROOT_DEPENDENCIES = ["@sdlcworks/components", "@pulumi/pulumi", "zod"];

const packageRoot = import.meta.dir;
const distDir = path.join(packageRoot, DIST_DIR_NAME);

fs.rmSync(distDir, { recursive: true, force: true });

const built = await Bun.build({
  entrypoints: [path.join(packageRoot, "src/index.ts")],
  outdir: distDir,
  target: "node",
  format: "esm",
  external: SHARED_ROOT_DEPENDENCIES,
  naming: `${COMPONENT_TYPE_NAME}.[ext]`,
});

if (!built.success) {
  for (const log of built.logs) console.error(log);
  process.exit(1);
}

const archived = spawnSync(
  "tar",
  ["-czf", BUNDLE_FILE_NAME, PACKAGE_MANIFEST_FILE_NAME, DIST_DIR_NAME],
  { cwd: packageRoot, encoding: "utf8" },
);

if (archived.status !== 0) {
  console.error(archived.stderr);
  process.exit(1);
}
