import {
  EARTH_LONGITUDE_SERIES,
  EARTH_RADIUS_SERIES,
  type Vsop87Term,
} from "./vsop87Earth";

const RADIANS_PER_DEGREE = Math.PI / 180;
const ARCSECONDS_PER_DEGREE = 3600;
const ARCSECONDS_PER_TURN = 1_296_000;

/** J2000.0 as a Julian Day, and the days in a Julian century. */
const J2000_JD = 2_451_545;
const DAYS_PER_CENTURY = 36_525;

/**
 * Rotation from the dynamical frame of VSOP87 to FK5, in arcseconds of longitude (Meeus,
 * Astronomical Algorithms, 2nd ed., ch. 25; the matrix in the IMCCE file vsop87.doc gives the same
 * to 0.0005).
 */
const FK5_CORRECTION = 0.09033;
/**
 * Aberration at 1 au, in arcseconds (Meeus ch. 25): the IAU constant 20.49552 times 1 - e**2, with
 * the eccentricity e = 0.016709 of the Earth's orbit.
 */
const ABERRATION = 20.4898;
/**
 * The IAU 2000 correction to the rate of precession that VSOP87D uses, in arcseconds per Julian
 * century (`PRECOR` in ERFA pr00.c).
 */
const PRECESSION_CORRECTION = 0.29965;

/**
 * The 13 largest terms in longitude of the IAU 1980 nutation (ERFA nut80.c): the multiples of the
 * arguments l, l', F, D and Omega, then the sine amplitude and its change per Julian century, in
 * units of 0.0001 arcsecond.
 */
export const NUTATION_TERMS: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 1, -171_996, -174.2],
  [0, 0, 2, -2, 2, -13_187, -1.6],
  [0, 0, 2, 0, 2, -2274, -0.2],
  [0, 0, 0, 0, 2, 2062, 0.2],
  [0, 1, 0, 0, 0, 1426, -3.4],
  [1, 0, 0, 0, 0, 712, 0.1],
  [0, 1, 2, -2, 2, -517, 1.2],
  [0, 0, 2, 0, 1, -386, -0.4],
  [1, 0, 2, 0, 2, -301, 0],
  [0, -1, 2, -2, 2, 217, -0.5],
  [1, 0, 0, -2, 0, -158, 0],
  [0, 0, 2, -2, 1, 129, 0.1],
  [-1, 0, 2, 0, 2, 123, 0],
];

/**
 * The cosine amplitudes in obliquity of the first three rows above and their change per Julian
 * century, in units of 0.0001 arcsecond (ERFA nut80.c).
 */
const OBLIQUITY_AMPLITUDES: readonly (readonly [number, number])[] = [
  [92_025, 8.9],
  [5736, -3.1],
  [977, -0.5],
];

/**
 * The arguments l, l', F, D and Omega (ERFA nut80.c), each as whole turns per Julian century, then
 * the polynomial in arcseconds: constant, T, T**2, T**3.
 */
const FUNDAMENTAL_ARGUMENTS: readonly (readonly [
  turns: number,
  c0: number,
  c1: number,
  c2: number,
  c3: number,
])[] = [
  [1325, 485_866.733, 715_922.633, 31.31, 0.064],
  [99, 1_287_099.804, 1_292_581.224, -0.577, -0.012],
  [1342, 335_778.877, 295_263.137, -13.257, 0.011],
  [1236, 1_072_261.307, 1_105_601.328, -6.891, 0.019],
  [-5, 450_160.28, -482_890.539, 7.455, 0.008],
];

/** The sum of a VSOP87 variable at `t` Julian millennia from J2000.0. */
function vsop87Sum(
  series: readonly (readonly Vsop87Term[])[],
  t: number,
): number {
  let total = 0;
  let power = 1;
  for (const terms of series) {
    let sum = 0;
    for (const [amplitude, phase, frequency] of terms) {
      sum += amplitude * Math.cos(phase + frequency * t);
    }
    total += sum * power;
    power *= t;
  }

  return total;
}

/** Mean obliquity of the ecliptic in degrees, `t` Julian centuries from J2000.0 (ERFA obl80.c). */
export function meanObliquityDegrees(t: number): number {
  return (84_381.448 - 46.815 * t) / ARCSECONDS_PER_DEGREE;
}

/**
 * Nutation in longitude and in obliquity, in degrees, `t` Julian centuries from J2000.0. On the
 * ERFA test date the terms left out add up to 0.002 arcsecond in longitude and 0.12 in obliquity.
 */
export function nutationAt(t: number): {
  inLongitude: number;
  inObliquity: number;
} {
  const args = FUNDAMENTAL_ARGUMENTS.map(
    ([turns, c0, c1, c2, c3]) =>
      // `% 1` drops whole turns first, which keeps the digits of the rest.
      (((turns * t) % 1) * ARCSECONDS_PER_TURN +
        c0 +
        (c1 + (c2 + c3 * t) * t) * t) *
      (RADIANS_PER_DEGREE / ARCSECONDS_PER_DEGREE),
  );
  let longitude = 0;
  let obliquity = 0;
  NUTATION_TERMS.forEach(([l, l1, f, d, omega, amplitude, rate], index) => {
    const argument =
      l * args[0] + l1 * args[1] + f * args[2] + d * args[3] + omega * args[4];
    longitude += (amplitude + rate * t) * Math.sin(argument);
    if (index < OBLIQUITY_AMPLITUDES.length) {
      const [cosine, cosineRate] = OBLIQUITY_AMPLITUDES[index];
      obliquity += (cosine + cosineRate * t) * Math.cos(argument);
    }
  });
  const unitsPerDegree = 10_000 * ARCSECONDS_PER_DEGREE;

  return {
    inLongitude: longitude / unitsPerDegree,
    inObliquity: obliquity / unitsPerDegree,
  };
}

/**
 * Where the Sun appears from the Earth's centre at a Julian Day in TT: the VSOP87D longitude of the
 * Earth turned round, then the FK5 rotation, nutation, aberration and the precession correction.
 * Within 5 seconds of time of JPL DE440 at every March equinox from 2015 to 2205.
 *
 * Cost: fixed, 134 series terms and 13 nutation terms.
 *
 * @param jdTT Julian Day in Terrestrial Time
 * @returns the apparent geocentric ecliptic longitude (0 to 360), the true obliquity and the
 * nutation in longitude, all in degrees
 */
export function sunPositionAt(jdTT: number): {
  longitude: number;
  obliquity: number;
  nutationInLongitude: number;
} {
  const t = (jdTT - J2000_JD) / DAYS_PER_CENTURY;
  const earthLongitude =
    vsop87Sum(EARTH_LONGITUDE_SERIES, t / 10) / RADIANS_PER_DEGREE;
  const radius = vsop87Sum(EARTH_RADIUS_SERIES, t / 10);
  const nutation = nutationAt(t);
  const longitude =
    earthLongitude +
    180 +
    nutation.inLongitude -
    (FK5_CORRECTION + ABERRATION / radius + PRECESSION_CORRECTION * t) /
      ARCSECONDS_PER_DEGREE;

  return {
    longitude: longitude - 360 * Math.floor(longitude / 360),
    obliquity: meanObliquityDegrees(t) + nutation.inObliquity,
    nutationInLongitude: nutation.inLongitude,
  };
}
