# Environment

This workspace is one project on the SDLC platform, born from the
general-purpose template line. It is developed and released through the
platform; it is not a free-standing repository whose conventions you
infer from its manifests.

## Constitution

`AGENTS.md` at the workspace root is this project's constitution. Read it
before acting. Nothing in this file overrides it, and nothing in this
file repeats it.

## Definition of done

The project declares one build under the `dev-loop` label; its command is
`just gate`. That label is the single definition of done: work is
finished when the gate passes, and the platform observes this label as
the project's health. Nothing else — a running dev server, a passing
subset, a clean compile — is evidence of done.

## The platform's development loop

The `sdlc` CLI on PATH runs the platform's development loop: `sdlc dev`
watches the workspace, rebuilds exactly the declared builds whose inputs
you touched, and admits each surviving outcome as a release on the
branch's infrastructure. This is how your edits reach the platform.
Watch-mode conveniences — `just dev`, a framework's own dev server such
as `npm run dev` — are inner-loop feedback at most: they never gate,
never release, and never count as done.

## Placement

Every concern lives in the directory `module-map.json` names. Consult the
map before creating a file; generated code lands in its mapped home, not
beside unrelated code.
