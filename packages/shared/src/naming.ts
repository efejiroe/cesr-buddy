// Canonical filename convention: "<DESCRIPTOR> - <EVIDENCE_TYPE>.pdf"
// DESCRIPTOR: one or more SSG codes joined by underscores, e.g. CA9_PI2_IH7_AER14
// Shared by the extension (produces files) and the web app (parses files).
// See BRIEF.md § Technical decisions and CLAUDE.md § Naming convention.

const FORBIDDEN_RE = /[\\/:*?"<>|]/;

export const ACCEPTED_EXTENSIONS = [".pdf", ".doc", ".ppt", ".xls"] as const;
export type AcceptedExtension = (typeof ACCEPTED_EXTENSIONS)[number];

export interface ParsedFilename {
  codes: string[];
  evidenceType: string;
}

// Returns null when the name does not match the convention.
export function parseFilename(name: string): ParsedFilename | null {
  const withoutExt = name.replace(/\.[^.]+$/, "");
  const match = withoutExt.match(
    /^([A-Z][A-Z0-9]*(?:_[A-Z][A-Z0-9]*)*) - (.+)$/
  );
  if (!match) return null;
  return {
    codes: match[1]!.split("_"),
    evidenceType: match[2]!,
  };
}

export function formatFilename({ codes, evidenceType }: ParsedFilename): string {
  return `${codes.join("_")} - ${evidenceType}.pdf`;
}

// Returns false if name contains any GMC-forbidden character.
export function isValidFilename(name: string): boolean {
  return !FORBIDDEN_RE.test(name);
}
