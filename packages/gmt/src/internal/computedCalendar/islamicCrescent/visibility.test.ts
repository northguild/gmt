import { describe, expect, it } from "vitest";
import type { CrescentFrame } from "../../../types";
import {
  deltaTSecondsAt,
  EPOCH_JD,
  SECONDS_PER_DAY,
} from "../../astronomy/deltaT";
import { moonPositionAt } from "../../astronomy/moonPosition";
import { newMoonTT } from "../../astronomy/newMoon";
import { sunPositionAt } from "../../astronomy/sunLongitude";
import { meanSiderealDegrees, sunsetUT } from "../../astronomy/sunset";
import { epochDayOf } from "../../epochDay";
import { crescentAt, isMet } from "./visibility";

const RADIANS_PER_DEGREE = Math.PI / 180;

/** Julian Day in UT of sunset on a local mean date at a place. */
function sunsetOn(date: string, latitude: number, longitude: number): number {
  const [year, month, day] = date.split("-").map(Number);
  const jd0 = epochDayOf(year, month, day) + EPOCH_JD;

  return sunsetUT(jd0, latitude, longitude, deltaTSecondsAt(jd0));
}

const frames = (
  altitudeFrame: CrescentFrame,
  elongationFrame: CrescentFrame,
) => ({ altitudeFrame, elongationFrame });

describe("crescentAt at sunset against JPL DE440", () => {
  it.each`
    name                  | latitude   | longitude    | date            | altitudeFrame    | elongationFrame  | altitude  | elongation
    ${"Tuas"}             | ${1.2949}  | ${103.6305}  | ${"2026-03-19"} | ${"topocentric"} | ${"topocentric"} | ${2.306}  | ${5.169}
    ${"Tuas"}             | ${1.2949}  | ${103.6305}  | ${"2026-03-19"} | ${"geocentric"}  | ${"geocentric"}  | ${3.288}  | ${5.815}
    ${"Tuas"}             | ${1.2949}  | ${103.6305}  | ${"2026-02-17"} | ${"topocentric"} | ${"topocentric"} | ${-1.779} | ${1.388}
    ${"Alaska Peninsula"} | ${56.8136} | ${-158.8622} | ${"2026-02-17"} | ${"geocentric"}  | ${"geocentric"}  | ${5.395}  | ${8.003}
    ${"Alaska Peninsula"} | ${56.8136} | ${-158.8622} | ${"2026-02-17"} | ${"topocentric"} | ${"geocentric"}  | ${4.444}  | ${8.003}
    ${"Sabang"}           | ${5.89}    | ${95.32}     | ${"2026-06-15"} | ${"topocentric"} | ${"geocentric"}  | ${3.83}   | ${6.98}
    ${"Sabang"}           | ${5.89}    | ${95.32}     | ${"2027-04-07"} | ${"topocentric"} | ${"geocentric"}  | ${2.8}    | ${7.68}
  `(
    "$name on $date: altitude $altitude ($altitudeFrame), elongation $elongation ($elongationFrame)",
    ({
      latitude,
      longitude,
      date,
      altitudeFrame,
      elongationFrame,
      altitude,
      elongation,
    }) => {
      const crescent = crescentAt(
        sunsetOn(date, latitude, longitude),
        { latitude, longitude },
        frames(altitudeFrame, elongationFrame),
      );

      expect(Math.abs(crescent.altitude - altitude)).toBeLessThan(0.01);
      expect(Math.abs(crescent.elongation - elongation)).toBeLessThan(0.01);
    },
  );
});

