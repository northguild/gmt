/*
 * The Hindu lunisolar calendar: the tithi months of `tithiMonths.ts` over the table of
 * `hinduLunisolarMonths.ts`, and the three ways of labelling its days.
 *
 * There is one table, of new-moon (amanta) months in Shaka years, and every reckoning labels its
 * days: with its own era year, and, for full-moon (purnimanta) months, another name for each dark
 * half. Arithmetic counts in the months of the reckoning. The two new-moon reckonings share them and
 * differ only in where the year label changes; full-moon months are a view over the same table. The
 * rules are those of the Report of the Calendar Reform Committee (Government of India, 1955), Part
 * C: pages 246 to 249 for the months and Table 19 for the eras.
 */
import type {
  HinduLunisolarCalendarDate,
  HinduLunisolarReckoning,
} from "../../types/hindu-lunisolar-calendar-date";
import { epochDayOf } from "../epochDay";
import { hinduLunisolarMonths } from "../lunisolar/hinduLunisolarMonths";
import type { ComputedCalendar } from "./contract";
import { lunarDayKey } from "./lunarDay";
import { type MonthCodeParts, readMonthCode } from "./monthCode";
import {
  joinTithi,
  offsetOfTithi,
  splitTithi,
  type TithiDay,
  type TithiMonthsCalendar,
  tithiMonthsCalendar,
} from "./tithiMonths";

/** Shaka years on new-moon months: the grid every reckoning labels. Every member is O(1). */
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
 * days and five months before the table's first day, with 354 days and 12 months. It held both an adhika and an
 * expunged month, so 12 months and `inLeapYear` false are right.
 */
const FIRST_KARTIKADI_YEAR = 2039;
const DAYS_BEFORE_TABLE = 149;
const MONTHS_BEFORE_TABLE = 5;
const FIRST_KARTIKADI_DAYS = 354;
const FIRST_KARTIKADI_MONTHS = 12;
/**
 * The dark half of the full-moon Chaitra that holds the first day of the range ran from 1983-03-29
 * to 1983-04-13, before the table: 16 days, since krishna 9 was current at two sunrises. The method
 * of `scripts/hindu-years.py` gives it.
 */
const FIRST_DARK_HALF_DAYS = 16;

const monthCodeOf = (number: number): string =>
  `M${String(number).padStart(2, "0")}`;

/** The code full-moon months give the dark half of a new-moon month; an adhika month keeps its own. */
function darkHalfCode(monthCode: string): string {
  return monthCode.endsWith("L")
    ? monthCode
    : monthCodeOf((Number(monthCode.slice(1)) % 12) + 1);
}

/**
 * How far a day's key (`lunarDayKey`) moves between the two kinds of month: 15 numbers. The dark
 * half ends a new-moon month as days 16 to 30 and opens a full-moon month as days 1 to 15.
 */
const FORTNIGHT_KEYS = 30;
/** The key of day 16: krishna 1 of a new-moon month, shukla 1 of a full-moon one. */
const SECOND_HALF_KEY = 32;
/** The key of a second krishna 15 in a new-moon month, past every other day of it. */
const LAST_KEY = 61;

/** Whether an internal label of half a full-moon month names the dark half, and its month code. */
interface HalfLabel extends MonthCodeParts {
  dark: boolean;
  monthCode: string;
}

/**
 * Reads the internal label of half a full-moon month: its month code, then `k` for the dark half
 * (krishna) or `s` for the bright one (shukla). It is opaque outside this module.
 *
 * @throws RangeError for text that is not one, or a number no month has
 */
function readHalfLabel(label: string): HalfLabel {
  const half = label.slice(-1);
  const monthCode = label.slice(0, -1);
  const parts = readMonthCode(monthCode);
  if (parts === null || parts.number > 12 || (half !== "k" && half !== "s")) {
    throw new RangeError("invalid month code");
  }

  return { ...parts, dark: half === "k", monthCode };
}

/**
 * Sort key of a half's label, in date order. An adhika month's two halves lie between those of the
 * common month after it, number `n`: common dark `4n - 3`, leap bright `4n - 2`, leap dark
 * `4n - 1`, common bright `4n`.
 */
function halfLabelKey(label: string): number {
  const { number, isLeap, dark } = readHalfLabel(label);
  if (isLeap) return 4 * (number + 1) - (dark ? 1 : 2);

  return 4 * number - (dark ? 3 : 0);
}

