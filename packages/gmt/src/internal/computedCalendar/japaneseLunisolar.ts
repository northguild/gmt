/*
 * The Japanese lunisolar calendar (kyureki) as GMT uses it: months start on the civil day of the
 * new moon at UTC+9 and are named by the rule of the Tenpo calendar, the last official one. A year
 * has 12 or 13 months of 29 or 30 days; a leap month carries an `L` in its code (`M06L`) and
 * follows the month whose number it repeats. `year` is the ISO year in which the lunar year
 * begins, and there is no era. Japan abolished the calendar from 1873-01-01;
 * official calendars printed its dates until 1909 (NAOJ 暦Wiki,
 * 旧暦併記をめぐる議論).
 *
 * Every rule comes from the lunisolar engine (`internal/lunisolar`), fed by the year sources in
 * `japanYears.ts`: a generated table for lunar 1888-2102, one source per naming of the months of
 * 2033-34. Outside the table there is no date.
 *
 * `resolution`, the naming of the months of 2033-34, is a required argument with no default: an
 * optional one would work until a date reached lunar 2033 and only then return the sentinel.
 *
 * GMT computes this calendar itself because neither Temporal nor CLDR has an id for it
 * (`japanese` is the Gregorian calendar with eras). A CLDR id that every engine accepts would
 * retire it (requested in CLDR-19974); the calendar-id canary watches.
 */
import type {
  JapaneseLunisolarCalendarDate,
  JapaneseLunisolarResolution,
} from "../../types/japanese-lunisolar-calendar-date";
import { buildComputedDate } from "./buildDate";
import { tableFieldsReader, tableLunisolarCalendar } from "./tableLunisolar";
import { epochDayOfDate } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { JAPAN_LAST_YEAR, japaneseYearOf } from "../lunisolar/japanYears";
import type { ComputedCalendar } from "./contract";

/** A `ComputedCalendar` whose `fieldsAt` gives every field of a Japanese lunisolar date. */
export interface JapaneseLunisolarCalendar extends ComputedCalendar {
  /** @throws RangeError outside `firstEpochDay` to `lastEpochDay` */
  fieldsAt(epochDay: number): JapaneseLunisolarCalendarDate;
}

// 1888-02-12, the first day of lunar 1888, and 2103-02-06, the last day of lunar 2102.
const FIRST_EPOCH_DAY = -29_908;
const LAST_EPOCH_DAY = 48_613;
const RANGE = {
  firstEpochDay: FIRST_EPOCH_DAY,
  lastEpochDay: LAST_EPOCH_DAY,
  lastYear: JAPAN_LAST_YEAR,
};

function japaneseLunisolarCalendar(
  resolution: JapaneseLunisolarResolution,
): JapaneseLunisolarCalendar {
  return tableLunisolarCalendar(japaneseYearOf(resolution), RANGE);
}

const CALENDARS: Record<
  JapaneseLunisolarResolution,
  JapaneseLunisolarCalendar
> = {
  "leap-month-11": /* @__PURE__ */ japaneseLunisolarCalendar("leap-month-11"),
  "leap-month-7": /* @__PURE__ */ japaneseLunisolarCalendar("leap-month-7"),
  "leap-month-1": /* @__PURE__ */ japaneseLunisolarCalendar("leap-month-1"),
};

function japaneseLunisolarReader(
  resolution: JapaneseLunisolarResolution,
): JapaneseLunisolarCalendar["fieldsAt"] {
  return tableFieldsReader(japaneseYearOf(resolution), RANGE);
}

// The readers stand apart from `CALENDARS`, so reading a date does not bundle the arithmetic.
const READERS: Record<
  JapaneseLunisolarResolution,
  JapaneseLunisolarCalendar["fieldsAt"]
> = {
  "leap-month-11": /* @__PURE__ */ japaneseLunisolarReader("leap-month-11"),
  "leap-month-7": /* @__PURE__ */ japaneseLunisolarReader("leap-month-7"),
  "leap-month-1": /* @__PURE__ */ japaneseLunisolarReader("leap-month-1"),
};

/** Whether `resolution` is a primitive string naming one of the three. */
function isResolution(
  resolution: unknown,
): resolution is JapaneseLunisolarResolution {
  return typeof resolution === "string" && Object.hasOwn(READERS, resolution);
}

/** The calendar under `resolution`, or `null` when `resolution` names none. */
export function japaneseLunisolarCalendarOf(
  resolution: unknown,
): JapaneseLunisolarCalendar | null {
  return isResolution(resolution) ? CALENDARS[resolution] : null;
}

/**
 * Read an ISO date string (`plainDateOf`) as a Japanese lunisolar date; `null` for anything
 * `plainDateOf` refuses or an unknown `resolution`.
 *
 * @throws RangeError for a date outside the table; the public function catches it
 */
export function readJapaneseLunisolarDate(
  value: unknown,
  resolution: unknown,
): JapaneseLunisolarCalendarDate | null {
  const date = plainDateOf(value);

  return !isResolution(resolution) || date === null
    ? null
    : READERS[resolution](epochDayOfDate(date));
}

/**
 * The ISO date of a Japanese lunisolar date given by year, month code and day, or `""` when
 * `resolution` names none or as `buildComputedDate` says.
 *
 * @throws RangeError for a year outside the table or a month code the year does not have (an
 * invalid code, `M13`, a leap month the year lacks); the public function catches it
 */
export function buildJapaneseLunisolarDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
  resolution: unknown,
): string {
  const calendar = japaneseLunisolarCalendarOf(resolution);

  return calendar === null
    ? ""
    : buildComputedDate(calendar, year, monthCode, day);
}
