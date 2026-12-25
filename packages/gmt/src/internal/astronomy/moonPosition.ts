import { nutationAt } from "./sunLongitude";

const RADIANS_PER_DEGREE = Math.PI / 180;
const J2000_JD = 2_451_545;
const DAYS_PER_CENTURY = 36_525;
/** The tables are in units of 0.000001 degree. */
const UNITS_PER_DEGREE = 1_000_000;
/** The distance terms are in units of 0.001 km. */
const UNITS_PER_KM = 1000;
/** The constant part of the Moon's distance, in km (Meeus ch. 47). */
const MEAN_DISTANCE = 385_000.56;

/**
 * The periodic terms of the Moon's longitude and distance (Meeus, Astronomical Algorithms, 2nd ed.,
 * ch. 47, table 47.A, as printed in `lunar-longitude` and `lunar-distance`, the open code of
 * Calendrical Calculations): the multiples of D, M, M' and F, the sine amplitude in longitude in
 * units of 0.000001 degree, then the cosine amplitude in distance in units of 0.001 km.
 *
 * Every term of both tables is kept. The full series is good to about 10 arcseconds in longitude
 * and 4 in latitude (Meeus ch. 47), and a calendar rule that compares the Moon with a limit can be
 * decided by 40 arcseconds, so a cut would spend that margin.
 */
export const LONGITUDE_AND_DISTANCE_TERMS: readonly (readonly [
  elongation: number,
  sunAnomaly: number,
  moonAnomaly: number,
  moonLatitude: number,
  longitude: number,
  distance: number,
])[] = [
  [0, 0, 1, 0, 6_288_774, -20_905_355],
  [2, 0, -1, 0, 1_274_027, -3_699_111],
  [2, 0, 0, 0, 658_314, -2_955_968],
  [0, 0, 2, 0, 213_618, -569_925],
  [0, 1, 0, 0, -185_116, 48_888],
  [0, 0, 0, 2, -114_332, -3149],
  [2, 0, -2, 0, 58_793, 246_158],
  [2, -1, -1, 0, 57_066, -152_138],
  [2, 0, 1, 0, 53_322, -170_733],
  [2, -1, 0, 0, 45_758, -204_586],
  [0, 1, -1, 0, -40_923, -129_620],
  [1, 0, 0, 0, -34_720, 108_743],
  [0, 1, 1, 0, -30_383, 104_755],
  [2, 0, 0, -2, 15_327, 10_321],
  [0, 0, 1, 2, -12_528, 0],
  [0, 0, 1, -2, 10_980, 79_661],
  [4, 0, -1, 0, 10_675, -34_782],
  [0, 0, 3, 0, 10_034, -23_210],
  [4, 0, -2, 0, 8548, -21_636],
  [2, 1, -1, 0, -7888, 24_208],
  [2, 1, 0, 0, -6766, 30_824],
  [1, 0, -1, 0, -5163, -8379],
  [1, 1, 0, 0, 4987, -16_675],
  [2, -1, 1, 0, 4036, -12_831],
  [2, 0, 2, 0, 3994, -10_445],
  [4, 0, 0, 0, 3861, -11_650],
  [2, 0, -3, 0, 3665, 14_403],
  [0, 1, -2, 0, -2689, -7003],
  [2, 0, -1, 2, -2602, 0],
  [2, -1, -2, 0, 2390, 10_056],
  [1, 0, 1, 0, -2348, 6322],
  [2, -2, 0, 0, 2236, -9884],
  [0, 1, 2, 0, -2120, 5751],
  [0, 2, 0, 0, -2069, 0],
  [2, -2, -1, 0, 2048, -4950],
  [2, 0, 1, -2, -1773, 4130],
  [2, 0, 0, 2, -1595, 0],
  [4, -1, -1, 0, 1215, -3958],
  [0, 0, 2, 2, -1110, 0],
  [3, 0, -1, 0, -892, 3258],
  [2, 1, 1, 0, -810, 2616],
  [4, -1, -2, 0, 759, -1897],
  [0, 2, -1, 0, -713, -2117],
  [2, 2, -1, 0, -700, 2354],
  [2, 1, -2, 0, 691, 0],
  [2, -1, 0, -2, 596, 0],
  [4, 0, 1, 0, 549, -1423],
  [0, 0, 4, 0, 537, -1117],
  [4, -1, 0, 0, 520, -1571],
  [1, 0, -2, 0, -487, -1739],
  [2, 1, 0, -2, -399, 0],
  [0, 0, 2, -2, -381, -4421],
  [1, 1, 1, 0, 351, 0],
  [3, 0, -2, 0, -340, 0],
  [4, 0, -3, 0, 330, 0],
  [2, -1, 2, 0, 327, 0],
  [0, 2, 1, 0, -323, 1165],
  [1, 1, -1, 0, 299, 0],
  [2, 0, 3, 0, 294, 0],
  [2, 0, -1, -2, 0, 8752],
];

