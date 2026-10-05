import { afterEach, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import { artifactDigest, type ExecutionOptions } from "./runtime-evidence";
import { markStartupReady, prepareStartup, startCapturedProcess, type StartupInvocation } from "./startup-evidence";
import { boundedRestartScript } from "./index";

const roots: string[] = [];
const groups: number[] = [];
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const identity = { component: "web", release_identity: "release-observation", environment_identity: "sandbox-1", launch_identity: "launch-observation" };
const env = { PATH: process.env.PATH! };
function fixture() {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "runtime-evidence-")));
  roots.push(root);
  const workspace = path.join(root, "source");
  const custody = path.join(root, "custody");
  fs.mkdirSync(workspace); fs.mkdirSync(custody); fs.mkdirSync(path.join(workspace, "web"));
  const artifact = path.join(root, "artifact.tgz"); fs.writeFileSync(artifact, "consumed artifact bytes");
  const digest = artifactDigest(artifact);
  const options: ExecutionOptions = { artifactDigest: digest, base: path.join(root, "logs") };
  const scope = createHash("sha256").update(workspace).digest("hex");
  const key = path.join(options.base!, "v1", scope, "runtime", "n-web", "_");
  return { root, workspace, custody, artifact, digest, options, scope, key };
}
async function until(predicate: () => boolean, timeout = 4000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { if (predicate()) return; } catch {} await Bun.sleep(20); }
  throw new Error("runtime-fixture-timeout");
}
function record(f: ReturnType<typeof fixture>, invocation: StartupInvocation) {
  return JSON.parse(fs.readFileSync(path.join(f.key, invocation.occurrence, "record.json"), "utf8"));
}
function text(f: ReturnType<typeof fixture>, invocation: StartupInvocation) {
  const value = record(f, invocation);
  return value.segments.map((segment: { file: string; start: number; end: number }) => fs.readFileSync(path.join(f.key, invocation.occurrence, segment.file)).subarray(0, segment.end - segment.start).toString("utf8")).join("");
}
async function launch(f: ReturnType<typeof fixture>, script: string, options = f.options) {
  const invocation = prepareStartup(f.custody, identity, f.workspace, options);
  const pid = await startCapturedProcess(invocation, f.root, script, env);
  groups.push(pid);
  return { invocation, pid };
}
afterEach(async () => {
  for (const pid of groups) { try { process.kill(-pid, "SIGKILL"); } catch {} }
  await Bun.sleep(30);
  for (const root of roots) fs.rmSync(root, { recursive: true, force: true });
  roots.length = 0; groups.length = 0;
});

test("runtime captures both streams after provider exit with consumed artifact and workspace identity", async () => {
  const f = fixture();
  const marker = path.join(f.root, "invocation.json");
  const script = `sleep 0.2; printf late-out; printf late-err >&2; exit 9`;
  const workerSource = `import {prepareStartup,startCapturedProcess} from ${JSON.stringify(path.join(import.meta.dir, "startup-evidence.ts"))}; const i=prepareStartup(${JSON.stringify(f.custody)},${JSON.stringify(identity)},${JSON.stringify(f.workspace)},${JSON.stringify(f.options)});const pid=await startCapturedProcess(i,${JSON.stringify(f.root)},${JSON.stringify(script)},${JSON.stringify(env)});require("fs").writeFileSync(${JSON.stringify(marker)},JSON.stringify({i,pid}));`;
  const worker = spawn(process.execPath, ["--preload", path.join(import.meta.dir, "__test-preload-pulumi.ts"), "-e", workerSource], { stdio: "ignore" });
  expect(await new Promise<number | null>(resolve => worker.once("close", resolve))).toBe(0);
  const { i, pid } = JSON.parse(fs.readFileSync(marker, "utf8")); groups.push(pid);
  await until(() => record(f, i).finished_at !== null);
  const value = record(f, i);
  expect(value).toMatchObject({ protocol: 1, scope: f.scope, component: "web", kind: "runtime", label: null, artifact_digest: f.digest, release_identity: identity.release_identity, launch_identity: identity.launch_identity, source_identity: null, state: "failed", exit_code: 9, capture: "available", serving: false });
  expect(text(f, i)).toContain("late-out"); expect(text(f, i)).toContain("late-err");
  expect(value.segments[0].file).toBe(`n-web.${f.digest.slice(7)}.${i.occurrence}.0.log`);
  expect(value.end).toBe(Buffer.byteLength("late-outlate-err"));
  expect(JSON.parse(fs.readFileSync(path.join(f.options.base!, "v1", f.scope, "scope.json"), "utf8")).workspace_root).toBe(f.workspace);
  expect(value.process_identity).toEqual(process.platform === "linux" ? expect.stringMatching(/^linux:[a-f0-9-]+:\d+:\d+$/) : null);
});

