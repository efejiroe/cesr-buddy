export interface LearningOutcome {
  readonly code: string;
  readonly description: string;
  readonly kind: "surgical" | "medical";
}

export interface CurriculumDomain {
  readonly id: string;
  readonly title: string;
  readonly outcomes: readonly LearningOutcome[];
}

// Ophthalmology Portfolio Pathway curriculum.
// Source: GMC Ophthalmology Specialty Specific Guidance (SSG).
// Any change requires a PR quoting the relevant SSG section and a new ADR.
// IDs are SSG codes — never reassign or reuse a retired code.
export const CURRICULUM: readonly CurriculumDomain[] = [
  // TODO: populate from the GMC Ophthalmology SSG.
];
