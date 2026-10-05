import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import net from "node:net";
import { createHash, randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { artifactDigest } from "./runtime-evidence";
import { markStartupReady, prepareStartup, startCapturedProcess, type StartupInvocation } from "./startup-evidence";
import { z } from "zod";
import * as pulumi from "@pulumi/pulumi";
import {
  InfraComponent,
  DeploymentArtifactType,
  connectionHandler,
  defaultAppComponentType,
  defineConnectionInterface,
} from "@sdlcworks/components";

export const REALIZATION_LABEL_E2B_LOCAL = "e2b-local";
export const CONNECTION_TYPE_SERVING_ACCESS = "serving_access";
export const REALIZED_SERVING_ENDPOINTS = "realized_serving_endpoints";
export const RECORD_RELEASE_IDENTITY = "release_identity";
export const RECORD_ENVIRONMENT_IDENTITY = "environment_identity";
export const RECORD_PORT = "port";
export const RECORD_ENDPOINT = "endpoint";
export const ENV_PORT = "PORT";
export const REFUSAL_WORLD_NOT_SANDBOX = "e2b-local-world-not-sandbox";
export const DEFAULT_INGRESS_DOMAIN = "e2b.app";
export const PROCESS_CUSTODY_ROOT = path.join(os.tmpdir(), "sdlc-serving-host");
export const RESTART_BUDGET = 5;

export const REFUSAL_SERVING_SURFACE_UNCONVEYED =
  "e2b-local-serving-surface-unconveyed";
export const REFUSAL_ARTIFACT_NOT_LOCAL = "e2b-local-artifact-not-local";

export const CONNECTION_INTERFACE_NAME = "co-resident-serving-access";
export const ENV_SANDBOX_ID = "E2B_SANDBOX_ID";

const PID_FILE_NAME = "pid";
const RELEASE_IDENTITY_FILE_NAME = "release-identity";
const RELEASE_DIR_NAME = "release";
const LAUNCH_IDENTITY_FILE_NAME = "launch-identity";
const BINDING_FILE_NAME = "resident-workspace.json";
export const REFUSAL_WORKSPACE_INVALID = "resident-workspace-invalid";
const EXECUTION_ENVIRONMENT_KEYS = [
  "PATH", "HOME", "TMPDIR", "TMP", "TEMP", "LANG", "LC_ALL", "TZ",
  "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "NIX_PROFILES",
  "NIX_SSL_CERT_FILE", "SSL_CERT_FILE", "SSL_CERT_DIR", "PNPM_HOME",
  "npm_config_cache", "UV_CACHE_DIR", "UV_PYTHON_INSTALL_DIR",
] as const;
const WorkspaceBindingSchema = z.object({
  protocol: z.literal("sdlc-resident-workspace-v2"),
  workspace_root: z.string().min(1),
  component: z.string().min(1),
  sandbox_id: z.string().min(1),
  runtime_path: z.string().min(1).refine((value) => !/[\x00-\x1f\x7f]/.test(value) && value.split(":").every((entry) => entry.startsWith("/"))),
}).strict();
const FILE_URI_SCHEME = "file://";
const RESTART_BACKOFF_SECONDS = 2;
const PROCESS_GROUP_TERMINATION_SIGNAL = "SIGTERM";
const RETIREMENT_GRACE_MS = 15_000;
const RETIREMENT_KILL_MS = 3_000;
const LIVENESS_PROBE_SIGNAL = 0;

const IngressDomainSchema = z.string().min(1);

const RealizedServingEndpointsSchema = z.record(
  z.string(),
  z.object({
    [RECORD_RELEASE_IDENTITY]: z.string().min(1),
    [RECORD_ENVIRONMENT_IDENTITY]: z.string().min(1),
    [RECORD_PORT]: z.number().int().min(1).max(65535),
    [RECORD_ENDPOINT]: z.string().url(),
  }),
);

export type RealizedServingEndpoints = z.infer<typeof RealizedServingEndpointsSchema>;

export const CoResidentServingAccess = defineConnectionInterface(
  CONNECTION_INTERFACE_NAME,
  z.object({}),
);

export type SandboxWorld = {
  sandboxId: string;
  ingressDomain: string;
};

export function sandboxWorld(ingressDomain: string): SandboxWorld {
  const sandboxId = process.env[ENV_SANDBOX_ID];
  if (!sandboxId) {
    throw new Error(
      `${REFUSAL_WORLD_NOT_SANDBOX}: the world the label names is not where the enactment stands (${ENV_SANDBOX_ID} is unset)`,
    );
  }
  return { sandboxId, ingressDomain: IngressDomainSchema.parse(ingressDomain) };
}

export function servingEndpoint(port: number, world: SandboxWorld): string {
  return `https://${port}-${world.sandboxId}.${world.ingressDomain}`;
}

function custodyDir(componentName: string): string {
  return path.join(PROCESS_CUSTODY_ROOT, componentName);
}

const CLAIM_FILE = "mutation-claim.json";
const CLAIM_PROTOCOL = "sdlc-component-mutation-v1";
const CLAIM_CANDIDATE_PREFIX = "claim-candidate-";
const MUTATION_UNPROVEN = "e2b-local-component-mutation-unproven";
const MUTATION_UNRESOLVED = "e2b-local-component-mutation-unresolved";
const CLAIM_RECLAIMED = "e2b-local-component-mutation-claim-reclaimed";
const PROC_STAT_START_FIELD_INDEX = 19;

const MutationClaimSchema = z.object({
  protocol: z.literal(CLAIM_PROTOCOL),
  component: z.string().min(1),
  sandbox_id: z.string().min(1),
  owner_nonce: z.string().min(1),
  mutator_pid: z.number().int().positive(),
  mutator_start: z.string().min(1).nullable(),
}).strict();
type MutationClaim = z.infer<typeof MutationClaimSchema>;

function syncDirectory(directory: string): void {
  const fd = fs.openSync(directory, "r");
  try { fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
}

function durableWrite(file: string, value: string): void {
  const fd = fs.openSync(file, "w");
  try {
    fs.writeFileSync(fd, value);
    fs.fsyncSync(fd);
  } finally { fs.closeSync(fd); }
}

function claimAbsent(componentName: string): boolean {
  try {
    fs.lstatSync(path.join(custodyDir(componentName), CLAIM_FILE));
    return false;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "ENOENT";
  }
}

export function procStatStartMarker(stat: string): string {
  const marker = stat.slice(stat.lastIndexOf(")") + 2).split(" ")[PROC_STAT_START_FIELD_INDEX];
  if (!marker) throw new Error(MUTATION_UNPROVEN);
  return marker;
}

function startMarkerOf(pid: number): string | null {
  try {
    return procStatStartMarker(fs.readFileSync(`/proc/${pid}/stat`, "utf8"));
  } catch {
    return null;
  }
}

function mutatorPresent(claim: MutationClaim): boolean {
  try {
    process.kill(claim.mutator_pid, LIVENESS_PROBE_SIGNAL);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ESRCH") return false;
  }
  if (claim.mutator_start === null) return true;
  const marker = startMarkerOf(claim.mutator_pid);
  return marker === null || marker === claim.mutator_start;
}

function reclaimClaim(componentName: string, world: SandboxWorld, candidate: string, value: string): void {
  const dir = custodyDir(componentName);
  const file = path.join(dir, CLAIM_FILE);
  let claim: MutationClaim;
  try {
    if (!fs.lstatSync(file).isFile()) throw new Error(MUTATION_UNRESOLVED);
    claim = MutationClaimSchema.parse(JSON.parse(fs.readFileSync(file, "utf8")));
  } catch {
    throw new Error(`${MUTATION_UNRESOLVED}: ${componentName}`);
  }
  if (claim.component !== componentName ||
      (claim.sandbox_id === world.sandboxId && mutatorPresent(claim))) {
    throw new Error(`${MUTATION_UNRESOLVED}: ${componentName}`);
  }
  try {
    fs.renameSync(candidate, file);
    if (fs.readFileSync(file, "utf8") !== value) throw new Error(MUTATION_UNRESOLVED);
    syncDirectory(dir);
  } catch {
    throw new Error(`${MUTATION_UNRESOLVED}: ${componentName}`);
  }
  console.error(`${CLAIM_RECLAIMED}: ${componentName}`);
}

function acquireClaim(componentName: string, world: SandboxWorld): string {
  const dir = custodyDir(componentName);
  const nonce = randomUUID();
  const value = JSON.stringify({
    protocol: CLAIM_PROTOCOL,
    component: componentName,
    sandbox_id: world.sandboxId,
    owner_nonce: nonce,
    mutator_pid: process.pid,
    mutator_start: startMarkerOf(process.pid),
  });
  const candidate = path.join(dir, `${CLAIM_CANDIDATE_PREFIX}${nonce}`);
  try {
    fs.mkdirSync(dir, { recursive: true });
    durableWrite(candidate, value);
  } catch {
    throw new Error(`${MUTATION_UNPROVEN}: ${componentName}`);
  }
  try {
    try {
      fs.linkSync(candidate, path.join(dir, CLAIM_FILE));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") {
        throw new Error(`${MUTATION_UNPROVEN}: ${componentName}`);
      }
      reclaimClaim(componentName, world, candidate, value);
      return value;
    }
    try {
      syncDirectory(dir);
      syncDirectory(PROCESS_CUSTODY_ROOT);
    } catch {
      throw new Error(`${MUTATION_UNPROVEN}: ${componentName}`);
    }
    return value;
  } finally {
    fs.rmSync(candidate, { force: true });
  }
}

function releaseClaim(componentName: string, owned: string): void {
  const dir = custodyDir(componentName);
  const file = path.join(dir, CLAIM_FILE);
  try {
    if (!fs.lstatSync(file).isFile() || fs.readFileSync(file, "utf8") !== owned) {
      throw new Error(MUTATION_UNPROVEN);
    }
    syncDirectory(dir);
    fs.unlinkSync(file);
  } catch {
    throw new Error(`${MUTATION_UNPROVEN}: ${componentName}`);
  }
}

function readCustodyFile(componentName: string, fileName: string): string {
  try {
    return fs.readFileSync(path.join(custodyDir(componentName), fileName), "utf8").trim();
  } catch {
    return "";
  }
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, LIVENESS_PROBE_SIGNAL);
    return true;
  } catch {
    return false;
  }
}

