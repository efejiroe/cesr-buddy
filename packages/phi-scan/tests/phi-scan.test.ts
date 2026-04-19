import { describe, expect, it } from "vitest";
import { scanForPhi } from "../src/scan";

// Synthetic NHS numbers computed from public Mod 11 algorithm — not real patient data.
// 9876543210: weights sum = 330, 330 % 11 = 0, check = 11 → digit 0. Valid.
// 1234567806: weights sum = 192, 192 % 11 = 5, check = 6. Valid.
const VALID_NHS_UNFORMATTED = "9876543210";
const VALID_NHS_FORMATTED = "987 654 3210";
const VALID_NHS_2 = "1234567806";

// 1234567890: weights sum = 210, 210 % 11 = 1, check = 10 → invalid.
const INVALID_NHS = "1234567890";

describe("NHS number detection", () => {
  it("flags a valid NHS number (unformatted)", () => {
    const result = scanForPhi(`Patient NHS: ${VALID_NHS_UNFORMATTED}`);
    expect(result.flagged).toBe(true);
    if (result.flagged) {
      expect(result.reasons[0]?.type).toBe("nhs_number");
    }
  });

  it("flags a valid NHS number (formatted with spaces)", () => {
    const result = scanForPhi(`NHS No: ${VALID_NHS_FORMATTED}`);
    expect(result.flagged).toBe(true);
  });

  it("does not flag a 10-digit number that fails Mod 11", () => {
    const result = scanForPhi(`Reference: ${INVALID_NHS}`);
    expect(result.flagged).toBe(false);
  });

  it("flags a second valid NHS number", () => {
    const result = scanForPhi(VALID_NHS_2);
    expect(result.flagged).toBe(true);
  });
});

describe("DOB-adjacent date detection", () => {
  it("flags a date preceded by DOB signal within 30 characters", () => {
    const result = scanForPhi("DOB: 12/03/1982");
    expect(result.flagged).toBe(true);
    if (result.flagged) {
      expect(result.reasons[0]?.type).toBe("dob_adjacent_date");
    }
  });

  it("flags 'Date of Birth' signal", () => {
    const result = scanForPhi("Date of Birth: 01 January 1990");
    expect(result.flagged).toBe(true);
  });

  it("does NOT flag a bare appointment date with no DOB signal", () => {
    const result = scanForPhi(
      "Your appointment is on 15/06/2024. Please attend on time."
    );
    expect(result.flagged).toBe(false);
  });

  it("does NOT flag a date where the DOB signal is more than 30 characters away", () => {
    const result = scanForPhi(
      "DOB recorded at registration. Please note the following appointment: 15/06/2024"
    );
    expect(result.flagged).toBe(false);
  });
});

describe("clean text", () => {
  it("returns flagged: false for a clinical letter with no PHI markers", () => {
    const letter = `
      Dear Dr Smith,
      Thank you for referring this patient who was seen on 14/02/2024.
      The procedure was performed on 01/03/2024 without complication.
      Please follow up on 15/06/2024.
    `;
    expect(scanForPhi(letter).flagged).toBe(false);
  });
});
