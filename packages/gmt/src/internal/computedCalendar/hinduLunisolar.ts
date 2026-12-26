/*
 * The Hindu lunisolar calendar: the tithi months of `tithiMonths.ts` over the table of
 * `hinduLunisolarMonths.ts`, and the three ways of labelling its days.
 *
 * Every reckoning puts the same civil days in the same order, so there is one grid, on new-moon
 * (amanta) months in Shaka years, and arithmetic uses it alone. A reckoning changes only the
 * labels: its era year, and, for full-moon months, the name of each dark half. The rules are those
 * of the Report of the Calendar Reform Committee (Government of India, 1955), Part C: pages 246 to
 * 249 for the months and Table 19 for the eras.
 */
import type {
  HinduLunisolarCalendarDate,
  HinduLunisolarReckoning,
} from "../../types/hindu-lunisolar-calendar-date";
import { epochDayOf } from "../epochDay";
import { hinduLunisolarMonths } from "../lunisolar/hinduLunisolarMonths";
import { readMonthCode } from "./monthCode";
import {
  joinTithi,
  splitTithi,
  type TithiDay,
  type TithiMonthsCalendar,
  tithiMonthsCalendar,
} from "./tithiMonths";

/** The grid of every reckoning: Shaka years on new-moon months. Every member is O(1). */
export const HINDU_LUNISOLAR_CALENDAR: TithiMonthsCalendar =
  /* @__PURE__ */ tithiMonthsCalendar({
    // 1983-04-14 and 2123-03-27: the days between two years with an expunged month.
    firstEpochDay: /* @__PURE__ */ epochDayOf(1983, 4, 14),
    lastEpochDay: /* @__PURE__ */ epochDayOf(2123, 3, 27),
    months: hinduLunisolarMonths,
  });

/** Vikram years counted from Chaitra are Shaka years plus 135. */
const VIKRAM_OFFSET = 135;
/** Kartika, the first month of a Kartikadi year. */
const KARTIKA = 8;
/**
 * The last Shaka year of the table, which holds it only to the end of month 7: its month 8 is where
 * the next Kartikadi year would start.
 */
const LAST_SHAKA_YEAR = 2045;
/**
 * Kartikadi 2039 holds the first day of the range but began before the table: on 1982-11-16, 149
 * days before the table's first day, with 354 days and 12 months. It held both an adhika and an
 * expunged month, so 12 months and `inLeapYear` false are right.
 */
const FIRST_KARTIKADI_YEAR = 2039;
const DAYS_BEFORE_TABLE = 149;
const FIRST_KARTIKADI_DAYS = 354;
const FIRST_KARTIKADI_MONTHS = 12;

const monthCodeOf = (number: number): string =>
  `M${String(number).padStart(2, "0")}`;

/** The table index of the first month of the Kartikadi year `year`, from 2040. */
function kartikadiStart(year: number): number {
  const shakaYear = year - VIKRAM_OFFSET;
  const { years, yearStarts, monthNumbers } = hinduLunisolarMonths();
  if (shakaYear === LAST_SHAKA_YEAR) {
    return monthNumbers.length;
  }
  const start = yearStarts[shakaYear - (years[0] as number)] as number;

  // No adhika Kartika falls in the table, so month 8 is the common one.
  return (
    start +
    HINDU_LUNISOLAR_CALENDAR.ordinalOfMonthCode(
      shakaYear,
      monthCodeOf(KARTIKA),
      "reject",
    ) -
    1
  );
}

type YearFields = Pick<
  HinduLunisolarCalendarDate,
  "dayOfYear" | "daysInYear" | "monthsInYear" | "inLeapYear"
>;

/** The year fields of `epochDay` in the year that holds table months `start` up to `end`. */
function yearFields(epochDay: number, start: number, end: number): YearFields {
  const { monthStarts } = hinduLunisolarMonths();
  const first = monthStarts[start] as number;

  return {
    dayOfYear: epochDay - first + 1,
    daysInYear: (monthStarts[end] as number) - first,
    monthsInYear: end - start,
    inLeapYear: end - start === 13,
  };
}

