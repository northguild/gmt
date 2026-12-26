/*
 * The months of Bikram Sambat, Nepal's official calendar, for the years 2000 to 2179: 1943-04-14 to
 * 2123-04-15. `scripts/nepal-years.py` computes the table; no sine or ephemeris is in the library,
 * so every engine reads the same days.
 *
 * The rule is GMT's. No official text that states it was found: the committee that publishes Nepal's
 * calendar (Nepal Panchanga Nirnayak Vikas Samiti, https://npns.gov.np/) names only the traditional solar-text method, and
 * the rule comes from a public description of that method.
 * - The Sun is the Surya Siddhanta's: 4,320,000 revolutions in the 1,577,917,828 civil days of a
 *   mahayuga, apogee fixed at 77 deg 17', epicycle 14 deg - 20' x |sin a|, true longitude =
 *   mean - asin(epicycle / 360 deg x sin a), where a = mean longitude - apogee. Mean longitudes
 *   are 0 at mean midnight at Ujjain, JD 588465.5 - 75.7683 / 360.
 * - Sunrise and sunset are at Kathmandu, 27.7172 N 85.3240 E: the Sun's upper limb at sea level
 *   with 34' of refraction (altitude -50'), from the JPL DE440 ephemeris, geocentric.
 * - Civil days run midnight to midnight at UTC+5:30 to the end of 1985, UTC+5:45 since.
 * - Month i (0 is Vaishakh) of year y belongs to the moment the Sun's unwrapped true longitude
 *   reaches 360 (y + 3044) + 30 i degrees, and starts on the civil day that holds the moment.
 *   Shrawan (i = 3) starts the day before when the moment is before sunrise; Magh (i = 9) the day
 *   after when it is at or after sunset.
 *
 * Nepal's published calendar starts these months a day earlier or later than the rule, and GMT
 * follows it. Each judgment is https://nkp.gov.np/full_detail/<number>, the Supreme Court of
 * Nepal's reports, and closes with a date and weekday that fixes the month's first day:
 * - 2024 Shrawan starts 1967-07-16: judgments 4452, 6531
 * - 2035 Jestha starts 1978-05-14: judgments 6442, 5823, 6315
 * - 2035 Magh starts 1979-01-15: judgments 6500, 6503, 6492
 * - 2046 Falgun starts 1990-02-12: judgments 2096, 6458, 2210
 * - 2051 Shrawan starts 1994-07-16: judgments 1568, 6830, 8152
 * - 2066 Chaitra starts 2010-03-14: judgments 3423, 3513, 131
 * - 2073 Falgun starts 2017-02-12: judgments 8876, 9244, 9082
 *
 * 2062 Jestha starts 2005-05-15, as the rule gives: judgments 2432, 2168 and 2410 agree with it.
 * Most unofficial tables start it a day early; do not change it to match them.
 *
 * The last date with official data is 2027-04-13, the end of 2083. The month lengths of 2080 to 2083
 * come from the Government of Nepal's public holiday notices (Nepal Gazette), which list every
 * Saturday and so fix each length; the last month of 2083 comes from the committee's almanac. Later
 * dates are the rule's predictions, and a date announced otherwise needs a new GMT release.
 */
import { epochDayOf } from "../epochDay";

/** Days from 1970-01-01 of 1943-04-14, the first day of BS 2000. */
const FIRST_EPOCH_DAY = epochDayOf(1943, 4, 14);
const DIGITS_PER_YEAR = 6;
const MONTHS_PER_YEAR = 12;
const SHORTEST_MONTH = 29;

/**
 * 6 hexadecimal digits a year from BS 2000. Each digit holds two months:
 * (first length - 29) * 4 + (second length - 29).
 */
export const BIKRAM_SAMBAT_MONTHS =
  "7b9512aea445af9445bb95067b9512aea445af9445bb9506aba142aea445af9445bb9506" +
  "aba145aea445af9445bb9506aba145aea445bb9445bb9512aba445aea445bb9505bb9512" +
  "aba445aea445bb95067b9512aea445aed445bb95067b9512aea445af9445bb95067ba142" +
  "aea445af9445bb9506aba145aea445af9445bb9506aba145aea445bb9445bb9506aba445" +
  "aea445bb9505bb9512aba445aea445bb9505bb9512aea445aed445bb95067b9512aea445" +
  "af9445bb9506aba112aea445af9445bb9506aba142aea445af9445bb9506aba145aea445" +
  "bb9445bb9506aba445aea445bb9505bb9512aba445aea445bb9505bb9512aea445aea445" +
  "bb95067b9512aea445af9445bb95067b9512aea445af9445bb9506aba112aea445af9445" +
  "bb9506aba145aea445af9445bb9506aba145aea445bb9445bb9512aba445aea445bb9505" +
  "bb9512aea445aea445bb95067b9512aea445aed445bb95067b9512aea445af9445bb9506" +
  "aba112aea445af9445bb9506aba145aea445af9445bb9506aba145aea445bb9445bb9512" +
  "aba445aea445bb9505bb9512aba445aea445bb9505bb9512aea445aed445bb95067b9512" +
  "aea445af9445bb95067b9512aea445af9445bb9506aba145aea445af9445bb9506aba145" +
  "aea445bb9445bb9506aba145aea445bb9505bb9512aba445aea445bb9505bb9512aea445" +
  "aea445bb95067b9512aea445af9445bb95067b9512aea445af9445bb9506aba112aea445";

let table: Int32Array | undefined;

/**
 * Each month's first day in days from 1970-01-01, then the day after the last month: month `m`
 * (1 is Vaishakh) of year `y` is at index (y - 2000) * 12 + m - 1. Decoded on the first call.
 * `periodIndexOf` finds the month of a day.
 */
export function bikramSambatMonths(): Int32Array {
  if (table) return table;
  const perDigit = MONTHS_PER_YEAR / DIGITS_PER_YEAR;
  const count = BIKRAM_SAMBAT_MONTHS.length * perDigit;
  const starts = new Int32Array(count + 1);
  starts[0] = FIRST_EPOCH_DAY;
  for (let digit = 0; digit < BIKRAM_SAMBAT_MONTHS.length; digit++) {
    const value = Number.parseInt(BIKRAM_SAMBAT_MONTHS[digit], 16);
    const month = digit * perDigit;
    starts[month + 1] = starts[month] + SHORTEST_MONTH + (value >> 2);
    starts[month + 2] = starts[month + 1] + SHORTEST_MONTH + (value & 3);
  }
  table = starts;
  return table;
}
