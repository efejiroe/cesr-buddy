# ADR-0005: Google-only authentication in v1

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

CESR Buddy needs an authentication method. Options considered:

- **Email + password** — rejected because passwords are a liability (storage, reset flows, breach risk) that a solo developer should avoid if possible.
- **OAuth with a single provider** — Google, Microsoft, or Apple.
- **OAuth with multiple providers** — Google + Microsoft (NHS.net accounts are Microsoft-backed) + possibly Apple.
- **Magic-link email** — sidesteps provider choice but adds email deliverability as an operational concern.

A known pressure point: a meaningful fraction of NHS doctors have NHS.net (Microsoft) as their primary work email. Google-only sign-in implicitly requires them to use a personal Google account for a professional workflow, which some testers will find awkward.

The decisive factor was v1 scope. Friends-and-testers users will include the developer's own contacts, who are known to have Google accounts. Microsoft sign-in can be added in v2 as a trivial Supabase config change if testers push back. Launching with one provider reduces the surface area to debug and document.

Apple sign-in was explicitly deferred. Apple's policy requiring Sign in with Apple alongside any third-party OAuth applies to native iOS/macOS apps distributed through the App Store, not to web apps, so there is no compliance reason to include it in v1.

## Decision

v1 ships with **Google OAuth only**, configured via Supabase Auth. No email/password, no Microsoft, no Apple, no magic-link.

## Consequences

- Simplest possible auth UX for v1: one button, one provider.
- Testers without a Google account (or unwilling to link their portfolio evidence to a personal Google identity) will be blocked. This is a known risk and the trigger for revisiting: if more than one tester raises the objection, add Microsoft via Supabase.
- The app cannot be used by someone using only an NHS.net account without first signing up for a Google account. This is inconvenient, not a blocker.
- Authentication code paths are provider-agnostic through Supabase Auth, so adding Microsoft later requires config changes and UI additions, not architectural changes.
