# Project law

## 1. Preamble

The gate is the law. `just gate` is the definition of done: a change is finished when the gate
passes, and not before. A refusal by a check is total within that check's stated scope; a tripwire
catches the direct form of a violation, not every conceivable disguise. A passing run means exactly
that the checks that ran passed.

## 2. Enforcement-strength map

| Claim | Mechanism |
| --- | --- |
| Slices do not import sibling source | `scripts/check-boundary.mjs` starts `gate-web`, `gate-api`, and their seam preparation |
| Web style, types, behaviour, contract projection, and build hold | lint, typecheck, test, `contract:check`, and build in `gate-web` |
| API style, types, behaviour, OpenAPI, and migrations hold | Ruff, format, mypy, pytest, emitted-contract comparison, and Alembic SQL in `gate-api` |
| PostgreSQL is usable from declared tools | the self-contained runtime probe in `gate-db` |
| Ingest, persistence, aggregates, envelopes, and caching agree live | `gate-seams` owns PostgreSQL and the API, then runs `seam/` over the network |
| Serving infrastructure is releasable | `gate-dev-serving-host` builds and tests the Bun component |

## 3. Invariants

- FastAPI is the contract authority. `api/contracts/openapi.json` is emitted from the application;
  `web/contracts/api.openapi.json` and the generated schema are consumer projections.
- API routes are versionless and use the shared success, pagination, and error envelopes.
- Event queries use bounded filters, allowlisted sort, stable keyset order, and indexed SQL;
  aggregates name their interval and timezone and reconcile to accepted rows.
- Large event lists remain virtualized; refreshing populated data never blanks the view.
- Component gates start no sibling service. Only `gate-seams` owns cross-component processes.
- Serving commands honour `$PORT`; database serving binds to loopback unless topology declares a
  public database surface.

## 4. Ownership map

| Path | Owner concern |
| --- | --- |
| `web/` | Vite/React analytical UI, URL state, generated API projection, charts, and virtualization |
| `api/` | FastAPI schemas, ingestion lifecycle, SQL persistence, aggregates, operations, and OpenAPI authority |
| `db` declaration | PostgreSQL runtime only; schema and indexes remain owned by API migrations |
| `dev-serving-host/` | Branch-declared serving infrastructure and released endpoint records |
| `seam/` | Live ingest, reconciliation, envelope, cache, and contract-wire proof |
| `scripts/` | Component-boundary tripwires |

## 5. The development loop

`just gate` = `gate-web` + `gate-api` + `gate-db` + `gate-dev-serving-host` + `gate-seams`.
Each component gate installs from its own frozen lock, proves its owned output, and starts no sibling.
The seam gate alone provisions an ephemeral PostgreSQL database, migrates and seeds it, starts the
API, runs network-only proofs, then tears every process down. Every `build.dev-loop` label carries a
command only; the serving-host bundle is the sole declared build destination.

## 6. Capability map

- Ingestion and run lifecycle: `api/src/ingestions/`, `api/src/runs/`, and
  `web/src/features/ingest/` plus `web/src/features/runs/`.
- Indexed event exploration: `api/src/events/` and `web/src/features/explore/`.
- Aggregate and cache semantics: `api/src/aggregates/`, `web/src/features/overview/`, and seam cache
  and reconciliation tests.
- State completeness: `web/src/dev/state-gallery.tsx` and mounted state components.
- Operations: API health, metrics, and structured logging modules.
- Deterministic proof data: `api/src/seed/` and the root `seed` recipe.

## 7. Idioms for firsts

- A new analytical resource: define API models and service semantics, emit OpenAPI, regenerate the
  web projection, add URL-owned filters and bounded rendering, then prove it over the seam.
- A new ingestion field: update validation and persistence in one transaction boundary, show its
  mapping and rejection states, extend both CSV fixtures, and reconcile accepted totals live.
- A new chart: derive one memoized series, mount tooltip/legend/unit/zero/partial states, expose the
  same data in an accessible table, and keep populated data visible during refresh.

## 8. Amendment procedures

A failing gate is met by fixing the code it judges, never by loosening the check. Amendments raise
what the gate proves and land with the mechanism that enforces the new rule. Keep this fragment
current whenever ownership, commands, or enforcement paths change.
