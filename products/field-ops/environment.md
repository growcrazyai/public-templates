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

The `app` and `api` components use their declared Node and pnpm toolchains; `db` uses the
declared MongoDB runtime. Install dependencies independently from each component lockfile.
Component gates start no sibling service. The seam gate alone starts, seeds, proves, and
stops its own MongoDB and copied API processes.

Use `just gate-app`, `just gate-api`, and `just gate-db` for isolated checks. Use `just gate`
for both component and live network proofs. The host starts the web export with `just serve-app`, the
copied provider with `just serve-api`, and MongoDB with `just serve-db`; all consume the
platform-provided `PORT`. `just seed`
resets six jobs, 48 ordered checklist steps, two field users, and the capture fixture.

Native builds read `EXPO_PUBLIC_API_BASE_URL`, a public absolute HTTP(S) URL without
credentials. Browser builds use their own origin; the app server proxies `/api` to its
injected server-only `API_URL`. Runtime services, preview URLs, assigned ports, and
secrets remain environment-injected rather than committed.

API Zod schemas remain the wire authority. `api/contracts/openapi.json` is copied verbatim
to `app/contracts/api.openapi.json`, which generates the app-owned TypeScript projection.
The app never imports API source or backend types. Its AsyncStorage cache contains successful
job queries, while the separate outbox persists bounded checklist updates and their sync state.

`expo export` proves deterministic Metro bundles for iOS and Android, not signed native
builds or device behavior. Use a local device/development build to try deep links, native
back, keyboard movement, haptics, system bars, and screen-reader behavior.

Normal API startup initializes only a positively identified pristine database, then records
completion. Subsequent releases retain customer data. `just seed` is an explicit destructive
fixture reset for disposable local/test data and is not part of normal release or restart.
