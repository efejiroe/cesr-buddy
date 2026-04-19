# CESR Buddy — Task Checklist

Sessions completed so far: repo scaffolding, shared packages, Next.js install, extension build config.

---

## Curriculum data

- [ ] Populate `packages/shared/src/curriculum.ts` — enter all 8 domains and every learning outcome from the GMC Ophthalmology SSG. PR description must quote SSG sections.

---

## Infrastructure

- [ ] `infra/docker/Dockerfile` — multi-stage build (node:22-alpine builder → minimal runtime), non-root user, `output: standalone` copy pattern
- [ ] `infra/compose/docker-compose.yml` — `web` and `caddy` services; immutable SHA image tag (not `:latest`); secrets from host env
- [ ] `infra/caddy/Caddyfile` — auto-TLS via Let's Encrypt, reverse-proxy to `web:3000`
- [ ] `.github/workflows/ci.yml` — jobs: typecheck → lint → test → build image → push to ghcr.io → SSH deploy to IONOS VPS
- [ ] Verify IONOS VPS firewall: only ports 22, 80, 443 open *(manual — see guide below)*
- [ ] Configure UptimeRobot to ping `/api/health` every 5 minutes *(manual — see guide below)*

---

## Linting

- [ ] Add ESLint to `apps/web` (`eslint-config-next`, rule: no `any`, no bare `console.log`)
- [ ] Add ESLint scripts to all packages that have TypeScript source
- [ ] Confirm `pnpm -r lint` passes clean before first commit

---

## Supabase project setup

- [ ] Provision Supabase project in the **London (UK) region** *(manual — see guide below)*
- [ ] Enable Google OAuth provider in Supabase Auth dashboard *(manual — see guide below)*
- [ ] Verify backup policy is enabled on the Supabase project *(manual — see guide below)*
- [ ] Add real keys to `.env.local` (never commit)

---

## Web app — Auth

- [ ] Install `@supabase/supabase-js` and `@supabase/ssr` in `apps/web`
- [ ] `src/lib/supabase/server.ts` — server-side Supabase client (using cookies)
- [ ] `src/lib/supabase/client.ts` — browser-side Supabase client
- [ ] `src/middleware.ts` — session refresh on every request; redirect unauthenticated users to `/login`
- [ ] `src/app/login/page.tsx` — Google sign-in button, no other providers
- [ ] `src/app/auth/callback/route.ts` — OAuth callback handler (exchange code for session)
- [ ] Sign-out action (Server Action or route handler)
- [ ] Confirm no localStorage-based session handling anywhere

---

## Database schema

- [ ] `files` table — `id`, `user_id`, `storage_path`, `original_name`, `parsed_codes`, `evidence_type`, `last_modified_at`, `created_at`; RLS: user sees only own rows
- [ ] `file_outcome_mappings` table — `file_id`, `outcome_code`; many-to-many; RLS enforced
- [ ] Row-Level Security enabled and tested on every table that holds user data
- [ ] 90-day purge job — Supabase Edge Function or pg_cron: `DELETE WHERE last_modified_at < NOW() - INTERVAL '90 days'`; runs daily; alert on failure
- [ ] Account-deletion trigger — purge all user files and metadata immediately on account delete

---

## Web app — File upload (manual documents)

- [ ] Install `tesseract.js`, `pdfjs-dist`, `react-hook-form`, `zod`
- [ ] Upload UI — drag-and-drop or file picker; accepts `.pdf`, `.doc`, `.ppt`, `.xls` only
- [ ] Self-declaration checkbox — must be ticked before any scan or upload proceeds (primary PHI control)
- [ ] Client-side OCR — run Tesseract.js in-browser on scanned PDFs; load lazily only when needed
- [ ] PHI scan — run `scanForPhi` from `@cesr-buddy/phi-scan` on OCR'd text; block upload and show flagged reasons if positive
- [ ] Upload to Supabase Storage (only files that pass both self-declaration and scan)
- [ ] Write file metadata row to `files` table; set `last_modified_at`
- [ ] Confirm no PHI-flagged file is ever sent to the server (automated test required — see Testing section)

---

## Web app — Extension integration

- [ ] `src/app/api/extension/upload/route.ts` — accept authenticated POST from extension; verify Supabase session token in `Authorization` header; store file + metadata
- [ ] Extension-uploaded files skip PHI scan (FourteenFish captures are assumed clean per BRIEF.md)

---

## Web app — Auto-categorisation

- [ ] Use `parseFilename` from `@cesr-buddy/shared` as the primary categorisation signal
- [ ] Write parsed codes to `file_outcome_mappings` on upload
- [ ] For files with no parseable name: surface as "Uncategorised"; allow one-click code assignment
- [ ] Content-based inference (stretch for v1): use OCR'd text to suggest codes when filename is uninformative

---

## Web app — Gap dashboard

