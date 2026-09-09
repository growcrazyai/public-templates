# GrowCrazyAI Public Templates

Source templates for GrowCrazyAI projects. Each top-level directory is a tech line.

| Line | Development frontend | API | Persistence |
|---|---|---|---|
| [web-app](web-app/) | Next | TypeScript / Express, tsx watcher | MongoDB |
| [content-site](content-site/) | Astro | Astro routes | Source content |
| [data-app](data-app/) | Vite / React | Python / FastAPI, Uvicorn reload | PostgreSQL |
| [mobile-app](mobile-app/) | Expo Metro web | TypeScript / Express, tsx watcher | MongoDB |

## Local development

The source-owned Nix environment supplies each line's toolchain. Workspace preparation
installs dependencies from committed lockfiles. The SDLC local loop watches source,
builds a resident-workspace launcher, and releases it to the local dev host. The host
invokes `just serve-<component>` with the workspace, port and connection bindings.
Framework servers watch application source and reload it.

The `dev-loop` build commands only package launchers. They do not run lint, tests,
formatting checks, dependency installs, production frontend builds or native exports.
Those checks remain separately available through `just gate-*` and `just gate`.
The serving-host component has a small bundle-build command independent of its test gate.
Database first-use initialization preserves the existing component-state ownership.

Data and mobile keep browser API traffic on the frontend origin through their dev-server
proxies. Each line's `environment.md` describes its runtime and connection contract.

The declarations use the released `build_inputs` syntax, including exclusions for
pnpm probe files and generated caches. They do not require the separate component-watch
schema migration.

## Verification and publication

The candidate commands were exercised in disposable E2B instances for launcher and
serving-host bundle construction, development-server startup, external preview access,
API routing, and changed frontend/API source responses. The complete SDLC/Pulumi cycle
has not been rerun for this revision. Browser WebSocket/HMR interaction and all quality
gates were not re-exercised in that focused check.

This repository contains source. A Git push does not replace immutable prepared E2B
images or publish/activate catalogue releases. Existing projects use their pinned source
and release identities.

## Retired line

`general-purpose` is superseded by `web-app` for new general web application projects.
The old line used Next, a Rust API and MongoDB for a notes scaffold; the replacement
uses the verified TypeScript API and local dev-host path. This is a replacement of the
starter line, not an automatic migration of existing applications or their data.

The old source remains available in Git history at
[`158e3c4`](https://github.com/growcrazyai/public-templates/tree/158e3c4/general-purpose).
