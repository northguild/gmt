import type {
  CrescentCriterion,
  CrescentFrame,
} from "../../../types/islamic-crescent-calendar";
import { deltaTSecondsAt, SECONDS_PER_DAY } from "../../astronomy/deltaT";
import { moonPositionAt } from "../../astronomy/moonPosition";
import { sunPositionAt } from "../../astronomy/sunLongitude";
import { meanSiderealDegrees, SUNSET_ALTITUDE } from "../../astronomy/sunset";
import type { Position } from "../../position";

type Vector = readonly [number, number, number];

/** The Moon at one moment, as a crescent criterion measures it. */
export interface Crescent {
  /** Altitude of the Moon's centre in degrees, without refraction. */
  altitude: number;
  /** Angle between the centres of the Moon and the Sun, in degrees. */
  elongation: number;
}

/** Where each angle is measured from. */
interface CrescentFrames {
  altitudeFrame: CrescentFrame;
  /** Left out by a global criterion, which always measures it from the Earth's centre. */
  elongationFrame?: CrescentFrame;
}

const RADIANS_PER_DEGREE = Math.PI / 180;
/** Semi-major axis of the WGS 84 ellipsoid in km (NGA.STND.0036). */
const EARTH_RADIUS_KM = 6378.137;
/** Flattening of the WGS 84 ellipsoid (NGA.STND.0036). */
const FLATTENING = 1 / 298.257223563;
/** The square of the ellipsoid's eccentricity. */
const ECCENTRICITY_SQUARED = FLATTENING * (2 - FLATTENING);
/**
 * One astronomical unit in km (IAU 2012 Resolution B2). The Sun's true distance differs by up to
 * 1.7 percent, which moves it by 0.00004 degrees as seen from a place.
 */
