import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import net from "node:net";
import { spawn, spawnSync } from "node:child_process";
import component, {
  CoResidentServingAccess,
  DEFAULT_INGRESS_DOMAIN,
  ENV_PORT,
  ENV_SANDBOX_ID,
  PROCESS_CUSTODY_ROOT,
  REALIZATION_LABEL_E2B_LOCAL,
  REALIZED_SERVING_ENDPOINTS,
  RECORD_ENDPOINT,
  RECORD_ENVIRONMENT_IDENTITY,
  RECORD_PORT,
  RECORD_RELEASE_IDENTITY,
  REFUSAL_SERVING_SURFACE_UNCONVEYED,
  REFUSAL_WORLD_NOT_SANDBOX,
  procStatStartMarker,
  waitForStartup,
  listening,
} from "./index";

const SANDBOX_ID = "sb-test";
const SERVING_PORT = 3000;
const RELEASE_CURRENT = "release-current";
const RELEASE_PREDECESSOR = "release-predecessor";
const PID_FILE_NAME = "pid";
const RELEASE_IDENTITY_FILE_NAME = "release-identity";
const quote = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
const LONG_LIVED_COMMAND = `${quote(process.execPath)} -e 'require("net").createServer().listen(Number(process.env.PORT),"127.0.0.1")'`;
const ports = new Map<string, number>();
function componentPort(name: string): number {
  if (!ports.has(name)) {
    const result = spawnSync(process.execPath, ["-e", 'const s=require("net").createServer();s.listen(0,"127.0.0.1",()=>{console.log(s.address().port);s.close()})'], { encoding: "utf8" });
    ports.set(name, Number(result.stdout.trim()));
  }
  return ports.get(name)!;
}
const workspaces = new Map<string, string>();
const REALIZATION = component.providers[REALIZATION_LABEL_E2B_LOCAL]!;

let temporaryRoots: string[] = [];
let seededPids: number[] = [];
let componentNames: string[] = [];

function uniqueComponentName(label: string): string {
  const name = `${label}-${process.pid}-${componentNames.length}`;
  componentNames.push(name);
  return name;
}

function artifactUri(componentName: string, overrides: Record<string, unknown> = {}): string {
  let workspace = workspaces.get(componentName);
  if (!workspace) {
    workspace = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "workspace-")));
    temporaryRoots.push(workspace);
    workspaces.set(componentName, workspace);
    fs.writeFileSync(path.join(workspace, "justfile"), "gate:\n    true\n");
    fs.writeFileSync(path.join(workspace, "sdlc.toml"), `[${componentName}]\n`);
    fs.mkdirSync(path.join(workspace, componentName));
  }
  const contentDir = fs.mkdtempSync(path.join(os.tmpdir(), "e2b-local-content-"));
  const archiveDir = fs.mkdtempSync(path.join(os.tmpdir(), "e2b-local-archive-"));
  temporaryRoots.push(contentDir, archiveDir);
  fs.writeFileSync(path.join(contentDir, "start.sh"), "#!/bin/sh\nsleep 300\n");
  const tarball = path.join(archiveDir, "artifact.tgz");
  fs.writeFileSync(path.join(contentDir, "resident-workspace.json"), JSON.stringify({
    protocol: "sdlc-resident-workspace-v2",
    runtime_path: process.env.PATH,
    workspace_root: workspace,
    component: componentName,
    sandbox_id: SANDBOX_ID,
    ...overrides,
  }));
  const archived = spawnSync("tar", ["-czf", tarball, "-C", contentDir, "start.sh", "resident-workspace.json"]);
  if (archived.status !== 0) throw new Error("test artifact could not be archived");
  return `file://${tarball}`;
}

function seedLiveProcess(componentName: string, releaseIdentity: string): number {
  const child = spawn("sh", ["-c", LONG_LIVED_COMMAND], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
  const pid = child.pid!;
  seededPids.push(pid);
  const dir = path.join(PROCESS_CUSTODY_ROOT, componentName);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, PID_FILE_NAME), String(pid));
  fs.writeFileSync(path.join(dir, RELEASE_IDENTITY_FILE_NAME), releaseIdentity);
  return pid;
}