/**
 * Full-moon months as a view over `grid`, the new-moon months. Ordinal month `i` of a year is the
 * dark half of the grid's month before `i`, then the bright half of the grid's month `i`.
 *
 * - GMT rule: a month cannot be split across two counting years, so the dark half of Chaitra counts
 *   in the year it opens, although the year printed with it is the one it closes.
 * - An adhika month's code is kept by both its halves, so such a month has halves with two codes:
 *   krishna `M05` and shukla `M04L`, then krishna `M04L` and shukla `M05`.
 * - `day` is a `lunarDayKey` of 1 to 15 for the dark half and 16 to 30 for the bright one.
 */
function purnimantaCalendar(grid: ComputedCalendar): ComputedCalendar {
  /** The grid's month and day key for a full-moon month and day key. */
  const gridDay = (year: number, month: number, key: number) =>
    key < SECOND_HALF_KEY
      ? { ...grid.balanceMonth(year, month - 1), key: key + FORTNIGHT_KEYS }
      : { year, month, key: key - FORTNIGHT_KEYS };

  const regulateDay: ComputedCalendar["regulateDay"] = (
    year,
    month,
    key,
    overflow,
  ) => {
    const at = gridDay(year, month, key);
    const inGrid = grid.regulateDay(at.year, at.month, at.key, "constrain");
    let regulated: number;
    if (key < SECOND_HALF_KEY) {
      // GMT rule: a skipped krishna 1 is the month's first day, so it gives krishna 2.
      regulated =
        (inGrid < SECOND_HALF_KEY
          ? grid.regulateDay(
              at.year,
              at.month,
              lunarDayKey(joinTithi(true, 2), false),
              "constrain",
            )
          : inGrid) - FORTNIGHT_KEYS;
    } else if (inGrid > at.key) {
      // A skipped shukla 1 gives the day before it, the last of the dark half.
      const dark = grid.balanceMonth(year, month - 1);
      regulated =
        grid.regulateDay(dark.year, dark.month, LAST_KEY, "constrain") -
        FORTNIGHT_KEYS;
    } else {
      regulated = inGrid + FORTNIGHT_KEYS;
    }
    if (regulated !== key && overflow === "reject") {
      throw new RangeError("the month has no such day");
    }

    return regulated;
  };

  const epochDayOf = (year: number, month: number, key: number): number => {
    const at = gridDay(year, month, key);

    return grid.epochDayOf(at.year, at.month, at.key);
  };

  /** The first civil day of a month: krishna 1, or krishna 2 when that is skipped. */
  const firstDayOf = (year: number, month: number): number =>
    epochDayOf(
      year,
      month,
      regulateDay(year, month, lunarDayKey(1, false), "constrain"),
    );

  return Object.freeze({
    firstEpochDay: grid.firstEpochDay,
    lastEpochDay: grid.lastEpochDay,
    fieldsAt(epochDay: number) {
      const { year, month, monthCode, day } = grid.fieldsAt(epochDay);
      if (day < SECOND_HALF_KEY) {
        return {
          year,
          month,
          monthCode: `${monthCode}s`,
          day: day + FORTNIGHT_KEYS,
        };
      }

      return {
        ...grid.balanceMonth(year, month + 1),
        monthCode: `${darkHalfCode(monthCode)}k`,
        day: day - FORTNIGHT_KEYS,
      };
    },
    ordinalOfMonthCode(
      year: number,
      label: string,
      overflow: "constrain" | "reject",
    ): number {
      const { number, isLeap, dark, monthCode } = readHalfLabel(label);
      if (!dark) return grid.ordinalOfMonthCode(year, monthCode, overflow);
      if (isLeap) {
        // Refuses, under "reject", a year without the leap month. In a year with it, its dark half
        // shares a month with the bright half of the common month after it; in a year without it,
        // it becomes the dark half of that common month. Both are the month of that bright half.
        grid.ordinalOfMonthCode(year, monthCode, overflow);

        return grid.ordinalOfMonthCode(year, monthCodeOf(number + 1), overflow);
      }

      return number === 1
        ? 1
        : grid.ordinalOfMonthCode(year, monthCodeOf(number - 1), overflow) + 1;
    },
    monthCodeKey: halfLabelKey,
    daysInMonth: (year: number, month: number) => {
      const next = grid.balanceMonth(year, month + 1);

      return firstDayOf(next.year, next.month) - firstDayOf(year, month);
    },
    regulateDay,
    epochDayOf,
    balanceMonth: grid.balanceMonth,
    monthsBetween: grid.monthsBetween,
  });
}

/** The months `"vikram-purnimanta"` arithmetic counts. Every member is O(1). */
export const HINDU_PURNIMANTA_CALENDAR: ComputedCalendar =
  /* @__PURE__ */ purnimantaCalendar(HINDU_LUNISOLAR_CALENDAR);

/**
 * The calendar whose months `reckoning` counts, or `null` unless it names a reckoning. The two
 * new-moon reckonings share one: they differ only in where the year label changes.
 */
