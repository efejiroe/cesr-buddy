# Project Brief: CESR Buddy

## One-line summary
A Chrome extension + web app that helps ophthalmologists on the GMC Portfolio Pathway (still widely known as CESR) capture, organise, and audit evidence from FourteenFish into a GMC-ready submission bundle.

## The user
Ophthalmologists applying for specialist registration via the GMC Portfolio Pathway (formerly and still colloquially called CESR), using FourteenFish (EMIS's e-portfolio platform) to build their evidence portfolio.

The primary user is a practising clinician, time-poor, and not a power user of document management tools. The Portfolio Pathway application is a high-stakes, career-defining submission — errors of omission are costly.

**Audience in v1**: the developer and a small group of invited testers (friends and colleagues on the same pathway). Not a public launch, but real users handling real portfolio data — so legal, privacy, and reliability obligations apply from day one.

**MVP posture**: the goal of v1 is to ship to invited testers quickly and iterate on their feedback. Features that can defensibly wait until v2 have been moved out of scope.

## The problem
Users on the Portfolio Pathway face three compounding pain points:

1. **Capture** — FourteenFish does not offer a clean export of learning outcomes. Printing from the browser strips important information, producing incomplete records.
2. **Organisation** — the GMC requires evidence sorted against specialty-specific curriculum domains. Applicants accumulate hundreds of documents and must manually re-sort them against submission requirements.
3. **Gap visibility** — neither FourteenFish nor the GMC provides running feedback on what evidence is missing. Applicants discover gaps late, sometimes after submission.

## The solution (core features)

### 1. Chrome extension (exists; needs extension)
- **Current capability**: captures FourteenFish learning outcomes as searchable PDFs for download.
- **To be added**:
  - Apply a consistent naming convention at capture time to enable downstream auto-sorting.
  - Push captured files directly to the web app rather than requiring manual download + upload.

### 2. Web app (to be built): CESR Buddy
- **Ingest** files from the extension; accept manual uploads of supporting documents (letters, certificates, case reports).
- **Auto-categorise** files against the Ophthalmology Portfolio Pathway curriculum, using the naming convention as the primary signal.
- **Read, rename, and OCR** unnamed or scanned content:
  - Extract text from scanned documents via OCR to produce searchable PDFs.
  - Infer category from content where filename is uninformative, and rename per convention.
- **PHI gating on manual upload only, runs entirely client-side.** FourteenFish captures via the extension are assumed clean. For manually uploaded supporting documents:
  - **Primary control — user self-declaration**: before upload, the user must tick a declaration confirming the document contains no patient-identifiable information.
  - **Fail-safe — automated regex scan (in-browser)**: after client-side OCR (where needed), the file text is scanned for:
    - NHS number patterns (10-digit, formatted as `NNN NNN NNNN` or unspaced), validated by Modulus 11 checksum to suppress false positives.
    - Dates **only when immediately adjacent to a DOB signal** — tokens such as `DOB`, `D.O.B`, `Date of Birth`, `Born`, or `Birthdate` within a short window preceding the date. Bare dates are not flagged, since clinical documents legitimately contain many non-DOB dates (appointment, procedure, referral, correspondence).
  - **Handling of flagged files**: flagged files are **blocked at the client** and never transmitted to the server. No staging, no logging, no storage. The user redacts locally and re-submits. Only a file that passes both self-declaration and regex scan is uploaded.
- **Gap dashboard with evidence-strength classification** — compares the portfolio against a hard-coded, curriculum-driven checklist of required learning outcomes for Ophthalmology. For each outcome, the dashboard classifies mapped evidence by strength and identifies gaps:
  - **Class A (high strength)**: CBD, OSATS, DOPS workplace-based assessments; signed consultant testimonials; FRCOphth exam evidence (non-surgical outcomes only).
  - **Class B strong**: referral / discharge letters.
  - **Class B weak**: patient letters.
  - **Letter-primary override**: for specific outcomes where a letter is the explicit required evidence (e.g. `PM11`, `PM12`, `CA1`, `AER*`, `HPDP*`), referral/discharge and patient letters are upgraded to Class A strength.
  - **Surgical vs medical requirements**: surgical outcomes (`SS*`, `PS*`) require two Class A pieces of evidence (workplace-based assessments); medical outcomes (`CA*`, `PI*`, `PM*`, `HPDP*`, `BCS*`) require one Class A. Exams do not satisfy surgical outcomes.
  - An outcome is a **gap** if it fails these core requirements. The dashboard is deterministic — the same portfolio always produces the same gap report.
- **Export a GMC-ready "mini books" bundle** — on export, the app produces:
  - One **master index PDF** listing all 8 domain chapters with starting page numbers.
  - Eight **chapter PDFs**, one per domain, each opening with a chapter index listing every learning outcome in the GMC SSG order, the evidence mapped to it, and continuous page numbering across the whole portfolio.
  - Every learning outcome is listed in its chapter index even if unevidenced, marked `[Pending]`.

## Non-goals (explicit)
- **Not integrating with FourteenFish's backend API.** The extension captures the rendered page; no authenticated backend access is attempted.
- **Not submitting directly to the GMC.** The app produces a downloadable bundle; the user uploads it themselves.
- **Not supporting specialties other than Ophthalmology in v1.**
- **Not supporting e-portfolio platforms other than FourteenFish.**
- **Not providing clinical or educational judgement.** The gap dashboard classifies evidence by **type** (per deterministic Class A / Class B rules) and checks coverage against the curriculum. It does not judge whether a reflection is well-written, a case is clinically suitable, or evidence is of sufficient *depth*. "Class A" is a categorical label, not a quality rating.
- **Not a multi-user or collaborative tool.** Single-user accounts only. No supervisor sign-off, mentor review, or sharing.
- **Not auto-redacting PHI.** The app warns, flags, and gates; redaction is the user's responsibility. No in-app redaction tooling in v1.
- **Not storing PHI-flagged documents.** Flagged files are blocked in the browser and never transmitted to the server. No server-side staging, no transient storage.
- **Not handling payments or subscriptions in v1.**
- **Not long-term storage.** CESR Buddy is an organisation tool, not an archive. Files are retained for a rolling 90-day window to support active portfolio preparation; older files are purged automatically.
- **Not building a mobile app.** Responsive web only.
- **Not offering offline functionality.** Internet connection required.
- **Not building admin tooling in v1.** Database is managed directly by the developer.
- **Not acting as a long-term data controller for clinical records.** Data is stored in the UK, retained for 90 days, and handled under UK GDPR. Users bear responsibility for redacting PHI before upload.
- **Not supporting authentication methods beyond Google sign-in in v1.** Microsoft/NHS.net and other providers may follow in v2 based on tester feedback.

## Technical decisions (locked for v1)
- **Hosting jurisdiction**: UK.
- **Auth provider**: Supabase Auth.
- **Authentication method**: Google sign-in only in v1.
- **Curriculum source of truth**: the current Ophthalmology Portfolio Pathway curriculum, hard-coded in the app for fidelity. Updates require a code change.
- **Data retention**: 90 days rolling. Files and associated metadata are purged after 90 days of last-modified activity. User account deletion purges all data immediately.
- **PHI handling**: layered — user self-declaration (primary) plus client-side regex scan (fail-safe) for NHS numbers (Mod 11 validated) and DOB-adjacent dates. Flagged files are blocked in the browser and never transmitted. The server has no code path that accepts a PHI-flagged file.
- **Naming convention** (canonical, shared by extension and web app): `[Evidence Descriptor(s)] - [Evidence Type].pdf`, where the descriptor is one or more curriculum codes joined by underscores (e.g. `CA9_PI2_IH7_AER14 - CBD form.pdf`). Forbidden characters: `\ / : * ? " < > |` (GMC-mandated). Accepted file extensions for upload: `.doc`, `.pdf`, `.ppt`, `.xls` (matches GMC rules). The spec lives in `packages/shared/src/naming.ts` and is imported by both deployable units.
- **Evidence strength classification**: deterministic rules (Class A / Class B strong / Class B weak, letter-primary override, surgical-vs-medical requirement) encoded in `packages/shared/src/evidence-strength.ts`. See ADR-0011.
- **Export format**: one master index PDF plus eight chapter PDFs (one per domain), continuous pagination across all chapters, each chapter opening with an index listing every learning outcome per the GMC SSG order (with `[Pending]` for unevidenced outcomes).

## Success criteria (measurable)
The v1 build is complete when all of the following are true:

1. **End-to-end time.** A user can go from logged-in-to-FourteenFish to a downloaded, GMC-ready PDF bundle in **under 45 minutes** for a portfolio of ~200 documents. *(Threshold provisional — baseline the current manual workflow to set a defensible number.)*
2. **Capture completeness.** The extension captures 100% of the structured fields visible on a FourteenFish learning outcome page, verified against manual transcription of 10 sample records.
3. **Auto-categorisation accuracy.** For files following the naming convention, correct categorisation occurs in ≥98% of cases. For files requiring content-based inference, ≥85%, with one-click reassignment available.
4. **OCR quality.** Scanned documents are searchable (text-selectable) with ≥95% character accuracy on standard printed English.
5. **Gap report correctness.** Against a hard-coded Ophthalmology curriculum checklist with evidence-strength classification (Class A / Class B strong / Class B weak, letter-primary overrides, surgical-vs-medical rules), the dashboard correctly identifies gaps and mapped evidence in ≥98% of cases on a test set of at least 5 seeded portfolios. The dashboard is deterministic — identical portfolio state produces identical gap report.
5a. **Evidence classification correctness.** Against a fixture set of at least 30 known-classification examples (covering Class A WBAs, Class B letters, exam evidence for medical vs surgical outcomes, and letter-primary overrides), the classifier returns the correct strength in 100% of cases. This is a deterministic bar because the rules are deterministic.
5b. **Export format correctness.** The exported bundle consists of one master index PDF plus exactly 8 chapter PDFs. Continuous pagination is verified: the master index's stated starting page for chapter N equals the actual first page of chapter N in the concatenated sequence. Every learning outcome in the SSG for each domain appears in that domain's chapter index, with `[Pending]` where unevidenced.
6. **PHI self-declaration shown.** 100% of manual uploads require a self-declaration tick before submission proceeds.
7. **PHI regex catches seeded test cases.** Against a test set containing known NHS numbers and DOB-adjacent dates (e.g. "DOB: 12/03/1982"), the regex fail-safe flags ≥95% of them. Against a control set of non-DOB dates in clinical letters (appointment dates, procedure dates), false positive rate is ≤5%.
8. **PHI gating enforced.** No file flagged as containing PHI — whether by the user or by the regex — is written to persistent storage. Verified by automated test: a seeded PHI-flagged upload does not appear in the storage bucket or database tables.
9. **Retention policy enforced.** Automated purge runs daily; no file older than 90 days (last-modified) exists in storage, verified by audit query.
10. **Usable by a test user.** At least one invited tester completes the full workflow on their own portfolio with no developer assistance and rates the experience as "easier than manual."

## Open questions (to resolve during build)
- **Privacy policy and terms of service.** Required before any invited tester touches real data. Minimum viable versions needed at launch.
- **Data breach / incident plan.** Even in a friends-and-testers phase, a written plan is advisable given the data category.
- **Regex scope.** v1 fail-safe covers NHS numbers and DOB-adjacent dates only. Names, addresses, postcodes, and hospital numbers are deliberately out of scope. Bare dates are deliberately **not** flagged to avoid drowning users in false positives from clinical letters.
- **DOB signal list.** The canonical list of tokens that trigger adjacency checks (`DOB`, `D.O.B`, `Date of Birth`, `Born`, `Birthdate`, etc.) should be externalised into a config file so it can be extended without a code change.
- **Adjacency window.** How many characters or words between the DOB signal and the date count as "adjacent"? Needs specifying before implementation — suggest 30 characters as a starting point.
