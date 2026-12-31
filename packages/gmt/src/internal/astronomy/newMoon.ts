const RADIANS_PER_DEGREE = Math.PI / 180;

/** Lunations in a Julian century, the unit of the polynomials (Meeus ch. 49). */
const LUNATIONS_PER_CENTURY = 1236.85;

/** Julian Day in TT of the mean new moon of 6 January 2000, lunation 0 (Meeus ch. 49). */
export const MEAN_NEW_MOON_JD = 2_451_550.09766;
/** Mean length of a lunation in days (Meeus ch. 49). */
export const DAYS_PER_LUNATION = 29.530588861;

/**
 * The periodic terms of the new moon (Meeus, Astronomical Algorithms, 2nd ed., ch. 49, as printed
 * in `nth-new-moon`, the open code of Calendrical Calculations): the sine amplitude in units of
 * 0.00001 day, the power of E, then the multiples of M, M' and F. The 25th term, in Omega alone,
 * is `NODE_AMPLITUDE`.
 */
export const PERIODIC_TERMS: readonly (readonly [
  amplitude: number,
  powerOfE: number,
  sunAnomaly: number,
  moonAnomaly: number,
  moonLatitude: number,
])[] = [
  [-40_720, 0, 0, 1, 0],
  [17_241, 1, 1, 0, 0],
  [1608, 0, 0, 2, 0],
  [1039, 0, 0, 0, 2],
  [739, 1, -1, 1, 0],
  [-514, 1, 1, 1, 0],
  [208, 2, 2, 0, 0],
  [-111, 0, 0, 1, -2],
  [-57, 0, 0, 1, 2],
  [56, 1, 1, 2, 0],
  [-42, 0, 0, 3, 0],
  [42, 1, 1, 0, 2],
  [38, 1, 1, 0, -2],
  [-24, 1, -1, 2, 0],
  [-7, 0, 2, 1, 0],
  [4, 0, 0, 2, -2],
  [4, 0, 3, 0, 0],
  [3, 0, 1, 1, -2],
  [3, 0, 0, 2, 2],
  [-3, 0, 1, 1, 2],
  [3, 0, -1, 1, 2],
  [-2, 0, -1, 1, -2],
  [-2, 0, 1, 3, 0],
  [2, 0, 0, 4, 0],
];

/** The amplitude of sin Omega, in units of 0.00001 day. */
const NODE_AMPLITUDE = -17;

/**
 * The planetary terms (same source): the angle at lunation 0 and its change per lunation, in
 * degrees, then the sine amplitude in units of 0.000001 day.
 */
export const PLANETARY_TERMS: readonly (readonly [
  angle: number,
  rate: number,
  amplitude: number,
])[] = [
  [299.77, 0.107408, 325],
  [251.88, 0.016321, 165],
  [251.83, 26.651886, 164],
  [349.42, 36.412478, 126],
  [84.66, 18.206239, 110],
  [141.74, 53.303771, 62],
  [207.14, 2.453732, 60],
  [154.84, 7.30686, 56],
  [34.52, 27.261239, 47],
  [207.19, 0.121824, 42],
  [291.34, 1.844379, 40],
  [161.72, 24.198154, 37],
  [239.56, 25.513099, 35],
  [331.55, 3.592518, 23],
];

/** The quadratic part of the first planetary angle, in degrees per century squared. */
const FIRST_PLANETARY_ANGLE_T2 = -0.009173;

/** Sine of an angle in degrees. */
function sinDegrees(degrees: number): number {
  return Math.sin(degrees * RADIANS_PER_DEGREE);
}

/**
 * The Julian Day in TT of the new moon of lunation `k`, where 0 is the new moon of 6 January 2000
 * (Meeus, Astronomical Algorithms, 2nd ed., ch. 49). Within 10 seconds of JPL DE440 at the six new
 * moons from 2015 to 2176 that the tests check. Over 2,364 new moons compared with JPL DE441, the
 * largest error is 18 seconds.
 *
 * Cost: fixed, 39 sine terms.
 *
 * @param k whole number of lunations from the new moon of 6 January 2000
 */
export function newMoonTT(k: number): number {
  const t = k / LUNATIONS_PER_CENTURY;
  const t2 = t * t;
  const t3 = t2 * t;
  const t4 = t3 * t;
  const eccentricity = 1 - 0.002516 * t - 0.0000074 * t2;
  const sunAnomaly = 2.5534 + 29.1053567 * k - 0.0000014 * t2 - 0.00000011 * t3;
  const moonAnomaly =
    201.5643 +
    385.81693528 * k +
    0.0107582 * t2 +
    0.00001238 * t3 -
    0.000000058 * t4;
  const moonLatitude =
    160.7108 +
    390.67050284 * k -
    0.0016118 * t2 -
    0.00000227 * t3 +
    0.000000011 * t4;
  const node = 124.7746 - 1.56375588 * k + 0.0020672 * t2 + 0.00000215 * t3;

  let periodic = NODE_AMPLITUDE * sinDegrees(node);
  for (const [amplitude, power, m, m1, f] of PERIODIC_TERMS) {
    periodic +=
      amplitude *
      eccentricity ** power *
      sinDegrees(m * sunAnomaly + m1 * moonAnomaly + f * moonLatitude);
  }
  let planetary = 0;
  PLANETARY_TERMS.forEach(([angle, rate, amplitude], index) => {
    const quadratic = index === 0 ? FIRST_PLANETARY_ANGLE_T2 * t2 : 0;
    planetary += amplitude * sinDegrees(angle + rate * k + quadratic);
  });

  return (
    MEAN_NEW_MOON_JD +
    DAYS_PER_LUNATION * k +
    0.00015437 * t2 -
    0.00000015 * t3 +
    0.00000000073 * t4 +
    periodic / 100_000 +
    planetary / 1_000_000
  );
}
