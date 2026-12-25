import { describe, expect, it } from "vitest";
import { epochDayOf } from "../epochDay";
import { deltaTSeconds, deltaTSecondsAt, SECONDS_PER_DAY } from "./deltaT";
import { sunPositionAt } from "./sunLongitude";
import { meanSiderealDegrees, sunCrossingUT, sunsetUT } from "./sunset";

const EPOCH_JD = 2_440_587.5;
const RADIANS_PER_DEGREE = Math.PI / 180;

/** The altitude of the Sun's centre in degrees, by the usual altitude formula (Meeus 13.6). */
function sunAltitude(
  jdUT: number,
  latitude: number,
  longitude: number,
): number {
  const sun = sunPositionAt(jdUT + deltaTSecondsAt(jdUT) / SECONDS_PER_DAY);
  const lambda = sun.longitude * RADIANS_PER_DEGREE;
  const epsilon = sun.obliquity * RADIANS_PER_DEGREE;
  const phi = latitude * RADIANS_PER_DEGREE;
  const declination = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
  const rightAscension = Math.atan2(
    Math.cos(epsilon) * Math.sin(lambda),
    Math.cos(lambda),
  );
  const hourAngle =
    (meanSiderealDegrees(jdUT) +
      sun.nutationInLongitude * Math.cos(epsilon) +
      longitude) *
      RADIANS_PER_DEGREE -
    rightAscension;

  return (
    Math.asin(
      Math.sin(phi) * Math.sin(declination) +
        Math.cos(phi) * Math.cos(declination) * Math.cos(hourAngle),
    ) / RADIANS_PER_DEGREE
  );
}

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

describe("sunsetUT at a high latitude", () => {
  it("finds the Sun 50 arcminutes below the horizon at 65 N on 2025-06-21", () => {
    const jd0 = epochDayOf(2025, 6, 21) + EPOCH_JD;
    const sunset = sunsetUT(jd0, 65, 25, deltaTSecondsAt(jd0));

    expect(Math.abs(sunAltitude(sunset, 65, 25) + 50 / 60)).toBeLessThan(0.001);
  });

  it("is NaN at 70 N on 2025-06-21, when the Sun does not set", () => {
    const jd0 = epochDayOf(2025, 6, 21) + EPOCH_JD;

    expect(sunsetUT(jd0, 70, 25, deltaTSecondsAt(jd0))).toBeNaN();
  });
});

describe("sunCrossingUT", () => {
  // Muhammadiyah prints 16:50:02 and 16:06:13 UT for these two dawns in New Zealand, in its
  // statement for 1 Shawwal 1447 and its notice for 1 Ramadan 1447. JPL DE440 gives 16:50:02 and
  // 16:06:12 at Wellington. In UT both fall on the day before the local date.
  it.each`
    month | day   | clock
    ${2}  | ${18} | ${"16:06:12"}
    ${3}  | ${20} | ${"16:50:02"}
  `(
    "the Sun rises through -18 degrees at Wellington at $clock UT, local date 2026-$month-$day",
    ({ month, day, clock }) => {
      const jd0 = epochDayOf(2026, month, day) + EPOCH_JD;
      const dawn = sunCrossingUT(
        jd0,
        -41.29,
        174.78,
        deltaTSecondsAt(jd0),
        -18,
        true,
      );
      const [hours, minutes, seconds] = clock.split(":").map(Number);
      const expected = hours * 3600 + minutes * 60 + seconds;

      expect(
        Math.abs((dawn - (jd0 - 1)) * SECONDS_PER_DAY - expected),
      ).toBeLessThan(5);
    },
  );

  it("is sunset itself at -50 arcminutes on the way down", () => {
    const jd0 = epochDayOf(2026, 3, 20) + EPOCH_JD;
    const deltaT = deltaTSecondsAt(jd0);

    expect(sunCrossingUT(jd0, 35.6944, 51.4215, deltaT, -50 / 60, false)).toBe(
      sunsetUT(jd0, 35.6944, 51.4215, deltaT),
    );
  });

  it("is NaN where the Sun never gets that low, -18 degrees at 60 N on 2025-06-21", () => {
    const jd0 = epochDayOf(2025, 6, 21) + EPOCH_JD;

    expect(
      sunCrossingUT(jd0, 60, 25, deltaTSecondsAt(jd0), -18, true),
    ).toBeNaN();
  });
});
