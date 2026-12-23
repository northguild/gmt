import {
  clampDay,
  computedDateAdd,
  computedDateUntil,
  type ComputedCalendar,
  monthCodeKey,
} from "../computedCalendar";
import { MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../epochDay";
import type {
  CalendarDateUnit,
  DateDurationFields,
} from "../temporalCompat/calendarDateArithmetic";
import { assertMonthsInRange } from "../temporalCompat/monthRange";
import {
  epochDayOfIso,
  fieldsInYears,
  type IsoDate,
  isoOfEpochDay,
  ordinalOfMonthCode,
} from "./fields";
import {
  chineseYear,
  computeDaysInMonth,
  countDaysBeforeMonth,
  dangiYear,
  type Lunisolar,
  type LunisolarYearSource,
  monthsInYearOf,
} from "./yearData";

/**
 * The contract of `computedCalendar/contract.ts` for the calendar whose years `yearOf` gives:
 * year, month and day come from the year data. Built once per calendar.
 */
export function lunisolarCalendar(
  yearOf: LunisolarYearSource,
): ComputedCalendar {
  const daysInMonth = (year: number, month: number): number =>
    computeDaysInMonth(yearOf(year).monthLengths, month);

  return {
    firstEpochDay: MIN_EPOCH_DAY,
    lastEpochDay: MAX_EPOCH_DAY,
    fieldsAt: (epochDay) =>
      fieldsInYears(epochDay, isoOfEpochDay(epochDay).year, yearOf),
    ordinalOfMonthCode: (year, monthCode, overflow) =>
      ordinalOfMonthCode(yearOf(year), monthCode, overflow),
    monthCodeKey,
    daysInMonth,
    regulateDay: clampDay(daysInMonth),
    epochDayOf: (year, month, day) => {
      const data = yearOf(year);
      return (
        data.newYearEpochDays +
        countDaysBeforeMonth(data.monthLengths, month) +
        day -
        1
      );
    },
    // One year-data read per year carried.
    balanceMonth: (year, month) => {
      let resolvedYear = year;
      let resolvedMonth = month;
      while (resolvedMonth <= 0) {
        resolvedYear--;
        resolvedMonth += monthsInYearOf(yearOf(resolvedYear));
      }
      let monthsInYear = monthsInYearOf(yearOf(resolvedYear));
      while (resolvedMonth > monthsInYear) {
        resolvedMonth -= monthsInYear;
        resolvedYear++;
        monthsInYear = monthsInYearOf(yearOf(resolvedYear));
      }
      return { year: resolvedYear, month: resolvedMonth };
    },
    monthsBetween: (year0, month0, year1, month1) =>
      lunisolarMonthsBetween(yearOf, year0, month0, year1, month1),
  };
}

/** Months from `(year0, month0)` to `(year1, month1)`, negative when the second is earlier. */
function lunisolarMonthsBetween(
  yearOf: LunisolarYearSource,
  year0: number,
  month0: number,
  year1: number,
  month1: number,
): number {
  if (year1 < year0 || (year1 === year0 && month1 < month0)) {
    return -lunisolarMonthsBetween(yearOf, year1, month1, year0, month0);
  }
  if (year1 === year0) {
    return month1 - month0;
  }
  // No closed form: each year's month count comes from its own table or mean-motion data.
  let total = monthsInYearOf(yearOf(year0)) - month0 + month1;
  for (let year = year0 + 1; year < year1; year++) {
    total += monthsInYearOf(yearOf(year));
  }
  return total;
}

const CALENDARS: Record<Lunisolar, ComputedCalendar> = {
  chinese: /* @__PURE__ */ lunisolarCalendar(chineseYear),
  dangi: /* @__PURE__ */ lunisolarCalendar(dangiYear),
};

function assertWholeNumbers(duration: DateDurationFields): void {
  for (const value of [
    duration.years,
    duration.months,
    duration.weeks,
    duration.days,
  ]) {
    if (!Number.isInteger(value)) {
      throw new RangeError("duration fields must be whole numbers");
    }
  }
}

/**
 * `iso` plus a date duration in `calendar` (Intl era/monthCode §4.1.18 `NonISODateAdd`, in
 * `computedCalendar/arithmetic.ts`).
 *
 * Cost: O(|years| + |months| / 12) year-data reads.
 *
 * @throws RangeError for a result outside Temporal's range, or a refused overflow
 */
export function lunisolarDateAdd(
  iso: IsoDate,
  calendar: Lunisolar,
  duration: DateDurationFields,
  overflow: "constrain" | "reject",
): IsoDate {
  assertWholeNumbers(duration);
  assertMonthsInRange(duration.months);
  return isoOfEpochDay(
    computedDateAdd(
      CALENDARS[calendar],
      epochDayOfIso(iso),
      duration,
      overflow,
    ),
  );
}

/**
 * The difference from `one` to `two` in `calendar` (Intl era/monthCode §4.1.19 `NonISODateUntil`,
 * in `computedCalendar/arithmetic.ts`).
 *
 * Cost: O(years between) year-data reads for `month`, O(1) for `year`, `week` and `day`.
 *
 * @throws RangeError for a date outside Temporal's range
 */
export function lunisolarDateUntil(
  one: IsoDate,
  two: IsoDate,
  calendar: Lunisolar,
  largestUnit: CalendarDateUnit,
): DateDurationFields {
  return computedDateUntil(
    CALENDARS[calendar],
    epochDayOfIso(one),
    epochDayOfIso(two),
    largestUnit,
  );
}
