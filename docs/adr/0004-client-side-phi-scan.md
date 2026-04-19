# ADR-0004: Client-side PHI scan; flagged files never leave the browser

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

CESR Buddy accepts manually uploaded supporting documents (letters, certificates, case reports) that may contain patient-identifiable information. The brief commits to not storing PHI-flagged documents. The original design described a "transient staging area" on the server where flagged files would be held pending user redaction.

Once OCR was moved to the client (Tesseract.js, see ADR-0008), a stronger design became available: if OCR runs in the browser and the PHI regex runs on the OCR'd text, the scan can happen before any network request. A flagged file can be blocked at the client and never transmitted.

The trade-off:

- **Transient server staging** — simpler client code (upload first, validate server-side), but PHI touches the server even briefly, creating log exposure risk and increasing the compliance surface.
- **Client-side gating** — more logic in the browser (OCR + regex + UI flow), but PHI-flagged content literally cannot leak because it is never transmitted.

For a project with UK GDPR obligations and a solo developer with no security team, architectures that make leaks impossible by construction are strictly preferable to architectures that require careful operation to avoid leaks.

## Decision

**The PHI scan runs entirely client-side, before any upload.** The flow is:

1. User selects a file and ticks the self-declaration ("no PHI in this file").
2. If the file is a scanned PDF, Tesseract.js OCRs it in the browser.
3. The PHI regex (NHS number Mod 11 + DOB-adjacent dates, see ADR-0010) runs on the extracted text.
4. If the scan flags the file, the upload is **blocked at the client**. The user sees what was flagged (position, reason) and is instructed to redact and re-select.
5. Only a file that passes both the self-declaration and the regex scan is sent to the server.

Flagged content is never transmitted, never staged server-side, never logged. The server has no code path that accepts a PHI-flagged file, because the server never sees one.

## Consequences

- The strongest possible guarantee: PHI leakage via the upload path is architecturally impossible, not operationally prevented.
- The client bundle is larger — Tesseract.js is ~2MB and the regex logic adds kilobytes. Acceptable for this use case.
- OCR speed depends on user hardware. Laptops will handle it; very old or low-powered devices may be slow. Out of scope for v1 testers.
- The brief's current wording ("held in a transient staging area") is weaker than what is actually built and must be updated to reflect this architecture.
- The shared `packages/phi-scan` module is used by the web app client code. It is also available to the Chrome extension if extension-side scanning becomes useful later, though the extension only captures from FourteenFish (assumed PHI-clean) and does not currently need it.
- If Claude Code or a future maintainer proposes "let's just temporarily accept the file server-side for debugging," that proposal must be refused. See the "Things Claude should push back on" list in `CLAUDE.md`.
