# ADR-0001: Use Next.js and TypeScript for the web app

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

CESR Buddy is a solo-developer build with no strong framework preference from the developer. The tech choices needed to optimise for:

- **Claude Code compatibility**: the assistant writes most of the code, so patterns it has seen frequently will produce fewer dead ends.
- **Supabase integration**: Supabase is the chosen backend, and its first-party documentation and starter kits are Next.js-first.
- **Solo maintenance**: the framework needs a mature ecosystem so that errors have searchable answers and libraries have Next.js examples.
- **Type safety**: the app moves structured data across several trust boundaries (extension → API → storage → database → UI) and handles sensitive data where wrong-field-to-wrong-place errors have real consequences.

SvelteKit and plain React + separate backend were considered. SvelteKit is technically nicer in several respects but has a thinner ecosystem, especially around Supabase helpers. Plain React with a separate backend doubles the operational surface for no gain on a solo build.

## Decision

Use **Next.js (App Router, latest stable)** with **TypeScript in strict mode** for the web app.

## Consequences

- Fast onboarding for Claude Code — Next.js + Supabase is one of the most heavily documented stacks in the ecosystem.
- Server Components allow most data fetching to happen without client-side boilerplate, reducing bundle size and attack surface.
- TypeScript's strict mode (with `noUncheckedIndexedAccess`) will catch a category of bugs at compile time that matter more in a PHI-handling app than they would in a throwaway project.
- Locks the project into the React ecosystem. Moving away later would be a rewrite, not a migration.
- Vercel-specific optimisations (image optimisation, middleware runtime) need to be used cautiously since the deployment target is a self-hosted Docker container, not Vercel. See ADR-0003.
