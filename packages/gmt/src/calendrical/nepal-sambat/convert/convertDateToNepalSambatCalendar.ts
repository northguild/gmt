import { nepalSambatFieldsAt } from "../../../internal/computedCalendar/nepalSambat";
import { epochDayOfDate } from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import type { NepalSambatCalendarDate } from "../../../types/nepal-sambat-calendar-date";

/**
 * Read an ISO 8601 date as a date in Nepal Sambat (NS), a lunisolar calendar of Nepal kept by the Newar
 * people: lunar months whose days are lunar days, in a `thva` half (new moon to full moon) and a
 * `ga` half (full moon to new moon).
 *
 * Temporal has no calendar id for this calendar, so the fields come back as data. Its days differ
 * from those of the Hindu lunisolar calendars: see
 * {@link convertDateToHinduLunisolarCalendar}.
 *
 * - `M01` Kachhala, which starts the year, `M02` Thinla, `M03` Pohela, `M04` Silla, `M05` Chilla,
 *   `M06` Chaula, `M07` Vachhala, `M08` Tachhala, `M09` Dilla, `M10` Gunla, `M11` Nyala and `M12`
 *   Kaula. The leap month, Anala, takes the number of the month before it and comes after it: in
 *   2026 it is `M07L`, after Vachhala. Nepal prints only the name Anala. These codes are GMT's.
 * - `day` is the lunar day of the half, 1 to 15. `ga` 15 is the new-moon day, printed as 30.
 * - A civil day takes the lunar day current at sunrise in Kathmandu, from the Surya Siddhanta's
 *   Moon. A lunar day can be missing, and one current at two sunrises gives two days,
 *   `repeatedDay` `"first"` and `"second"`.
 * - GMT found no official text that states a rule. GMT's rule matches the day number and month of
 *   all 730 days Nepal's Panchanga committee published, 2025-04-14 to 2027-04-13. Every later
 *   date is a prediction.
 * - Nepal's printed sunrise is one to three minutes later than the one GMT uses. On three later
 *   days, 2027-04-19, 2028-02-02 and 2028-09-05, that could make the printed lunar day one higher.
 * - Range: `2025-04-14` to `2028-10-18`. From October 2028 the rule gives two leap months and a
 *   dropped month within a year, and no official source shows how Nepal names them. The range
 *   grows only with a new GMT release, once Nepal has published those months.
 * - Checked against: the 730 days published by Nepal's calendar committee, 2025-04-14 to
 *   2027-04-13. The committee's month table prints 2026-05-01 as `ga` 15 and its almanac as `thva`;
 *   GMT returns `thva`, as for every other full-moon day.
 * - In NS 1148, from 2027-10-30, `daysInYear`, `monthsInYear` and `inLeapYear` are `null`: the
 *   leap month from 2028-10-19 may close that year or open the next, and no official source shows
 *   which. `dayOfYear` counts from the year's first day, so it is a number.
 * - Never throws. Cost: O(1).
 *
 * @param value ISO 8601 calendar date
 * @returns the {@link NepalSambatCalendarDate}, or `null` on invalid input or a date outside the range
 *
 * @example convertDateToNepalSambatCalendar("2025-10-22") // { year: 1146, month: 1, monthCode: "M01", fortnight: "thva", day: 1, repeatedDay: null, dayOfYear: 1, daysInMonth: 30, daysInYear: 384, monthsInYear: 13, inLeapYear: true }
 * @example convertDateToNepalSambatCalendar("2025-12-21")?.repeatedDay // "second"
 * @example convertDateToNepalSambatCalendar("2027-10-30")?.daysInYear // null (the year's end is not known)
 * @example convertDateToNepalSambatCalendar("2025-04-13") // null (before the range)
 * @example convertDateToNepalSambatCalendar("2026-02-30") // null (not a date)
 */
export function convertDateToNepalSambatCalendar(
  value: string /* ISO 8601 date */,
): NepalSambatCalendarDate | null {
  try {
    const date = plainDateOf(value);

    return date === null ? null : nepalSambatFieldsAt(epochDayOfDate(date));
  } catch {
    return null;
  }
}
