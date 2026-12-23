/*
 * The Lao lunar calendar. The year rule, its source and the shape of a year are in
 * `suriyayatra.ts`; the rule as it applies to Laos is in Dupertuis, "Le calcul du calendrier
 * laotien", Péninsule 2(3), 1981. `year` is k + 543, where lunar year k is the one that contains
 * solar New Year of the CE year k; for years near the present, the CE year whose April falls inside
 * it. `buddhistYear` changes on solar New Year's Day, in mid-April for years near the present (the
 * same article, pp. 21-23).
 *
 * Known limits: the range starts with lunar year 2498 (1954-11-26), the year of the first published
 * date checked. The article leaves open two cases: a year with tithi 5 and a leap day due, and a
 * tithi of 25 followed by 5 (p. 42; annex 7 b, p. 74). The rule of the other two calendars applies
 * to both, so 3026 has 355 days and 3027 has the leap month, as Tum does. Future years follow the
 * rule; a date announced later that differs needs a new GMT release.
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
  type SuriyayatraFields,
  suriyayatraFieldsAt,
  suriyayatraSolarNewYear,
} from "./suriyayatra";

/** 1954-11-26, day 1 of month 1 of 2498 and the first day the calendar reads. */
export const LAO_LUNAR_FIRST_EPOCH_DAY = -5515;

const LAO_LUNAR: SuriyayatraCountry = {
  offset: 543,
  firstEpochDay: LAO_LUNAR_FIRST_EPOCH_DAY,
  // One less before the solar New Year that the lunar year contains, the one of k = year - 543.
  buddhistYearOf: (epochDay, { year }) =>
    epochDay < suriyayatraSolarNewYear(year - 543) ? year - 1 : year,
};

const laoLunarFieldsAt = /* @__PURE__ */ suriyayatraFieldsAt(LAO_LUNAR);

/** The Lao lunar calendar for the shared add and until algorithms. */
export const LAO_LUNAR_CALENDAR: SuriyayatraCalendar =
  /* @__PURE__ */ suriyayatraCalendar(LAO_LUNAR);

/**
 * Read an ISO date string (`plainDateOf`) as a Lao lunar date; `null` for anything `plainDateOf`
 * refuses or a date outside the calendar's range.
 */
export function readLaoLunarDate(value: unknown): SuriyayatraFields | null {
  return readMoonMonthsDate(value, LAO_LUNAR_FIRST_EPOCH_DAY, laoLunarFieldsAt);
}
