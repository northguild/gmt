import { describe, expect, it } from "vitest";
import { deltaTSeconds } from "./deltaT";

describe("deltaTSeconds against the long-term model of HM Nautical Almanac Office", () => {
  // The model with its constant fixed by the USNO measured value for 2026, 69.1 s.
  it.each`
    year    | expected
    ${2015} | ${68.7}
    ${2026} | ${69.1}
    ${2030} | ${69.3}
    ${2050} | ${71.7}
    ${2059} | ${73.4}
    ${2100} | ${86.8}
    ${2200} | ${167.4}
  `("TT - UT in $year is $expected s", ({ year, expected }) => {
    expect(Math.abs(deltaTSeconds(year) - expected)).toBeLessThan(0.1);
  });
});
