import { describe, expect, it } from "vitest";
import { roundLabel } from "./api";

describe("roundLabel", () => {
  it("starts at one and stays within the round count at completion", () => {
    expect(roundLabel(0, 5)).toBe("Ronda 1 de 5");
    expect(roundLabel(5, 5)).toBe("Ronda 5 de 5");
  });
});
