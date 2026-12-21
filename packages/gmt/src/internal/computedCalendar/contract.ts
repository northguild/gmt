/**
 * One calendar, already resolved (a variant, if any, is bound in before this is built). The shared
 * add and until algorithms in `arithmetic.ts` work in these terms only, so each calendar states
 * its own year, month and day rules once and gets Intl era/monthCode `NonISODateAdd` and
 * `NonISODateUntil` for free. Every member is required: a calendar that cannot answer one is not a
 * `ComputedCalendar`.
 */
export interface ComputedCalendar {
  /**
   * First epoch day this calendar can read. `computedDateAdd` throws RangeError for a result before
   * it, and `computedDateUntil` for either date before it.
   */
  readonly firstEpochDay: number;
  /** Last epoch day this calendar can read, checked the same way. */
  readonly lastEpochDay: number;
  /** The year, ordinal month, month code and day of the date `epochDay` names. */
  fieldsAt(epochDay: number): {
    year: number;
    month: number;
    monthCode: string;
    day: number;
  };
  /** Intl era/monthCode ConstrainMonthCode + MonthCodeToOrdinal; throws RangeError on "reject". */
  ordinalOfMonthCode(
    year: number,
    monthCode: string,
    overflow: "constrain" | "reject",
  ): number;
  /** Sort key of a month code: a leap month sorts after the common month of its number. */
  monthCodeKey(monthCode: string): number;
  daysInMonth(year: number, month: number): number;
  /** The epoch day of (year, ordinal month, day); the day is already in range. */
  epochDayOf(year: number, month: number, day: number): number;
  /** §4.1.16 BalanceNonISODate for the month only: (year, month) with month out of range carried. */
  balanceMonth(year: number, month: number): { year: number; month: number };
  /** Ordinal months from (year0, month0) to (year1, month1); negative when the second is earlier. */
  monthsBetween(
    year0: number,
    month0: number,
    year1: number,
    month1: number,
  ): number;
}
