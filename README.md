# GrowCrazyAI Public Templates

Source templates for GrowCrazyAI projects. The four tech lines are top-level directories; product templates live under `products/`.

| Line | Development frontend | API | Persistence |
|---|---|---|---|
| [web-app](web-app/) | Next | TypeScript / Express, tsx watcher | MongoDB |
| [content-site](content-site/) | Astro | Astro routes | Source content |
| [data-app](data-app/) | Vite / React | Python / FastAPI, Uvicorn reload | PostgreSQL |
| [mobile-app](mobile-app/) | Expo Metro web | TypeScript / Express, tsx watcher | MongoDB |

## Product templates

Each product inherits its hosting line's runtime, launcher recipes and dev-server adapters. Product-specific application code and content stay in the product tree.

| Tech line | Products |
|---|---|
| web-app | [ai-assistant](products/ai-assistant/), [booking-scheduling](products/booking-scheduling/), [course-learning](products/course-learning/), [crm-sales](products/crm-sales/), [developer-tool-console](products/developer-tool-console/), [internal-tools](products/internal-tools/), [invoicing-billing](products/invoicing-billing/), [marketplace-listings](products/marketplace-listings/), [online-store](products/online-store/), [project-task-management](products/project-task-management/), [saas-starter](products/saas-starter/), [team-workspace](products/team-workspace/) |
| content-site | [agency-services](products/agency-services/), [blog-newsletter](products/blog-newsletter/), [business-landing](products/business-landing/), [docs-kb](products/docs-kb/), [event-announcement](products/event-announcement/), [launch-waitlist](products/launch-waitlist/), [portfolio](products/portfolio/) |
| data-app | [ai-data-analyst](products/ai-data-analyst/), [analytics-dashboard](products/analytics-dashboard/), [financial-planning](products/financial-planning/) |
| mobile-app | [field-ops](products/field-ops/), [mobile-companion](products/mobile-companion/) |

[Machine-readable inheritance catalogue](products/catalog.json).

Run `python3 -m unittest discover -s harness -p test_dev_loop_source.py -v` with Python 3.11+ and `just` on PATH to check all 28 units. The harness checks shared files, builds real launchers, and verifies workspace/state admission with stubbed server executables. It rejects quality commands in dev serving. These checks do not run application quality gates or establish live acceptance for every product.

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