function processGroupAlive(pid: number): boolean {
  try {
    process.kill(-pid, LIVENESS_PROBE_SIGNAL);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ESRCH") return false;
    if ((error as NodeJS.ErrnoException).code === "EPERM") return true;
    throw new Error("e2b-local-retirement-unproven");
  }
}

async function waitForGroupExit(pid: number, timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (processGroupAlive(pid)) {
    if (Date.now() >= deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  return true;
}

async function retireProcessGroup(pid: number): Promise<void> {
  for (const [signal, timeout] of [
    [PROCESS_GROUP_TERMINATION_SIGNAL, RETIREMENT_GRACE_MS],
    ["SIGKILL", RETIREMENT_KILL_MS],
  ] as const) {
    try {
      process.kill(-pid, signal);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ESRCH") return;
      throw new Error("e2b-local-retirement-unproven");
    }
    if (await waitForGroupExit(pid, timeout)) return;
  }
  throw new Error("e2b-local-retirement-unproven");
}

function localArtifactPath(componentName: string, artifactUri: string): string {
  if (!artifactUri.startsWith(FILE_URI_SCHEME)) {
    throw new Error(
      `${REFUSAL_ARTIFACT_NOT_LOCAL}: app component '${componentName}' was released as ${artifactUri}, which this world cannot open`,
    );
  }
  return artifactUri.slice(FILE_URI_SCHEME.length);
}

function stageRelease(componentName: string, artifactPath: string): string {
  fs.mkdirSync(custodyDir(componentName), { recursive: true });
  const staging = fs.mkdtempSync(path.join(custodyDir(componentName), "candidate-"));
  const extraction = spawnSync("tar", ["-xzf", artifactPath, "-C", staging], { encoding: "utf8" });
  if (extraction.status !== 0) {
    fs.rmSync(staging, { recursive: true, force: true });
    throw new Error(`${REFUSAL_ARTIFACT_NOT_LOCAL}: ${componentName}: ${extraction.stderr}`);
  }
  return staging;
}

function workspaceOf(staging: string, componentName: string, world: SandboxWorld) {
  try {
    const binding = WorkspaceBindingSchema.parse(JSON.parse(fs.readFileSync(path.join(staging, BINDING_FILE_NAME), "utf8")));
    const root = binding.workspace_root;
    if (
      binding.component !== componentName || binding.sandbox_id !== world.sandboxId ||
      !path.isAbsolute(root) || fs.realpathSync(root) !== root ||
      !fs.statSync(root).isDirectory() ||
      !fs.statSync(path.join(root, "justfile")).isFile() ||
      !fs.statSync(path.join(root, "sdlc.toml")).isFile() ||
      (componentName !== "db" && !fs.statSync(path.join(root, componentName)).isDirectory())
    ) throw new Error("binding does not match this component and carriage");
    return binding;
  } catch {
    throw new Error(`${REFUSAL_WORKSPACE_INVALID}: ${componentName}`);
  }
}

function processEnvironment(environment: Record<string, string>): Record<string, string> {
  const inherited: Record<string, string> = {};
  for (const key of EXECUTION_ENVIRONMENT_KEYS) {
    const value = process.env[key];
    if (value !== undefined) inherited[key] = value;
  }
  return { ...inherited, ...environment };
}

function launchIdentity(command: string, environment: Record<string, string>): string {
  return createHash("sha256").update(JSON.stringify([command, Object.entries(environment).sort(([a], [b]) => a.localeCompare(b))])).digest("hex");
}

export function listening(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: "127.0.0.1", port });
    let done = false;
    const finish = (ready: boolean) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve(ready);
    };
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
    socket.setTimeout(250, () => finish(false));
  });
}

