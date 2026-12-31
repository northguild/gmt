import { describe, expect, it } from "vitest";
import { shiftedByDays } from "./shiftedByDays";

describe("shiftedByDays", () => {
  it.each([
    [0, "UTC", 7, 604_800_000],
    [0, "UTC", -7, -604_800_000],
    // New York starts summer time on 2024-03-10, so noon to noon is 23 hours:
    // 17:00Z on 9 March to 16:00Z on 10 March.
    [1_710_003_600_000, "America/New_York", 1, 1_710_086_400_000],
    // From 07:30Z on 9 March, 02:30 in New York, which does not exist on 10 March.
    [1_709_969_400_000, "America/New_York", 1, null],
    [8.64e15, "UTC", 1, null],
    [Number.NaN, "UTC", 1, null],
    [0, "Not/AZone", 1, null],
  ])("moves %s in %s by %s days", (ms, timeZone, days, expected) => {
    expect(shiftedByDays(ms, timeZone, days)).toBe(expected);
  });
});