- [ ] Dashboard page — reads `CURRICULUM` from shared package; no curriculum data in the database
- [ ] For each learning outcome: fetch mapped evidence, run `classifyEvidence`, run `isOutcomeSatisfied`
- [ ] Show status per outcome: `Satisfied` / `Gap (no Class A)` / `Gap (1 of 2 Class A for surgical)` etc.
- [ ] Show unclassified evidence in the UI; offer manual reassignment
- [ ] Dashboard is deterministic — same portfolio state always produces the same report

---

## Web app — Export

- [ ] Install `pdf-lib`
- [ ] Master index PDF — lists all 8 domain chapters with starting page numbers
- [ ] 8 chapter PDFs — one per domain; each opens with a chapter index listing every learning outcome in SSG order, evidence mapped to it, and `[Pending]` for unevidenced outcomes
- [ ] Continuous page numbering across the full bundle
- [ ] Export route / Server Action — assembles and streams the ZIP or merged PDF to the client
- [ ] Verify: master index starting page for chapter N equals actual first page of chapter N

---

## Web app — UI shell

- [ ] Install and initialise shadcn/ui (`pnpm dlx shadcn@latest init` in `apps/web`)
- [ ] Root layout — navigation bar, auth-aware (show sign-out when logged in)
- [ ] Portfolio file list page — table of uploaded files with status, codes, evidence type
- [ ] File detail / rename page — edit codes and evidence type; updates `file_outcome_mappings`
- [ ] Retention notice visible on upload UI ("files are kept for 90 days from last activity")

---

## Chrome extension

- [ ] Content script — detect FourteenFish learning outcome pages; extract structured fields (outcome title, codes, assessor, date, narrative, ratings)
- [ ] PDF generation — render extracted fields as a clean, searchable PDF (using `pdf-lib` or equivalent)
- [ ] Apply naming convention at capture time — use `formatFilename` from `@cesr-buddy/shared`
- [ ] Push to web app — authenticated POST to `/api/extension/upload` using stored Supabase session token
- [ ] Extension popup — sign-in state, last capture status, link to web app
- [ ] Verify: 100% of structured fields visible on a FourteenFish page are captured (manual spot-check against 10 records)

---

## Testing

- [ ] PHI scan positive fixtures — add to `packages/phi-scan/tests/fixtures/`; documents that must be flagged (synthetic NHS numbers, DOB-adjacent dates)
- [ ] PHI scan negative fixtures — clinical letters with appointment/procedure dates and no DOB signals; must not be flagged
- [ ] PHI gating automated test — seeded PHI-flagged upload must not appear in storage or `files` table
- [ ] Playwright install and config in `apps/web`
- [ ] Playwright: auth flow (sign in with Google, redirect, sign out)
- [ ] Playwright: upload happy path (valid file, self-declaration ticked, appears in file list)
- [ ] Playwright: upload PHI-flagged path (flagged file blocked, never reaches server)
- [ ] Playwright: gap dashboard renders with seeded portfolio data
- [ ] Playwright: export produces a downloadable bundle

---

## Legal / compliance (required before any tester touches real data)

- [ ] Privacy policy — minimum viable; covers data category, UK hosting, 90-day retention, PHI handling, Google sign-in
- [ ] Terms of service — minimum viable
- [ ] Data breach / incident response plan — written document; even a one-pager is sufficient for friends-and-testers phase
- [ ] Confirm Sentry PII scrubbing is enabled before connecting to any real user session *(manual — see guide below)*

---

## Pre-launch checklist (before inviting first tester)

- [ ] `pnpm -r typecheck && pnpm -r lint && pnpm -r test` all pass on `main`
- [ ] CI pipeline runs end-to-end on a push to `main`
- [ ] Production deploy to IONOS VPS succeeds; `/api/health` returns `200`
- [ ] UptimeRobot alert confirmed working
- [ ] Privacy policy and ToS linked from the app
- [ ] At least one full end-to-end test with developer's own portfolio before sending invites

---

---

# Manual setup guides

These steps cannot be done by Claude Code. Do them yourself before or during the relevant coding session.

---

## Supabase: create project

