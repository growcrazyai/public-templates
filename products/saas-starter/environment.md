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

Execution happens in the project workspace on the host selected by the serving platform. The `web` and `api` slices use the declared Node and pnpm toolchains; `db` uses the declared MongoDB runtime. Dependencies are installed independently inside each code slice from its committed lockfile.

Use `just gate-web`, `just gate-api`, and `just gate-db` for isolated component checks. Use `just gate` for the complete product, including network seam tests. Code-slice gates do not start sibling services. `just seed` resets the notes, account, organization, subscription, invoice, and event-ledger fixtures.

The SDLC serving host invokes `just serve-web`, `just serve-api`, or `just serve-db`. Every serving recipe uses the platform-provided `PORT`; local port fallbacks are conveniences only and are never deployment authority. The browser reaches the API through the web slice's same-origin `/api` proxy. The web server receives the provider location through `API_URL`; the API receives database custody through `MONGO_URL`.

The serving platform exposes previews and reports their current URLs. Ask the runtime environment for preview URLs, assigned ports, process state, and connection values instead of recording them here.

The available tools are those declared in `sdlc.toml`. Do not rely on global packages, Docker, undeclared host binaries, or a service that the current command did not start. Install project dependencies only within the relevant slice.

The seeded owner signs in with `owner@example.test` and `correct-horse-battery-staple`. The other account fixtures use the same password: `admin@example.test` is unverified, `member@example.test` is disabled, and `viewer@example.test` has read-only membership. `valid-verification-token` and `valid-reset-token` exercise the corresponding single-use flows after a reset. Re-run `just seed` to restore consumed tokens and the two seeded organizations.

Authentication delivery is an injected `AuthDeliveryAdapter`; the product includes verification and password-reset templates while the live email provider remains deployment-owned. Billing uses the included signed local provider adapter so checkout, portal, webhook ordering, and idempotency execute without provider credentials.

API Zod schemas are the wire authority. `api/contracts/openapi.json` is generated from them, copied to `web/contracts/api.openapi.json`, and projected into `web/lib/api/generated/schema.d.ts`. Cross-slice imports and direct environment reads outside `web/lib/env.ts` and `api/src/config/env.ts` are rejected by the gates.

Secrets, access tokens, transient URLs, process identifiers, and assigned ports belong to runtime tools and environment injection. Never commit them.

Normal API startup initializes only a positively identified pristine database, then records
completion. Subsequent releases retain customer data. `just seed` is an explicit destructive
fixture reset for disposable local/test data and is not part of normal release or restart.