test("silent nonzero exit stays failed with an available empty stream", async () => {
  const f = fixture(); const { invocation } = await launch(f, "exit 7");
  await until(() => record(f, invocation).finished_at !== null);
  expect(record(f, invocation)).toMatchObject({ state: "failed", exit_code: 7, end: 0, retained_start: 0, segments: [], capture: "available" });
});

test("bounded restart wrapper records attempts, observed exits and exhaustion", async () => {
  const f = fixture(); const { invocation } = await launch(f, boundedRestartScript("printf attempt-output; (exit 6)", 3, 0));
  await until(() => record(f, invocation).finished_at !== null);
  const value = record(f, invocation);
  expect(value).toMatchObject({ state: "failed", exit_code: 6, restart_count: 2, reason: "restart-exhausted", serving: false });
  expect(text(f, invocation)).toContain("[sdlc runtime attempt 0]");
  expect(text(f, invocation)).toContain("[sdlc runtime attempt 2 exited 6]");
  expect(text(f, invocation).match(/attempt-output/g)?.length).toBe(3);
});

test("segments stay bounded and retain absolute offsets after pruning", async () => {
  const f = fixture();
  const command = `${quote(process.execPath)} -e ${quote('process.stdout.write("x".repeat(70000)+"TAIL")')}`;
  const { invocation } = await launch(f, command, { ...f.options, maxBytes: 1024 });
  await until(() => record(f, invocation).finished_at !== null);
  const value = record(f, invocation);
  expect(value.end).toBe(70004); expect(value.retained_start).toBe(69632);
  expect(value.segments).toHaveLength(1);
  expect(value.segments[0].start).toBe(69632);
  expect(text(f, invocation)).toEndWith("TAIL");
  const directory = path.join(f.key, invocation.occurrence);
  expect(fs.readdirSync(directory).filter(name => name.endsWith(".log")).reduce((n, file) => n + fs.statSync(path.join(directory, file)).size, 0)).toBeLessThanOrEqual(1024);
});

test("replacement preserves predecessor output and completed retention gardens abandoned records", async () => {
  const f = fixture();
  const first = await launch(f, "printf first");
  await until(() => record(f, first.invocation).finished_at !== null);
  const abandonedFile = path.join(f.key, first.invocation.occurrence, "record.json");
  const abandoned = record(f, first.invocation);
  fs.writeFileSync(abandonedFile, JSON.stringify({ ...abandoned, state: "running", finished_at: null, pid: process.pid, process_identity: "linux:stale:0:0" }));
  const second = await launch(f, "printf second");
  await until(() => record(f, second.invocation).finished_at !== null);
  expect(text(f, first.invocation)).toBe("first");
  expect(JSON.parse(fs.readFileSync(path.join(f.key, "current.json"), "utf8")).execution).toBe(second.invocation.occurrence);
  const third = await launch(f, "printf third", { ...f.options, retain: 1 });
  await until(() => record(f, third.invocation).finished_at !== null);
  await until(() => !fs.existsSync(abandonedFile));
  expect(fs.readdirSync(f.key).filter(name => fs.statSync(path.join(f.key, name)).isDirectory())).toEqual([third.invocation.occurrence]);
});

test("readiness cannot revive stopped execution and process-group retirement publishes stop", async () => {
  const f = fixture(); const { invocation, pid } = await launch(f, "printf started; sleep 30");
  await until(() => record(f, invocation).state === "running");
  markStartupReady(invocation);
  await until(() => record(f, invocation).serving === true);
  const before = record(f, invocation).end;
  process.kill(-pid, "SIGTERM");
  await until(() => record(f, invocation).finished_at !== null);
  markStartupReady(invocation); await Bun.sleep(50);
  expect(record(f, invocation)).toMatchObject({ state: "stopped", serving: false, signal: "SIGTERM", end: before });
});

