import { describe, expect, it } from "vitest";
import { epochDayOf } from "../epochDay";
import { deltaTSeconds } from "./deltaT";
import { meanSiderealDegrees, sunsetUT } from "./sunset";

const EPOCH_JD = 2_440_587.5;
const SECONDS_PER_DAY = 86_400;

describe("meanSiderealDegrees against the ERFA test value", () => {
  it("is the eraGmst82 value at JD 2453736.5", () => {
    const turns = meanSiderealDegrees(2_453_736.5) / 360;
    const radians = (turns - Math.floor(turns)) * 2 * Math.PI;

    expect(Math.abs(radians - 1.754174981861)).toBeLessThan(1e-10);
  });
});

describe("sunsetUT at Tehran against JPL DE440", () => {
  // Sunset is the Sun's centre 50 arcminutes below a sea-level horizon (US Naval Observatory).
  it.each`
    year    | day   | clock
    ${2015} | ${20} | ${"14:45:33"}
    ${2026} | ${20} | ${"14:45:49"}
    ${2059} | ${20} | ${"14:45:48"}
    ${2092} | ${20} | ${"14:46:39"}
    ${2204} | ${20} | ${"14:45:33"}
  `("the Sun sets at $clock UT on $day March $year", ({ year, day, clock }) => {
    const jd0 = epochDayOf(year, 3, day) + EPOCH_JD;
    const sunset = sunsetUT(jd0, 35.6944, 51.4215, deltaTSeconds(year + 0.2));
    const [hours, minutes, seconds] = clock.split(":").map(Number);
    const expected = hours * 3600 + minutes * 60 + seconds;

    expect(Math.abs((sunset - jd0) * SECONDS_PER_DAY - expected)).toBeLessThan(
      2,
    );
  });
});