describe("crescentAt at sunset against values the authorities print", () => {
  // Mufti of Singapore, statements for Syawal 1447 and Ramadan 1447: 2.3 and 5.2 degrees, then -1.8
  // and 1.3. The tolerance is half of the last printed digit; the 1.3 is cut, not rounded, from
  // 1.388, so it gets a whole digit.
  it.each`
    date            | altitude | elongation | elongationTolerance
    ${"2026-03-19"} | ${2.3}   | ${5.2}     | ${0.05}
    ${"2026-02-17"} | ${-1.8}  | ${1.3}     | ${0.1}
  `(
    "Tuas on $date: $altitude and $elongation degrees from the place",
    ({ date, altitude, elongation, elongationTolerance }) => {
      const tuas = { latitude: 1.2949, longitude: 103.6305 };
      const crescent = crescentAt(
        sunsetOn(date, tuas.latitude, tuas.longitude),
        tuas,
        frames("topocentric", "topocentric"),
      );

      expect(Math.abs(crescent.altitude - altitude)).toBeLessThan(0.05);
      expect(Math.abs(crescent.elongation - elongation)).toBeLessThan(
        elongationTolerance,
      );
    },
  );

  // Muhammadiyah, statement for 1 Shawwal 1447: sunset 15:24:03 UTC, 6.49 and 8 degrees.
  it("64.999297 N, 42.050964 E on 2026-03-19: 6.49 and 8 degrees at 15:24:03 UTC", () => {
    const position = { latitude: 64.999297, longitude: 42.050964 };
    const sunset = sunsetOn(
      "2026-03-19",
      position.latitude,
      position.longitude,
    );
    const crescent = crescentAt(
      sunset,
      position,
      frames("geocentric", "geocentric"),
    );
    const midnight = epochDayOf(2026, 3, 19) + EPOCH_JD;

    expect(
      Math.abs(
        (sunset - midnight) * SECONDS_PER_DAY - (15 * 3600 + 24 * 60 + 3),
      ),
    ).toBeLessThan(5);
    expect(Math.abs(crescent.altitude - 6.49)).toBeLessThan(0.005);
    expect(Math.abs(crescent.elongation - 8)).toBeLessThan(0.005);
  });

  // Muhammadiyah, notice 01/MLM/I.1/B/2025 for 1 Ramadan 1447.
  it("56.8136 N, 158.8622 W on 2026-02-17: 5 deg 23 min 1 s and 8 deg 0 min 6 s", () => {
    const position = { latitude: 56.8136, longitude: -158.8622 };
    const crescent = crescentAt(
      sunsetOn("2026-02-17", position.latitude, position.longitude),
      position,
      frames("geocentric", "geocentric"),
    );

    expect(Math.abs(crescent.altitude - (5 + 23 / 60 + 1 / 3600))).toBeLessThan(
      0.02,
    );
    expect(Math.abs(crescent.elongation - (8 + 6 / 3600))).toBeLessThan(0.02);
  });
});

