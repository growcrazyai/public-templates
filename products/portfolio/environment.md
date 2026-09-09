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

The `site` slice uses the declared Node and pnpm toolchain. Installations are local and frozen
from `site/pnpm-lock.yaml`; no global package or remote runtime asset is required.

`just gate-site` checks the slice in isolation. `just gate-seams` builds and starts the emitted
standalone server on an ephemeral port, then checks the public pages and request-time routes.
`just gate` runs both. The gate does not rely on an already-running service.

The host uses `just serve-site` to start the production build and honours the platform-provided `PORT`. The local
fallback is only a convenience. The site has no sibling service and no connection environment.
Runtime secrets, transient preview URLs, assigned ports, and process identifiers must not be
committed.
