// Client-side PHI scan. Runs in the browser before any upload.
// Flagged files are blocked at the client and never transmitted. See ADR-0004.
// Scope: NHS numbers (Mod 11 validated) + DOB-adjacent dates. See ADR-0010.

import { PHI_SIGNALS } from "@cesr-buddy/shared";

export type PhiScanResult =
  | { flagged: false }
  | { flagged: true; reasons: PhiReason[] };

export type PhiReason =
  | { type: "nhs_number"; match: string; position: number }
  | { type: "dob_adjacent_date"; signal: string; date: string; position: number };

// NHS number: 10 digits, optionally formatted as NNN NNN NNNN or NNN-NNN-NNNN.
const NHS_RE = /\b(\d{3}[ -]?\d{3}[ -]?\d{4})\b/g;

// UK date formats: DD/MM/YYYY, DD-MM-YYYY, DD Mon YYYY, DD Month YYYY.
const MONTHS =
  "January|February|March|April|May|June|July|August|September|October|November|December" +
  "|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec";
const UK_DATE_RE = new RegExp(
  `\\b(\\d{1,2}[/\\-]\\d{1,2}[/\\-]\\d{4}|\\d{1,2}\\s+(?:${MONTHS})\\s+\\d{4})\\b`,
  "gi"
);

// Adjacency window: how many characters before the date to check for a DOB signal.
const ADJACENCY_WINDOW = 30;

function nhsDigits(raw: string): string {
  return raw.replace(/[ -]/g, "");
}

// NHS Modulus 11 checksum. Returns true for valid NHS numbers.
// Algorithm: https://www.datadictionary.nhs.uk/attributes/nhs_number.html
function isValidNhsChecksum(raw: string): boolean {
  const d = nhsDigits(raw);
  if (d.length !== 10) return false;

  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(d[i]) * (10 - i);
  }
  const remainder = sum % 11;
  const check = 11 - remainder;

  if (check === 11) return Number(d[9]) === 0;
  if (check === 10) return false;
  return Number(d[9]) === check;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Check whether a DOB signal token appears in the window preceding a date.
// Uses word-boundary-aware matching to avoid partial matches.
function findSignalInWindow(window: string, signal: string): boolean {
  const re = new RegExp(`(?<![A-Za-z])${escapeRe(signal)}(?![A-Za-z])`, "i");
  return re.test(window);
}

function scanNhsNumbers(text: string): PhiReason[] {
  const reasons: PhiReason[] = [];
  const re = new RegExp(NHS_RE.source, "g");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (isValidNhsChecksum(m[1]!)) {
      reasons.push({ type: "nhs_number", match: m[1]!, position: m.index });
    }
  }
  return reasons;
}

function scanDobAdjacentDates(text: string): PhiReason[] {
  const reasons: PhiReason[] = [];
  const re = new RegExp(UK_DATE_RE.source, "gi");
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const dateStr = m[0]!;
    const datePos = m.index;
    const windowStart = Math.max(0, datePos - ADJACENCY_WINDOW);
    const window = text.slice(windowStart, datePos);

    for (const signal of PHI_SIGNALS) {
      if (findSignalInWindow(window, signal)) {
        reasons.push({
          type: "dob_adjacent_date",
          signal,
          date: dateStr,
          position: datePos,
        });
        break;
      }
    }
  }
  return reasons;
}

export function scanForPhi(text: string): PhiScanResult {
  const reasons: PhiReason[] = [
    ...scanNhsNumbers(text),
    ...scanDobAdjacentDates(text),
  ];
  if (reasons.length === 0) return { flagged: false };
  return { flagged: true, reasons };
}