/**
 * The periodic terms of the Moon's latitude (same source, table 47.B, as printed in
 * `lunar-latitude`): the multiples of D, M, M' and F, then the sine amplitude in units of 0.000001
 * degree.
 */
export const LATITUDE_TERMS: readonly (readonly [
  elongation: number,
  sunAnomaly: number,
  moonAnomaly: number,
  moonLatitude: number,
  latitude: number,
])[] = [
  [0, 0, 0, 1, 5_128_122],
  [0, 0, 1, 1, 280_602],
  [0, 0, 1, -1, 277_693],
  [2, 0, 0, -1, 173_237],
  [2, 0, -1, 1, 55_413],
  [2, 0, -1, -1, 46_271],
  [2, 0, 0, 1, 32_573],
  [0, 0, 2, 1, 17_198],
  [2, 0, 1, -1, 9266],
  [0, 0, 2, -1, 8822],
  [2, -1, 0, -1, 8216],
  [2, 0, -2, -1, 4324],
  [2, 0, 1, 1, 4200],
  [2, 1, 0, -1, -3359],
  [2, -1, -1, 1, 2463],
  [2, -1, 0, 1, 2211],
  [2, -1, -1, -1, 2065],
  [0, 1, -1, -1, -1870],
  [4, 0, -1, -1, 1828],
  [0, 1, 0, 1, -1794],
  [0, 0, 0, 3, -1749],
  [0, 1, -1, 1, -1565],
  [1, 0, 0, 1, -1491],
  [0, 1, 1, 1, -1475],
  [0, 1, 1, -1, -1410],
  [0, 1, 0, -1, -1344],
  [1, 0, 0, -1, -1335],
  [0, 0, 3, 1, 1107],
  [4, 0, 0, -1, 1021],
  [4, 0, -1, 1, 833],
  [0, 0, 1, -3, 777],
  [4, 0, -2, 1, 671],
  [2, 0, 0, -3, 607],
  [2, 0, 2, -1, 596],
  [2, -1, 1, -1, 491],
  [2, 0, -2, 1, -451],
  [0, 0, 3, -1, 439],
  [2, 0, 2, 1, 422],
  [2, 0, -3, -1, 421],
  [2, 1, -1, 1, -366],
  [2, 1, 0, 1, -351],
  [4, 0, 0, 1, 331],
  [2, -1, 1, 1, 315],
  [2, -2, 0, -1, 302],
  [0, 0, 1, 3, -283],
  [2, 1, 1, -1, -229],
  [1, 1, 0, -1, 223],
  [1, 1, 0, 1, 223],
  [0, 1, -2, -1, -220],
  [2, 1, -1, -1, -220],
  [1, 0, 1, 1, -185],
  [2, -1, -2, -1, 181],
  [0, 1, 2, 1, -177],
  [4, 0, -2, -1, 176],
  [4, -1, -1, -1, 166],
  [1, 0, 1, -1, -164],
  [4, 0, 1, -1, 132],
  [1, 0, -1, -1, -119],
  [4, -1, 0, -1, 115],
  [2, -2, 0, 1, 107],
];

/** Where the Moon's centre is, seen from the Earth's centre. */
export interface MoonPosition {
  /** Apparent ecliptic longitude on the equinox of date, in degrees, 0 to below 360. */
  longitude: number;
  /** Ecliptic latitude in degrees, north positive. */
  latitude: number;
  /** Geometric distance between the two centres, in km. */
  distance: number;
}

