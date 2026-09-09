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

Execution happens in the project workspace selected by the serving platform. The `site` component
uses the declared Node, pnpm, and Brave browser toolchain; `dev-serving-host` uses Bun. Dependencies are
installed locally from committed lockfiles, with no reliance on global packages or remote runtime
assets.

Use `just gate-site` for the isolated Astro checks, `just gate-dev-serving-host` for the serving
infrastructure bundle, and `just gate-seams` for live route and Lighthouse proof. `just gate` runs
the complete line. Each component gate starts no sibling service; the seam gate owns and stops the
site process it exercises.

The SDLC serving host invokes `just serve-site`. It honours the platform-provided `PORT`; its
fallback exists only for local convenience. The site has no cross-component connection. The
declared serving host releases the built site inside the selected workspace, and the platform's
runtime tools expose its preview.

The available tools are exactly those declared in `sdlc.toml`. Do not rely on global packages,
undeclared host binaries, an already-running service, or network-fetched page assets during gates.
Install project dependencies only inside their owning component.

Ask the runtime environment for preview addresses, assigned ports, process state, and any injected
values. Secrets, access tokens, transient addresses, process identifiers, and current port
assignments must never be committed.
