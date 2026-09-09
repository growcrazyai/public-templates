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

Execution happens in the project workspace selected by the serving platform. `web` uses the
declared Node and pnpm toolchain; `api` uses its declared Python, uv, and Node tools; the `db` node
uses PostgreSQL; and `dev-serving-host` uses Bun. Dependencies remain local to their owning
components and come from committed lockfiles.

Use `just gate-web`, `just gate-api`, `just gate-db`, and `just gate-dev-serving-host` for isolated
component proof. `just gate-seams` owns an ephemeral PostgreSQL process plus the API process and
proves the live ingest-to-aggregate contract. `just gate` runs the complete line. Component gates
start no sibling service.

The SDLC serving host invokes `just serve-web`, `just serve-api`, or `just serve-db`. Every
recipe honours the platform-provided `PORT`; fallbacks exist only for local convenience. The
database binds to loopback because it is not a declared public surface. `API_URL` connects the web
runtime to the API through the same-origin `/api` path, while `DATABASE_URL` connects the API to
PostgreSQL and is read only in `api/src/config.py`.

Use `just seed` to migrate, erase, and rebuild the deterministic 600-event and seven-run data set.
The API's committed OpenAPI document is authoritative; its web copy and generated declaration must
be regenerated after provider schema changes. The declared serving host releases selected built
components inside the workspace, and the platform's runtime tools expose their previews.

The available tools are exactly those declared in `sdlc.toml`. Do not rely on global packages,
undeclared host binaries, an already-running database or API, or network-fetched runtime assets
during gates. Ask the runtime environment for preview addresses, assigned ports, process state,
connection values, and injected configuration. Never commit secrets, access tokens, transient
addresses, process identifiers, or current port assignments.

Normal API startup initializes only a positively identified pristine database, then records
completion. Subsequent releases retain customer data. `just seed` is an explicit destructive
fixture reset for disposable local/test data and is not part of normal release or restart.