function custodiedPid(componentName: string): number {
  return Number(
    fs.readFileSync(path.join(PROCESS_CUSTODY_ROOT, componentName, PID_FILE_NAME), "utf8"),
  );
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function deployCtx(
  componentName: string,
  releaseIdentity: string,
  currentOutputs: Record<string, unknown> = {},
) {
  return {
    buildArtifacts: {
      [componentName]: { artifact: { uri: artifactUri(componentName), type: "file" as never } },
    },
    state: { ingress_domain: DEFAULT_INGRESS_DOMAIN },
    envStore: { [componentName]: { EXISTING: "value" } },
    getCredentials: () => ({}),
    servingPorts: { [componentName]: componentPort(componentName) },
    releaseIdentities: { [componentName]: releaseIdentity },
    deploymentConfigs: { [componentName]: { command: LONG_LIVED_COMMAND } },
    currentOutputs,
  };
}

function connectCtx(selfComponentName: string, selfServingPort?: number) {
  return {
    state: { ingress_domain: DEFAULT_INGRESS_DOMAIN },
    getCredentials: () => ({}),
    connectorComponentName: "consumer",
    selfComponentName,
    selfServingPort,
  };
}

function servingAccessHandler(selfComponentName: string, selfServingPort?: number) {
  const entries = REALIZATION.connect!(connectCtx(selfComponentName, selfServingPort) as never);
  const entry = entries.find((e) => e.interface === CoResidentServingAccess)!;
  return entry.handler;
}

beforeEach(() => {
  process.env[ENV_SANDBOX_ID] = SANDBOX_ID;
});

afterEach(() => {
  process.env[ENV_SANDBOX_ID] = SANDBOX_ID;
  for (const name of componentNames) {
    try { seededPids.push(custodiedPid(name)); } catch {}
  }
  for (const pid of seededPids) {
    try {
      process.kill(-pid, "SIGKILL");
    } catch {

    }
  }
  seededPids = [];
  for (const name of componentNames) {
    fs.rmSync(path.join(PROCESS_CUSTODY_ROOT, name), { recursive: true, force: true });
  }
  componentNames = [];
  for (const dir of temporaryRoots) fs.rmSync(dir, { recursive: true, force: true });
  temporaryRoots = [];
  workspaces.clear();
  delete process.env.E2B_API_KEY;
});

describe("a world that is not a sandbox", () => {
  beforeEach(() => {
    delete process.env[ENV_SANDBOX_ID];
  });

  test("provision refuses namedly", async () => {
    await expect(
      REALIZATION.pulumi({ inputs: { ingress_domain: DEFAULT_INGRESS_DOMAIN }, state: {} } as never),
    ).rejects.toThrow(REFUSAL_WORLD_NOT_SANDBOX);
  });

  test("deploy refuses namedly", async () => {
    const name = uniqueComponentName("unsited");
    await expect(
      REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never),
    ).rejects.toThrow(REFUSAL_WORLD_NOT_SANDBOX);
  });

  test("connect refuses namedly", async () => {
    const handler = servingAccessHandler("web", SERVING_PORT);
    await expect(handler({} as never)).rejects.toThrow(REFUSAL_WORLD_NOT_SANDBOX);
  });
});

describe("deploy reconciles the realized process against the released identity", () => {
  test("a predecessor alive and current at the identity is left standing", async () => {
    const name = uniqueComponentName("current");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    await REALIZATION.upsertArtifacts!(ctx as never);
    const seeded = custodiedPid(name);
    seededPids.push(seeded);
    await REALIZATION.upsertArtifacts!(ctx as never);

    expect(custodiedPid(name)).toBe(seeded);
    expect(alive(seeded)).toBe(true);
  });

  test("a predecessor stale at the identity is retired and replaced", async () => {
    const name = uniqueComponentName("stale");
    const seeded = seedLiveProcess(name, RELEASE_PREDECESSOR);

    await REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never);

    const successor = custodiedPid(name);
    seededPids.push(successor);
    expect(successor).not.toBe(seeded);
    expect(alive(successor)).toBe(true);
  }, 30000);

  test("the realized process is presented the declared surface as the port variable", async () => {
    const name = uniqueComponentName("ported");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.deploymentConfigs[name] = {
      command: `env > ${path.join(PROCESS_CUSTODY_ROOT, name, "seen-env")}; ${LONG_LIVED_COMMAND}`,
    };
    fs.mkdirSync(path.join(PROCESS_CUSTODY_ROOT, name), { recursive: true });

    await REALIZATION.upsertArtifacts!(ctx as never);
    seededPids.push(custodiedPid(name));
    await Bun.sleep(500);

    const seen = fs.readFileSync(path.join(PROCESS_CUSTODY_ROOT, name, "seen-env"), "utf8");
    expect(seen).toContain(`${ENV_PORT}=${componentPort(name)}`);
  });
});

describe("the recorded outputs", () => {
  test("conform to the declared output schema without retaining unverified endpoints", async () => {
    const name = uniqueComponentName("recorded");
    const untouched = {
      [RECORD_RELEASE_IDENTITY]: "other-release",
      [RECORD_ENVIRONMENT_IDENTITY]: "sb-other",
      [RECORD_PORT]: 4000,
      [RECORD_ENDPOINT]: "https://4000-sb-other.e2b.app",
    };

    const outputs = await REALIZATION.upsertArtifacts!(
      deployCtx(name, RELEASE_CURRENT, {
        [REALIZED_SERVING_ENDPOINTS]: { other: untouched },
      }) as never,
    );
    seededPids.push(custodiedPid(name));

    expect(component.opts.outputSchema.parse(outputs)).toEqual({
      [REALIZED_SERVING_ENDPOINTS]: {
        [name]: {
          [RECORD_RELEASE_IDENTITY]: RELEASE_CURRENT,
          [RECORD_ENVIRONMENT_IDENTITY]: SANDBOX_ID,
          [RECORD_PORT]: componentPort(name),
          [RECORD_ENDPOINT]: `https://${componentPort(name)}-${SANDBOX_ID}.${DEFAULT_INGRESS_DOMAIN}`,
        },
      },
    });
  });

  test("a component reaching the host without its declared surface refuses namedly", async () => {
    const name = uniqueComponentName("surfaceless");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.servingPorts = {};

    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow(
      REFUSAL_SERVING_SURFACE_UNCONVEYED,
    );
  });
});

