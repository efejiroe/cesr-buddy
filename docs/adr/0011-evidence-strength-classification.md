# ADR-0011: Evidence strength classification — Class A / Class B / letter-primary override

- **Status**: Accepted
- **Date**: 2026-04-19
- **Decider(s)**: Efe

## Context

The gap dashboard (ADR-0006 encodes the curriculum; this ADR encodes the classification on top of it) needs to do more than check whether a user has *any* evidence for a given learning outcome. Not all evidence is equal, and the GMC's Specialty Specific Guidance (SSG) for Ophthalmology makes this explicit:

- Some evidence types are **primary and strong** — chiefly workplace-based assessments (CBD, OSATS, DOPS) and, in specific cases, signed consultant testimonials or FRCOphth exam evidence.
- Other evidence types are **supporting** — referral letters, discharge letters, patient letters.
- The SSG also calls out that **specific outcomes** explicitly require a letter as the primary evidence form (e.g. `PM11` Support and certification of the visually impaired, `PM12` Referral, `CA1` Consultation skills, and the `AER*` and `HPDP*` families). For these, what would ordinarily be Class B evidence becomes primary.
- **Surgical outcomes** (`SS*` and practical skill `PS*` codes) cannot be satisfied by an exam, no matter how prestigious — they require direct observed practice.

A naïve "do you have at least one file tagged with this code?" gap check would pass portfolios that the GMC will reject. Conversely, hiding this complexity from the dashboard would leave users discovering the problem only on submission day.

The prototype (Antigravity-era local script, reviewed in this planning conversation) encoded a working version of these rules. The logic is correct enough to port, with adjustments.

Alternatives considered:

- **Simple checklist only** — list required codes, mark each as present or absent. Rejected: misleads users about whether their evidence will actually pass GMC review.
- **Full clinical-quality judgement** — assess whether a reflection is thoughtful, whether a case is complex enough, whether a letter is specific enough. Rejected: out of scope (ADR-0006 and the brief explicitly exclude quality judgement), and any attempt to automate it would require ML/NLP capabilities far beyond v1.
- **Deterministic classification by evidence type, with the rules encoded in code** — the middle ground. Classifies *what* the evidence is, not *how good* it is.

The middle ground is what the SSG itself does, so it is what the dashboard should do.

## Decision

The evidence classifier is a deterministic, pure function in `packages/shared/src/evidence-strength.ts`. Signature:

```ts
type EvidenceStrength = "class_a" | "class_b_strong" | "class_b_weak" | "unclassified";

interface ClassifyInput {
  evidenceType: string;         // parsed from the filename, e.g. "CBD form", "Referral letter"
  curriculumCode: string;       // the outcome the evidence is being classified against, e.g. "SS4", "PM11"
}

function classifyEvidence(input: ClassifyInput): EvidenceStrength;
```

### Rules (v1)

1. **Class A (high strength)**: evidence whose parsed type matches any of `CBD`, `OSATS`, `DOPS`, `Testimonial` (case-insensitive, whole-word match). Also, evidence typed as `Exam` (e.g. FRCOphth) classifies as Class A **only** when the target outcome is non-surgical. For surgical outcomes, exam evidence downgrades to `unclassified` (it does not count).
2. **Class B strong**: evidence typed as `Referral letter` or `Discharge letter`.
3. **Class B weak**: evidence typed as `Patient letter`.
4. **Letter-primary override**: when the target outcome code is in the letter-primary set, Class B strong and Class B weak are both promoted to Class A for that outcome. The letter-primary set is:
   - **Exact codes**: `CA1`, `PM11`, `PM12`.
   - **Prefix families**: `AER*`, `HPDP*`.
   
   **Important**: `PM*` is NOT a letter-primary family — only the two specific codes `PM11` (Support and certification of the visually impaired) and `PM12` (Referral) qualify. Other Patient Management outcomes (`PM1`, `PM2`, `PM4`, `PM5`, `PM6`, `PM7`, `PM8`, `PM10`, `PM13`, `PM14`, `PM15`, `PM16`, `PM17`, `PM18`) are ordinary medical outcomes and require Class A evidence like any other medical outcome. Treating `PM*` as a prefix family here would be a bug. The letter-primary set is defined as explicit exact-match codes plus named prefix families in `packages/shared/src/evidence-strength.ts`.
5. **Unclassified**: anything else. Unclassified evidence is visible to the user in the UI but does not count toward gap satisfaction.

### Gap satisfaction (separate function, same module)

A learning outcome is **satisfied** when:

- **Surgical outcomes** (code matches `SS*` or `PS*`): at least **two** Class A pieces of evidence mapped to the outcome.
- **Medical outcomes** (code matches `CA*`, `PI*`, `PM*`, `HPDP*`, `BCS*`): at least **one** Class A piece of evidence mapped.
- Otherwise: **gap**.

(Note: the letter-primary override affects *what counts as* Class A, not the satisfaction rule.)

### Not in v1

- No "triangulation enrichment" logic (the prototype's extra-files-up-to-2 rule). The web app shows all mapped evidence; it does not impose a cap on the UI.
- No duplicate-balancing hash load-balancer (the prototype's cross-domain swap logic). In the web app, one uploaded file can be mapped to many outcomes via a many-to-many table — the problem the load balancer solves does not exist.
- No rank ordering beyond strength classes (the prototype ranked Rank 0 = exam, Rank 1 = WBA, etc.). Not needed for v1.

## Consequences

- The dashboard can show meaningful status per outcome: `Satisfied`, `Gap (no Class A evidence)`, `Gap (only 1 of 2 Class A required for surgical)`, etc. Users see the same logic the GMC will apply.
- The classifier is deterministic and pure — given the same inputs, it always returns the same output. This makes it trivially testable and trivially auditable.
- The letter-primary set (`CA1`, `PM11`, `PM12`, `AER*`, `HPDP*`) is a concrete, small set that will change only when the GMC updates the SSG. Any change to it requires a code change and an ADR amendment.
- The fixture suite in `packages/shared/tests/evidence-strength-fixtures.ts` is mandatory. Every rule above must have at least one positive and one negative fixture. CI fails if a rule is changed without fixture updates.
- If the GMC introduces a new evidence type (e.g. a new kind of workplace-based assessment), the classifier's type-matching list must be extended. This is a simple code change but needs to happen promptly.
- Users will occasionally have evidence the app cannot classify (the `unclassified` bucket). The UI must make this visible and offer manual reassignment. Over time, the classifier rules should be extended to cover common unclassified cases rather than leaving the user to work around them.
- The rules above reflect the GMC Ophthalmology Specialty Specific Guidance (SSG) **as of v1 build**. The SSG is the single authoritative source. When the rules here and the SSG disagree, the SSG wins — this ADR and the classifier code are wrong and must be corrected. This ADR is expected to be superseded when the SSG changes materially. Supersedence is a re-write, not an amendment, because the rules are the spec.
- Before any change to the letter-primary set, the satisfaction rule, or the Class A type list, the relevant SSG sections must be quoted in the PR description. "I think this is how it works" is not acceptable; "the SSG says X on page Y" is.
