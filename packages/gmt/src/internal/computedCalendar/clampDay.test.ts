import { describe, expect, it } from "vitest";
import { clampDay } from "./clampDay";

// Month 2 has 29 days in even years and 28 in odd ones; the other months have 30.
const regulateDay = clampDay((year, month) =>
  month === 2 ? 29 - (year % 2) : 30,
);

describe("clampDay", () => {
  it.each`
    year    | month | day   | overflow       | expected
    ${2024} | ${1}  | ${31} | ${"constrain"} | ${30}
    ${2024} | ${1}  | ${30} | ${"constrain"} | ${30}
    ${2024} | ${1}  | ${30} | ${"reject"}    | ${30}
    ${2024} | ${2}  | ${30} | ${"constrain"} | ${29}
    ${2025} | ${2}  | ${30} | ${"constrain"} | ${28}
    ${2025} | ${2}  | ${1}  | ${"reject"}    | ${1}
  `(
    "$year month $month day $day under $overflow is day $expected",
    ({ year, month, day, overflow, expected }) => {
      expect(regulateDay(year, month, day, overflow)).toBe(expected);
    },
  );

  it.each`
    year    | month | day
    ${2024} | ${1}  | ${31}
    ${2025} | ${2}  | ${29}
  `(
    "$year month $month day $day under reject throws RangeError",
    ({ year, month, day }) => {
      expect(() => regulateDay(year, month, day, "reject")).toThrow(RangeError);
    },
  );
});
