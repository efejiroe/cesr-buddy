# ADR-0006: Hard-code the Ophthalmology curriculum in the codebase

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

The gap dashboard compares a user's portfolio against the GMC's Ophthalmology Portfolio Pathway curriculum. The curriculum defines domains, requirements, minimum evidence counts per requirement, and accepted evidence types.

Two options:

- **Curriculum as data in the database** — administrators could update requirements without a code deploy, and users could theoretically choose between curricula (e.g., different specialties in future).
- **Curriculum hard-coded in the application** — requirement changes need a code change and a deploy.

The brief is explicit: v1 supports Ophthalmology only, and the developer values fidelity over flexibility. The GMC does not update curricula frequently (years between major revisions), so the "flexibility to update without a deploy" argument has thin justification.

A stronger argument for hard-coding: correctness. The curriculum is the source of truth for the gap dashboard, which is the feature doctors are trusting to tell them whether they are ready to submit. A typo in a database row would silently produce wrong gap reports for every user until spotted. Curriculum in code means the spec is type-checked, version-controlled, diff-reviewable, and testable.

## Decision

The Ophthalmology curriculum is encoded in **`packages/shared/src/curriculum.ts`** as a typed, frozen data structure. It is imported by the gap dashboard directly. No curriculum data is stored in the database.

Stable IDs are assigned per domain and per requirement. IDs are never reused once retired.

Updates to the curriculum require a code change, a PR, and an ADR documenting what changed and why.

## Consequences

- The gap dashboard's correctness can be unit-tested against known fixtures without database setup.
- Curriculum changes require a deploy. For a curriculum that changes rarely, this is a trivial cost.
- Adding a second specialty in future (v2+) would require either a second curriculum file or refactoring the type to discriminate on specialty. Deliberately deferred.
- If the GMC changes the Ophthalmology curriculum mid-v1, the developer is responsible for updating the code promptly. This is an acceptable operational burden.
- Users cannot customise or extend the curriculum. They are mapping against the canonical GMC requirements, which is the point.
