/*
 * The Khmer lunar calendar. The year rule, its source and the shape of a year are in
 * `suriyayatra.ts`; the rule as it applies to Cambodia is in Tum, "Khmer Chhankitek Calendar".
 * `year` is k + 544, where lunar year k is the one that contains solar New Year of the CE year k;
 * for years near the present, the CE year whose April falls inside it. `buddhistYear` changes on
 * the day after the full moon of Pisakh, `M06` day 16, as the Cambodian New Year announcements for
 * 2022 to 2026 print it.
 *
 * Known limits: the range starts with lunar year 2457 (1912-12-10), the year of the first published
 * date checked. Some printed calendars start lunar years 2540 and 2541, those of 1996 and 1997, one
 * day before the rule. No official Cambodian date for those years was found, and GMT follows the
 * rule. Future years follow the rule; a date announced later that differs needs a new GMT release.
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
import { readMonthCode } from "./monthCode";

/** 1912-12-10, day 1 of month 1 of 2457 and the first day the calendar reads. */
export const KHMER_LUNAR_FIRST_EPOCH_DAY = -20_841;

const KHMER_LUNAR: SuriyayatraCountry = {
  offset: 544,
  firstEpochDay: KHMER_LUNAR_FIRST_EPOCH_DAY,
  buddhistYearOf: (_, { year, monthCode, day }) => {
    // By the month's number, so `M07L` counts as after month 6.
    const { number } = readMonthCode(monthCode) as { number: number };

    return number < 6 || (number === 6 && day < 16) ? year - 1 : year;
  },
};

const khmerLunarFieldsAt = /* @__PURE__ */ suriyayatraFieldsAt(KHMER_LUNAR);

/** The Khmer lunar calendar for the shared add and until algorithms. */
export const KHMER_LUNAR_CALENDAR: SuriyayatraCalendar =
  /* @__PURE__ */ suriyayatraCalendar(KHMER_LUNAR);

/**
 * Read an ISO date string (`plainDateOf`) as a Khmer lunar date; `null` for anything `plainDateOf`
 * refuses or a date outside the calendar's range.
 */
export function readKhmerLunarDate(value: unknown): SuriyayatraFields | null {
  return readMoonMonthsDate(
    value,
    KHMER_LUNAR_FIRST_EPOCH_DAY,
    khmerLunarFieldsAt,
  );
}
