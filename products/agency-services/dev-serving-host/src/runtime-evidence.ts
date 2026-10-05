import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

export type ExecutionOptions = { artifactDigest: string; base?: string; maxBytes?: number; retain?: number };
export type RuntimeCapture = ExecutionOptions & { workspaceRoot: string; scope: string; component: string; execution: string; releaseIdentity: string; launchIdentity: string };

export function runtimeCapture(workspaceRoot: string, component: string, execution: string, releaseIdentity: string, launchIdentity: string, options: ExecutionOptions): RuntimeCapture {
  const root = fs.realpathSync(workspaceRoot);
  return { ...options, workspaceRoot: root, scope: createHash("sha256").update(root).digest("hex"), component, execution, releaseIdentity, launchIdentity };
}

export function artifactDigest(file: string): string {
  const hash = createHash("sha256");
  const fd = fs.openSync(file, "r");
  try {
    const bytes = Buffer.alloc(65536);
    let count: number;
    while ((count = fs.readSync(fd, bytes, 0, bytes.length, null)) > 0) hash.update(bytes.subarray(0, count));
    return `sha256:${hash.digest("hex")}`;
  } finally { fs.closeSync(fd); }
}

export function retainLaunchRefusal(capture: RuntimeCapture | undefined, reason: string): void {
  if (!capture || capture.base === "") return;
  const atomic = (file: string, value: unknown) => {
    const pending = file + "." + capture.execution + ".pending";
    try {
      fs.writeFileSync(pending, JSON.stringify(value), { mode: 0o600 });
      fs.renameSync(pending, file);
    } finally { try { fs.unlinkSync(pending); } catch {} }
  };
  try {
    const maxBytes = capture.maxBytes ?? 1048576;
    const retain = capture.retain ?? 4;
    if (!Number.isInteger(maxBytes) || maxBytes < 1024 || maxBytes > 16777216 || !Number.isInteger(retain) || retain < 1 || retain > 32 || !/^sha256:[a-f0-9]{64}$/.test(capture.artifactDigest)) throw new Error("capture-policy-invalid");
    let ancestor = path.resolve(capture.base ?? "/tmp/sdlc-execution-logs");
    const missing: string[] = [];
    while (!fs.existsSync(ancestor)) { missing.unshift(path.basename(ancestor)); ancestor = path.dirname(ancestor); }
    const base = path.join(fs.realpathSync(ancestor), ...missing);
    if (base === capture.workspaceRoot || base.startsWith(capture.workspaceRoot + path.sep)) throw new Error("capture-in-source");
    const componentToken = "n-" + [...Buffer.from(capture.component)].map(byte => /[a-zA-Z0-9_-]/.test(String.fromCharCode(byte)) ? String.fromCharCode(byte) : "%" + byte.toString(16).toUpperCase().padStart(2, "0")).join("");
    let directory = base;
    for (const part of ["", "v1", capture.scope, "runtime", componentToken, "_"]) {
      directory = path.join(directory, part);
      fs.mkdirSync(directory, { recursive: true, mode: 0o700 });
      if (fs.realpathSync(directory) !== directory || !fs.lstatSync(directory).isDirectory()) throw new Error("capture-directory-invalid");
    }
    atomic(path.join(base, "v1", capture.scope, "scope.json"), { protocol: 1, scope: capture.scope, workspace_root: capture.workspaceRoot });
    const executionDirectory = path.join(directory, capture.execution);
    fs.mkdirSync(executionDirectory, { mode: 0o700 });
    const now = new Date().toISOString();
    atomic(path.join(executionDirectory, "record.json"), { protocol: 1, scope: capture.scope, kind: "runtime", component: capture.component, label: null, execution: capture.execution, artifact_digest: capture.artifactDigest, release_identity: capture.releaseIdentity, launch_identity: capture.launchIdentity, source_identity: null, started_at: now, updated_at: now, finished_at: now, state: "failed", phase: "stopped", serving: false, pid: null, process_identity: null, exit_code: null, signal: null, reason: reason.slice(0, 4096), restart_count: 0, capture: "available", capture_reason: null, retained_start: 0, end: 0, segments: [] });
    atomic(path.join(directory, "current.json"), { protocol: 1, execution: capture.execution });
    const candidates: { execution: string; started: string }[] = [];
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isDirectory() || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(entry.name)) continue;
      try {
        const file = path.join(directory, entry.name, "record.json");
        const stat = fs.lstatSync(file);
        if (!stat.isFile() || stat.size > 131072) continue;
        const value = JSON.parse(fs.readFileSync(file, "utf8"));
        if (value.protocol !== 1 || value.execution !== entry.name || value.scope !== capture.scope || value.kind !== "runtime" || value.component !== capture.component || value.label !== null) continue;
        let owner: string | null = null;
        try {
          const proc = fs.readFileSync(`/proc/${value.pid}/stat`, "utf8");
          const fields = proc.slice(proc.lastIndexOf(")") + 2).trim().split(/\s+/);
          if (fields[0] !== "Z" && fields[0] !== "X") owner = `linux:${fs.readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim()}:${fs.statSync(`/proc/${value.pid}/ns/pid`, { bigint: true }).ino}:${fields[19]}`;
        } catch {}
        if (["starting", "running"].includes(value.state) && owner && value.process_identity === owner) continue;
        candidates.push({ execution: entry.name, started: value.started_at });
      } catch {}
    }
    candidates.sort((a, b) => Number(b.execution === capture.execution) - Number(a.execution === capture.execution) || String(b.started).localeCompare(String(a.started)) || b.execution.localeCompare(a.execution));
    for (const candidate of candidates.slice(retain)) fs.rmSync(path.join(directory, candidate.execution), { recursive: true, force: true });
  } catch { console.error("execution-capture-unavailable: launch-refusal-retention-failed"); }
}

