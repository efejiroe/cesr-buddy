# Starting prompt for Claude Code — session 2

Copy everything below the divider into Claude Code as your first message.

---

Hi Claude. This is session 2 on the CESR Buddy project.

## Step 1: Read the project documents

Read these files in order and confirm you have read each one:

1. `CLAUDE.md` — your permanent instruction set. Read it every session. The push-back list is binding.
2. `BRIEF.md` — the product brief. Do not build features that are not in it.
3. `TASK.md` — the running task checklist. This is the source of truth for what is done and what is next.

You do not need to re-read the ADRs unless a task touches a decision they cover — in that case, read the relevant ADR before writing code.

After reading, give me a **one-paragraph summary** of where the project stands and what the open tasks are. Do not list every task — just orient me.

## Step 2: Confirm the current state of the repo

Run `pnpm -r typecheck && pnpm -r test` and report the result. If anything fails, stop and tell me before proceeding.

Expected state coming into this session:

- All 5 workspace projects resolve (`apps/web`, `apps/extension`, `packages/shared`, `packages/phi-scan`, root).
- Typecheck passes clean across all packages.
- 49 tests pass (40 in `packages/shared`, 9 in `packages/phi-scan`).
- No test files in `apps/web` or `apps/extension` yet.

If the numbers differ, tell me what changed.

## Step 3: Propose what to work on

Based on `TASK.md` and the dependency order below, propose what we should tackle in this session and in what order. Wait for my go-ahead before writing any code.

**Suggested dependency order** (earlier items unblock later ones):

1. **Linting** — quick to set up; required for CI to be useful. ESLint in `apps/web` at minimum.
2. **Infrastructure** — Dockerfile, docker-compose.yml, Caddyfile, and the GitHub Actions CI workflow. None of the web app features matter until we can deploy reliably. Write the infra code even if the VPS manual steps (firewall, Docker install) have not been done yet — those can be done in parallel.
3. **Curriculum data** — populate `packages/shared/src/curriculum.ts` from the GMC Ophthalmology SSG. This unblocks the gap dashboard. Data-entry heavy; may be a session on its own.
4. **Supabase auth** — once Supabase is provisioned (manual step, see `TASK.md`), install `@supabase/ssr`, build the server/client helpers, middleware, login page, and OAuth callback.
5. **Database schema** — files table, file_outcome_mappings, RLS policies, 90-day purge job.

If the Supabase project is not yet provisioned, we can still write the auth and schema code — we just cannot test it end-to-end until the real keys are in `.env.local`.

Tell me which of these you want to start with and I will begin.

## Reminders for this session

- **Push back when appropriate.** The push-back list in `CLAUDE.md` is binding. If something would violate it, refuse and say why.
- **British English** in all user-facing copy.
- **No PHI** anywhere — not in tests, fixtures, logs, commit messages, or screenshots.
- **No `:latest` Docker tags, no root containers, no secrets in code.**
- **Before running `pnpm install` or any command that modifies many files**, tell me what and why first.
- **Update `TASK.md`** as items are completed — tick the box and note the session if helpful.
- **Do not write curriculum data without the SSG open** — the codes, descriptions, and domain groupings must match the GMC document exactly. If you do not have access to the SSG, flag it rather than guessing.
