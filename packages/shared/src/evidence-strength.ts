// Evidence strength classification for the gap dashboard.
// Rules are deterministic and encoded directly from the GMC Ophthalmology SSG.
// Any change requires a PR quoting the relevant SSG section. See ADR-0011.

import type { LearningOutcome } from "./curriculum";

export type EvidenceStrength =
  | "class_a"
  | "class_b_strong"
  | "class_b_weak"
  | "unclassified";

export interface ClassifyInput {
  evidenceType: string;
  curriculumCode: string;
}

// Outcomes where referral/discharge/patient letters count as Class A.
// PM* is NOT a letter-primary family — only PM11 and PM12 qualify.
// Treating PM* as a prefix here would be a bug. See ADR-0011.
const LETTER_PRIMARY_EXACT = new Set(["CA1", "PM11", "PM12"]);
const LETTER_PRIMARY_PREFIXES = ["AER", "HPDP"] as const;

function isLetterPrimary(code: string): boolean {
  if (LETTER_PRIMARY_EXACT.has(code)) return true;
  return LETTER_PRIMARY_PREFIXES.some((p) => code.startsWith(p));
}

function isSurgical(code: string): boolean {
  return code.startsWith("SS") || code.startsWith("PS");
}

const CLASS_A_TYPES = new Set(["cbd", "osats", "dops", "testimonial"]);
const CLASS_B_STRONG_TYPES = new Set(["referral letter", "discharge letter"]);
const CLASS_B_WEAK_TYPES = new Set(["patient letter"]);

// Pure function: same inputs always produce the same output.
export function classifyEvidence({
  evidenceType,
  curriculumCode,
}: ClassifyInput): EvidenceStrength {
  const t = evidenceType.toLowerCase().trim();

  // FRCOphth exam: Class A only for non-surgical outcomes; unclassified for surgical.
  if (t === "frcophth exam" || t === "exam") {
    return isSurgical(curriculumCode) ? "unclassified" : "class_a";
  }

  if (CLASS_A_TYPES.has(t)) return "class_a";

  if (CLASS_B_STRONG_TYPES.has(t) || CLASS_B_WEAK_TYPES.has(t)) {
    if (isLetterPrimary(curriculumCode)) return "class_a";
    return CLASS_B_STRONG_TYPES.has(t) ? "class_b_strong" : "class_b_weak";
  }

  return "unclassified";
}

// Returns true when the outcome has sufficient Class A evidence.
// Surgical (SS*, PS*): 2 × Class A required.
// Medical (all others): 1 × Class A required.
export function isOutcomeSatisfied(
  outcome: Pick<LearningOutcome, "code" | "kind">,
  mappedEvidence: ClassifyInput[]
): boolean {
  const classACount = mappedEvidence.filter(
    (e) => classifyEvidence(e) === "class_a"
  ).length;
  return outcome.kind === "surgical" ? classACount >= 2 : classACount >= 1;
}
