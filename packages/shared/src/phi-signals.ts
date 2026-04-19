// DOB signal tokens that trigger adjacency-based date flagging in the PHI scan.
// Extend this list without touching scan logic. See ADR-0010.
export const PHI_SIGNALS = [
  "DOB",
  "D.O.B",
  "D.O.B.",
  "Date of Birth",
  "Born",
  "Birthdate",
  "Birth Date",
  "Born on",
] as const;

export type PhiSignal = (typeof PHI_SIGNALS)[number];