export function hinduLunisolarCalendarOf(
  reckoning: unknown,
): ComputedCalendar | null {
  if (!isHinduLunisolarReckoning(reckoning)) return null;

  return reckoning === "vikram-purnimanta"
    ? HINDU_PURNIMANTA_CALENDAR
    : HINDU_LUNISOLAR_CALENDAR;
}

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
  "month" | "dayOfYear" | "daysInYear" | "monthsInYear" | "inLeapYear"
>;

/**
 * The year fields of `epochDay`, a day of table month `index`, in the year that holds table months
 * `start` up to `end`.
 */
function yearFields(
  epochDay: number,
  index: number,
  start: number,
  end: number,
): YearFields {
  const { monthStarts } = hinduLunisolarMonths();
  const first = monthStarts[start] as number;

  return {
    month: index - start + 1,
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
        month: day.monthIndex + MONTHS_BEFORE_TABLE + 1,
        dayOfYear:
          epochDay - (monthStarts[0] as number) + DAYS_BEFORE_TABLE + 1,
        daysInYear: FIRST_KARTIKADI_DAYS,
        monthsInYear: FIRST_KARTIKADI_MONTHS,
        inLeapYear: false,
      };
    }

    return {
      year,
      ...yearFields(
        epochDay,
        day.monthIndex,
        kartikadiStart(year),
        kartikadiStart(year + 1),
      ),
    };
  }
  const { years, yearStarts } = hinduLunisolarMonths();
  const place = day.year - (years[0] as number);

  return {
    year: reckoning === "shaka-amanta" ? day.year : day.year + VIKRAM_OFFSET,
    ...yearFields(
      epochDay,
      day.monthIndex,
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
  return reckoning === "vikram-purnimanta" && splitTithi(day.tithi).dark
    ? darkHalfCode(day.monthCode)
    : day.monthCode;
}

/** The civil days of table month `index`. */
function lengthOfMonth(index: number): number {
  const { monthStarts } = hinduLunisolarMonths();

  return (monthStarts[index + 1] as number) - (monthStarts[index] as number);
}

/** The civil days of the bright half, tithi 1 to 15, of table month `index`. */
function brightHalfDays(index: number): number {
  return offsetOfTithi(hinduLunisolarMonths(), index, joinTithi(true, 1));
}

/** The table index of the common month `step` (1 or -1) from `index`: no two leap months touch. */
function commonMonthBeside(index: number, step: 1 | -1): number {
  const beside = index + step;

  return hinduLunisolarMonths().leapMonths[beside] === 1
    ? beside + step
    : beside;
}

/**
 * The civil days of the full-moon month `day` is in: the dark half of a common month and the bright
 * half of the common month after it, which can lie in two years. A leap month between them is a
 * month of its own, with its own two halves.
 */
function daysInFullMoonMonth({ monthIndex, isLeap, tithi }: TithiDay): number {
  if (isLeap) return lengthOfMonth(monthIndex);
  const { dark } = splitTithi(tithi);
  const darkIndex = dark ? monthIndex : commonMonthBeside(monthIndex, -1);
  const brightIndex = dark ? commonMonthBeside(monthIndex, 1) : monthIndex;
  const darkDays =
    darkIndex < 0
      ? FIRST_DARK_HALF_DAYS
      : lengthOfMonth(darkIndex) - brightHalfDays(darkIndex);

  return darkDays + brightHalfDays(brightIndex);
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
  const { year, month, dayOfYear, ...yearLength } = reckoningYear(
    epochDay,
    day,
    reckoning,
  );
  const { dark, day: dayOfFortnight } = splitTithi(day.tithi);
  const monthCode = labelMonthCode(day, reckoning);
  const fullMoon = reckoning === "vikram-purnimanta";

  return {
    year,
    // A full-moon year opens and closes with halves of Chaitra, so its months are numbered by code.
    month: fullMoon
      ? HINDU_LUNISOLAR_CALENDAR.ordinalOfMonthCode(
          day.year,
          monthCode,
          "reject",
        )
      : month,
    monthCode,
    fortnight: dark ? "krishna" : "shukla",
    day: dayOfFortnight,
    repeatedDay: day.repeatedDay,
    dayOfYear,
    daysInMonth: fullMoon
      ? daysInFullMoonMonth(day)
      : lengthOfMonth(day.monthIndex),
    ...yearLength,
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
    // The number the grid's table gives the month: a leap month takes the one after its code's.
    const number = parts.number + (parts.isLeap ? 1 : 0);

    return {
      year: year - VIKRAM_OFFSET + (number >= KARTIKA ? 0 : 1),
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