const SUN_DISTANCE_KM = 149_597_870.7;

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function minus(a: Vector, b: Vector): Vector {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

/** The angle between two vectors in degrees. Exact near 0, where an arccosine is not. */
function angleBetween(a: Vector, b: Vector): number {
  const cross = Math.hypot(
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  );

  return Math.atan2(cross, dot(a, b)) / RADIANS_PER_DEGREE;
}

/** A place on the ecliptic of date as a vector on the equator of date. Degrees in, km out. */
function equatorialVector(
  longitude: number,
  latitude: number,
  distance: number,
  obliquity: number,
): Vector {
  const lambda = longitude * RADIANS_PER_DEGREE;
  const beta = latitude * RADIANS_PER_DEGREE;
  const epsilon = obliquity * RADIANS_PER_DEGREE;
  const y = distance * Math.cos(beta) * Math.sin(lambda);
  const z = distance * Math.sin(beta);

  return [
    distance * Math.cos(beta) * Math.cos(lambda),
    y * Math.cos(epsilon) - z * Math.sin(epsilon),
    y * Math.sin(epsilon) + z * Math.cos(epsilon),
  ];
}

/**
 * The Moon's altitude in radians, from the Earth's centre, at the end of the sunset line that lies
 * nearer to it. The line ends due north and due south of the point under the Sun, where the vertical
 * is in the plane of the Sun and the Earth's axis.
 */
function altitudeAtLineEnd(
  moon: Vector,
  sun: Vector,
  distance: number,
): number {
  const sunDistance = Math.hypot(...sun);
  const declination = Math.asin(sun[2] / sunDistance);
  const alongSun = dot(moon, sun) / (distance * sunDistance);
  // The part of the Moon's direction toward the pole, at a right angle to the Sun's.
  const towardPole =
    (moon[2] / distance - alongSun * Math.sin(declination)) /
    Math.cos(declination);
  const sunAltitude = SUNSET_ALTITUDE * RADIANS_PER_DEGREE;

  return Math.asin(
    alongSun * Math.sin(sunAltitude) +
      Math.abs(towardPole) * Math.cos(sunAltitude),
  );
}

/**
 * The altitude and elongation of the Moon at the place on the sunset line that sees the Moon
 * highest.
 *
 * The Sun's centre is 50 arcminutes under the horizon everywhere on that line. The Moon is highest
 * where it stands straight above the Sun, and its altitude there is its elongation less those 50
 * arcminutes. More than 90 degrees 50 arcminutes from the Sun it is past the point overhead, and is
 * lower again by as much as it is past it. In the first hours after a conjunction the Moon can still be west of the Sun in right
 * ascension; that place then sees the Sun rise, and the best place where it sets is the end of the
 * line nearer to the Moon, north or south of the Sun.
 *
 * Seen from the surface the Moon is lower: the place is one Earth radius along the vertical from the
 * centre, which takes sin(parallax) from the vertical part of the Moon's direction. The Earth is a
 * sphere here; its flattening moves the result by under 0.01 degrees.
 *
 * This is the best place on the whole line, however near a pole it lies. Close to a conjunction the
 * Moon can stand almost north or south of the Sun, and the place is then past 65 degrees of latitude,
 * where the Moon is up to 1.2 degrees higher than anywhere between 65 N and 65 S (at the first 24:00
 * UT after each conjunction from 1438 to 1631 AH). A criterion with both a low altitude and a low
 * elongation can therefore be met at a place where nobody lives. At 5 and 8 degrees, the published
 * global values, it does not happen: from 1438 to 1631 AH every month met on the whole line is also
 * met within 60 degrees of the equator.
 */
function highestOnSunsetLine(
  moon: Vector,
  sun: Vector,
  altitudeFrame: CrescentFrame,
): Crescent {
  const elongation = angleBetween(moon, sun);
  const distance = Math.hypot(...moon);
  const eastOfSun = moon[1] * sun[0] - moon[0] * sun[1];
  const h =
    eastOfSun >= 0
      ? (elongation + SUNSET_ALTITUDE) * RADIANS_PER_DEGREE
      : altitudeAtLineEnd(moon, sun, distance);
  const parallax =
    altitudeFrame === "geocentric" ? 0 : EARTH_RADIUS_KM / distance;

  return {
    altitude:
      Math.atan2(Math.sin(h) - parallax, Math.abs(Math.cos(h))) /
      RADIANS_PER_DEGREE,
    elongation,
  };
}

/**
 * The Moon's altitude and its elongation from the Sun at a moment, each measured from the place or
 * from the Earth's centre. Both are for the centres of the two discs, without refraction.
 *
 * An altitude measured from the Earth's centre uses the vertical of the place, so it differs from
 * the other only by the Moon's parallax.
 *
 * Cost: fixed, one Moon position and one Sun position.
 *
 * @param jdUT Julian Day in UT
 * @param position the place, at sea level, or `null` for the place on the sunset line at that moment
 * that sees the Moon highest; the elongation is then always measured from the Earth's centre
 * @param frames where each angle is measured from
 * @returns altitude and elongation in degrees; both NaN when `jdUT` is
 */
export function crescentAt(
  jdUT: number,
  position: Position | null,
  { altitudeFrame, elongationFrame }: CrescentFrames,
): Crescent {
  const jdTT = jdUT + deltaTSecondsAt(jdUT) / SECONDS_PER_DAY;
  const { longitude, obliquity, nutationInLongitude } = sunPositionAt(jdTT);
  const moonPlace = moonPositionAt(jdTT);
  const sun = equatorialVector(longitude, 0, SUN_DISTANCE_KM, obliquity);
  const moon = equatorialVector(
    moonPlace.longitude,
    moonPlace.latitude,
    moonPlace.distance,
    obliquity,
  );

  if (!position) {
    return highestOnSunsetLine(moon, sun, altitudeFrame);
  }

  // Apparent sidereal time turns the place onto the equator and equinox of date.
  const theta =
    (meanSiderealDegrees(jdUT) +
      nutationInLongitude * Math.cos(obliquity * RADIANS_PER_DEGREE) +
      position.longitude) *
    RADIANS_PER_DEGREE;
  const phi = position.latitude * RADIANS_PER_DEGREE;
  const up: Vector = [
    Math.cos(phi) * Math.cos(theta),
    Math.cos(phi) * Math.sin(theta),
    Math.sin(phi),
  ];
  // Radius of curvature in the prime vertical: the place is this far along `up` from the axis.
  const normal =
    EARTH_RADIUS_KM / Math.sqrt(1 - ECCENTRICITY_SQUARED * up[2] * up[2]);
  const observer: Vector = [
    normal * up[0],
    normal * up[1],
    normal * (1 - ECCENTRICITY_SQUARED) * up[2],
  ];
  const seenMoon = minus(moon, observer);
  const altitudeMoon = altitudeFrame === "topocentric" ? seenMoon : moon;

  return {
    altitude: 90 - angleBetween(altitudeMoon, up),
    elongation:
      elongationFrame === "topocentric"
        ? angleBetween(seenMoon, minus(sun, observer))
        : angleBetween(moon, sun),
  };
}

/**
 * Whether a crescent meets a criterion. The values are compared as they are, without rounding, and
 * a value equal to its limit meets it. NaN never does.
 */
export function isMet(
  { altitude, elongation }: Crescent,
  {
    minimumAltitude,
    minimumElongation,
  }: Pick<CrescentCriterion, "minimumAltitude" | "minimumElongation">,
): boolean {
  return altitude >= minimumAltitude && elongation >= minimumElongation;
}
