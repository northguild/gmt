import { SECONDS_PER_DAY } from "./deltaT";
import { sunPositionAt } from "./sunLongitude";

const RADIANS_PER_DEGREE = Math.PI / 180;
const J2000_JD = 2_451_545;
const DAYS_PER_CENTURY = 36_525;

/**
 * Altitude of the Sun's centre at sunset, in degrees: 34 arcminutes of refraction and 16 of
 * semidiameter below a sea-level horizon (US Naval Observatory, "Rise, Set, and Twilight
 * Definitions").
 */
const SUNSET_ALTITUDE = -50 / 60;
/**
 * The Sun gains about 1 degree of right ascension while the Earth turns once, so each step leaves
 * about 1/365 of the error before it, and four steps leave far less than a second.
 */
const SUNSET_STEPS = 4;

/**
 * Greenwich mean sidereal time in degrees at a Julian Day in UT, not reduced to one turn (IAU
 * 1982, ERFA gmst82.c).
 */
export function meanSiderealDegrees(jdUT: number): number {
  const d = jdUT - J2000_JD;
  const t = d / DAYS_PER_CENTURY;

  return 280.46061837 + 360.98564736629 * d + 0.000387933 * t * t;
}

/**
 * The Julian Day in UT of sunset on one civil date at a place on a sea-level horizon. Starts at 18:00
 * local mean time and corrects by the error in the Sun's hour angle a fixed number of times.
 * Within 1 second of JPL DE440 in March at Tehran.
 *
 * Cost: fixed, four Sun positions.
 *
 * @param jd0 Julian Day of 0h UT on the civil date
 * @param latitude degrees, north positive
 * @param longitude degrees, east positive
 * @param deltaT TT - UT in seconds
 * @returns the Julian Day in UT, or `NaN` where the Sun does not set that day
 */
export function sunsetUT(
  jd0: number,
  latitude: number,
  longitude: number,
  deltaT: number,
): number {
  const sinLatitude = Math.sin(latitude * RADIANS_PER_DEGREE);
  const cosLatitude = Math.cos(latitude * RADIANS_PER_DEGREE);
  const sinAltitude = Math.sin(SUNSET_ALTITUDE * RADIANS_PER_DEGREE);
  let jd = jd0 + 0.75 - longitude / 360;

  for (let step = 0; step < SUNSET_STEPS; step++) {
    const sun = sunPositionAt(jd + deltaT / SECONDS_PER_DAY);
    const lambda = sun.longitude * RADIANS_PER_DEGREE;
    const epsilon = sun.obliquity * RADIANS_PER_DEGREE;
    const rightAscension =
      Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda)) /
      RADIANS_PER_DEGREE;
    const sinDeclination = Math.sin(epsilon) * Math.sin(lambda);
    const cosDeclination = Math.sqrt(1 - sinDeclination * sinDeclination);
    const hourAngle =
      meanSiderealDegrees(jd) +
      sun.nutationInLongitude * Math.cos(epsilon) +
      longitude -
      rightAscension;
    const hourAngleAtSunset =
      Math.acos(
        (sinAltitude - sinLatitude * sinDeclination) /
          (cosLatitude * cosDeclination),
      ) / RADIANS_PER_DEGREE;
    const error = hourAngleAtSunset - hourAngle;

    // The nearest turn: the correction is below half a day either way.
    jd += (error - 360 * Math.round(error / 360)) / 360;
  }

  return jd;
}
