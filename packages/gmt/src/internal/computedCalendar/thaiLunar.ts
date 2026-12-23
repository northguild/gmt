/*
 * The Thai lunar calendar. The year rule, its source and the shape of a year are in
 * `suriyayatra.ts`. `year` is k + 543, where lunar year k is the one that contains solar New Year of
 * the CE year k; for years near the present, the CE year whose April falls inside it. `buddhistYear`
 * is the ISO year + 543, changing on 1 January as CLDR `buddhist` does.
 *
 * In 1995, 1996 and 1997 the published Thai calendar starts the lunar year one day before the general
 * rule, and GMT follows the published calendar. The published calendar is the authority: no comment,
 * doc or test calls a country's calendar wrong, late or corrected. Source: the Bank of Thailand's
 * lists of holidays for financial institutions, 1994 to 1997. It is a record of past years, so it
 * does not age.
 *
 * Known limits: the range starts with lunar year 2535 (1991-12-07), the first with a published list
 * to check against. Future years follow the rule; a date announced later that differs needs a new
 * GMT release.
 *
 * GMT computes this calendar itself because neither Temporal nor CLDR has an id for it (an
 * owner-approved exception to the rule that GMT does not compute dates CLDR names). A CLDR id that
 * every engine accepts would retire it; the calendar-id canary watches.
 */
import { readMoonMonthsDate } from "./moonMonths";
import {
  suriyayatraCalendar,
  type SuriyayatraCalendar,
  type SuriyayatraCountry,
  suriyayatraFieldsAt,
  type SuriyayatraFields,
} from "./suriyayatra";
import { isoFieldsOf } from "../epochDay";

/** 1991-12-07, day 1 of month 1 of 2535 and the first day the calendar reads. */
export const THAI_LUNAR_FIRST_EPOCH_DAY = 8010;

const THAI_LUNAR: SuriyayatraCountry = {
  offset: 543,
  firstEpochDay: THAI_LUNAR_FIRST_EPOCH_DAY,
  publishedStarts: /* @__PURE__ */ new Set([1995, 1996, 1997]),
  buddhistYearOf: (epochDay) => isoFieldsOf(epochDay)[0] + 543,
};

const thaiLunarFieldsAt = /* @__PURE__ */ suriyayatraFieldsAt(THAI_LUNAR);

/** The Thai lunar calendar for the shared add and until algorithms. */
export const THAI_LUNAR_CALENDAR: SuriyayatraCalendar =
  /* @__PURE__ */ suriyayatraCalendar(THAI_LUNAR);

/**
 * Read an ISO date string (`plainDateOf`) as a Thai lunar date; `null` for anything `plainDateOf`
 * refuses or a date outside the calendar's range.
 */
export function readThaiLunarDate(value: unknown): SuriyayatraFields | null {
  return readMoonMonthsDate(
    value,
    THAI_LUNAR_FIRST_EPOCH_DAY,
    thaiLunarFieldsAt,
  );
}
