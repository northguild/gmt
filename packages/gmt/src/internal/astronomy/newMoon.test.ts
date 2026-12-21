import { describe, expect, it } from "vitest";
import { epochDayOf } from "../epochDay";
import { newMoonTT, PERIODIC_TERMS, PLANETARY_TERMS } from "./newMoon";

const EPOCH_JD = 2_440_587.5;
const SECONDS_PER_DAY = 86_400;

/** The sum of each column of a table. */
function columnSums(rows: readonly (readonly number[])[]): number[] {
  return rows[0].map((_, column) =>
    rows.reduce((total, row) => total + row[column], 0),
  );
}

/*
 * Column sums of the two tables in `nth-new-moon`, the open code of Calendrical Calculations, which
 * takes them from Meeus ch. 49. A dropped, repeated or altered term changes a sum.
 */
describe("the new moon tables", () => {
  it("has 24 periodic terms with the source's column sums", () => {
    expect(PERIODIC_TERMS).toHaveLength(24);
    expect(columnSums(PERIODIC_TERMS)).toEqual([-20_492, 9, 11, 30, 2]);
  });

  it("has 14 planetary terms with the source's column sums", () => {
    const [angle, rate, amplitude] = columnSums(PLANETARY_TERMS);

    expect(PLANETARY_TERMS).toHaveLength(14);
    expect(angle).toBeCloseTo(3007.16, 9);
    expect(rate).toBeCloseTo(226.989908, 9);
    expect(amplitude).toBe(1292);
  });
});

describe("newMoonTT against the published formula", () => {
  // Meeus ch. 49 evaluated from the coefficients in the open code of Calendrical Calculations.
  it.each`
    k       | expected
    ${0}    | ${2451550.260258}
    ${189}  | ${2457131.290266}
    ${196}  | ${2457338.241906}
    ${332}  | ${2461353.793892}
    ${666}  | ${2471216.956167}
    ${802}  | ${2475233.324114}
    ${2187} | ${2516133.070964}
  `("lunation $k is at Julian Day $expected TT", ({ k, expected }) => {
    expect(Math.abs(newMoonTT(k) - expected)).toBeLessThan(0.000002);
  });
});

describe("newMoonTT against JPL DE440", () => {
  it.each`
    k       | year    | month | day   | clock
    ${189}  | ${2015} | ${4}  | ${18} | ${"18:57:58"}
    ${196}  | ${2015} | ${11} | ${11} | ${"17:48:16"}
    ${332}  | ${2026} | ${11} | ${9}  | ${"07:03:16"}
    ${666}  | ${2053} | ${11} | ${10} | ${"10:56:53"}
    ${802}  | ${2064} | ${11} | ${8}  | ${"19:46:41"}
    ${2187} | ${2176} | ${11} | ${1}  | ${"13:42:07"}
  `(
    "lunation $k is within 10 s of $clock TT on $year-$month-$day",
    ({ k, year, month, day, clock }) => {
      const [hours, minutes, seconds] = clock.split(":").map(Number);
      const expected = hours * 3600 + minutes * 60 + seconds;
      const jd0 = epochDayOf(year, month, day) + EPOCH_JD;

      expect(
        Math.abs((newMoonTT(k) - jd0) * SECONDS_PER_DAY - expected),
      ).toBeLessThan(10);
    },
  );
});
