/*
 * The Vietnamese lunar calendar as GMT uses it: months start on the civil day of the new moon,
 * counted at UTC+7 from 1968-01-01 (and at China's offset before), so its dates differ from
 * `chinese` on some days. A year has 12 or 13 months of 29 or 30 days; a leap month carries an `L`
 * in its code (`M02L`) and follows the month whose number it repeats. `year` is the related ISO
 * year (the ISO year in which the lunar year begins), and there is no era.
 *
 * Every rule comes from the lunisolar engine (`internal/lunisolar`), fed by the year source in
 * `vietnamYears.ts`: China's years for lunar 1900-1966 and a generated table for 1967-2102. Outside
 * the tables there is no date. Before 1968 the year, month and day are those of the Chinese
 * calendar; calendars printed at the time can differ. Lunar 1967 ends with a 29-day month, so it has 354 days
 * against China's 355. UTC+7 is the count of Northern Vietnam from 1968 and of all of Vietnam from
 * 1976. Southern Vietnam counted at UTC+8 until then, so four of its months between 1968 and 1975
 * start a day later; `chinese` has those dates.
 *
 * GMT computes this calendar itself because neither Temporal nor CLDR has an id for it (an
 * owner-approved exception to the rule that GMT does not compute dates CLDR names, as for
 * Armenian). A CLDR id that every engine accepts would retire it; the calendar-id canary watches.
 */
import { buildComputedDate } from "./buildDate";
import {
  tableFieldsReader,
  tableLunisolarCalendar,
  type TableLunisolarCalendar,
  type TableLunisolarFields,
} from "./tableLunisolar";
import { epochDayOfDate } from "../epochDay";
import { plainDateOf } from "../inputChecks";
import { VIETNAM_LAST_YEAR, vietnameseYear } from "../lunisolar/vietnamYears";

/** Every field of a Vietnamese date. */
export type VietnameseFields = TableLunisolarFields;

// 1900-01-31, the first day of lunar 1900, and 2103-02-06, the last day of lunar 2102.
const FIRST_EPOCH_DAY = -25_537;
const LAST_EPOCH_DAY = 48_613;

const RANGE = {
  firstEpochDay: FIRST_EPOCH_DAY,
  lastEpochDay: LAST_EPOCH_DAY,
  lastYear: VIETNAM_LAST_YEAR,
};

/** The Vietnamese calendar for the shared add and until algorithms. */
export const VIETNAMESE_CALENDAR: TableLunisolarCalendar =
  /* @__PURE__ */ tableLunisolarCalendar(vietnameseYear, RANGE);

/**
 * Every Vietnamese field of the date `epochDay` names.
 * @throws RangeError outside 1900-01-31 to 2103-02-06
 */
export const vietnameseFieldsAt: (epochDay: number) => VietnameseFields =
  /* @__PURE__ */ tableFieldsReader(vietnameseYear, RANGE);

/**
 * Read an ISO date string (`plainDateOf`) as a Vietnamese date; `null` for anything `plainDateOf`
 * refuses.
 *
 * @throws RangeError for a date outside the calendar's range; the public function catches it
 */
export function readVietnameseDate(value: unknown): VietnameseFields | null {
  const date = plainDateOf(value);

  return date === null ? null : vietnameseFieldsAt(epochDayOfDate(date));
}

/**
 * The ISO date of a Vietnamese date given by year, month code and day, or `""` as
 * `buildComputedDate` says.
 *
 * @throws RangeError for a year outside 1900 to 2102, or a month code the year does not have; the public function catches it
 */
export function buildVietnameseDateFromYear(
  year: unknown,
  monthCode: unknown,
  day: unknown,
): string {
  return buildComputedDate(VIETNAMESE_CALENDAR, year, monthCode, day);
}
