# ADR-0002: Use Supabase (cloud, UK region) for database, auth, and storage

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

CESR Buddy needs a database, authentication, and file storage. As a solo-developer project handling UK GDPR-relevant data, the build needs to:

- Minimise operational burden (no time for patching auth servers or monitoring Postgres backups).
- Keep persistent data in the UK.
- Provide strong auth primitives (OAuth, session management) without custom implementation.
- Integrate well with the chosen Next.js + TypeScript stack.

Three options were considered:
- **Supabase cloud (UK region)** — managed service, London region available.
- **Self-hosted Supabase (open-source, on IONOS)** — full control, no vendor dependency, but adds Postgres operations, auth security patching, and storage reliability to the developer's plate.
- **Roll own (Postgres + NextAuth + S3-compatible storage)** — maximum flexibility, maximum work.

The decisive factor was that self-hosting auth and database introduces attack surface that a solo developer cannot monitor or patch promptly. A missed CVE in a self-hosted auth server for a PHI-handling app is a materially different risk than the same miss on a personal blog.

## Decision

Use **Supabase cloud**, with the project provisioned in the **London (UK) region**. Use Supabase for:
- Postgres database (with Row-Level Security).
- Authentication (Google OAuth — see ADR-0005).
- Object storage for stored files.

## Consequences

- UK data residency preserved for all persistent data.
- Supabase's operational team handles backups, security patches, and uptime — responsibilities a solo developer cannot discharge reliably.
- Introduces a vendor dependency. If Supabase changes pricing, closes the UK region, or degrades service, migration is a significant piece of work.
- The Next.js app is stateless from a data perspective — all state lives in Supabase. This simplifies the compute layer (see ADR-0003) and means the Docker container on IONOS can be replaced without data loss concerns.
- Supabase's free tier is expected to cover the friends-and-testers phase. Scaling concerns are deferred.
- Row-Level Security policies become the primary access control mechanism. Every table touching user data must have RLS enabled and tested. This is a non-negotiable implementation commitment.