export const RUNTIME_COLLECTOR = String.raw`
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const [script, directory, limitText, captureText] = process.argv.slice(1);
const limit = Number(limitText);
const capture = JSON.parse(captureText);
const now = () => new Date().toISOString();
const atomic = (file, value) => {
  const temporary = file + "." + process.pid + ".pending";
  try {
    fs.writeFileSync(temporary, JSON.stringify(value), { mode: 0o600, flag: "w" });
    fs.renameSync(temporary, file);
  } finally { try { fs.unlinkSync(temporary); } catch {} }
};
const processIdentity = (pid) => {
  try {
    const stat = fs.readFileSync("/proc/" + pid + "/stat", "utf8");
    const fields = stat.slice(stat.lastIndexOf(")") + 2).trim().split(/\s+/);
    if (fields[0] === "Z" || fields[0] === "X") return null;
    const boot = fs.readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim();
    const namespace = fs.statSync("/proc/" + pid + "/ns/pid", { bigint: true }).ino.toString();
    return "linux:" + boot + ":" + namespace + ":" + fields[19];
  } catch { return null; }
};
const token = (value) => "n-" + [...Buffer.from(value)].map(byte => /[a-zA-Z0-9_-]/.test(String.fromCharCode(byte)) ? String.fromCharCode(byte) : "%" + byte.toString(16).toUpperCase().padStart(2, "0")).join("");
let record = null;
let executionDirectory = null;
let keyDirectory = null;
let maxBytes = 1048576;
let retain = 4;
let capacity = 65536;
let segmentLimit = 16;
let disabled = false;
let storageFailed = false;
const persist = () => {
  if (!record || !executionDirectory) return;
  record.updated_at = now();
  atomic(path.join(executionDirectory, "record.json"), record);
};
const unavailable = (error) => {
  storageFailed = true;
  if (record) {
    record.capture = "unavailable";
    record.capture_reason = "capture-storage-" + (typeof error.code === "string" ? error.code.slice(0, 4000) : "failed");
    try { persist(); } catch {}
  }
};
const safeDirectory = (target) => {
  fs.mkdirSync(target, { recursive: true, mode: 0o700 });
  if (fs.realpathSync(target) !== target || !fs.lstatSync(target).isDirectory()) throw new Error("capture-directory-invalid");
};
const garden = () => {
  if (!keyDirectory) return;
  const candidates = [];
  for (const entry of fs.readdirSync(keyDirectory, { withFileTypes: true })) {
    if (!entry.isDirectory() || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(entry.name) || entry.name === capture.execution && record && ["starting", "running"].includes(record.state)) continue;
    const file = path.join(keyDirectory, entry.name, "record.json");
    try {
      const stat = fs.lstatSync(file);
      if (!stat.isFile() || stat.size > 131072) continue;
      const value = JSON.parse(fs.readFileSync(file, "utf8"));
      if (value.protocol !== 1 || value.execution !== entry.name || value.scope !== capture.scope || value.kind !== "runtime" || value.component !== capture.component || value.label !== null) continue;
      if (["starting", "running"].includes(value.state) && value.process_identity && value.process_identity === processIdentity(value.pid)) continue;
      candidates.push({ directory: path.dirname(file), started: value.started_at, execution: value.execution });
    } catch {}
  }
  let current = null;
  try { current = JSON.parse(fs.readFileSync(path.join(keyDirectory, "current.json"), "utf8")).execution; } catch {}
  candidates.sort((a, b) => Number(b.execution === current) - Number(a.execution === current) || String(b.started).localeCompare(String(a.started)) || b.execution.localeCompare(a.execution));
  for (const candidate of candidates.slice(retain)) fs.rmSync(candidate.directory, { recursive: true, force: true });
};
const append = (chunk) => {
  if (!record || storageFailed || disabled) return;
  try {
    let consumed = 0;
    while (consumed < chunk.length) {
      let segment = record.segments[record.segments.length - 1];
      if (!segment || segment.end - segment.start === capacity) {
        if (record.segments.length === segmentLimit) {
          const expired = record.segments[0];
          fs.unlinkSync(path.join(executionDirectory, expired.file));
          record.segments.shift();
          record.retained_start = record.segments.length ? record.segments[0].start : record.end;
        }
        const file = token(capture.component) + "." + capture.artifactDigest.slice(7) + "." + capture.execution + "." + record.end + ".log";
        segment = { file, start: record.end, end: record.end };
        const fd = fs.openSync(path.join(executionDirectory, file), "wx", 0o600);
        fs.closeSync(fd);
        record.segments.push(segment);
      }
      const count = Math.min(chunk.length - consumed, capacity - (segment.end - segment.start));
      const fd = fs.openSync(path.join(executionDirectory, segment.file), fs.constants.O_WRONLY | fs.constants.O_APPEND | fs.constants.O_NOFOLLOW);
      try {
        let written = 0;
        while (written < count) {
          const n = fs.writeSync(fd, chunk, consumed + written, count - written);
          if (!n) throw new Error("capture-short-write");
          written += n;
        }
      } finally { fs.closeSync(fd); }
      segment.end += count;
      record.end += count;
      consumed += count;
      persist();
    }
  } catch (error) { unavailable(error); }
};
let initialization = { capture: "unavailable", reason: "capture-not-configured" };
try {
  if (capture) {
    const baseInput = capture.base === undefined ? "/tmp/sdlc-execution-logs" : capture.base;
    disabled = baseInput === "";
    if (!disabled) {
      if (!/^sha256:[a-f0-9]{64}$/.test(capture.artifactDigest)) throw new Error("capture-artifact-invalid");
      maxBytes = capture.maxBytes === undefined ? 1048576 : capture.maxBytes;
      retain = capture.retain === undefined ? 4 : capture.retain;
      if (!Number.isInteger(maxBytes) || maxBytes < 1024 || maxBytes > 16777216 || !Number.isInteger(retain) || retain < 1 || retain > 32) throw new Error("capture-policy-invalid");
      capacity = Math.min(65536, maxBytes);
      segmentLimit = Math.floor(maxBytes / capacity);
      let ancestor = path.resolve(baseInput);
      const missing = [];
      while (!fs.existsSync(ancestor)) { missing.unshift(path.basename(ancestor)); ancestor = path.dirname(ancestor); }
      const base = path.join(fs.realpathSync(ancestor), ...missing);
      if (base === capture.workspaceRoot || base.startsWith(capture.workspaceRoot + path.sep)) throw new Error("capture-in-source");
      safeDirectory(base);
      const scopeDirectory = path.join(base, "v1", capture.scope);
      safeDirectory(path.join(base, "v1"));
      safeDirectory(scopeDirectory);
      atomic(path.join(scopeDirectory, "scope.json"), { protocol: 1, scope: capture.scope, workspace_root: capture.workspaceRoot });
      safeDirectory(path.join(scopeDirectory, "runtime"));
      safeDirectory(path.join(scopeDirectory, "runtime", token(capture.component)));
      keyDirectory = path.join(scopeDirectory, "runtime", token(capture.component), "_");
      safeDirectory(keyDirectory);
      executionDirectory = path.join(keyDirectory, capture.execution);
      fs.mkdirSync(executionDirectory, { mode: 0o700 });
      const started = now();
      record = { protocol: 1, scope: capture.scope, kind: "runtime", component: capture.component, label: null, execution: capture.execution, artifact_digest: capture.artifactDigest, release_identity: capture.releaseIdentity, launch_identity: capture.launchIdentity, source_identity: null, started_at: started, updated_at: started, finished_at: null, state: "starting", phase: "starting", serving: null, pid: process.pid, process_identity: processIdentity(process.pid), exit_code: null, signal: null, reason: null, restart_count: 0, capture: "available", capture_reason: null, retained_start: 0, end: 0, segments: [] };
      persist();
      atomic(path.join(keyDirectory, "current.json"), { protocol: 1, execution: capture.execution });
      garden();
      initialization = { capture: "available", reason: null };
    } else initialization = { capture: "unavailable", reason: "capture-disabled" };
  }
} catch (error) {
  unavailable(error);
  initialization = { capture: "unavailable", reason: error.message === "capture-in-source" ? error.message : "capture-initialization-failed" };
}
let output = null;
let captured = 0;
try { output = fs.openSync(path.join(directory, "stderr"), "wx", 0o600); } catch {}
const observe = (value) => { try { atomic(path.join(directory, "observation.json"), value); } catch {} };
try { atomic(path.join(directory, "capture.json"), initialization); } catch {}
let started = false;
let finished = false;
let stopping = null;
let attempt = 0;
let attemptRunning = false;
let lastExit = null;
let pendingControl = "";
const update = (changes) => {
  if (!record || finished) return;
  Object.assign(record, changes);
  try { persist(); } catch (error) { unavailable(error); }
};
let child;
try { child = spawn("sh", ["-c", script], { env: process.env, stdio: ["ignore", "pipe", "pipe", "pipe"] }); }
catch (error) {
  observe({ execution: "not-started", disposition: "spawn-refused", spawn_code: error.code });
  update({ state: "failed", phase: "stopped", serving: false, pid: null, process_identity: null, reason: error.code || "spawn-refused", finished_at: now() });
  if (output !== null) { try { fs.closeSync(output); } catch {} }
  try { garden(); } catch (failure) { unavailable(failure); }
  process.exit(0);
}
child.once("error", (error) => {
  observe({ execution: "not-started", disposition: "spawn-refused", spawn_code: error.code });
  update({ state: "failed", phase: "stopped", serving: false, pid: null, process_identity: null, reason: error.code || "spawn-refused" });
});
child.once("spawn", () => { started = true; attemptRunning = true; observe({ execution: "started", attempt }); update({ state: "running" }); });
child.stdout.on("data", append);
child.stderr.on("data", (chunk) => {
  if (output !== null) {
    const count = Math.min(chunk.length, limit - captured);
    try {
      let written = 0;
      while (written < count) { const n = fs.writeSync(output, chunk, written, count - written); if (!n) throw new Error("capture-short-write"); written += n; }
      captured += count;
    } catch { try { fs.closeSync(output); } catch {} output = null; }
  }
  append(chunk);
});
child.stdio[3].on("data", (bytes) => {
  pendingControl += bytes.toString("utf8");
  if (pendingControl.length > 8192) { pendingControl = ""; return; }
  let newline;
  while ((newline = pendingControl.indexOf("\n")) !== -1) {
    const line = pendingControl.slice(0, newline); pendingControl = pendingControl.slice(newline + 1);
    try {
      const event = JSON.parse(line);
      if (!Number.isSafeInteger(event.attempt) || event.attempt < 0) continue;
      if (event.event === "attempt" && event.attempt >= attempt) {
        attempt = event.attempt; attemptRunning = true;
        append(Buffer.from("\n[sdlc runtime attempt " + attempt + "]\n"));
        observe({ execution: "started", attempt });
        update({ state: "running", phase: attempt ? "restarting" : "starting", restart_count: attempt, exit_code: null, signal: null, serving: attempt ? false : null });
      } else if (event.event === "exit" && event.attempt === attempt && Number.isInteger(event.code)) {
        attemptRunning = false; lastExit = event.code;
        append(Buffer.from("\n[sdlc runtime attempt " + attempt + " exited " + event.code + "]\n"));
        update({ phase: "restart-backoff", exit_code: event.code, serving: false });
      }
    } catch {}
  }
});
const readiness = setInterval(() => {
  if (!attemptRunning || finished || stopping) return;
  try {
    const value = JSON.parse(fs.readFileSync(path.join(directory, "ready.json"), "utf8"));
    if (value.attempt === attempt && (!record || record.serving !== true)) update({ serving: true, phase: "serving" });
  } catch {}
}, 25);
readiness.unref();
for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(signal, () => {
  stopping = signal;
  attemptRunning = false;
  try { child.kill(signal); } catch {}
});
child.once("close", (code, signal) => {
  clearInterval(readiness);
  if (started) observe({ execution: "started", disposition: "exited", attempt });
  if (output !== null) { try { fs.closeSync(output); } catch {} }
  const outcome = lastExit === null ? code : lastExit;
  update({ state: !started ? "failed" : stopping || signal || outcome === 0 ? "stopped" : "failed", phase: "stopped", serving: false, exit_code: stopping || signal ? code : outcome, signal: stopping || signal || null, reason: !started ? record && record.reason || "spawn-refused" : stopping ? "observed-stop" : lastExit !== null ? "restart-exhausted" : null, finished_at: now() });
  finished = true;
  try { garden(); } catch (error) { unavailable(error); }
});
`;
