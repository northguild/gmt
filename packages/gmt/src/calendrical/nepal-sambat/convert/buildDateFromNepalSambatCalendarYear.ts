import { wantsSecondDay } from "../../../internal/computedCalendar/lunarDay";
import { nepalSambatEpochDayOf } from "../../../internal/computedCalendar/nepalSambat";
import { isoDateString } from "../../../internal/epochDay";

/**
 * Build the ISO 8601 date of a Nepal Sambat (NS) year, month code, fortnight and lunar day.
 * {@link convertDateToNepalSambatCalendar} states the month codes, the rule, and what is
 * predicted: every date after 2027-04-13 is a prediction, and GMT found no official text that
 * states the rule.
 *
 * - `year` and `day` must be integers and `monthCode` a string; nothing is converted.
 * - `monthCode` is `"M01"` (Kachhala) to `"M12"` (Kaula), or `MnnL` for Anala, the leap month,
 *   which comes before `Mnn`. A month the year does not have returns `""`.
 * - `day` is the lunar day of the half, 1 to 15; `ga` 15 is the new-moon day, printed as 30. A
 *   lunar day the month skips returns `""`. Nothing is clamped.
 * - GMT rule: of the two days with one lunar day, the first is built unless `options.repeatedDay`
 *   is `"second"`.
 * - `"second"` for a lunar day on one day returns `""`, as does any value other than `"first"`,
 *   `"second"`, `null` or `undefined`.
 * - Range: `2025-04-14` to `2028-10-18`. A date outside it returns `""`.
 * - Never throws. Cost: O(1).
 *
 * @param year NS year
 * @param monthCode "M01" to "M12", or "MnnL" for Anala
 * @param fortnight "thva" (new moon to full moon) or "ga" (full moon to new moon)
 * @param day lunar day of the half, 1 to 15
 * @param options which of two days with the same lunar day is wanted
 * @returns ISO 8601 date, or "" on invalid input
 *
 * @example buildDateFromNepalSambatCalendarYear(1146, "M01", "thva", 1) // "2025-10-22"
 * @example buildDateFromNepalSambatCalendarYear(1146, "M08L", "thva", 1) // "2026-05-17"
 * @example buildDateFromNepalSambatCalendarYear(1146, "M03", "thva", 1, { repeatedDay: "second" }) // "2025-12-21"
 * @example buildDateFromNepalSambatCalendarYear(1146, "M06", "thva", 1) // "" (skipped)
 * @example buildDateFromNepalSambatCalendarYear(1147, "M08L", "thva", 1) // "" (no Anala)
 * @example buildDateFromNepalSambatCalendarYear(1145, "M06", "ga", 1) // "" (before the range)
 */
export function buildDateFromNepalSambatCalendarYear(
  year: number,
  monthCode: string,
  fortnight: "thva" | "ga",
  day: number,
  options?: {
    /**
     * Which day to build when the lunar day is current at two sunrises: `"first"` or `"second"`.
     *
     * @defaultValue `"first"`; `null` means the same.
     */
    repeatedDay?: "first" | "second" | null;
  },
): string {
  try {
    const second = wantsSecondDay(options);
    if (
      second === null ||
      !Number.isInteger(year) ||
      typeof monthCode !== "string" ||
      (fortnight !== "thva" && fortnight !== "ga") ||
      !Number.isInteger(day) ||
      day < 1 ||
      day > 15
    ) {
      return "";
    }

    return isoDateString(
      nepalSambatEpochDayOf(year, monthCode, fortnight, day, second),
    );
  } catch {
    return "";
  }
}
