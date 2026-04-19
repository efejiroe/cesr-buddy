# ADR-0010: PHI regex scope — NHS numbers (Mod 11) and DOB-adjacent dates only

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

The client-side PHI scan (ADR-0004) needs a concrete specification: what counts as PHI, and how is it detected. The goal is a fail-safe behind the user's self-declaration, not a comprehensive PHI detector.

Candidate identifiers:
- NHS numbers
- Dates of birth
- Patient names
- Patient addresses
- Postcodes
- Hospital numbers
- Phone numbers
- Email addresses (patient)

Broader coverage means more safety in theory but more false positives in practice. False positives are not just annoying — in this app, they block the user's workflow until the file is redacted and re-submitted. A scan that flags every clinical letter (because every letter contains dates, names, and postcodes) would make the app unusable and train users to rush the self-declaration to avoid triggering the scan, defeating the purpose.

Two specific design decisions within this scope:

**NHS number detection**: a naïve 10-digit regex produces many false positives (phone numbers, reference numbers, random numeric strings). Real NHS numbers have a Modulus 11 checksum on the final digit. Applying the checksum eliminates the overwhelming majority of false positives while catching all true positives.

**Date detection**: clinical letters are saturated with dates — appointments, procedures, referrals, correspondence. Flagging bare dates would drown users. Dates are flagged only when preceded within a short window by an explicit DOB signal token (`DOB`, `D.O.B`, `Date of Birth`, `Born`, `Birthdate`). Bare dates are not flagged.

Other identifiers (names, addresses, postcodes, hospital numbers) are deliberately out of scope for v1. Names and addresses are hard to detect reliably without ML (rejected for v1 complexity). Postcodes are ambiguous (a hospital letterhead has a postcode that isn't PHI). Hospital numbers vary by NHS trust and have no common format.

## Decision

The v1 PHI regex scan covers:

1. **NHS numbers**: a 10-digit pattern (`\b\d{3}[ -]?\d{3}[ -]?\d{4}\b`) followed by a Modulus 11 checksum validation. Only matches that pass the checksum are flagged.
2. **DOB-adjacent dates**: a date in common UK formats (`DD/MM/YYYY`, `DD-MM-YYYY`, `DD Mon YYYY`, `DD Month YYYY`) preceded within 30 characters by a DOB signal token. The token list lives in `packages/shared/src/phi-signals.ts` and can be extended without changing the scan logic.

Out of scope for v1: names, addresses, postcodes, hospital numbers, phone numbers, patient email addresses, bare dates.

## Consequences

- False positive rate on clinical letters is low because bare dates and loose name patterns are not scanned.
- False negative rate is real and known: a document with a patient name but no NHS number and no DOB signal will pass the scan. The user's self-declaration is the primary control; this scan is a fail-safe.
- The privacy policy and pre-upload UI must not claim comprehensive PHI detection. The honest framing is "we check for NHS numbers and dates of birth as a safety net; you are responsible for reviewing the document."
- Extending scope (adding names, postcodes, etc.) later is possible but will require new fixture suites to manage false positive rates. Defer until there is evidence of false negatives causing actual harm.
- The DOB signal list and the adjacency window (30 characters) are tunable. Changes to either require updating the positive and negative fixture sets to verify no regression.
- Mod 11 checksum logic is a well-defined NHS algorithm. The `packages/phi-scan` module must include tests for the checksum against a fixture of known-valid NHS numbers from public sources (not real patient numbers).
