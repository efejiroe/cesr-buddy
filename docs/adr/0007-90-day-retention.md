# ADR-0007: 90-day rolling data retention

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

CESR Buddy organises evidence for an active portfolio submission. It is not an archive. The brief frames the app as "an organisation tool, not storage per se."

UK GDPR requires data minimisation and retention limitation: personal data must not be kept longer than necessary for the purpose for which it is processed. A file that has sat untouched for months is plausibly no longer serving an active portfolio preparation purpose, and retaining it indefinitely is hard to justify.

Three retention options were considered:

- **Indefinite retention until user deletes** — easiest for users, hardest to justify under UK GDPR, largest blast radius in a breach.
- **30-day retention** — aggressive, risks deleting files a user is still working with.
- **90-day rolling retention** — generous enough to cover most active portfolio work cycles, short enough to limit exposure.

The app's purpose (organisation, not archiving) aligns with shorter retention. The brief framing and UK GDPR both push in the same direction.

## Decision

Files and associated metadata are retained for **90 days from last-modified**. A scheduled job runs daily and purges files where `last_modified_at` is older than 90 days.

User-initiated account deletion purges all of that user's files and metadata immediately.

## Consequences

- Retention is tied to file-level activity, not account-level activity, so a user who logs in frequently but doesn't touch a particular file will still have it purged after 90 days of file-inactivity. This is deliberate — the goal is data minimisation per file, not per user.
- Users need to understand the retention policy before uploading. The privacy policy and pre-upload UI must make this clear.
- Users preparing portfolios over longer timescales (6+ months) will need to re-upload files periodically or export a bundle before purge. This is an acceptable trade for the privacy benefit and aligns with the "organisation, not archive" framing.
- The purge job itself is infrastructure that needs to exist and be tested. A silent failure of the purge job means retention commitments are violated without anyone noticing. An automated audit query (part of success criterion #8) will verify that no file older than 90 days exists in storage.
- "Last-modified" must be set correctly by every code path that touches a file. If a code path fails to update `last_modified_at`, the file will be purged prematurely. Test coverage on this is non-negotiable.