describe("connect mints one URI family", () => {
  test("the producer's declared surface becomes its ingress-exposed address", async () => {
    const handler = servingAccessHandler("web", SERVING_PORT);
    const result = await handler({} as never);
    expect(result.uri as unknown as string).toBe(
      `https://${SERVING_PORT}-${SANDBOX_ID}.${DEFAULT_INGRESS_DOMAIN}`,
    );
  });

  test("a producer declaring no serving surface refuses namedly", async () => {
    const handler = servingAccessHandler("worker");
    await expect(handler({} as never)).rejects.toThrow(REFUSAL_SERVING_SURFACE_UNCONVEYED);
  });
});

describe("resident workspace and execution authority", () => {
  test("only ordinary toolchain context and explicit component values reach the child", async () => {
    const name = uniqueComponentName("private-env");
    process.env.E2B_API_KEY = "private-test-token";
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.envStore[name] = { EXISTING: "value", SDLC_WORKSPACE_ROOT: "/stale/topology", PORT: "9" } as never;
    ctx.deploymentConfigs[name] = {
      command: `env > ${path.join(PROCESS_CUSTODY_ROOT, name, "seen-env")}; ${LONG_LIVED_COMMAND}`,
    };
    await REALIZATION.upsertArtifacts!(ctx as never);
    seededPids.push(custodiedPid(name));
    await Bun.sleep(100);
    const seen = fs.readFileSync(path.join(PROCESS_CUSTODY_ROOT, name, "seen-env"), "utf8");
    expect(seen).not.toContain("private-test-token");
    expect(seen).not.toContain("E2B_API_KEY=");
    expect(seen).toContain("PATH=");
    expect(seen).toContain("EXISTING=value");
    expect(seen).toContain(`PORT=${componentPort(name)}`);
    expect(seen).toContain(`SDLC_WORKSPACE_ROOT=${workspaces.get(name)}`);
    expect(seen).toContain(`SDLC_COMPONENT_STATE_DIR=${path.join(PROCESS_CUSTODY_ROOT, name, "data")}`);
  });

  for (const [label, override] of [
    ["foreign-carriage", { sandbox_id: "another-sandbox" }],
    ["null-carriage", { sandbox_id: null }],
    ["wrong-component", { component: "another-component" }],
    ["extra-key", { arbitrary: true }],
    ["absent-root", { workspace_root: "/does-not-exist" }],
    ["relative-root", { workspace_root: "." }],
  ] as const) {
    test(`${label} refuses before retiring a predecessor`, async () => {
      const name = uniqueComponentName(label);
      const prior = seedLiveProcess(name, RELEASE_PREDECESSOR);
      const ctx = deployCtx(name, RELEASE_CURRENT);
      ctx.buildArtifacts[name]!.artifact.uri = artifactUri(name, override);
      await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("resident-workspace-invalid");
      expect(custodiedPid(name)).toBe(prior);
      expect(alive(prior)).toBe(true);
    });
  }

  test("noncanonical workspace refuses", async () => {
    const name = uniqueComponentName("noncanonical");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.buildArtifacts[name]!.artifact.uri = artifactUri(name, { workspace_root: `${workspaces.get(name)}/.` });
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("resident-workspace-invalid");
  });

  test("a changed connection replaces the same release without losing component data", async () => {
    const name = uniqueComponentName("connection");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    await REALIZATION.upsertArtifacts!(ctx as never);
    const prior = custodiedPid(name);
    seededPids.push(prior);
    const data = path.join(PROCESS_CUSTODY_ROOT, name, "data");
    fs.mkdirSync(data, { recursive: true });
    fs.writeFileSync(path.join(data, "customer-record"), "retained");
    ctx.envStore[name] = { EXISTING: "changed" };
    await REALIZATION.upsertArtifacts!(ctx as never);
    const successor = custodiedPid(name);
    seededPids.push(successor);
    expect(successor).not.toBe(prior);
    expect(fs.readFileSync(path.join(data, "customer-record"), "utf8")).toBe("retained");
  }, 30000);
});

