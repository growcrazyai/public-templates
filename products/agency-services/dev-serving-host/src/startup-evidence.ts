import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { RUNTIME_COLLECTOR, runtimeCapture, retainLaunchRefusal, type ExecutionOptions, type RuntimeCapture } from "./runtime-evidence";

const STARTUP_EVIDENCE_DIRECTORY = "startup";
const OBSERVATION_FILE = "observation.json";
const STARTUP_CAPTURE_BYTES = 65536;
type Identity = { component: string; release_identity: string; environment_identity: string; launch_identity: string };

export type StartupInvocation = { directory: string; identity: Identity; occurrence: string; capture?: RuntimeCapture };

export function prepareStartup(custodyDirectory: string, identity: Identity, workspaceRoot?: string, executionOptions?: ExecutionOptions): StartupInvocation {
  const directory = path.join(custodyDirectory, STARTUP_EVIDENCE_DIRECTORY);
  fs.rmSync(directory, { recursive: true, force: true });
  fs.mkdirSync(directory, { mode: 0o700 });
  const occurrence = randomUUID();
  fs.writeFileSync(path.join(directory, "identity.json"), JSON.stringify({ identity, occurrence }), { mode: 0o600 });
  return { directory, identity, occurrence, capture: workspaceRoot && executionOptions ? runtimeCapture(workspaceRoot, identity.component, occurrence, identity.release_identity, identity.launch_identity, executionOptions) : undefined };
}

export async function startCapturedProcess(invocation: StartupInvocation, releaseDirectory: string, script: string, environment: Record<string, string>): Promise<number> {
  let child: ReturnType<typeof spawn>;
  try { child = spawn(process.execPath, ["-e", RUNTIME_COLLECTOR, script, invocation.directory, String(STARTUP_CAPTURE_BYTES), JSON.stringify(invocation.capture ?? null)], {
    cwd: releaseDirectory,
    detached: true,
    stdio: "ignore",
    env: environment,
  }); } catch (error) {
    const code = (error as NodeJS.ErrnoException).code ?? "spawn-refused";
    retainLaunchRefusal(invocation.capture, code);
    throw new Error("e2b-local-startup-failed");
  }
  const spawned = new Promise<void>((resolve, reject) => {
    child.once("spawn", resolve);
    child.once("error", (error: NodeJS.ErrnoException) => {
      retainLaunchRefusal(invocation.capture, error.code ?? "spawn-refused");
      reject(new Error("e2b-local-startup-failed"));
    });
  });
  await spawned;
  const deadline = performance.now() + 2000;
  let acknowledged = false;
  while (performance.now() < deadline) {
    try {
      const result = JSON.parse(fs.readFileSync(path.join(invocation.directory, "capture.json"), "utf8"));
      if (invocation.capture && result.capture !== "available" && result.reason !== "capture-disabled") console.error(`execution-capture-unavailable: ${result.reason}`);
      acknowledged = true;
      break;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  if (!acknowledged && invocation.capture) console.error("execution-capture-unavailable: initialization-timeout");
  child.unref();
  if (child.pid === undefined) throw new Error("e2b-local-startup-failed");
  return child.pid;
}

export function markStartupReady(invocation: Pick<StartupInvocation, "directory">): void {
  try {
    const observation = JSON.parse(fs.readFileSync(path.join(invocation.directory, OBSERVATION_FILE), "utf8"));
    if (observation.execution !== "started" || observation.disposition === "exited") return;
    const file = path.join(invocation.directory, "ready.json");
    const pending = file + ".pending";
    fs.writeFileSync(pending, JSON.stringify({ attempt: observation.attempt ?? 0 }), { mode: 0o600 });
    fs.renameSync(pending, file);
  } catch { console.error("execution-capture-unavailable: readiness-observation-failed"); }
}