describe("crescentAt without a place: the best place on the sunset line", () => {
  /** Cartesian direction of an ecliptic place, turned to the equator. */
  function direction(lambda: number, beta: number, epsilon: number): number[] {
    const [l, b, e] = [lambda, beta, epsilon].map(
      (degrees) => degrees * RADIANS_PER_DEGREE,
    );
    const x = Math.cos(b) * Math.cos(l);
    const y = Math.cos(b) * Math.sin(l);
    const z = Math.sin(b);

    return [
      x,
      y * Math.cos(e) - z * Math.sin(e),
      y * Math.sin(e) + z * Math.cos(e),
    ];
  }

  /** The place where the Sun sets (-50 arcminutes) at `jdUT` with the Moon straight above it. */
  function placeUnderTheMoon(jdUT: number) {
    const jdTT = jdUT + deltaTSecondsAt(jdUT) / SECONDS_PER_DAY;
    const sun = sunPositionAt(jdTT);
    const moon = moonPositionAt(jdTT);
    const s = direction(sun.longitude, 0, sun.obliquity);
    const m = direction(moon.longitude, moon.latitude, sun.obliquity);
    const along = m[0] * s[0] + m[1] * s[1] + m[2] * s[2];
    const across = m.map((value, axis) => value - along * s[axis]);
    const length = Math.hypot(...across);
    const zenithDistance = (90 + 50 / 60) * RADIANS_PER_DEGREE;
    const up = s.map(
      (value, axis) =>
        value * Math.cos(zenithDistance) +
        (across[axis] / length) * Math.sin(zenithDistance),
    );
    const sidereal =
      meanSiderealDegrees(jdUT) +
      sun.nutationInLongitude * Math.cos(sun.obliquity * RADIANS_PER_DEGREE);
    const longitude = Math.atan2(up[1], up[0]) / RADIANS_PER_DEGREE - sidereal;

    return {
      latitude: Math.asin(up[2]) / RADIANS_PER_DEGREE,
      longitude: longitude - 360 * Math.round(longitude / 360),
    };
  }

  // 24:00 UT on the day of a conjunction or the day after: 2026-02-17, 2026-03-19, 2026-06-15 and
  // 2100-01-11. On 2027-08-10 and 2027-08-14 the Moon is 99 and 144 degrees from the Sun: the place is
  // where the great circle through both meets the line, and the Moon is past the point overhead.
  it.each`
    date            | altitudeFrame
    ${"2026-02-18"} | ${"geocentric"}
    ${"2026-02-18"} | ${"topocentric"}
    ${"2026-03-20"} | ${"geocentric"}
    ${"2026-03-20"} | ${"topocentric"}
    ${"2026-06-16"} | ${"geocentric"}
    ${"2026-06-16"} | ${"topocentric"}
    ${"2100-01-12"} | ${"geocentric"}
    ${"2100-01-12"} | ${"topocentric"}
    ${"2027-08-10"} | ${"geocentric"}
    ${"2027-08-10"} | ${"topocentric"}
    ${"2027-08-14"} | ${"geocentric"}
    ${"2027-08-14"} | ${"topocentric"}
  `(
    "equals the place where the Moon is straight above the Sun at 0h UT on $date ($altitudeFrame)",
    ({ date, altitudeFrame }) => {
      const [year, month, day] = date.split("-").map(Number);
      const jdUT = epochDayOf(year, month, day) + EPOCH_JD;
      const asked = frames(altitudeFrame, "geocentric");
      const best = crescentAt(jdUT, null, asked);
      const there = crescentAt(jdUT, placeUnderTheMoon(jdUT), asked);

      expect(Math.abs(best.altitude - there.altitude)).toBeLessThan(0.05);
      expect(Math.abs(best.elongation - there.elongation)).toBeLessThan(1e-9);
    },
  );

  // At 0h UT on 2044-10-21, after the conjunction, the Moon is still west of the Sun in right
  // ascension. The place with the Moon straight above the Sun then sees the Sun rise. Walked around
  // the half where the Sun sets in steps of 0.05 degrees, the Moon is highest at its polar end.
  it.each`
    altitudeFrame    | altitude
    ${"topocentric"} | ${1.862}
    ${"geocentric"}  | ${2.807}
  `(
    "takes the half where the Sun sets at 0h UT on 2044-10-21: $altitude ($altitudeFrame)",
    ({ altitudeFrame, altitude }) => {
      const jdUT = epochDayOf(2044, 10, 21) + EPOCH_JD;
      const best = crescentAt(jdUT, null, { altitudeFrame });

      expect(Math.abs(best.altitude - altitude)).toBeLessThan(0.0005);
      expect(best.elongation).toBeCloseTo(3.8268, 4);
    },
  );

  // The Sun is 50 arcminutes under the horizon there, so the Moon is that much lower than its
  // distance from the Sun. At the total solar eclipse of 2027-08-02 that distance is close to 0.
  it("stands 50 arcminutes lower than the elongation at the conjunction of 2027-08-02", () => {
    const jdTT = newMoonTT(341);
    const jdUT = jdTT - deltaTSecondsAt(jdTT) / SECONDS_PER_DAY;
    const { altitude, elongation } = crescentAt(jdUT, null, {
      altitudeFrame: "geocentric",
    });

    expect(elongation).toBeLessThan(0.2);
    expect(altitude - elongation).toBeCloseTo(-50 / 60, 12);
  });
});

describe("isMet compares without rounding", () => {
  const limits = { minimumAltitude: 3, minimumElongation: 6.4 };

  it.each`
    altitude     | elongation  | expected
    ${3}         | ${6.4}      | ${true}
    ${3.1}       | ${7}        | ${true}
    ${2.9999999} | ${6.4}      | ${false}
    ${3}         | ${6.399999} | ${false}
    ${NaN}       | ${7}        | ${false}
    ${4}         | ${NaN}      | ${false}
  `(
    "altitude $altitude and elongation $elongation against 3 and 6.4 is $expected",
    ({ altitude, elongation, expected }) => {
      expect(isMet({ altitude, elongation }, limits)).toBe(expected);
    },
  );
});
