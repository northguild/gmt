import type { ComputedCalendar } from "./contract";
import { isoDateString } from "../epochDay";

/**
 * The ISO date of a date of `calendar` given by year, month code and day, or `""` when the year or
 * day is not an integer, the month code is not a string, the day does not exist in the month, or
 * the date is outside the calendar's range. It never clamps.
 *
 * @throws RangeError for a year the calendar does not read or a month code the year does not have
 * (an invalid code, `M13`, a leap month the year lacks); the public function catches it
 */
export function buildComputedDate(
  calendar: ComputedCalendar,
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(day) ||
    typeof monthCode !== "string"
  ) {
    return "";
  }
  const month = calendar.ordinalOfMonthCode(
    year as number,
    monthCode,
    "reject",
  );
  const d = day as number;
  if (d < 1 || d > calendar.daysInMonth(year as number, month)) {
    return "";
  }
  const epochDay = calendar.epochDayOf(year as number, month, d);
  if (epochDay < calendar.firstEpochDay || epochDay > calendar.lastEpochDay) {
    return "";
  }

  return isoDateString(epochDay);
}
