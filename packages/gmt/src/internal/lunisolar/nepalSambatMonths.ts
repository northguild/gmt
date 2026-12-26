/*
 * The lunar months of Nepal Sambat, 2025-04-14 to 2028-10-18. The table starts with the whole month
 * that holds 2025-04-14, month 6 (Chaula) of year 1145 from 2025-03-30. `scripts/nepal-years.py`
 * computes it.
 *
 * The rule is GMT's. No official text that states it was found: the committee that publishes Nepal's
 * calendar (Nepal Panchanga Nirnayak Vikas Samiti, https://npns.gov.np/) names only the traditional solar-text method, and
 * the rule comes from a public description of that method.
 * - The Sun and Moon are the Surya Siddhanta's, in the 1,577,917,828 civil days of a mahayuga. Sun:
 *   4,320,000 revolutions, apogee fixed at 77 deg 17', epicycle 14 deg - 20' x |sin a|. Moon:
 *   57,753,336 revolutions, apogee 488,199 revolutions and at 90 deg at the epoch, epicycle
 *   32 deg - 20' x |sin a|. True longitude = mean - asin(epicycle / 360 deg x sin a), where a =
 *   mean longitude - apogee. Mean longitudes are 0 at mean midnight at Ujjain,
 *   JD 588465.5 - 75.7683 / 360.
 * - 488,199 is the apogee "with bija" (the traditional correction) in Epigraphia Indica vol. 1,
 *   Jacobi's date tables, note 40
 *   (https://jainqq.org/pagetext/Epigraphia_Indica_Vol_01/032555/487). The text's own value,
 *   488,203, misses 5 of the 730 published days; 488,199 misses none.
 * - A civil day (UTC+5:45) takes the lunar day floor((Moon - Sun) / 12 deg) + 1, 1 to 30, at
 *   sunrise in Kathmandu, 27.7172 N 85.3240 E: the Sun's upper limb at sea level with 34' of
 *   refraction (altitude -50'), from the JPL DE440 ephemeris, geocentric.
 * - A month starts on the first day whose sunrise falls after the new moon. The Sun's sign at that
 *   new moon names it: Mesha gives Vachhala, then Tachhala, Dilla, Gunla, Nyala, Kaula, Kachhala,
 *   Thinla, Pohela, Silla, Chilla, Chaula. Months are numbered from Kachhala, which starts the year.
 * - If the next new moon falls in the same sign, the month is the leap month, Anala.
 *
 * The table ends before the rule's first dropped month: Pohela is dropped in December 2028, with
 * leap months from 2028-10-19 and 2029-03-16, and no official source shows how Nepal names them.
 *
 * The last date with official data is 2027-04-13, from the committee's Newar month tables of 2082
 * and 2083 BS. Later dates are the rule's predictions.
 */
import { epochDayOf } from "../epochDay";
import { decodeTithiMonths, type TithiMonthTable } from "./tithiMonthTable";

/** Days from 1970-01-01 of 2025-03-30, the first day of the first stored month. */
const FIRST_EPOCH_DAY = epochDayOf(2025, 3, 30);
const FIRST_YEAR = 1145;
const FIRST_MONTH = 6;

/** 4 base-36 digits a month, in the encoding `tithiMonthTable.ts` describes. */
export const NEPAL_SAMBAT_MONTHS =
  "3stk00001srwhvmsdewzfbooauvfe2dq9ksx5qwm8yd754hr0mzj4fvo00001sw7hvmscs0w" +
  "fboobhyee1pma7tb6dxv9lfb5qvr8y9r4f9a6e8719z23rzf00001spbbi0zeop5auvf6e0g" +
  "a8hf6dva8bdo3tx65rcz19z23s2v0000";

/** 1 base-36 digit a year from 1145: the number of the year's leap month, or 0. */
export const NEPAL_SAMBAT_LEAP_MONTHS = "0800";

let table: TithiMonthTable | undefined;

/** The decoded table. Decoded on the first call. */
export function nepalSambatMonths(): TithiMonthTable {
  table ??= decodeTithiMonths(
    NEPAL_SAMBAT_MONTHS,
    NEPAL_SAMBAT_LEAP_MONTHS,
    FIRST_EPOCH_DAY,
    FIRST_YEAR,
    FIRST_MONTH,
  );
  return table;
}
