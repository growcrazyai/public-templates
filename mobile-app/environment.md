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

Execution happens in the project workspace selected by the serving platform. The `app` and copied
`api` components use their declared Node and pnpm tools; `db` uses MongoDB and mongosh; and
`dev-serving-host` uses Bun. Dependencies are installed independently from each committed lockfile
and remain inside their owning component.

Use `just gate-app`, `just gate-api`, `just gate-db`, and `just gate-dev-serving-host` for isolated
component proof. `just gate-seams` alone starts, seeds, proves, and stops ephemeral MongoDB and API
processes. `just gate` runs the complete line. Component gates start no sibling service.

The app gate exports iOS, Android, and browser-previewable web bundles. The host starts web preview
with `just serve-app`, the copied API with `just serve-api`, or MongoDB with `just serve-db`; each
honours the platform-provided `PORT`, and local fallbacks are conveniences only. The database binds
to loopback because it is not a declared public surface. The declared serving host releases the
selected built surface inside the workspace, and the platform's runtime tools expose its preview.

`just seed` resets the deterministic 18-note fixture. Native builds read `EXPO_PUBLIC_API_BASE_URL`, a public absolute HTTP(S) address without
credentials. Browser builds use their own origin; the app server proxies `/api` to its
injected server-only `API_URL`.
The API's Zod schemas and committed OpenAPI file remain wire authority; the app contract copy
generates its own TypeScript projection and never imports backend source.

The available tools are exactly those declared in `sdlc.toml`. Do not rely on global packages,
undeclared host binaries, or already-running services. The AsyncStorage cache contains successful
note queries only; mutation state, queued writes, and secrets are never persisted. Ask the runtime
environment for preview addresses, assigned ports, process state, connection values, and injected
configuration. Never commit secrets, access tokens, transient addresses, process identifiers, or
current port assignments.

Native exports prove deterministic bundles, not signed builds or device behaviour. Use a local
device or development build to try deep links, native back, keyboard movement, haptics, system bars,
and screen-reader behaviour.

Normal API startup initializes only a positively identified pristine database, then records
completion. Subsequent releases retain customer data. `just seed` is an explicit destructive
fixture reset for disposable local/test data and is not part of normal release or restart.
