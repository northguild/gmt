import { describe, expect, it } from "vitest";
import {
  meanObliquityDegrees,
  nutationAt,
  NUTATION_TERMS,
  sunPositionAt,
} from "./sunLongitude";

const RADIANS_PER_DEGREE = Math.PI / 180;

/** Julian centuries from J2000.0. */
const centuries = (jd: number): number => (jd - 2_451_545) / 36_525;

describe("sunPositionAt against the JPL DE440 March equinoxes", () => {
  // The equinox is the instant the apparent longitude is 0. The Sun moves 1 degree a day, so
  // 6e-5 degrees is 5 seconds of time.
  it.each`
    instant                  | jd
    ${"2015-03-20 22:46:16"} | ${2457102.448802}
    ${"2026-03-20 14:47:06"} | ${2461120.116049}
    ${"2059-03-20 14:45:51"} | ${2473173.115182}
    ${"2092-03-19 14:36:27"} | ${2485226.108646}
    ${"2125-03-20 14:33:18"} | ${2497279.10646}
    ${"2191-03-20 14:40:42"} | ${2521385.111603}
    ${"2204-03-20 18:20:51"} | ${2526133.264488}
  `("the longitude at $instant TT is 0 within 6e-5 degrees", ({ jd }) => {
    const { longitude } = sunPositionAt(jd);

    expect(longitude).toBeGreaterThanOrEqual(0);
    expect(longitude).toBeLessThan(360);
    expect(Math.min(longitude, 360 - longitude)).toBeLessThan(6e-5);
  });
});

describe("nutation and obliquity against the ERFA test values", () => {
  it("the 13 longitude terms have the column sums of the IAU 1980 table", () => {
    const sumOf = (column: number): number =>
      NUTATION_TERMS.reduce((total, term) => total + term[column], 0);

    expect(NUTATION_TERMS).toHaveLength(13);
    expect([0, 1, 2, 3, 4].map(sumOf)).toEqual([2, 1, 16, -10, 17]);
    expect(sumOf(5)).toBe(-184_150);
    expect(sumOf(6)).toBeCloseTo(-178.7, 9);
  });

  it("the mean obliquity at JD 2454388.5 is the eraObl80 value", () => {
    const radians =
      meanObliquityDegrees(centuries(2_454_388.5)) * RADIANS_PER_DEGREE;

    expect(Math.abs(radians - 0.409075134764)).toBeLessThan(1e-9);
  });

  it("the nutation in longitude at JD 2453736.5 is the eraNut80 value", () => {
    const radians =
      nutationAt(centuries(2_453_736.5)).inLongitude * RADIANS_PER_DEGREE;

    expect(Math.abs(radians - -0.96437e-5)).toBeLessThan(1e-8);
  });

  it("the nutation in obliquity at JD 2453736.5 is the eraNut80 value", () => {
    const radians =
      nutationAt(centuries(2_453_736.5)).inObliquity * RADIANS_PER_DEGREE;

    expect(Math.abs(radians - 0.40601e-4)).toBeLessThan(6e-7);
  });

  it("sunPositionAt reports the true obliquity and the nutation it used", () => {
    const t = centuries(2_453_736.5);
    const position = sunPositionAt(2_453_736.5);

    // ERFA: eraObl80 plus the eraNut80 obliquity term, 0.40601e-4 rad.
    expect(position.obliquity).toBeCloseTo(
      (84_381.448 - 46.815 * t) / 3600 + 0.40601e-4 / RADIANS_PER_DEGREE,
      4,
    );
    expect(position.nutationInLongitude).toBeCloseTo(
      -0.96437e-5 / RADIANS_PER_DEGREE,
      6,
    );
  });
});
