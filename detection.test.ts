import { describe, expect, it } from "vitest";
import { decideWarning, normalizeDetection, WARNING_COOLDOWN_MS } from "./detection";

const elephant = normalizeDetection({
  wild_animal_detected: true,
  animal: "Elephant",
  danger_level: "critical",
  confidence: 0.9,
  description: "An elephant near the field",
});

describe("warning rules", () => {
  it("raises a warning when a wild animal is seen with good confidence", () => {
    expect(decideWarning(elephant, null)).toBe("raise");
  });

  it("never warns when no wild animal is in the photo (people, cattle, empty scenes)", () => {
    const nothing = normalizeDetection({ wild_animal_detected: false, animal: null, confidence: 0.95 });
    expect(decideWarning(nothing, null)).toBe("ignore");
  });

  it("ignores unsure sightings below 60% confidence", () => {
    expect(decideWarning({ ...elephant, confidence: 0.5 }, null)).toBe("ignore");
  });

  it("does not repeat the same animal warning from one camera within the cooldown", () => {
    const now = Date.now();
    const recent = { animal: "elephant", created_at: new Date(now - 10_000).toISOString() };
    expect(decideWarning(elephant, recent, now)).toBe("cooldown");
    const old = { animal: "elephant", created_at: new Date(now - WARNING_COOLDOWN_MS - 1000).toISOString() };
    expect(decideWarning(elephant, old, now)).toBe("raise");
  });

  it("warns again right away when a different animal appears", () => {
    const now = Date.now();
    const recent = { animal: "wild boar", created_at: new Date(now - 5_000).toISOString() };
    expect(decideWarning(elephant, recent, now)).toBe("raise");
  });
});
