# ADR-0003: Self-host on IONOS VPS with Docker, not Vercel

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

The Next.js app needs somewhere to run. The brief commits to UK hosting for all infrastructure, not just persistent data.

Two options were seriously considered:

- **Vercel** — the default deployment target for Next.js. Zero-config deploys, preview environments, excellent developer experience. However, Vercel does not offer a UK compute region; the closest is Frankfurt (`fra1`) or Dublin (`dub1`). Data processed by the app would transit EEA infrastructure. Under UK GDPR this is legally permitted (EU adequacy decision, UK recognition of EEA countries), but the brief's "UK hosting" claim would need to be softened to "UK/EEA hosting."

- **IONOS Cloud Server (VPS) with Docker** — the developer already has an IONOS VPS provisioned in a UK data centre. Full control, UK-only compute, but requires building and maintaining a deploy pipeline.

The decisive factor was the brief. The user base — ophthalmologists uploading career-defining portfolio evidence — will care about where their data is processed. "All UK" is a materially cleaner answer than "UK data, EEA compute, let me explain." Softening the brief's hosting claim is a concession the project does not need to make.

Vercel would get the first deploy shipped faster. It would not make subsequent deploys faster. The cost of the IONOS pipeline is front-loaded (4–8 hours of setup) and amortises over the project's lifetime.

## Decision

Deploy the Next.js app as a **Docker container on the IONOS VPS in the UK**. Use **Docker Compose** for orchestration, **Caddy** as the reverse proxy and TLS terminator, and **GitHub Actions** to build images, push to **GitHub Container Registry**, and deploy via SSH to the VPS.

Explicitly rejected: Kubernetes, Docker Swarm, any PaaS layer (Coolify, Dokku, etc.) for v1. Single-host, single-container deployment is sufficient.

## Consequences

- UK-only hosting claim in the brief remains true.
- Operational responsibility increases: TLS renewal (mitigated by Caddy's auto-TLS), container health monitoring, log rotation, OS patches on the VPS.
- Preview deploys for every branch (a Vercel default) are not available. Testers see the `main` branch or nothing. If preview environments become valuable, revisit.
- Vercel-specific Next.js features (image optimiser running on their edge, middleware on their runtime) must be avoided or implemented in portable ways.
- The IONOS server is already paid for, so there is no additional compute cost.
- If the project fails the "simple first deploy" test — if setting up the pipeline becomes a multi-week distraction from building features — revisit Vercel with an updated brief. Stubbornness on infrastructure is not a virtue.