/** Sine of an angle in degrees. */
function sinDegrees(degrees: number): number {
  return Math.sin(degrees * RADIANS_PER_DEGREE);
}

/**
 * Where the Moon appears from the Earth's centre at a Julian Day in TT (Meeus, Astronomical
 * Algorithms, 2nd ed., ch. 47), with the nutation in longitude added. The series already holds the
 * effect of light time on the longitude.
 *
 * The tests hold it to 0.004 degree in longitude, 0.002 in latitude and 15 km in distance of JPL
 * DE440 at six moments from 2015 to 2149. A comparison with JPL DE441 on every tenth day from 2016
 * to 2204, made in December 2026, gave at most 0.004 degree, 0.0015 degree and 12 km.
 *
 * Cost: fixed, 120 series terms and 13 nutation terms.
 *
 * @param jdTT Julian Day in Terrestrial Time
 */
export function moonPositionAt(jdTT: number): MoonPosition {
  const t = (jdTT - J2000_JD) / DAYS_PER_CENTURY;
  const t2 = t * t;
  const t3 = t2 * t;
  const t4 = t3 * t;
  const meanLongitude =
    218.3164477 +
    481267.88123421 * t -
    0.0015786 * t2 +
    t3 / 538_841 -
    t4 / 65_194_000;
  const elongation =
    297.8501921 +
    445267.1114034 * t -
    0.0018819 * t2 +
    t3 / 545_868 -
    t4 / 113_065_000;
  const sunAnomaly =
    357.5291092 + 35999.0502909 * t - 0.0001536 * t2 + t3 / 24_490_000;
  const moonAnomaly =
    134.9633964 +
    477198.8675055 * t +
    0.0087414 * t2 +
    t3 / 69_699 -
    t4 / 14_712_000;
  const moonLatitude =
    93.272095 +
    483202.0175233 * t -
    0.0036539 * t2 -
    t3 / 3_526_000 +
    t4 / 863_310_000;
  // The Earth's orbit grows rounder, which weakens each term by E for every multiple of M.
  const eccentricity = 1 - 0.002516 * t - 0.0000074 * t2;

  // The additive terms: A1 comes from Venus, A2 from Jupiter, and those in L' from the flattening
  // of the Earth.
  const a1 = 119.75 + 131.849 * t;
  const a2 = 53.09 + 479264.29 * t;
  const a3 = 313.45 + 481266.484 * t;
  let longitude =
    3958 * sinDegrees(a1) +
    1962 * sinDegrees(meanLongitude - moonLatitude) +
    318 * sinDegrees(a2);
  let latitude =
    -2235 * sinDegrees(meanLongitude) +
    382 * sinDegrees(a3) +
    175 * sinDegrees(a1 - moonLatitude) +
    175 * sinDegrees(a1 + moonLatitude) +
    127 * sinDegrees(meanLongitude - moonAnomaly) -
    115 * sinDegrees(meanLongitude + moonAnomaly);
  let distance = 0;

  for (const [d, m, m1, f, sine, cosine] of LONGITUDE_AND_DISTANCE_TERMS) {
    const argument =
      (d * elongation + m * sunAnomaly + m1 * moonAnomaly + f * moonLatitude) *
      RADIANS_PER_DEGREE;
    const weight = eccentricity ** Math.abs(m);
    longitude += sine * weight * Math.sin(argument);
    distance += cosine * weight * Math.cos(argument);
  }
  for (const [d, m, m1, f, sine] of LATITUDE_TERMS) {
    latitude +=
      sine *
      eccentricity ** Math.abs(m) *
      sinDegrees(
        d * elongation + m * sunAnomaly + m1 * moonAnomaly + f * moonLatitude,
      );
  }

  const apparent =
    meanLongitude + longitude / UNITS_PER_DEGREE + nutationAt(t).inLongitude;

  return {
    longitude: apparent - 360 * Math.floor(apparent / 360),
    latitude: latitude / UNITS_PER_DEGREE,
    distance: MEAN_DISTANCE + distance / UNITS_PER_KM,
  };
}
