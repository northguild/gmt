/** Julian Day of 1970-01-01T00:00 UT. */
export const EPOCH_JD = 2_440_587.5;
export const SECONDS_PER_DAY = 86_400;
/** Mean length of a Gregorian year, which turns a Julian Day into a decimal year. */
const DAYS_PER_YEAR = 365.2425;

/**
 * TT - UT in seconds for a decimal `year` from 2015 on.
 *
 * The long-term model of HM Nautical Almanac Office (Stephenson, Morrison & Hohenkerk 2016, with
 * the 2021 addendum) gives the length of day; this is its integral. The model leaves one constant
 * open: 150.7 makes the result 69.1 s in 2026, the measured value (IERS UT1-UTC). The
 * model follows the long-term trend, so it does not give the measured values of past decades.
 * Do not swap in the Espenak-Meeus polynomial: it gives 75.1 s for 2026, 6 s too high, and leaves the
 * start of 183 BE about 1 s of margin.
 */
export function deltaTSeconds(year: number): number {
  const t = (year - 1825) / 100;
  const oscillation =
    ((3.5 * 14) / (2 * Math.PI)) * Math.cos((2 * Math.PI * (t + 0.75)) / 14);

  // 36.525: a length of day in ms, summed over the 36,525 days of a century, in seconds.
  return 36.525 * (0.86 * t * t + oscillation) - 150.7;
}

/** TT - UT in seconds at a Julian Day. The minute between TT and UT does not change the result. */
export function deltaTSecondsAt(jd: number): number {
  return deltaTSeconds(1970 + (jd - EPOCH_JD) / DAYS_PER_YEAR);
}
