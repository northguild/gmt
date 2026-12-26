import { describe, expect, it } from "vitest";
import { OVERFLOW_CHOICES, overflowOf } from "./overflow-choices";

describe("overflow choices", () => {
  it("offers the last day first, then no date", () => {
    expect(OVERFLOW_CHOICES).toEqual([
      { value: "constrain", label: "Use the last day" },
      { value: "reject", label: "Give no date" },
    ]);
  });

  it("reads a choice, and keeps the fallback for anything else", () => {
    expect(overflowOf("reject", "constrain")).toBe("reject");
    expect(overflowOf("constrain", "reject")).toBe("constrain");
    expect(overflowOf("clamp", "reject")).toBe("reject");
    expect(overflowOf(undefined, "constrain")).toBe("constrain");
  });
});