1. Go to [supabase.com](https://supabase.com) → **New project**.
2. Under **Region**, select **West EU (London)**. Do not select any other region.
3. Set a strong database password and save it somewhere safe (you will not need it day-to-day but cannot recover it).
4. Once the project is provisioned, go to **Project Settings → API**.
5. Copy **Project URL** → this is `NEXT_PUBLIC_SUPABASE_URL` in `.env.local`.
6. Copy **anon / public** key → this is `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local`.
7. Copy **service_role** key → keep this secret; needed for server-side admin operations (purge job, etc.). Never expose in the browser.

### Verify backup policy

In **Project Settings → Database**, confirm that **Point-in-Time Recovery** or daily backups are enabled. On the free tier, Supabase takes daily backups automatically; verify this is shown as active.

---

## Supabase: enable Google OAuth

You need a Google Cloud project with OAuth 2.0 credentials before doing this step.

### Step 1 — Google Cloud Console

1. Go to [console.cloud.google.com](https://console.cloud.google.com) → create a new project (e.g. `cesr-buddy`).
2. Enable the **Google+ API** or **Google Identity** API if prompted.
3. Go to **APIs & Services → Credentials → Create credentials → OAuth 2.0 Client ID**.
4. Application type: **Web application**.
5. Add an authorised redirect URI: `https://<your-supabase-project-ref>.supabase.co/auth/v1/callback`
   - You can find your project ref in Supabase → Project Settings → General.
   - For local dev, also add: `http://localhost:3000/auth/callback`
6. Copy the **Client ID** and **Client Secret**.

### Step 2 — Supabase Auth dashboard

1. In Supabase, go to **Authentication → Providers → Google**.
2. Toggle Google to **Enabled**.
3. Paste the Client ID and Client Secret from above.
4. Save.

---

## Supabase: Storage bucket

1. In Supabase, go to **Storage → New bucket**.
2. Name it `evidence-files`.
3. Set it to **Private** (not public). Files are served via signed URLs only.
4. Leave the file size limit unset for now (configure once you know typical PDF sizes).

---

## GitHub Actions: repository secrets

Add these in your GitHub repo under **Settings → Secrets and variables → Actions → New repository secret**:

| Secret name | Value |
|---|---|
| `GHCR_TOKEN` | A GitHub Personal Access Token with `write:packages` scope |
| `VPS_HOST` | IP address or hostname of the IONOS VPS |
| `VPS_USER` | SSH username on the VPS (e.g. `deploy`) |
| `VPS_SSH_KEY` | Contents of the private SSH key that can access the VPS |
| `SUPABASE_URL` | Your production Supabase project URL |
| `SUPABASE_ANON_KEY` | Your production Supabase anon key |

The CI workflow will inject these into the Docker container via the Compose file. They must never appear in committed files.

**Generating a deploy SSH key pair** (run locally, not on the server):
```bash
ssh-keygen -t ed25519 -C "cesr-buddy-ci-deploy" -f ~/.ssh/cesr_buddy_deploy
```
Copy the public key (`~/.ssh/cesr_buddy_deploy.pub`) to `~/.ssh/authorized_keys` on the VPS. Put the private key contents into the `VPS_SSH_KEY` GitHub secret.

---

## IONOS VPS: firewall

SSH into the VPS and check UFW status:

```bash
sudo ufw status verbose
```

Expected output: only ports 22 (SSH), 80 (HTTP), and 443 (HTTPS) should be open. If UFW is not enabled:

```bash
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Also confirm that SSH password authentication is disabled:

```bash
sudo grep -E "^PasswordAuthentication" /etc/ssh/sshd_config
# Should show: PasswordAuthentication no
```

If it is not already `no`, set it and restart sshd:

```bash
sudo sed -i 's/^PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo systemctl restart sshd
```

---

## Docker: install on IONOS VPS

If Docker is not already installed on the VPS:

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER   # allow deploy user to run docker without sudo
# Log out and back in for the group change to take effect
docker --version
docker compose version
```

---

## UptimeRobot: health check monitor

1. Create a free account at [uptimerobot.com](https://uptimerobot.com).
2. **Add New Monitor** → **HTTP(s)**.
3. URL: `https://<your-domain>/api/health`
4. Monitoring interval: **5 minutes**.
5. Alert contacts: add your email address.
6. Save. Once the first check passes, you will receive a confirmation email.

---

## Sentry: project setup and PII scrubbing

1. Create a free account at [sentry.io](https://sentry.io).
2. Create a new project → **Next.js**.
3. Copy the DSN → add to `.env.local` as `NEXT_PUBLIC_SENTRY_DSN` and `SENTRY_DSN`.
4. In Sentry project **Settings → Security & Privacy**:
   - Enable **Data Scrubbing**.
   - Add custom scrubbing rules for any field names that might leak PII (e.g. `filename`, `text`, `content`, `ocrText`).
5. In `sentry.server.config.ts` and `sentry.client.config.ts`, configure `beforeSend` to strip file content and OCR text from error payloads before they are sent.
6. **Verify**: trigger a test error and confirm the Sentry payload contains no file names, no email addresses, and no document content.

---

## Domain and DNS

1. Buy or transfer a domain (e.g. `cesr-buddy.co.uk`) to a registrar you control.
2. Create an **A record** pointing your domain (and `www.` subdomain) to the IONOS VPS IP address.
3. DNS propagation typically takes a few minutes to a few hours.
4. Once propagated, Caddy will automatically obtain a TLS certificate from Let's Encrypt on first request. Check with:
   ```bash
   docker logs caddy
   # Should show a successful ACME certificate issuance
   ```
