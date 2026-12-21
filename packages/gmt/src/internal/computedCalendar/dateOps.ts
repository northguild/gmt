import { epochDayOfDate, isoDateString } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { isOptionsArgument } from "../isObject";
import { readDurationUnits } from "../readDurationUnits";
import { resolveDurationUnit } from "../resolveDurationUnit";
import { resolveOverflow } from "../resolveOverflow";
import { Temporal } from "../temporal";
import type { CalendarDateUnit } from "../temporalCompat/calendarDateArithmetic";
import { isDateDurationUnitName } from "../unitNames";
import { computedDateAdd, computedDateUntil } from "./arithmetic";
import type { ComputedCalendar } from "./contract";

const UNIT_OF_NAME: Record<string, CalendarDateUnit> = {
  years: "year",
  months: "month",
  weeks: "week",
  days: "day",
};

/**
 * `value` plus (`sign` 1) or minus (`sign` -1) `units`, counted in `calendar`; the date in and out
 * is an ISO 8601 `plainDate` string. Every rule of the calendar add and subtract functions lives
 * here, so each calendar's public function is one call.
 *
 * - `units` takes plural date keys only; the amounts go through `Temporal.Duration.from` once, so
 *   whole numbers, one sign and Temporal's duration limits decide as they do in `addDate`.
 * - `options` must be an object or omitted; `overflow` must be `"constrain"` or `"reject"`.
 * - Subtract adds the negated duration, as Temporal's `subtract` does.
 *
 * Cost: O(1) contract calls. Never throws.
 *
 * @param calendar the calendar the amounts are counted in
 * @param value ISO 8601 date string
 * @param units the date amounts to add
 * @param options `{ overflow }`
 * @param sign 1 to add, -1 to subtract
 * @returns the ISO date, or `""` on invalid input or a result outside the calendar's range
 *
 * @example addComputedDate(JULIAN_CALENDAR, "2024-03-13", { years: 1 }, undefined, 1) // "2025-03-13"
 * @example addComputedDate(JULIAN_CALENDAR, "2024-03-13", { years: 1 }, { overflow: "reject" }, 1) // ""
 */
export function addComputedDate(
  calendar: ComputedCalendar,
  value: unknown,
  units: unknown,
  options: unknown,
  sign: 1 | -1,
): string {
  try {
    if (!isOptionsArgument(options)) {
      return "";
    }
    const date = plainDateOf(value);
    const amounts = readDurationUnits(units, isDateDurationUnitName);
    if (date === null || amounts === null) {
      return "";
    }
    const overflow = resolveOverflow(
      (options as { overflow?: "constrain" | "reject" } | undefined)?.overflow,
    );
    if (overflow !== "constrain" && overflow !== "reject") {
      return "";
    }
    const parsed = Temporal.Duration.from(amounts);
    const duration = sign === -1 ? parsed.negated() : parsed;
    return isoDateString(
      computedDateAdd(
        calendar,
        epochDayOfDate(date),
        {
          years: duration.years,
          months: duration.months,
          weeks: duration.weeks,
          days: duration.days,
        },
        overflow,
      ),
    );
  } catch {
    return "";
  }
}

/**
 * The ISO 8601 duration string from `date1` to `date2` in `calendar`, exact in the largest unit
 * `unit` names (singular or plural). `"PT0S"` for equal dates, a leading `-` when `date2` is
 * earlier.
 *
 * Cost: O(1) contract calls. Never throws.
 *
 * @param calendar the calendar the difference is counted in
 * @param date1 ISO 8601 start date
 * @param date2 ISO 8601 end date
 * @param unit `"years"`, `"months"`, `"weeks"` or `"days"`, or the singular
 * @returns the duration string, or `""` on invalid input or a date outside the calendar's range
 *
 * @example diffComputedDate(JULIAN_CALENDAR, "2024-03-13", "2025-03-13", "years") // "P11M30D"
 */
export function diffComputedDate(
  calendar: ComputedCalendar,
  date1: unknown,
  date2: unknown,
  unit: unknown,
): string {
  try {
    const resolved = resolveDurationUnit(unit);
    const first = plainDateOf(date1);
    const second = plainDateOf(date2);
    if (
      first === null ||
      second === null ||
      !isDateDurationUnitName(resolved)
    ) {
      return "";
    }
    const fields = computedDateUntil(
      calendar,
      epochDayOfDate(first),
      epochDayOfDate(second),
      UNIT_OF_NAME[resolved],
    );
    return Temporal.Duration.from(fields).toString();
  } catch {
    return "";
  }
}
