# Project law

## 1. Preamble

The gate is the law. `just gate` is the definition of done: a change is finished when the
gate passes, and not before. A refusal by a check is total within that check's stated
scope; a tripwire catches the direct form of a violation, not every conceivable disguise.
A passing run means exactly that the checks that ran passed.

## 2. Enforcement-strength map

| Claim | Mechanism |
| --- | --- |
| No component imports a sibling's source | `scripts/check-boundary.mjs` (per-component, runs first in each gate) |
| No stray `process.env` reads outside the env seam | `scripts/check-boundary.mjs` |
| The API contract equals the code | `pnpm contract:check` in `api/` (emitter output `cmp`'d against `api/contracts/openapi.json`) |
| The web client is generated from the same contract | `cmp` of `web/contracts/api.openapi.json` against the provider file, then `openapi-typescript` regeneration `cmp`'d in `gate-seams` |
| The seams work live | `gate-seams` boots its own mongod and API on ephemeral ports and runs `seam/` against them |
| The database serves | `gate-db` boots a scratch mongod and pings it |
| Types hold | `pnpm typecheck` per code component |
| Behaviour holds | `pnpm test` per code component (vitest) |

## 3. Invariants

- One store client; connection values arrive only through the env seam (`web/lib/env.ts`,
  `api/src/config/env.ts`), never read inline.
- The contract flows one way: Zod schemas → emitted `api/contracts/openapi.json` → copied
  `web/contracts/api.openapi.json` → generated `web/lib/api/generated/schema.d.ts`. No
  hand-kept API types.
- No URL versioning anywhere: no `/v1` route, client, or document. Evolution is by
  addition and revision, never parallel path surfaces.
- Serving commands honour `$PORT`; a fallback value is for local convenience only and is
  never a second declaration of the serving surface.
- Unmounted code is a failure, not richness: every component that exists is rendered by
  some mounted surface.

## 4. Ownership map

| Path | Owner concern |
| --- | --- |
| `web/` | The rendered experience and its API client seam (Next.js App Router) |
| `api/` | The HTTP API: routes, Zod DTOs, contract emission (Express) |
| `db` (no directory) | MongoDB as declared infrastructure; reached only through `MONGO_URL` |
| `dev-serving-host/` | The branch-declared serving infrastructure: deploys released app components inside the sandbox and records their serving endpoints |
| `seam/` | Cross-component proof: contract copies and live seam tests |
| `scripts/` | The boundary tripwires |

## 5. The development loop

`just gate` = `gate-web` + `gate-api` + `gate-db` + `gate-dev-serving-host` + `gate-seams`.
Component gates are host-neutral and prove each slice alone (install, lint, typecheck,
test, contract-check, build). The seams are proven once, in `gate-seams`, against services
the gate starts itself. The platform runs each application component's `build.dev-loop`
recipe to package its resident-workspace launcher, then releases it onto the declared
serving host. Infrastructure builds use `build.bundle`. Serving starts framework watchers
without preparation or quality gates; dependencies come from workspace preparation.
Quality gates remain explicit verification. Component `watch` policy owns source triggers.

## 6. Capability map

- Domain rules and validation: Zod schemas beside the route that owns them (`api/src`).
- Persistence: the single mongodb driver client; migrations by `migrate-mongo`.
- Rendering: server components by default; interactive client leaves only where
  interaction demands them.
- Cross-component calls: `web` reaches `api` through the same-origin `/api` proxy
  (`web/app/api/[...path]/route.ts`) using `API_URL` from the env seam; `api` reaches the
  store through `MONGO_URL`. Both values arrive from the branch topology's connections at
  birth.

## 7. Idioms for firsts

- A new API resource: Zod schema → route module under `api/src/routes` → registry entry →
  `pnpm contract:emit` → copy to `web/contracts` → regenerate the client types.
- A new page: server component under `web/app`, data via the generated client, mutation
  through a client leaf only if the interaction needs one.
- A new collection: model + `$jsonSchema` validator + named idempotent index in a
  `migrate-mongo` migration.

## 8. Amendment procedures

A failing gate is met by fixing the code it judges — never by loosening the check. The law
changes only by raising what the gate proves: add or strengthen a check in the same change
that introduces the discipline it enforces, and record the reasoning in
`.ai/instructions/project-knowledge.md`.
