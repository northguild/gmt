import { BIKRAM_SAMBAT } from "../../../internal/computedCalendar/bikramSambat";
import { readSolarDate } from "../../../internal/computedCalendar/solarMonths";
import type { BikramSambatCalendarDate } from "../../../types/bikram-sambat-calendar-date";

/**
 * Read an ISO 8601 date as a date in the Bikram Sambat (Vikram Samvat) solar calendar of Nepal.
 *
 * - Accepts a plain ISO date (`YYYY-MM-DD`). A date-time, an annotation or an impossible date is
 *   rejected.
 * - Range: `1943-04-14` (2000-01-01 BS) to `2123-04-15` (2179-12-30 BS); a date outside it is
 *   `null`.
 * - Checked against: Nepal's public holiday notices and _National Panchanga_, 2080 to 2083 BS.
 * - Months are 1 Vaishakh, 2 Jestha, 3 Ashadh, 4 Shrawan, 5 Bhadra, 6 Ashwin, 7 Kartik,
 *   8 Mangsir, 9 Poush, 10 Magh, 11 Falgun and 12 Chaitra, of 29 to 32 days. A year has 365 or
 *   366 days; `inLeapYear` means 366, and Nepal names no leap year. There is no leap month and no
 *   skipped day, and the day changes at midnight.
 * - Nepal's Panchanga committee approves each year, and GMT found no official text stating a rule.
 *   GMT follows a rule rebuilt from the traditional Surya Siddhanta position of the Sun, and seven
 *   published month starts that differ from it by one day.
 * - What is confirmed: the months of 2080 to 2083 BS match official notices and almanacs. For 2010
 *   to 2079, dates printed in court judgments fit 601 of 840 months; the other 239 have no such
 *   date and rest on the rule and unofficial tables that agree. So do most months before 2010.
 * - Every date after 2027-04-13 is a prediction. Most unofficial tables give other month lengths
 *   for 2084 BS. A published year that differs arrives in a new GMT release.
 * - Near ties: from 2000 to 2083 BS, 33 month starts lie within 22 minutes of the moment that
 *   moves them by a day. Nepal published the other day for seven; no start further away differs.
 *   After 2083, 35 more do. The closest, within three minutes, are the starts of month 10 of 2093,
 *   month 3 of 2099, month 5 of 2114, and months 2 and 7 of 2147.
 * - The Vikram years of {@link convertDateToHinduLunisolarCalendar} are lunar and start on another
 *   day: on 2026-04-01 they are in 2083, and Bikram Sambat is in 2082.
 * - Costs O(1). Never throws.
 *
 * @param value ISO 8601 date
 * @returns the {@link BikramSambatCalendarDate}, or `null` on invalid input or a date outside the range
 *
 * @example convertDateToBikramSambatCalendar("2026-12-24") // { year: 2083, month: 9, monthCode: "M09", day: 9, dayOfYear: 255, daysInMonth: 30, daysInYear: 365, monthsInYear: 12, inLeapYear: false }
 * @example convertDateToBikramSambatCalendar("2026-02-30") // null (no such date)
 * @example convertDateToBikramSambatCalendar("1943-04-13") // null (before 2000 BS)
 */
export function convertDateToBikramSambatCalendar(
  value: string /* ISO 8601 date */,
): BikramSambatCalendarDate | null {
  try {
    return readSolarDate(BIKRAM_SAMBAT, value);
  } catch {
    return null;
  }
}
