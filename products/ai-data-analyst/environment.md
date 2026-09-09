# Environment

The source-owned `shell.nix` realizes the complete `sdlc.toml` tool set with Node 24.20.0
and pnpm 11.25.0. Once the runtime supplies its pinned Bash through `NIX_BUILD_SHELL`,
run `nix-shell shell.nix --run 'just gate'` for local checks. The hosted runtime establishes
this same environment before starting `sdlc dev`.

The SDLC development loop owns customer serving. Its generated launcher binds the actual
materialized workspace, application PATH, and E2B instance; rebuild launchers in each new
instance. The host supplies `SDLC_WORKSPACE_ROOT`, `SDLC_COMPONENT_STATE_DIR`, and `PORT`.
The `just serve-*` recipes are host entrypoints, not commands to start a separate customer
preview. Use the platform's released endpoint and loop status to inspect the running app.
Pulumi state and its credentials remain in the project's platform integration; never replace
an existing backend or passphrase to restart a development session.

The `dev-serving-host` component uses its declared Bun toolchain to release selected built
application surfaces inside the platform workspace. `just gate-dev-serving-host` proves that
component in isolation, and the root `just gate` includes it before live seam proof. Preview
addresses, assigned ports, and process state remain runtime-owned values and are never committed.

Execution happens in the project workspace selected by the serving platform. Runtime capabilities
and available tools are exactly those declared in `sdlc.toml`; dependencies stay inside their
owning components. Do not rely on global packages, undeclared host binaries, or already-running
services.

The serving platform exposes previews and reports their current addresses. Ask the runtime
environment for preview addresses, assigned ports, process state, connection values, and injected
configuration. Never commit secrets, API keys, access tokens, transient addresses, process
identifiers, or current port assignments.

`web`, `api`, and the PostgreSQL `db` node are independently installable. Run each component's
declared `dev-loop` gate before serving the whole topology; component gates start no siblings.

The serving host assigns `PORT` and invokes `just serve-web`, `just serve-api`, or
`just serve-db`; their local defaults apply only when `PORT` is absent. `API_URL` is read by the
web runtime server and exposed to browser code only as
the same-origin `/api` path. `DATABASE_URL` is the api-to-db connection and is read only in
`api/src/config.py`.

Use `just seed` to migrate, erase, and rebuild the deterministic 600-event/seven-run local data
set. Use `just gate` for all slice, runtime, contract, and live ingest-to-aggregate proofs.

The API OpenAPI file is authoritative. The web contract copy and generated declaration must be
regenerated after provider schema changes; both component gates refuse drift.

Normal API startup initializes only a positively identified pristine database, then records
completion. Subsequent releases retain customer data. `just seed` is an explicit destructive
fixture reset for disposable local/test data and is not part of normal release or restart.
