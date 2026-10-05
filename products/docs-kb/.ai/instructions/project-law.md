# Project law

## 1. Preamble

The gate is the law. `just gate` is the definition of done: a change is finished when the gate
passes, and not before. A refusal by a check is total within that check's stated scope; a tripwire
catches the direct form of a violation, not every conceivable disguise. A passing run means exactly
that the checks that ran passed.

## 2. Enforcement-strength map

| Claim | Mechanism |
| --- | --- |
| The site imports no sibling source | `scripts/check-boundary.mjs` at the start of `gate-site` and `gate-seams` |
| Astro content and components type-check | `pnpm check` in `site/` |
| Source style holds | `pnpm lint` and `pnpm format:check` in `site/` |
| Component behaviour holds | `pnpm test` in `site/` |
| The production site builds and precompresses | `pnpm build` and `pnpm precompress` in `gate-site` |
| Asset and page budgets hold | `pnpm budget` in `gate-site` |
| Public routes work live | `gate-seams` starts the built site and runs `seam/` against it |
| Accessibility and performance budgets hold | Lighthouse CI in `gate-seams` |
| Serving infrastructure is releasable | `gate-dev-serving-host` builds and tests the Bun component |

## 3. Invariants

- Content enters through the typed Astro collections and `site/src/content-source.ts`; page modules
  do not invent a second content model.
- Canonical URLs, discovery documents, and structured metadata use the shared URL and metadata
  helpers.
- No URL versioning appears in a page, endpoint, test, or generated document.
- Serving commands honour `$PORT`; a fallback is local convenience, never deployment authority.
- Unmounted code is a failure, not richness: every retained component is rendered by a page or an
  executable state surface.
- Media is locally controlled, carries useful alternative text, and passes the checked budgets.

## 4. Ownership map

| Path | Owner concern |
| --- | --- |
| `site/` | Astro pages, layouts, content, interactive islands, discovery output, and visual tokens |
| `dev-serving-host/` | Branch-declared serving infrastructure and released endpoint records |
| `seam/` | Built-route, request-time, accessibility, and performance proof |
| `scripts/` | Component-boundary tripwires |

## 5. The development loop

`just gate` = `gate-site` + `gate-dev-serving-host` + `gate-seams`. The site gate proves the slice
alone from a frozen install through its production output. The serving-host gate proves its bundle
and realization tests. The seam gate builds once more, owns a temporary production server, checks
every public surface, and tears the process down. The platform runs the site's `build.dev-loop`
recipe to package its resident-workspace launcher and releases it onto the declared serving
host. Infrastructure uses `build.bundle`. Serving starts Astro's development watcher without
preparation or quality gates; dependencies come from workspace preparation. Quality gates
remain explicit verification. Component `watch` policy owns source triggers.

## 6. Capability map

- Content shape and relationships: `site/src/content.config.ts` and `site/src/content-source.ts`.
- Rendering and navigation: Astro layouts, pages, and components under `site/src/`.
- Request-time form and search behaviour: API routes under `site/src/pages/api/` and their islands.
- Discoverability: canonical, robots, sitemap, feed, social image, and JSON-LD helpers.
- Cross-surface proof: network-only tests in `seam/`; page budgets in the site scripts.

## 7. Idioms for firsts

- A new editorial type: add its collection schema, deterministic entries, source query, archive or
  detail route, metadata, and built-route seam in one change.
- A new interactive form: define the shared schema, mount labelled fields and complete feedback
  states, add its request-time route, then exercise success and refusal over the live seam.
- A new visual primitive: use semantic tokens, mount it on a real page, and prove narrow, medium,
  wide, light, dark, keyboard, and reduced-motion behaviour where applicable.

## 8. Amendment procedures

A failing gate is met by fixing the code it judges, never by loosening the check. Amendments raise
what the gate proves and land with the mechanism that enforces the new rule. Keep this fragment
current whenever ownership, commands, or enforcement paths change.