export async function waitForStartup(pid: number, port: number, timeoutMs = 180_000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (true) {
    if (!processAlive(pid)) throw new Error("e2b-local-startup-failed");
    if (await listening(port)) {
      if (!processAlive(pid)) throw new Error("e2b-local-startup-failed");
      return;
    }
    if (Date.now() >= deadline) throw new Error("e2b-local-startup-timeout");
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

export function boundedRestartScript(command: string, budget = RESTART_BUDGET, backoff = RESTART_BACKOFF_SECONDS): string {
  return `attempt=0; while [ "$attempt" -lt ${budget} ]; do printf '{"event":"attempt","attempt":%s}\\n' "$attempt" >&3; { ${command}; } 3>&-; code=$?; printf '{"event":"exit","attempt":%s,"code":%s}\\n' "$attempt" "$code" >&3; attempt=$((attempt+1)); sleep ${backoff}; done`;
}

export async function realizeProcess(
  componentName: string,
  releaseDir: string,
  command: string,
  environment: Record<string, string>,
  invocation: StartupInvocation,
): Promise<number> {
  return startCapturedProcess(invocation, releaseDir, boundedRestartScript(command), environment);
}

function recordCustody(componentName: string, pid: number, releaseIdentity: string, launch: string): void {
  const dir = custodyDir(componentName);
  fs.mkdirSync(dir, { recursive: true });
  durableWrite(path.join(dir, PID_FILE_NAME), String(pid));
  durableWrite(path.join(dir, RELEASE_IDENTITY_FILE_NAME), releaseIdentity);
  durableWrite(path.join(dir, LAUNCH_IDENTITY_FILE_NAME), launch);
}

const RECORD_FILE_NAME = "record.json";

function recordServing(componentName: string, entry: Record<string, unknown>): void {
  durableWrite(path.join(custodyDir(componentName), RECORD_FILE_NAME), JSON.stringify(entry));
}

async function witnessedServingRecords(): Promise<RealizedServingEndpoints> {
  const out: RealizedServingEndpoints = {};
  let entries: string[];
  try {
    entries = fs.readdirSync(PROCESS_CUSTODY_ROOT);
  } catch {
    return out;
  }
  for (const componentName of entries) {
    if (!claimAbsent(componentName)) continue;
    try {
      const snapshot = () => [PID_FILE_NAME, RELEASE_IDENTITY_FILE_NAME, LAUNCH_IDENTITY_FILE_NAME, RECORD_FILE_NAME]
        .map((file) => fs.readFileSync(path.join(custodyDir(componentName), file), "utf8"));
      const before = snapshot();
      const pid = Number(before[0]);
      const entry = RealizedServingEndpointsSchema.parse({
        [componentName]: JSON.parse(before[3]),
      })[componentName];
      if (!Number.isInteger(pid) || pid <= 0 || !processAlive(pid) ||
          entry[RECORD_RELEASE_IDENTITY] !== before[1] ||
          (await listening(entry[RECORD_PORT])) === false || !processAlive(pid) ||
          JSON.stringify(before) !== JSON.stringify(snapshot()) || !claimAbsent(componentName)) continue;
      out[componentName] = entry;
    } catch {
      continue;
    }
  }
  return out;
}

function custodiedPid(componentName: string): number | undefined {
  const recorded = readCustodyFile(componentName, PID_FILE_NAME);
  if (!recorded) return undefined;
  const pid = Number(recorded);
  return Number.isInteger(pid) && pid > 0 ? pid : undefined;
}

const component = new InfraComponent({
  metadata: {
    stateful: false,
    proxiable: false,
  },
  acceptedArtifactTypes: [DeploymentArtifactType.file],
  connectionTypes: {
    [CONNECTION_TYPE_SERVING_ACCESS]: {
      description: "co-resident serving access",
      interface: CoResidentServingAccess,
    },
  },
  configSchema: z.object({
    ingress_domain: z.string().default(DEFAULT_INGRESS_DOMAIN),
  }),
  appComponentTypes: defaultAppComponentType(
    z.object({
      command: z.string(),
    }),
  ),
  outputSchema: z.object({
    [REALIZED_SERVING_ENDPOINTS]: RealizedServingEndpointsSchema,
  }),
});

component.implement(REALIZATION_LABEL_E2B_LOCAL, {
  world: "enactor-resident",
  stateSchema: z.object({
    ingress_domain: IngressDomainSchema,
  }),
  initialState: { ingress_domain: DEFAULT_INGRESS_DOMAIN },

  pulumi: async ({ inputs, state }) => {
    const ingressDomain = IngressDomainSchema.parse(inputs.ingress_domain);
    sandboxWorld(ingressDomain);
    state.ingress_domain = ingressDomain;
    return {
      [REALIZED_SERVING_ENDPOINTS]: pulumi.output(await witnessedServingRecords()),
    };
  },

  upsertArtifacts: async ({
    buildArtifacts,
    state,
    envStore,
    servingPorts,
    releaseIdentities,
    deploymentConfigs,
  }) => {
    const world = sandboxWorld(IngressDomainSchema.parse(state.ingress_domain));

    const operations = Object.entries(buildArtifacts).map(async ([componentName, artifactInfo]) => {
      const port = servingPorts[componentName];
      if (port === undefined) {
        throw new Error(
          `${REFUSAL_SERVING_SURFACE_UNCONVEYED}: app component '${componentName}' reached this host without its declared serving surface`,
        );
      }
      const releaseIdentity = releaseIdentities[componentName];
      if (!releaseIdentity) {
        throw new Error(
          `${REFUSAL_SERVING_SURFACE_UNCONVEYED}: app component '${componentName}' reached this host without the identity it releases`,
        );
      }
      const { command } = z
        .object({ command: z.string() })
        .parse(deploymentConfigs[componentName] ?? {});

      const owned = acquireClaim(componentName, world);
      let mutated = false;
      let staging: string | undefined;
      let invocation: StartupInvocation | undefined;
      try {
        const artifactPath = localArtifactPath(componentName, artifactInfo.artifact.uri);
        const consumedDigest = artifactDigest(artifactPath);
        staging = stageRelease(componentName, artifactPath);
        const workspace = workspaceOf(staging, componentName, world);
        const environment = processEnvironment({
          ...(envStore[componentName] ?? {}),
          SDLC_WORKSPACE_ROOT: workspace.workspace_root,
          PATH: workspace.runtime_path,
          SDLC_COMPONENT_STATE_DIR: path.join(custodyDir(componentName), "data"),
          [ENV_PORT]: String(port),
        });
        const launch = launchIdentity(command, environment);
        const predecessor = custodiedPid(componentName);
        const current = predecessor !== undefined && processAlive(predecessor) &&
          readCustodyFile(componentName, RELEASE_IDENTITY_FILE_NAME) === releaseIdentity &&
          readCustodyFile(componentName, LAUNCH_IDENTITY_FILE_NAME) === launch;
        if (!current) {
          mutated = true;
          if (predecessor !== undefined) await retireProcessGroup(predecessor);
          const releaseDir = path.join(custodyDir(componentName), RELEASE_DIR_NAME);
          fs.rmSync(releaseDir, { recursive: true, force: true });
          fs.renameSync(staging, releaseDir);
          if (await listening(port)) throw new Error("e2b-local-serving-port-occupied");
          invocation = prepareStartup(custodyDir(componentName), { component: componentName, release_identity: releaseIdentity, environment_identity: world.sandboxId, launch_identity: launch }, workspace.workspace_root, { artifactDigest: consumedDigest });
          const pid = await realizeProcess(componentName, releaseDir, command, environment, invocation);
          recordCustody(componentName, pid, releaseIdentity, launch);
        }
        await waitForStartup(custodiedPid(componentName)!, port);
        const startupDirectory = path.join(custodyDir(componentName), "startup");
        if (invocation || fs.existsSync(path.join(startupDirectory, "identity.json"))) markStartupReady(invocation ?? { directory: startupDirectory });
        const entry = {
          [RECORD_RELEASE_IDENTITY]: releaseIdentity,
          [RECORD_ENVIRONMENT_IDENTITY]: world.sandboxId,
          [RECORD_PORT]: port,
          [RECORD_ENDPOINT]: servingEndpoint(port, world),
        };
        mutated = true;
        recordServing(componentName, entry);
        if (staging) fs.rmSync(staging, { recursive: true, force: true });
        staging = undefined;
        releaseClaim(componentName, owned);
      } catch (error) {
        if (staging) fs.rmSync(staging, { recursive: true, force: true });
        if (!mutated) releaseClaim(componentName, owned);
        throw error;
      }
    });
    const outcomes = await Promise.allSettled(operations);
    const failure = outcomes.find((outcome) => outcome.status === "rejected");
    if (failure?.status === "rejected") throw failure.reason;
    return { [REALIZED_SERVING_ENDPOINTS]: await witnessedServingRecords() };
  },

  connect: ({ state, selfComponentName, selfServingPort }) => [
    connectionHandler({
      interface: CoResidentServingAccess,
      handler: async () => {
        if (selfServingPort === undefined) {
          throw new Error(
            `${REFUSAL_SERVING_SURFACE_UNCONVEYED}: app component '${selfComponentName}' declares no serving surface to be reached at`,
          );
        }
        const world = sandboxWorld(IngressDomainSchema.parse(state.ingress_domain));
        return { uri: pulumi.output(servingEndpoint(selfServingPort, world)) };
      },
    }),
  ],
});

export default component;
