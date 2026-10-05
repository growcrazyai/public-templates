# GrowCrazyAI Product Templates

Use-specific application templates for GrowCrazyAI projects. Each product was built on one of
the GrowCrazyAI tech lines and adds its own application code and content to that line's runtime.

These templates are a frozen snapshot. The tech lines they were built on continue to evolve
separately, so a product's runtime, launcher recipes and dev-server adapters reflect its line as
it was when the product was authored, not the line's current release.

| Tech line | Products |
|---|---|
| web-app | [ai-assistant](products/ai-assistant/), [booking-scheduling](products/booking-scheduling/), [course-learning](products/course-learning/), [crm-sales](products/crm-sales/), [developer-tool-console](products/developer-tool-console/), [internal-tools](products/internal-tools/), [invoicing-billing](products/invoicing-billing/), [marketplace-listings](products/marketplace-listings/), [online-store](products/online-store/), [project-task-management](products/project-task-management/), [saas-starter](products/saas-starter/), [team-workspace](products/team-workspace/) |
| content-site | [agency-services](products/agency-services/), [blog-newsletter](products/blog-newsletter/), [business-landing](products/business-landing/), [docs-kb](products/docs-kb/), [event-announcement](products/event-announcement/), [launch-waitlist](products/launch-waitlist/), [portfolio](products/portfolio/) |
| data-app | [ai-data-analyst](products/ai-data-analyst/), [analytics-dashboard](products/analytics-dashboard/), [financial-planning](products/financial-planning/) |
| mobile-app | [field-ops](products/field-ops/), [mobile-companion](products/mobile-companion/) |

[Machine-readable catalogue](products/catalog.json).

| Line | Development frontend | API | Persistence |
|---|---|---|---|
| web-app | Next | TypeScript / Express, tsx watcher | MongoDB |
| content-site | Astro | Astro routes | Source content |
| data-app | Vite / React | Python / FastAPI, Uvicorn reload | PostgreSQL |
| mobile-app | Expo Metro web | TypeScript / Express, tsx watcher | MongoDB |

## Local development

Each product carries its own Nix environment, `sdlc.toml` and `justfile`. Workspace
preparation installs dependencies from committed lockfiles, and `just serve-<component>`
starts the framework development servers. Quality checks are available through
`just gate-*` and `just gate`. Each product's `environment.md` describes its runtime and
connection contract.

This repository contains source. A Git push does not publish or activate catalogue releases.

## History

The tech-line sources previously published here remain in Git history at
[`26c77ee`](https://github.com/growcrazyai/public-templates/tree/26c77ee). The retired
`general-purpose` line is at
[`158e3c4`](https://github.com/growcrazyai/public-templates/tree/158e3c4/general-purpose).