/** The year and year fields of a day in the reckoning's own year. */
function reckoningYear(
  epochDay: number,
  day: TithiDay,
  reckoning: HinduLunisolarReckoning,
): YearFields & { year: number } {
  if (reckoning === "vikram-kartikadi") {
    const year =
      day.year + VIKRAM_OFFSET - (day.monthNumber >= KARTIKA ? 0 : 1);
    if (year === FIRST_KARTIKADI_YEAR) {
      const { monthStarts } = hinduLunisolarMonths();

      return {
        year,
        dayOfYear:
          epochDay - (monthStarts[0] as number) + DAYS_BEFORE_TABLE + 1,
        daysInYear: FIRST_KARTIKADI_DAYS,
        monthsInYear: FIRST_KARTIKADI_MONTHS,
        inLeapYear: false,
      };
    }

    return {
      year,
      ...yearFields(epochDay, kartikadiStart(year), kartikadiStart(year + 1)),
    };
  }
  const { years, yearStarts } = hinduLunisolarMonths();
  const place = day.year - (years[0] as number);

  return {
    year: reckoning === "shaka-amanta" ? day.year : day.year + VIKRAM_OFFSET,
    ...yearFields(
      epochDay,
      yearStarts[place] as number,
      yearStarts[place + 1] as number,
    ),
  };
}

/**
 * The month code `reckoning` prints. With full-moon months the dark half of a common month comes
 * first in the month and takes the next month's name; an adhika month keeps its name.
 */
function labelMonthCode(
  day: TithiDay,
  reckoning: HinduLunisolarReckoning,
): string {
  return reckoning === "vikram-purnimanta" &&
    !day.isLeap &&
    splitTithi(day.tithi).dark
    ? monthCodeOf((day.monthNumber % 12) + 1)
    : day.monthCode;
}

/**
 * Every field of the date `epochDay` names, as `reckoning` labels it.
 *
 * @throws RangeError outside 1983-04-14 to 2123-03-27
 */
export function hinduLunisolarFieldsAt(
  epochDay: number,
  reckoning: HinduLunisolarReckoning,
): HinduLunisolarCalendarDate {
  const day = HINDU_LUNISOLAR_CALENDAR.dayAt(epochDay);
  const { year, ...rest } = reckoningYear(epochDay, day, reckoning);
  const { dark, day: dayOfFortnight } = splitTithi(day.tithi);

  return {
    year,
    monthCode: labelMonthCode(day, reckoning),
    fortnight: dark ? "krishna" : "shukla",
    day: dayOfFortnight,
    repeatedDay: day.repeatedDay,
    ...rest,
  };
}

/** Whether `value` names one of the three reckonings. */
export function isHinduLunisolarReckoning(
  value: unknown,
): value is HinduLunisolarReckoning {
  return (
    value === "shaka-amanta" ||
    value === "vikram-purnimanta" ||
    value === "vikram-kartikadi"
  );
}

/**
 * The grid's Shaka year and month code for a label.
 *
 * @throws RangeError for a month code no reckoning has
 */
function gridMonth(
  year: number,
  monthCode: string,
  krishna: boolean,
  reckoning: HinduLunisolarReckoning,
): { year: number; monthCode: string } {
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.number > 12) {
    throw new RangeError("invalid month code");
  }
  if (reckoning === "shaka-amanta") {
    return { year, monthCode };
  }
  if (reckoning === "vikram-kartikadi") {
    return {
      year: year - VIKRAM_OFFSET + (parts.number >= KARTIKA ? 0 : 1),
      monthCode,
    };
  }

  return {
    year: year - VIKRAM_OFFSET,
    // The dark half of a common month is the month before's in the grid; Chaitra's is the dark
    // half of Phalguna, at the end of the same year.
    monthCode:
      krishna && !parts.isLeap
        ? monthCodeOf(((parts.number + 10) % 12) + 1)
        : monthCode,
  };
}

/**
 * The epoch day of the date a reckoning labels `year`, `monthCode`, `fortnight` and `day`. `day`
 * is 1 to 15; `second` asks for the second of two days with one tithi. Nothing is clamped.
 *
 * @throws RangeError when the calendar has no such day in its range
 */
export function hinduLunisolarEpochDayOf(
  year: number,
  monthCode: string,
  fortnight: HinduLunisolarCalendarDate["fortnight"],
  day: number,
  second: boolean,
  reckoning: HinduLunisolarReckoning,
): number {
  const krishna = fortnight === "krishna";
  const grid = gridMonth(year, monthCode, krishna, reckoning);

  return HINDU_LUNISOLAR_CALENDAR.epochDayOfTithi(
    grid.year,
    grid.monthCode,
    joinTithi(krishna, day),
    second,
  );
}