describe("subsequent convergence", () => {
  test("no-artifact convergence retains only live resident records", async () => {
    const name = uniqueComponentName("resident");
    await REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never);
    const pid = custodiedPid(name);
    seededPids.push(pid);
    const empty = { ...deployCtx(name, RELEASE_CURRENT), buildArtifacts: {} };
    const live = await REALIZATION.upsertArtifacts!(empty as never);
    expect((live as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).toHaveProperty(name);
    process.kill(-pid, "SIGKILL");
    await Bun.sleep(100);
    const dead = await REALIZATION.upsertArtifacts!(empty as never);
    expect((dead as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
  });
});

describe("retirement completes before release replacement", () => {
  test("a draining listener keeps its release until exit and the successor acquires its port", async () => {
    const name = uniqueComponentName("draining");
    const dir = path.join(PROCESS_CUSTODY_ROOT, name);
    const release = path.join(dir, "release");
    fs.mkdirSync(release, { recursive: true });
    const previousFile = path.join(release, "old-launcher");
    fs.writeFileSync(previousFile, "old");
    const addressFile = path.join(dir, "address");
    const drainedFile = path.join(dir, "drained");
    const predecessorScript = `const net=require("node:net"),fs=require("node:fs");const s=net.createServer();s.listen(0,"127.0.0.1",()=>fs.writeFileSync(${JSON.stringify(addressFile)},String(s.address().port)));process.on("SIGTERM",()=>setTimeout(()=>{fs.writeFileSync(${JSON.stringify(drainedFile)},fs.existsSync(${JSON.stringify(previousFile)})?"intact":"removed");s.close(()=>process.exit(0));},250));`;
    const predecessor = spawn(process.execPath, ["-e", predecessorScript], { detached: true, stdio: "ignore" });
    predecessor.unref();
    const prior = predecessor.pid!;
    seededPids.push(prior);
    fs.writeFileSync(path.join(dir, PID_FILE_NAME), String(prior));
    fs.writeFileSync(path.join(dir, RELEASE_IDENTITY_FILE_NAME), RELEASE_PREDECESSOR);
    for (let i = 0; i < 100 && !fs.existsSync(addressFile); i++) await Bun.sleep(10);
    expect(fs.existsSync(addressFile)).toBe(true);
    const port = Number(fs.readFileSync(addressFile, "utf8"));
    const successorFile = path.join(dir, "successor");
    const script = `require("node:net").createServer().listen(${port},"127.0.0.1",()=>require("node:fs").writeFileSync(${JSON.stringify(successorFile)},"listening"))`;
    const quoted = (value: string) => "'" + value.replaceAll("'", "'\\''") + "'";
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.servingPorts[name] = port;
    ctx.deploymentConfigs[name] = { command: `${quoted(process.execPath)} -e ${quoted(script)}` };
    await REALIZATION.upsertArtifacts!(ctx as never);
    seededPids.push(custodiedPid(name));
    expect(alive(prior)).toBe(false);
    expect(fs.readFileSync(drainedFile, "utf8")).toBe("intact");
    for (let i = 0; i < 100 && !fs.existsSync(successorFile); i++) await Bun.sleep(10);
    expect(fs.readFileSync(successorFile, "utf8")).toBe("listening");
  }, 30000);
});


describe("exclusive component mutation", () => {
  const claimPath = (name: string) => path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json");
  const deadMutatorPid = () => spawnSync("sh", ["-c", "exit 0"]).pid!;
  const spawnLongLived = () => {
    const child = spawn("sleep", ["300"], { detached: true, stdio: "ignore" });
    child.unref();
    seededPids.push(child.pid!);
    return child.pid!;
  };
  function writeClaim(name: string, overrides: Record<string, unknown> = {}): string {
    fs.mkdirSync(path.dirname(claimPath(name)), { recursive: true });
    const value = JSON.stringify({
      protocol: "sdlc-component-mutation-v1",
      component: name,
      sandbox_id: SANDBOX_ID,
      owner_nonce: "stale-owner",
      mutator_pid: deadMutatorPid(),
      mutator_start: null,
      ...overrides,
    });
    fs.writeFileSync(claimPath(name), value);
    return value;
  }

  test("existing claims refuse regardless of content and observations omit them", async () => {
    for (const content of ["", "{", JSON.stringify({ owner_pid: 99999999 })]) {
      const name = uniqueComponentName("claimed");
      const ctx = deployCtx(name, RELEASE_CURRENT);
      await REALIZATION.upsertArtifacts!(ctx as never);
      const pid = custodiedPid(name);
      seededPids.push(pid);
      fs.writeFileSync(claimPath(name), content);
      await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-component-mutation-unresolved");
      expect(custodiedPid(name)).toBe(pid);
      expect(alive(pid)).toBe(true);
      expect(fs.readFileSync(claimPath(name), "utf8")).toBe(content);
      const seen = await REALIZATION.upsertArtifacts!({ ...ctx, buildArtifacts: {} } as never);
      expect((seen as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
    }
  });

  test("directory and symlink claim paths refuse without following or removing them", async () => {
    for (const kind of ["directory", "symlink"]) {
      const name = uniqueComponentName(kind);
      fs.mkdirSync(path.dirname(claimPath(name)), { recursive: true });
      if (kind === "directory") fs.mkdirSync(claimPath(name));
      else fs.symlinkSync("missing-target", claimPath(name));
      await expect(REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never)).rejects.toThrow("e2b-local-component-mutation-unresolved");
      expect(kind === "directory" ? fs.lstatSync(claimPath(name)).isDirectory() : fs.lstatSync(claimPath(name)).isSymbolicLink()).toBe(true);
    }
  });

  test("uncertain claim absence and inconsistent release records never witness an endpoint", async () => {
    const name = uniqueComponentName("uncertain-read");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    await REALIZATION.upsertArtifacts!(ctx as never);
    seededPids.push(custodiedPid(name));
    const lstat = fs.lstatSync;
    const hook = spyOn(fs, "lstatSync").mockImplementation(((file: fs.PathLike, options?: never) => {
      if (String(file) === claimPath(name)) throw Object.assign(new Error("denied"), { code: "EACCES" });
      return lstat(file, options);
    }) as typeof fs.lstatSync);
    try {
      const seen = await REALIZATION.upsertArtifacts!({ ...ctx, buildArtifacts: {} } as never);
      expect((seen as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
    } finally { hook.mockRestore(); }
    fs.writeFileSync(path.join(PROCESS_CUSTODY_ROOT, name, RELEASE_IDENTITY_FILE_NAME), "inconsistent");
    const seen = await REALIZATION.upsertArtifacts!({ ...ctx, buildArtifacts: {} } as never);
    expect((seen as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
  });

  test("validation failure releases its own claim and permits corrected retry", async () => {
    const name = uniqueComponentName("claim-validation");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.buildArtifacts[name]!.artifact.uri = artifactUri(name, { sandbox_id: "foreign" });
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow();
    expect(fs.existsSync(claimPath(name))).toBe(false);
    await REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never);
    seededPids.push(custodiedPid(name));
    expect(fs.existsSync(claimPath(name))).toBe(false);
  });

  test("independent components complete concurrently", async () => {
    const names = [uniqueComponentName("independent-a"), uniqueComponentName("independent-b")];
    await Promise.all(names.map((name) => REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never)));
    for (const name of names) {
      seededPids.push(custodiedPid(name));
      expect(fs.existsSync(claimPath(name))).toBe(false);
    }
  });

  test("same-runtime and cross-process contenders refuse during predecessor drain", async () => {
    const name = uniqueComponentName("contended");
    const dir = path.join(PROCESS_CUSTODY_ROOT, name);
    fs.mkdirSync(dir, { recursive: true });
    const ready = path.join(dir, "ready");
    const child = spawn(process.execPath, ["-e", `require("fs").writeFileSync(${JSON.stringify(ready)},"ready");process.on("SIGTERM",()=>setTimeout(()=>process.exit(0),500));setInterval(()=>{},1000)`], { detached: true, stdio: "ignore" });
    child.unref();
    seededPids.push(child.pid!);
    fs.writeFileSync(path.join(dir, PID_FILE_NAME), String(child.pid));
    for (let i = 0; i < 100 && !fs.existsSync(ready); i++) await Bun.sleep(10);
    const ctx = deployCtx(name, RELEASE_CURRENT);
    const pending = REALIZATION.upsertArtifacts!(ctx as never);
    expect(fs.existsSync(claimPath(name))).toBe(true);
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-component-mutation-unresolved");
    const script = `import component from ${JSON.stringify(path.join(import.meta.dir, "index.ts"))};try{await component.providers["e2b-local"].upsertArtifacts(${JSON.stringify(ctx)});process.exit(2)}catch(e){if(!String(e).includes("e2b-local-component-mutation-unresolved"))throw e}`;
    const contender = spawnSync(process.execPath, ["--preload", path.join(import.meta.dir, "__test-preload-pulumi.ts"), "-e", script], { env: process.env, encoding: "utf8" });
    expect(contender.status).toBe(0);
    await pending;
    seededPids.push(custodiedPid(name));
    expect(fs.existsSync(claimPath(name))).toBe(false);
  }, 30000);

  for (const fault of ["pid", "release-identity", "record.json", "claim-removal"]) {
    test(`failure at ${fault} retains claim and refuses replay`, async () => {
      const name = uniqueComponentName("fault");
      const ctx = deployCtx(name, RELEASE_CURRENT);
      const observedPid = path.join(PROCESS_CUSTODY_ROOT, name, "launched-pid");
      ctx.deploymentConfigs[name] = { command: `echo $$ > '${observedPid}'; ${LONG_LIVED_COMMAND}` };
      const open = fs.openSync;
      const unlink = fs.unlinkSync;
      const hook = fault === "claim-removal"
        ? spyOn(fs, "unlinkSync").mockImplementation((file) => {
          if (String(file) === claimPath(name)) throw new Error("injected");
          return unlink(file);
        })
        : spyOn(fs, "openSync").mockImplementation((file, flags, mode) => {
          if (String(file) === path.join(PROCESS_CUSTODY_ROOT, name, fault)) throw new Error("injected");
          return open(file, flags, mode);
        });
      try {
        await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow();
      } finally { hook.mockRestore(); }
      for (let i = 0; i < 100 && !fs.existsSync(observedPid); i++) await Bun.sleep(10);
      const pid = Number(fs.readFileSync(observedPid, "utf8"));
      seededPids.push(pid);
      expect(alive(pid)).toBe(true);
      expect(fs.existsSync(claimPath(name))).toBe(true);
      await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-component-mutation-unresolved");
      const seen = await REALIZATION.upsertArtifacts!({ ...ctx, buildArtifacts: {} } as never);
      expect((seen as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
      const observed = await REALIZATION.pulumi({ inputs: { ingress_domain: DEFAULT_INGRESS_DOMAIN }, state: {} } as never);
      expect(observed[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
      expect(Number(fs.readFileSync(observedPid, "utf8"))).toBe(pid);
    });
  }

  test("cleanup cannot remove a different owner's claim", async () => {
    const name = uniqueComponentName("foreign-owner");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    const read = fs.readFileSync;
    const replacement = JSON.stringify({ owner_nonce: "replacement" });
    const hook = spyOn(fs, "readFileSync").mockImplementation(((file: fs.PathOrFileDescriptor, ...args: unknown[]) => {
      if (String(file).endsWith("resident-workspace.json")) {
        fs.writeFileSync(claimPath(name), replacement);
        throw new Error("injected validation failure");
      }
      return read(file, ...args as [never]);
    }) as typeof fs.readFileSync);
    try {
      await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-component-mutation-unproven");
    } finally { hook.mockRestore(); }
    expect(fs.readFileSync(claimPath(name), "utf8")).toBe(replacement);
  });

  test("a dead mutator's claim over a live current process is reclaimed without replacement", async () => {
    const name = uniqueComponentName("reclaim-current");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    await REALIZATION.upsertArtifacts!(ctx as never);
    const pid = custodiedPid(name);
    seededPids.push(pid);
    writeClaim(name);
    const account = spyOn(console, "error").mockImplementation(() => {});
    let outputs: unknown;
    let accounted: unknown[][] = [];
    try {
      outputs = await REALIZATION.upsertArtifacts!(ctx as never);
    } finally {
      accounted = account.mock.calls.slice();
      account.mockRestore();
    }
    expect(custodiedPid(name)).toBe(pid);
    expect(alive(pid)).toBe(true);
    expect(fs.existsSync(claimPath(name))).toBe(false);
    expect((outputs as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).toHaveProperty(name);
    expect(accounted.some((call) =>
      String(call[0]).includes(`e2b-local-component-mutation-claim-reclaimed: ${name}`))).toBe(true);
  });

  test("a dead mutator's claim over a dead served process is reclaimed and replaced", async () => {
    const name = uniqueComponentName("reclaim-dead");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    await REALIZATION.upsertArtifacts!(ctx as never);
    const prior = custodiedPid(name);
    process.kill(-prior, "SIGKILL");
    await Bun.sleep(100);
    writeClaim(name);
    await REALIZATION.upsertArtifacts!(ctx as never);
    const successor = custodiedPid(name);
    seededPids.push(successor);
    expect(successor).not.toBe(prior);
    expect(alive(successor)).toBe(true);
    expect(fs.existsSync(claimPath(name))).toBe(false);
  }, 30000);

  test("a claim naming a live mutator refuses and is untouched", async () => {
    const name = uniqueComponentName("live-mutator");
    const mutator = spawnLongLived();
    const retained = writeClaim(name, { mutator_pid: mutator });
    await expect(REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never))
      .rejects.toThrow("e2b-local-component-mutation-unresolved");
    expect(fs.readFileSync(claimPath(name), "utf8")).toBe(retained);
    expect(alive(mutator)).toBe(true);
  });

  test("a stale claim from a foreign sandbox is reclaimed even while its mutator lives", async () => {
    const name = uniqueComponentName("foreign-sandbox");
    const mutator = spawnLongLived();
    writeClaim(name, { sandbox_id: "another-sandbox", mutator_pid: mutator });
    await REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never);
    seededPids.push(custodiedPid(name));
    expect(fs.existsSync(claimPath(name))).toBe(false);
    expect(alive(mutator)).toBe(true);
  });

  test("a claim with a dead mutator and no custody is reclaimed", async () => {
    const name = uniqueComponentName("mid-acquire");
    writeClaim(name);
    await REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never);
    seededPids.push(custodiedPid(name));
    expect(fs.existsSync(claimPath(name))).toBe(false);
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, name, "record.json"))).toBe(true);
  });

  test("an unnamed listener refuses the port and nothing is retired", async () => {
    const name = uniqueComponentName("unnamed-listener");
    writeClaim(name);
    const server = net.createServer();
    await new Promise<void>((resolve) => server.listen(componentPort(name), "127.0.0.1", resolve));
    try {
      await expect(REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never))
        .rejects.toThrow("e2b-local-serving-port-occupied");
      expect(await listening(componentPort(name))).toBe(true);
      expect(fs.existsSync(claimPath(name))).toBe(true);
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });

  test.skipIf(process.platform !== "linux")("a mutator start-marker mismatch is judged absent", async () => {
    const name = uniqueComponentName("pid-reuse");
    const mutator = spawnLongLived();
    writeClaim(name, { mutator_pid: mutator, mutator_start: "1" });
    await REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never);
    seededPids.push(custodiedPid(name));
    expect(fs.existsSync(claimPath(name))).toBe(false);
    expect(alive(mutator)).toBe(true);
  });

  test("the start marker is field 22 of a stat line with a hostile comm", () => {
    const stat = "1234 (tmux: server (x)) S 1 1234 1234 0 -1 4194304 500 0 0 0 10 5 0 0 20 0 1 0 8675309 1000000 200 18446744073709551615 1 1 0 0 0 0 0 0 0 0 0 0 17 3 0 0 0 0 0";
    expect(procStatStartMarker(stat)).toBe("8675309");
  });
});


describe("witnessed startup and application tools", () => {
  const command = (program: string) => `${quote(process.execPath)} -e ${quote(program)}`;
  const listenProgram = 'require("net").createServer().listen(Number(process.env.PORT),"127.0.0.1")';
  const combine = (contexts: ReturnType<typeof deployCtx>[]) => {
    const batch = { ...contexts[0] };
    for (const key of ["buildArtifacts", "envStore", "servingPorts", "releaseIdentities", "deploymentConfigs"] as const) {
      Object.assign(batch, { [key]: Object.assign({}, ...contexts.map((ctx) => ctx[key])) });
    }
    return batch;
  };

  test("missing executables fail without serving evidence and retain the mutation claim", async () => {
    const name = uniqueComponentName("missing-command");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.deploymentConfigs[name] = { command: "exec /missing/sdlc-test-executable" };
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-startup-failed");
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json"))).toBe(true);
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, name, "record.json"))).toBe(false);
    const claim = JSON.parse(fs.readFileSync(path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json"), "utf8"));
    expect(claim.protocol).toBe("sdlc-component-mutation-v1");
    expect(claim.mutator_pid).toBe(process.pid);
    expect(claim.sandbox_id).toBe(SANDBOX_ID);
  });

  test("a failed startup refuses retry while its mutator lives and recovers once it dies", async () => {
    const name = uniqueComponentName("recover-startup");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.deploymentConfigs[name] = { command: "exec /missing/sdlc-test-executable" };
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-startup-failed");
    const failedPid = custodiedPid(name);
    expect(alive(failedPid)).toBe(false);
    await expect(REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never))
      .rejects.toThrow("e2b-local-component-mutation-unresolved");
    const file = path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json");
    const claim = JSON.parse(fs.readFileSync(file, "utf8"));
    expect(claim.mutator_pid).toBe(process.pid);
    claim.mutator_pid = spawnSync("sh", ["-c", "exit 0"]).pid!;
    claim.mutator_start = null;
    fs.writeFileSync(file, JSON.stringify(claim));
    const corrected = deployCtx(name, RELEASE_CURRENT);
    const results = await Promise.allSettled([
      REALIZATION.upsertArtifacts!(corrected as never),
      REALIZATION.upsertArtifacts!(corrected as never),
    ]);
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((result) => result.status === "rejected")).toHaveLength(1);
    seededPids.push(custodiedPid(name));
    expect(custodiedPid(name)).not.toBe(failedPid);
    expect(fs.existsSync(file)).toBe(false);
  });

  test("a retained claim rewritten to another owner still refuses while the mutator lives", async () => {
    const name = uniqueComponentName("recovery-owner");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.deploymentConfigs[name] = { command: "exec /missing/sdlc-test-executable" };
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-startup-failed");
    const file = path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json");
    const claim = JSON.parse(fs.readFileSync(file, "utf8"));
    claim.owner_nonce = "other-owner";
    fs.writeFileSync(file, JSON.stringify(claim));
    const retained = fs.readFileSync(file, "utf8");
    await expect(REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never))
      .rejects.toThrow("e2b-local-component-mutation-unresolved");
    expect(fs.readFileSync(file, "utf8")).toBe(retained);
  });

  test("a missing shell produces a handled spawn failure under the claim", async () => {
    const name = uniqueComponentName("spawn-error");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.buildArtifacts[name]!.artifact.uri = artifactUri(name, { runtime_path: "/missing/runtime" });
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-startup-failed");
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json"))).toBe(true);
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, name, "record.json"))).toBe(false);
  });

  test("a retained claim of this live host refuses subsequent mutation", async () => {
    const name = uniqueComponentName("unknown-custody");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.buildArtifacts[name]!.artifact.uri = artifactUri(name, { runtime_path: "/missing/runtime" });
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-startup-failed");
    await expect(REALIZATION.upsertArtifacts!(deployCtx(name, RELEASE_CURRENT) as never))
      .rejects.toThrow("e2b-local-component-mutation-unresolved");
  });

  test("a claim appearing during an asynchronous readiness probe hides the record", async () => {
    const name = uniqueComponentName("probe-race");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    await REALIZATION.upsertArtifacts!(ctx as never);
    seededPids.push(custodiedPid(name));
    const create = net.createConnection;
    const hook = spyOn(net, "createConnection").mockImplementation(((options: net.NetConnectOpts) => {
      if ("port" in options && options.port === componentPort(name)) {
        fs.writeFileSync(path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json"), "other-writer");
      }
      return create(options);
    }) as typeof net.createConnection);
    try {
      const result = await REALIZATION.upsertArtifacts!({ ...ctx, buildArtifacts: {} } as never);
      expect((result as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
    } finally { hook.mockRestore(); }
  });

  test("an alive nonlistener times out and retains its claim", async () => {
    const name = uniqueComponentName("nonlistener");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.deploymentConfigs[name] = { command: "sleep 300" };
    const now = spyOn(Date, "now").mockReturnValueOnce(0).mockReturnValue(180001);
    try { await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-startup-timeout"); }
    finally { now.mockRestore(); }
    seededPids.push(custodiedPid(name));
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, name, "mutation-claim.json"))).toBe(true);
    await expect(waitForStartup(process.pid, componentPort(name), 50)).rejects.toThrow("e2b-local-startup-timeout");
  });

  test("an occupied port is never attributed to a new process", async () => {
    const name = uniqueComponentName("occupied");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    const server = net.createServer();
    await new Promise<void>((resolve) => server.listen(componentPort(name), "127.0.0.1", resolve));
    try {
      await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("e2b-local-serving-port-occupied");
      expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, name, PID_FILE_NAME))).toBe(false);
    } finally { await new Promise<void>((resolve) => server.close(() => resolve())); }
  });

  test("consumer-before-dependency batch starts both and waits for listeners", async () => {
    const consumer = uniqueComponentName("consumer");
    const dependency = uniqueComponentName("dependency");
    const a = deployCtx(consumer, RELEASE_CURRENT), b = deployCtx(dependency, RELEASE_CURRENT);
    a.deploymentConfigs[consumer] = { command: command(`const net=require("net");function attempt(){const s=net.connect(${componentPort(dependency)},"127.0.0.1");s.once("connect",()=>{s.destroy();${listenProgram}});s.once("error",()=>{s.destroy();setTimeout(attempt,30)})}attempt()`) };
    b.deploymentConfigs[dependency] = { command: command(`setTimeout(()=>{${listenProgram}},200)`) };
    const result = await REALIZATION.upsertArtifacts!(combine([a,b]) as never);
    for (const name of [consumer,dependency]) {
      seededPids.push(custodiedPid(name));
      expect((result as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).toHaveProperty(name);
    }
  });

  test("a failed component does not abandon its delayed successful sibling", async () => {
    const failed = uniqueComponentName("failed-batch"), successful = uniqueComponentName("successful-batch");
    const a = deployCtx(failed, RELEASE_CURRENT), b = deployCtx(successful, RELEASE_CURRENT);
    a.deploymentConfigs[failed] = { command: "exec /missing/sdlc-test-executable" };
    b.deploymentConfigs[successful] = { command: command(`setTimeout(()=>{${listenProgram}},250)`) };
    await expect(REALIZATION.upsertArtifacts!(combine([a,b]) as never)).rejects.toThrow("e2b-local-startup-failed");
    seededPids.push(custodiedPid(successful));
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, successful, "record.json"))).toBe(true);
    expect(fs.existsSync(path.join(PROCESS_CUSTODY_ROOT, successful, "mutation-claim.json"))).toBe(false);
  });

  test("a live supervisor without its listener is omitted by both observations", async () => {
    const name = uniqueComponentName("lost-listener");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.deploymentConfigs[name] = { command: command('const s=require("net").createServer(c=>c.once("data",()=>{c.destroy();s.close()}));s.listen(Number(process.env.PORT),"127.0.0.1");setInterval(()=>{},1000)') };
    await REALIZATION.upsertArtifacts!(ctx as never);
    const pid = custodiedPid(name); seededPids.push(pid);
    await new Promise<void>((resolve) => { const socket=net.connect(componentPort(name),"127.0.0.1",()=>socket.end("stop"));socket.on("close",resolve); });
    for(let i=0;i<20 && await listening(componentPort(name));i++) await Bun.sleep(10);
    expect(alive(pid)).toBe(true);
    const observed = await REALIZATION.upsertArtifacts!({ ...ctx, buildArtifacts: {} } as never);
    expect((observed as Record<string, unknown>)[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
    const provisioned = await REALIZATION.pulumi({ inputs: { ingress_domain: DEFAULT_INGRESS_DOMAIN }, state: {} } as never);
    expect(provisioned[REALIZED_SERVING_ENDPOINTS]).not.toHaveProperty(name);
  });

  for (const runtime_path of [undefined, "", "relative/bin:/bin", "/bin::/usr/bin", "/bin:\n/usr/bin"]) {
    test(`invalid runtime PATH ${JSON.stringify(runtime_path)} refuses before predecessor mutation`, async () => {
      const name = uniqueComponentName("bad-runtime");
      const prior = seedLiveProcess(name, RELEASE_PREDECESSOR);
      const ctx = deployCtx(name, RELEASE_CURRENT);
      ctx.buildArtifacts[name]!.artifact.uri = artifactUri(name, { runtime_path });
      await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("resident-workspace-invalid");
      expect(alive(prior)).toBe(true);
    });
  }

  test("v1 is refused and mediated PATH wins over companion and component overrides", async () => {
    const name = uniqueComponentName("runtime-precedence");
    const ctx = deployCtx(name, RELEASE_CURRENT);
    ctx.buildArtifacts[name]!.artifact.uri = artifactUri(name, { protocol: "sdlc-resident-workspace-v1" });
    await expect(REALIZATION.upsertArtifacts!(ctx as never)).rejects.toThrow("resident-workspace-invalid");
    const bin = fs.mkdtempSync(path.join(os.tmpdir(), "application-bin-")); temporaryRoots.push(bin);
    fs.writeFileSync(path.join(bin, "node"), "#!/bin/sh\necho mediated-node\n", { mode: 0o755 });
    const companion = fs.mkdtempSync(path.join(os.tmpdir(), "companion-bin-")); temporaryRoots.push(companion);
    fs.writeFileSync(path.join(companion, "node"), "#!/bin/sh\necho companion-node\n", { mode: 0o755 });
    const runtime_path = bin + ":" + process.env.PATH;
    const archive = path.join(bin, "launcher.tgz");
    const packed = spawnSync("/bin/bash", [path.resolve(import.meta.dir, "../../scripts/pack-launcher.sh"), name, archive], {
      cwd: workspaces.get(name), env: { ...process.env, PATH: runtime_path }, encoding: "utf8",
    });
    expect(packed.status).toBe(0);
    ctx.buildArtifacts[name]!.artifact.uri = "file://" + archive;
    ctx.envStore[name] = { PATH: "/wrong/component" } as never;
    const seen = path.join(PROCESS_CUSTODY_ROOT, name, "tool-result");
    ctx.deploymentConfigs[name] = { command: `node > ${quote(seen)}; ${LONG_LIVED_COMMAND}` };
    const ambient = process.env.PATH;
    process.env.PATH = companion + ":" + ambient;
    try { await REALIZATION.upsertArtifacts!(ctx as never); }
    finally { process.env.PATH = ambient; }
    seededPids.push(custodiedPid(name));
    expect(fs.readFileSync(seen,"utf8").trim()).toBe("mediated-node");
  });
});
