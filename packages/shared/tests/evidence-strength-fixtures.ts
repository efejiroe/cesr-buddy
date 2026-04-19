// Mandatory fixture suite for evidence strength classification. See CLAUDE.md and ADR-0011.
// Every rule in evidence-strength.ts must have a positive and negative fixture here.
// CI fails if rules change without updating this file.

import { describe, expect, it } from "vitest";
import { classifyEvidence, isOutcomeSatisfied } from "../src/evidence-strength";

describe("Class A — workplace-based assessments", () => {
  it.each(["CBD", "OSATS", "DOPS", "Testimonial"])(
    "classifies %s as class_a for a medical outcome",
    (t) => {
      expect(classifyEvidence({ evidenceType: t, curriculumCode: "CA9" })).toBe(
        "class_a"
      );
    }
  );

  it.each(["CBD", "OSATS", "DOPS", "Testimonial"])(
    "classifies %s as class_a for a surgical outcome",
    (t) => {
      expect(classifyEvidence({ evidenceType: t, curriculumCode: "SS4" })).toBe(
        "class_a"
      );
    }
  );
});

describe("FRCOphth exam — context-dependent", () => {
  it("classifies exam as class_a for a medical outcome", () => {
    expect(
      classifyEvidence({ evidenceType: "FRCOphth Exam", curriculumCode: "CA9" })
    ).toBe("class_a");
  });

  it("classifies exam as unclassified for a surgical outcome (SS*)", () => {
    expect(
      classifyEvidence({ evidenceType: "FRCOphth Exam", curriculumCode: "SS4" })
    ).toBe("unclassified");
  });

  it("classifies exam as unclassified for a PS* outcome", () => {
    expect(
      classifyEvidence({ evidenceType: "FRCOphth Exam", curriculumCode: "PS1" })
    ).toBe("unclassified");
  });
});

describe("Class B — letters without letter-primary override", () => {
  it("classifies Referral letter as class_b_strong for a non-letter-primary code", () => {
    expect(
      classifyEvidence({ evidenceType: "Referral letter", curriculumCode: "PI3" })
    ).toBe("class_b_strong");
  });

  it("classifies Discharge letter as class_b_strong for a non-letter-primary code", () => {
    expect(
      classifyEvidence({ evidenceType: "Discharge letter", curriculumCode: "PI3" })
    ).toBe("class_b_strong");
  });

  it("classifies Patient letter as class_b_weak for a non-letter-primary code", () => {
    expect(
      classifyEvidence({ evidenceType: "Patient letter", curriculumCode: "PI3" })
    ).toBe("class_b_weak");
  });
});

describe("Letter-primary override — exact codes", () => {
  it.each(["CA1", "PM11", "PM12"])(
    "promotes Referral letter to class_a for %s",
    (code) => {
      expect(
        classifyEvidence({ evidenceType: "Referral letter", curriculumCode: code })
      ).toBe("class_a");
    }
  );

  it.each(["CA1", "PM11", "PM12"])(
    "promotes Patient letter to class_a for %s",
    (code) => {
      expect(
        classifyEvidence({ evidenceType: "Patient letter", curriculumCode: code })
      ).toBe("class_a");
    }
  );
});

describe("Letter-primary override — prefix families", () => {
  it("promotes Referral letter to class_a for AER* codes", () => {
    expect(
      classifyEvidence({ evidenceType: "Referral letter", curriculumCode: "AER14" })
    ).toBe("class_a");
  });

  it("promotes Patient letter to class_a for HPDP* codes", () => {
    expect(
      classifyEvidence({ evidenceType: "Patient letter", curriculumCode: "HPDP3" })
    ).toBe("class_a");
  });
});

describe("PM* is NOT a letter-primary family (regression guard)", () => {
  it.each(["PM1", "PM2", "PM4", "PM5", "PM6", "PM7", "PM8", "PM10"])(
    "does NOT promote Referral letter to class_a for %s",
    (code) => {
      expect(
        classifyEvidence({ evidenceType: "Referral letter", curriculumCode: code })
      ).toBe("class_b_strong");
    }
  );

  it.each(["PM1", "PM2", "PM4"])(
    "does NOT promote Patient letter to class_a for %s",
    (code) => {
      expect(
        classifyEvidence({ evidenceType: "Patient letter", curriculumCode: code })
      ).toBe("class_b_weak");
    }
  );
});

describe("Gap satisfaction — surgical outcomes", () => {
  const surgical = { code: "SS4", kind: "surgical" as const };

  it("is not satisfied with zero Class A", () => {
    expect(isOutcomeSatisfied(surgical, [])).toBe(false);
  });

  it("is not satisfied with one Class A", () => {
    expect(
      isOutcomeSatisfied(surgical, [
        { evidenceType: "CBD", curriculumCode: "SS4" },
      ])
    ).toBe(false);
  });

  it("is satisfied with two Class A", () => {
    expect(
      isOutcomeSatisfied(surgical, [
        { evidenceType: "CBD", curriculumCode: "SS4" },
        { evidenceType: "OSATS", curriculumCode: "SS4" },
      ])
    ).toBe(true);
  });

  it("exam does not contribute to surgical satisfaction", () => {
    expect(
      isOutcomeSatisfied(surgical, [
        { evidenceType: "FRCOphth Exam", curriculumCode: "SS4" },
        { evidenceType: "FRCOphth Exam", curriculumCode: "SS4" },
      ])
    ).toBe(false);
  });
});

describe("Gap satisfaction — medical outcomes", () => {
  const medical = { code: "CA9", kind: "medical" as const };

  it("is not satisfied with zero Class A", () => {
    expect(isOutcomeSatisfied(medical, [])).toBe(false);
  });

  it("is satisfied with one Class A", () => {
    expect(
      isOutcomeSatisfied(medical, [
        { evidenceType: "CBD", curriculumCode: "CA9" },
      ])
    ).toBe(true);
  });

  it("letter satisfies PM11 via letter-primary override", () => {
    const pm11 = { code: "PM11", kind: "medical" as const };
    expect(
      isOutcomeSatisfied(pm11, [
        { evidenceType: "Referral letter", curriculumCode: "PM11" },
      ])
    ).toBe(true);
  });
});
