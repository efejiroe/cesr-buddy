# ADR-0009: Use a monorepo with pnpm workspaces

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

CESR Buddy has two deployable units: the Chrome extension (already partly built) and the Next.js web app (to be built). These units share:

- **Types** for file metadata, curriculum structure, and API payloads.
- **The naming convention spec**: the extension produces files with a specific filename pattern that the web app parses.
- **The PHI regex logic**: potentially useful in both contexts even if only currently needed in the web app.
- **Curriculum data**: less obviously needed in the extension, but keeping it accessible avoids future duplication.

Two options:

- **Separate repos** — each unit is independent, but shared code must be duplicated or extracted into a separately versioned npm package. For a solo developer, publishing and versioning a private npm package is overhead that returns little.
- **Monorepo** — both units live in one repo with shared code in sibling packages. One `pnpm install`, one place to change the naming convention, no version skew between extension and web app.

For a two-unit project with meaningful shared code and a single developer, the monorepo overhead is minimal and the synchronisation benefit is real. The standard objection to monorepos — coordination cost across many teams — does not apply here.

## Decision

Use a **pnpm workspaces monorepo** with the structure documented in `CLAUDE.md`:

```
apps/web          — Next.js web app
apps/extension    — Chrome extension
packages/shared   — Types, curriculum, naming convention
packages/phi-scan — PHI regex logic
infra/            — Dockerfiles, Compose, Caddy config
```

## Consequences

- Changes to shared code (types, curriculum, naming convention) are type-checked across both deployable units in a single `pnpm -r typecheck` run.
- No npm package publishing pipeline needed for shared code.
- `pnpm` (not `npm` or `yarn`) is the required package manager. The developer must install pnpm. CI must use pnpm.
- CI must build and test all packages; `pnpm -r <command>` runs commands across all packages.
- The extension and web app can be versioned independently via their `package.json` files. Shared packages have no external version — they exist only within the monorepo.
- If either deployable unit grows complex enough to warrant a separate repo later, extraction is straightforward but not free (git history, CI, shared-code versioning). Deferred until there is a concrete reason.
