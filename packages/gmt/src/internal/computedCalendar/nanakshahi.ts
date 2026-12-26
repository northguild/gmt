/*
 * The Nanakshahi calendar of 2003, also called Mool Nanakshahi: twelve months from 1 Chet on 14
 * March to the end of Phagun.
 *
 * | Month | Name    | Starts       | Days        |
 * | ----- | ------- | ------------ | ----------- |
 * | M01   | Chet    | 14 March     | 31          |
 * | M02   | Vaisakh | 14 April     | 31          |
 * | M03   | Jeth    | 15 May       | 31          |
 * | M04   | Harh    | 15 June      | 31          |
 * | M05   | Sawan   | 16 July      | 31          |
 * | M06   | Bhadon  | 16 August    | 30          |
 * | M07   | Assu    | 15 September | 30          |
 * | M08   | Katik   | 15 October   | 30          |
 * | M09   | Maghar  | 14 November  | 30          |
 * | M10   | Poh     | 14 December  | 30          |
 * | M11   | Magh    | 13 January   | 30          |
 * | M12   | Phagun  | 12 February  | 30, leap 31 |
 *
 * Year `y` starts on 14 March of the Gregorian year `y + 1468`, and is a leap year when `y + 1469`,
 * which holds the end of Phagun, is a Gregorian leap year, so 29 February is always 18 Phagun.
 * Year 0 and negative years run back from 1. One day is one ISO civil day. The rule has no start
 * date of its own, so a date before the calendar was first published, for 1999, is the same rule run
 * backwards and not a date a document of that time carries.
 *
 * This is the calendar the Shiromani Gurdwara Parbandhak Committee (SGPC) adopted in 2003. It is
 * not the one the SGPC has published under the same name since 2010, whose months start on Bikrami
 * solar dates.
 *
 * Sources: Pal Singh Purewal, the calendar's designer, "Gurbani and Nanakshahi Calendar"
 * (https://web.archive.org/web/20161123081826/http://www.purewal.biz/Gurbani_and_Nanakshahi_Calendar.pdf)
 * for the rule; the almanacs listed in the oracle rows for printed dates; and The Tribune
 * (https://www.tribuneindia.com/news/archive/community/nanakshahi-calendar-released-374766) for the
 * adoption in 2003 and the change in 2010. Numbers compared, no code copied.
 *
 * GMT computes this calendar itself because no CLDR id exists for it (an owner-approved exception
 * to the rule that GMT does not compute dates CLDR names). A CLDR type that every engine accepts
 * would retire it; the calendar-id canary watches for that.
 */
import { fixedStartYears, longMonthCalendar } from "./longMonthYears";
import type { SolarMonthsCalendar } from "./solarMonths";

/** A function, so a bundle that does not use the constant drops it. */
function nanakshahiCalendar(): SolarMonthsCalendar {
  return longMonthCalendar({
    longMonths: 5,
    month11Days: 30,
    leapMonth: 12,
    ...fixedStartYears(1468, 3, 14),
  });
}

/** The calendar; every member is O(1). */
export const NANAKSHAHI_CALENDAR = /* @__PURE__ */ nanakshahiCalendar();
