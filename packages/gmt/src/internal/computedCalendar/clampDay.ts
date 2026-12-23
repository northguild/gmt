import type { ComputedCalendar } from "./contract";

/**
 * `regulateDay` for a calendar whose months number their days 1 to `daysInMonth` without a gap: a
 * later day clamps to the month's last, or throws RangeError on "reject".
 */
export function clampDay(
  daysInMonth: ComputedCalendar["daysInMonth"],
): ComputedCalendar["regulateDay"] {
  return (year, month, day, overflow) => {
    const last = daysInMonth(year, month);
    if (day > last && overflow === "reject") {
      throw new RangeError("day out of range");
    }

    return Math.min(day, last);
  };
}
