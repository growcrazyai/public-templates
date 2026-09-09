# Project law

## 1. Preamble

The gate is the law. `just gate` is the definition of done: a change is finished when the gate
passes, and not before. A refusal by a check is total within that check's stated scope; a tripwire
catches the direct form of a violation, not every conceivable disguise. A passing run means exactly
that the checks that ran passed.

## 2. Enforcement-strength map

| Claim | Mechanism |
| --- | --- |
| App, API, and seam do not import sibling source | `scripts/check-boundary.mjs` at their gate boundaries |
| App diagnostics and behaviour hold | doctor, lint, typecheck, Jest, and generated-contract comparison in `gate-app` |
| Native and browser preview bundles build | iOS, Android, and web Expo exports in `gate-app` |
| Copied API types, behaviour, contract, and build hold | typecheck, tests, contract comparison, and build in `gate-api` |
| MongoDB is usable from declared tools | the self-contained runtime probe in `gate-db` |
| Generated client and API agree live | `gate-seams` owns MongoDB and the API, then exercises `seam/` and `app` live tests |
| Serving infrastructure is releasable | `gate-dev-serving-host` builds and tests the Bun component |

## 3. Invariants

- The copied API remains the contract authority. `app/contracts/api.openapi.json` and generated
  types are projections; app code never imports API source or backend types.
- API routes are versionless and preserve the shared success, pagination, validation, and conflict
  envelopes.
- The persisted query cache contains successful note queries only. Drafts, mutation state, queued
  writes, credentials, and secrets are never persisted.
- Every core component and declared state is mounted by a real route or the executable state
  gallery; unmounted code is a failure, not richness.
- Component gates start no sibling service. Only `gate-seams` owns cross-component processes.
- Serving commands honour `$PORT`; database serving binds to loopback unless topology declares a
  public database surface.

## 4. Ownership map

| Path | Owner concern |
| --- | --- |
| `app/` | Expo routes, native and web presentation, generated client, offline cache, theme, and accessibility |
| `api/` | Copied Express validation, notes persistence, operations, and OpenAPI authority |
| `db` declaration | MongoDB runtime only; migrations and indexes remain owned by the API |
| `dev-serving-host/` | Branch-declared serving infrastructure and released endpoint records |
| `seam/` | Contract-wire, envelope, and full generated-client network proof |
| `scripts/` | Component-boundary tripwires |

## 5. The development loop

`just gate` = `gate-app` + `gate-api` + `gate-db` + `gate-dev-serving-host` + `gate-seams`.
Each component gate installs from its own frozen lock, proves its owned output, and starts no sibling.
The app gate exports iOS, Android, and web artifacts. The seam gate alone provisions ephemeral
MongoDB, seeds and starts the copied API, runs network-only client proof, then tears every process
down. Every `build.dev-loop` label carries a command only; the serving-host bundle is the sole
declared build destination.

## 6. Capability map

- Navigation completeness: `app/src/app/`, including tabs, note stack, modal, not-found, error, and
  development-state routes.
- Offline and request policy: `app/src/lib/api/client.ts` plus query providers in the root layout.
- Notes list and mutations: `app/src/features/notes/` and their mounted routes.
- Platform polish and accessibility: `app/src/components/`, `app/src/theme/`, and `app/app.json`.
- Contract authority and operations: API schemas, OpenAPI modules, health, metrics, and migrations.
- Cross-surface proof: `seam/tests/` and `app/tests/live-client.test.ts`.

## 7. Idioms for firsts

- A new mobile resource: mirror the notes feature and route shape, consume generated wire types,
  mount complete list/editor states, then prove its public API cycle over the existing seam.
- A new cached query: declare expiry, retry, cancellation, offline, stale, and refreshing policy;
  persist only successful safe reads and provide an expired-cache state.
- A new screen: compose owned core components inside safe areas, preserve dynamic type and keyboard
  movement, apply semantic theme values, and exercise deep-link, native-back, focus, and error paths.

## 8. Amendment procedures

A failing gate is met by fixing the code it judges, never by loosening the check. Amendments raise
what the gate proves and land with the mechanism that enforces the new rule. Keep this fragment
current whenever ownership, commands, or enforcement paths change.
