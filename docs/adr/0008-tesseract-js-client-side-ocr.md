# ADR-0008: Use Tesseract.js for client-side OCR

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

Scanned supporting documents (letters, certificates) need OCR to be searchable and to enable content-based categorisation. Options considered:

- **Tesseract.js** — runs entirely in the browser via WebAssembly. No server cost, slower than cloud alternatives, accuracy sufficient for printed English.
- **Server-side Tesseract or similar** — better accuracy controls, consumes compute on the VPS, PHI content passes through the server.
- **Cloud OCR API (Google Vision, AWS Textract, Azure)** — highest accuracy, lowest developer effort, but PHI leaves UK unless a UK-region configuration exists and is carefully maintained. Also introduces a per-call cost.

The decisive factor was the intersection with PHI handling (ADR-0004). If OCR runs in the browser, the PHI scan can also run in the browser, which means flagged content never reaches the server. If OCR is server-side or cloud-based, PHI necessarily transits infrastructure outside the user's device.

This makes Tesseract.js not just a cost-saving choice but a privacy-architecture choice.

## Decision

OCR is performed in the browser using **Tesseract.js**. No server-side or cloud OCR in v1.

## Consequences

- PHI-bearing content never leaves the user's device during OCR, enabling the client-side PHI scan architecture (ADR-0004).
- Zero variable cost for OCR. Developer pays no per-document fee.
- Tesseract.js accuracy on clean printed English is ≥95% character-level (meets success criterion #4). Quality degrades on poor scans, handwriting, and non-Latin scripts. None of these are in scope for v1.
- OCR is CPU-intensive and runs on the user's device. Modern laptops handle it in seconds per page; very old or low-powered devices will be slower. Acceptable for v1 testers.
- The client bundle grows by ~2MB for the Tesseract.js library and its language data. Loaded lazily only when an upload that needs OCR is initiated.
- If OCR quality turns out to be insufficient in practice (discovered during testing), the architectural response is to upgrade client-side OCR (e.g., better Tesseract configuration, newer WebAssembly engines) rather than move OCR server-side. Moving server-side would require revisiting ADR-0004.