test("storage loss does not stop draining or terminate the application", async () => {
  const f = fixture(); const marker = path.join(f.root, "completed");
  const script = `printf first; sleep 0.2; ${quote(process.execPath)} -e ${quote('process.stdout.write("o".repeat(1000000));process.stderr.write("e".repeat(1000000))')}; printf done > ${quote(marker)}`;
  const { invocation } = await launch(f, script);
  await until(() => record(f, invocation).end > 0);
  const segment = record(f, invocation).segments[0].file;
  const segmentPath = path.join(f.key, invocation.occurrence, segment);
  fs.unlinkSync(segmentPath); fs.mkdirSync(segmentPath);
  await until(() => fs.existsSync(marker));
  await until(() => record(f, invocation).finished_at !== null);
  expect(record(f, invocation)).toMatchObject({ state: "stopped", exit_code: 0, capture: "unavailable" });
});

test("unavailable and in-source capture preserve execution without writing source files", async () => {
  const f = fixture(); const marker = path.join(f.root, "completed");
  const blocked = path.join(f.root, "not-a-directory"); fs.writeFileSync(blocked, "existing");
  const first = await launch(f, `printf done > ${quote(marker)}`, { ...f.options, base: blocked });
  await until(() => fs.existsSync(marker));
  expect(JSON.parse(fs.readFileSync(path.join(first.invocation.directory, "capture.json"), "utf8")).capture).toBe("unavailable");
  fs.unlinkSync(marker);
  await launch(f, `printf done > ${quote(marker)}`, { ...f.options, base: path.join(f.workspace, "logs") });
  await until(() => fs.existsSync(marker));
  expect(fs.existsSync(path.join(f.workspace, "logs"))).toBe(false);
});


test("older completion cannot prune the newer current execution", async () => {
  const f = fixture();
  const marker = path.join(f.root, "older-finished");
  const older = await launch(f, `sleep 0.4; printf old; printf done > ${quote(marker)}`, { ...f.options, retain: 1 });
  const otherCustody = path.join(f.root, "other-custody"); fs.mkdirSync(otherCustody);
  const newer = await launch({ ...f, custody: otherCustody }, "printf new", { ...f.options, retain: 1 });
  await until(() => record(f, newer.invocation).finished_at !== null);
  await until(() => fs.existsSync(marker));
  await Bun.sleep(100);
  expect(text(f, newer.invocation)).toBe("new");
  expect(JSON.parse(fs.readFileSync(path.join(f.key, "current.json"), "utf8")).execution).toBe(newer.invocation.occurrence);
  expect(fs.existsSync(path.join(f.key, older.invocation.occurrence))).toBe(false);
});


test("readiness belongs to one restart attempt and renewed observation preserves output offsets", async () => {
  const f = fixture();
  const flag = path.join(f.root, "first-attempt");
  const command = `if [ -f ${quote(flag)} ]; then sleep 0.5; else touch ${quote(flag)}; sleep 0.3; fi`;
  const { invocation } = await launch(f, boundedRestartScript(command, 2, 0));
  await until(() => record(f, invocation).state === "running");
  markStartupReady(invocation);
  await until(() => record(f, invocation).serving === true);
  await until(() => record(f, invocation).restart_count === 1);
  expect(record(f, invocation).serving).toBe(false);
  const before = record(f, invocation).end;
  markStartupReady({ directory: invocation.directory });
  await until(() => record(f, invocation).serving === true);
  expect(record(f, invocation).end).toBe(before);
  await until(() => record(f, invocation).finished_at !== null);
  expect(record(f, invocation).serving).toBe(false);
});


test("outer collector spawn refusal retains an attributed failed execution", async () => {
  const f = fixture();
  const invocation = prepareStartup(f.custody, identity, f.workspace, f.options);
  await expect(startCapturedProcess(invocation, path.join(f.root, "absent-release"), "printf never", env)).rejects.toThrow();
  const value = record(f, invocation);
  expect(value).toMatchObject({ state: "failed", pid: null, process_identity: null, reason: "ENOENT", end: 0, segments: [], capture: "available", artifact_digest: f.digest, serving: false });
  expect(value.finished_at).not.toBeNull();
  expect(JSON.parse(fs.readFileSync(path.join(f.key, "current.json"), "utf8")).execution).toBe(invocation.occurrence);
});
