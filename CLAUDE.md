# CLAUDE.md — CESR Buddy

> This file is read automatically by Claude Code at the start of every session. It tells Claude what this project is, what conventions to follow, and what to avoid. Keep it current. When a decision is made that affects how code should be written, update this file before the next coding session.

---

## Project summary

**CESR Buddy** is a Chrome extension + web app that helps ophthalmologists on the GMC Portfolio Pathway (still colloquially "CESR") capture, organise, and audit evidence from FourteenFish into a GMC-ready submission bundle.

The full project brief is in `BRIEF.md` at the repo root. Read it if you need product context. This file is for how the code is written, not why.

**Audience reminder**: v1 is for the developer and invited testers (friends/colleagues on the same pathway). Not a public launch, but real users handling real portfolio data. UK GDPR applies from day one.

---

## Tech stack (locked)

### Web app
- **Framework**: Next.js (App Router, latest stable)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS
- **UI components**: shadcn/ui (copy-in components, not a dependency)
- **Forms**: react-hook-form + zod for validation
- **Backend**: Supabase (Postgres, Auth, Storage) — UK region
- **Auth**: Supabase Auth with Google OAuth provider only (v1)
- **OCR**: Tesseract.js, **client-side only** (see "Data handling rules" below)
- **PDF manipulation**: pdf-lib for assembly/export; pdfjs-dist for reading
- **Deployment target**: Self-hosted on an IONOS VPS in the UK, in Docker containers.
- **Containerisation**: Docker + Docker Compose. The Next.js app runs as a containerised Node service behind a reverse proxy on the same host.
- **Reverse proxy / TLS**: Caddy (auto-TLS via Let's Encrypt, minimal config). Alternative: Nginx + Certbot if Caddy is not preferred.
- **Process / orchestration**: Docker Compose is sufficient for v1. Do not introduce Kubernetes, Docker Swarm, or a PaaS layer.
- **Registry / deploy**: GitHub Actions builds the image on push to `main`, pushes to GitHub Container Registry (ghcr.io), and the VPS pulls the new image via an SSH-triggered `docker compose pull && docker compose up -d`.
- **Backups**: Next.js app is stateless — no app-level backups required. Database and file storage backups are Supabase's responsibility (verify their backup policy is enabled on the project).

### Chrome extension
- **Manifest**: v3
- **Language**: TypeScript
- **Build**: Vite with `@crxjs/vite-plugin` (or similar)
- **Communication with web app**: authenticated REST calls to the Next.js API routes, using a Supabase session token

---

## Repo layout

Monorepo with two packages. Use pnpm workspaces.

```
cesr-buddy/
├── apps/
│   ├── web/                  # Next.js web app
│   └── extension/            # Chrome extension
├── packages/
│   ├── shared/               # Shared types, curriculum constants, naming convention spec
│   └── phi-scan/             # Shared PHI regex logic (used by web and extension)
├── infra/
│   ├── docker/               # Dockerfile(s) for the web app
│   ├── compose/              # docker-compose.yml for the IONOS VPS
│   └── caddy/                # Caddyfile for reverse proxy + TLS
├── .github/
│   └── workflows/            # CI: build, typecheck, test, push image to ghcr
├── BRIEF.md                  # Product brief
├── CLAUDE.md                 # This file
├── docs/
│   └── adr/                  # Architecture Decision Records
├── package.json
├── pnpm-workspace.yaml
└── tsconfig.base.json
```

---

## Infrastructure

### Host
- **IONOS Cloud Server (VPS), UK region.**
- Single-host deployment. No load balancer, no multi-node setup in v1.
- SSH access via key only. Password authentication disabled on the host.
- UFW (or equivalent) firewall: only 22 (SSH), 80 (HTTP→HTTPS redirect), and 443 (HTTPS) exposed.

### Containers
- **web**: the Next.js app. Built from `infra/docker/Dockerfile` (multi-stage: build → runtime, running as non-root user, using Next.js `output: "standalone"` mode for a minimal runtime image).
- **caddy**: reverse proxy, TLS termination via Let's Encrypt. Reads `infra/caddy/Caddyfile`. Proxies to `web:3000`.

No Postgres container, no auth container, no storage container — those live in Supabase cloud (UK region).

### Deploy flow
1. Developer pushes to `main`.
2. GitHub Actions: runs `pnpm -r typecheck && pnpm -r lint && pnpm -r test`, then builds and pushes the Docker image to `ghcr.io/<user>/cesr-buddy-web:<sha>` and `:latest`.
3. Workflow SSHes into the VPS and runs `docker compose pull web && docker compose up -d web`.
4. Caddy continues running; only the app container is replaced. Health check on `/api/health` gates the rollout.

### Secrets
- **Never commit secrets.** `.env.example` in the repo lists required variables with dummy values.
- **Local dev**: `.env.local` (gitignored). Use Supabase's local dev keys.
- **Production**: secrets live in the IONOS host as environment variables passed into the container via `docker-compose.yml` referencing host env vars, or via a `.env` file on the host with restrictive permissions (`600`, owned by deploy user).
- **CI secrets** (ghcr token, SSH key, VPS host): GitHub Actions repository secrets.

### Observability (v1 minimum)
- **Logs**: Docker log driver set to `json-file` with rotation (`max-size: 10m`, `max-file: 3`). `docker logs web` is the primary debugging tool for v1. No log shipping service.
- **Uptime**: UptimeRobot (free tier) pinging `/api/health` every 5 minutes. Alert to developer email.
- **Error tracking**: Sentry (free tier), with PII scrubbing enabled. Never include file contents, OCR text, or user emails in error context.

### What Claude should assume when writing infra code
- Use official base images only (`node:22-alpine` for build, `node:22-alpine` or `gcr.io/distroless/nodejs22-debian12` for runtime).
- Pin versions in Dockerfiles (`FROM node:22.11-alpine`, not `node:latest`).
- Multi-stage builds always; the runtime image should not contain build tools or dev dependencies.
- Run containers as non-root.
- No `:latest` tag in production compose files — always the immutable SHA tag.

---

## Coding conventions

### TypeScript
- **Strict mode on**, including `noUncheckedIndexedAccess`.
- **No `any`**. Use `unknown` and narrow. If `any` is genuinely unavoidable, leave a comment explaining why.
- **Prefer type inference** over explicit annotations for local variables; use explicit types for function signatures and public APIs.
- **Zod schemas are the source of truth** for any data that crosses a trust boundary (user input, API responses, file metadata). Derive TS types from schemas with `z.infer`, do not maintain parallel definitions.

### React / Next.js
- **Server Components by default**. Use `"use client"` only when the component needs interactivity, browser APIs, or state.
- **Server Actions** for mutations where possible; fall back to route handlers (`app/api/*/route.ts`) for cases that need more control.
- **No page-level `useEffect` for data fetching** — fetch in Server Components.
- **File naming**: `kebab-case.tsx` for files, `PascalCase` for component exports.
- **Co-locate**: component, its styles, its tests, and its types in the same folder.

### General
- **Short, precise names over clever ones.** `getUserFiles` not `fetchUserDocumentCollection`.
- **Small modules.** If a file grows past ~300 lines, it's probably doing too much.
- **Comments explain *why*, not *what*.** The code shows what; comments cover decisions, trade-offs, and non-obvious constraints.
- **No commented-out code.** Delete it. Git has history.

### Error handling
- Throw on programmer errors (invariant violations). Return `Result<T, E>`-style discriminated unions for operational errors (upload failed, OCR timed out, file rejected by PHI scan).
- Never swallow errors silently. Log them with context, even if the user-facing message is simple.

---

## Data handling rules (non-negotiable)

These rules reflect UK GDPR obligations and the commitments in `BRIEF.md`. **Claude must not write code that violates them. If a task appears to require violating one, stop and ask.**

1. **PHI-flagged files never leave the browser.**
   - OCR runs client-side (Tesseract.js).
   - PHI regex scan runs client-side, on the OCR'd text, before any network request.
   - If the scan flags the file, the upload is blocked at the client. The file is not sent to the server, not held in staging, not logged, not stored.
   - The user must redact locally and re-submit. Only a file that passes the client-side scan is transmitted.

2. **User self-declaration is a required pre-upload step**, even when the regex scan passes. Both controls must succeed before upload.

3. **No PHI in logs.** File names, file contents, and OCR'd text must never appear in server logs, error messages sent to monitoring services, or analytics events. Log IDs and metadata only.

4. **Data residency.** The IONOS VPS is in a UK data centre. Supabase project must be in the London region. No other persistent stores are permitted. If a third-party service is proposed (logging, analytics, error tracking, email), verify it either offers a UK/EEA region or does not process PHI. Sentry must have PII scrubbing enabled.

5. **90-day retention.** Every persisted file must have a `last_modified_at` timestamp. A scheduled job (Supabase Edge Function or cron) purges files and metadata where `last_modified_at` is older than 90 days. Account deletion purges everything immediately.

6. **No third-party analytics with PII.** If analytics are added, use a privacy-respecting provider (e.g. Plausible, self-hosted) and never send user identifiers, file names, or content.

7. **No PHI in URLs or query strings.** Ever. Even temporarily, even in development.

---

## PHI scan specification

The shared `packages/phi-scan` module exports a single function:

```ts
type PhiScanResult =
  | { flagged: false }
  | { flagged: true; reasons: PhiReason[] };

type PhiReason =
  | { type: "nhs_number"; match: string; position: number }
  | { type: "dob_adjacent_date"; signal: string; date: string; position: number };

function scanForPhi(text: string): PhiScanResult;
```

### Rules

- **NHS number**: a 10-digit number, optionally formatted as `NNN NNN NNNN`. Match with `/\b\d{3}[ -]?\d{3}[ -]?\d{4}\b/g`, then apply the Modulus 11 checksum to reduce false positives. Only report matches that pass the checksum.
- **DOB-adjacent date**: a date matching common UK formats (`DD/MM/YYYY`, `DD-MM-YYYY`, `DD Mon YYYY`, `DD Month YYYY`) **preceded within 30 characters** by a DOB signal token.
- **DOB signal tokens** (case-insensitive, whole-word match): `DOB`, `D.O.B`, `D.O.B.`, `Date of Birth`, `Born`, `Birthdate`, `Birth Date`, `Born on`. This list lives in `packages/shared/src/phi-signals.ts` and can be extended without touching the scan logic.
- **Bare dates are not flagged.** Clinical letters are full of legitimate dates (appointment, procedure, referral, correspondence). Flagging them would drown users in false positives.

### Tests
Every PR touching PHI scan logic must update `packages/phi-scan/tests/fixtures/`:
- **Positive fixtures**: documents that *should* be flagged.
- **Negative fixtures**: documents that *should not* be flagged (especially clinical letters with non-DOB dates).

CI fails if fixtures don't cover changes.

---

## Curriculum as code

The Ophthalmology Portfolio Pathway curriculum is hard-coded in `packages/shared/src/curriculum.ts` as a typed data structure. Shape:

```ts
interface CurriculumDomain {
  id: string;              // stable integer index, e.g. 1..8
  title: string;           // e.g. "Oculoplastic, adnexal and lacrimal surgery"
  outcomes: LearningOutcome[];
}

interface LearningOutcome {
  code: string;            // stable SSG code, e.g. "SS4", "CA9", "PM11"
  description: string;     // from the SSG
  kind: "surgical" | "medical";  // surgical if code starts with SS or PS; otherwise medical
}
```

- **IDs are the SSG codes themselves** (`SS4`, `CA9`, `PM11`, etc). These are the stable identifiers used by the GMC, the naming convention, and the gap dashboard. Never invent alternative IDs.
- The source of truth is the GMC Ophthalmology SSG. Any change to the curriculum data must quote the relevant SSG section in the PR description.
- **Updates to the curriculum require a code change** and an ADR documenting what changed and why.
- The gap dashboard reads only from this file. No curriculum data in the database.

---

## Evidence strength classification (shared spec)

Gap detection is not a simple "is there any evidence for this code" check. The GMC SSG distinguishes between evidence *types* of different strength. The classifier and satisfaction logic live in `packages/shared/src/evidence-strength.ts`. See **ADR-0011** for the full rule set.

Summary of what Claude should assume:

- **Class A** (high strength): CBD, OSATS, DOPS workplace-based assessments; signed consultant testimonials; FRCOphth exam evidence (non-surgical outcomes only).
- **Class B strong**: referral / discharge letters.
- **Class B weak**: patient letters.
- **Letter-primary override** — only for outcomes in the set `{CA1, PM11, PM12}` plus `AER*` and `HPDP*` prefix families, Class B strong and weak are promoted to Class A. **`PM*` is not a letter-primary family** — only `PM11` and `PM12` specifically. Other `PM*` codes are ordinary medical outcomes.
- **Satisfaction**: surgical outcomes (`SS*`, `PS*`) need 2 Class A; medical outcomes (`CA*`, `PI*`, `PM*`, `HPDP*`, `BCS*`) need 1 Class A. Exams do not satisfy surgical outcomes.
- **Deterministic**: same inputs always produce the same output. The classifier is a pure function with no database access.

The fixture suite in `packages/shared/tests/evidence-strength-fixtures.ts` is mandatory. Every rule must have at least one positive and one negative fixture. CI fails if rules change without fixture updates. Before any change to this module, the relevant SSG section must be quoted in the PR.

---

## Naming convention (shared spec)

The extension applies a filename convention at capture time that the web app uses for auto-categorisation. This spec lives in `packages/shared/src/naming.ts` and is the canonical source. Both the extension and the web app import it.

**Format** (locked — matches the existing extension implementation and GMC-acceptable filenames):

```
<DESCRIPTOR> - <EVIDENCE_TYPE>.pdf
```

Where:
- `<DESCRIPTOR>` is one or more SSG codes joined by underscores, e.g. `CA9_PI2_IH7_AER14`.
- `<EVIDENCE_TYPE>` is a human-readable evidence type name, e.g. `CBD form`, `Referral letter`, `Discharge letter`, `Patient letter`, `OSATS`, `DOPS`, `Testimonial`, `FRCOphth Exam`.
- Extension is `.pdf` for outputs the extension produces; the web app also accepts `.doc`, `.ppt`, `.xls` on manual upload (GMC-permitted).

**GMC-forbidden characters** (must never appear in a filename): `\ / : * ? " < > |`. The shared spec exports a validator that rejects any filename containing these.

**Parsing**: the shared module exports `parseFilename(name): { codes: string[]; evidenceType: string } | null` and `formatFilename({ codes, evidenceType }): string`. The web app and extension both use these functions — do not reimplement filename parsing anywhere else.

If you change the naming convention, update both:
1. The shared spec, parser, serialiser, and validator.
2. The extension capture code.

And add an ADR noting the migration path for existing files in user portfolios.

---

## Testing

- **Unit tests**: Vitest. Co-located as `*.test.ts` alongside the code.
- **Integration tests**: Playwright for web app end-to-end flows. Minimum coverage: auth, upload (happy path), upload (PHI-flagged path), gap dashboard, export.
- **PHI scan tests**: the fixture suite in `packages/phi-scan/tests/` is mandatory and must pass before every commit.
- **Coverage target**: 80% on `packages/phi-scan` and `packages/shared`. No specific target elsewhere — test what's worth testing, skip the trivial.

---

## Commands

| Task | Command |
|---|---|
| Install deps | `pnpm install` |
| Dev (web app) | `pnpm --filter web dev` |
| Dev (extension) | `pnpm --filter extension dev` |
| Typecheck all | `pnpm -r typecheck` |
| Lint all | `pnpm -r lint` |
| Test all | `pnpm -r test` |
| Build all | `pnpm -r build` |

Before committing: `pnpm -r typecheck && pnpm -r lint && pnpm -r test`.

---

## Architecture Decision Records

Non-trivial decisions go in `docs/adr/` as numbered markdown files. Format: see `docs/adr/0000-template.md`.

Write an ADR when:
- Choosing between competing approaches where the trade-off is non-obvious.
- Making a decision that will be expensive to reverse.
- Locking in an external dependency, service, or API.

Do **not** write an ADR for:
- Minor refactors.
- Style preferences.
- Anything this file already answers.

---

## Things Claude should push back on

If a request from the user would result in any of the following, **stop and flag it before writing code**:

- Sending PHI-flagged file contents to the server (violates data handling rule 1).
- Adding a service, API, or dependency that does not offer a UK region.
- Storing file names, OCR text, or user data in logs or analytics.
- Bypassing the user's self-declaration or the regex scan.
- Adding an auth provider beyond Google for v1 (non-goal).
- Adding support for a second specialty or e-portfolio platform in v1 (non-goal).
- Building in-app redaction tooling (non-goal — redaction is the user's responsibility).
- Skipping tests for PHI scan logic or curriculum data.
- Introducing Kubernetes, Docker Swarm, or a PaaS layer for v1 (overkill for a single-host deployment).
- Running containers as root, using `:latest` tags in production, or baking secrets into images.
- Self-hosting Postgres, auth, or object storage (Supabase cloud handles these deliberately).
- Changing the curriculum data, evidence-strength rules, or letter-primary set without quoting the relevant GMC SSG section. The SSG is the source of truth; the code follows.
- Treating `PM*` as a letter-primary family. Only `PM11` and `PM12` are letter-primary; other `PM*` codes are ordinary medical outcomes. This is a specific correction the user has flagged — do not regress on it.

It is better to stop and confirm than to quietly write code that undermines a commitment in `BRIEF.md`.

---

## Things Claude should assume by default

- The user prefers concise, direct feedback and counter-arguments over agreement.
- British English spellings in user-facing copy (`organise`, `recognise`, `colour`).
- The user is technically competent in R/data.table, CSS/Elementor, and SVG/CorelDraw, and intermediate in web development. Explain framework-specific concepts (Next.js patterns, Supabase idioms) when first introduced; do not over-explain general programming.
- Short variable names are deliberate, not sloppy, when they are local and obvious in context.
- If the user shares code, the code is the reference point. Work with it rather than rewriting from scratch.
