import type { BusinessCalendar } from "./business-calendar";
import type { CalendarSystem } from "./calendar-system";
import type { ObservancePolicy } from "./observance-policy";
import type { IsoWeekday } from "./operating-schedule";

/**
 * Which occurrence of a weekday in a month to pick.
 *
 * `1` to `5` count from the start of the month, `-1` to `-5` from the end, as RFC 5545 §3.3.10
 * counts a `BYDAY` ordinal in a monthly rule. `"last"` and `-1` name the same occurrence.
 */
export type WeekdayOrdinal =
  | 1
  | 2
  | 3
  | 4
  | 5
  | -1
  | -2
  | -3
  | -4
  | -5
  | "last";

/**
 * Which Easter computus to apply: "gregory" (the Gregorian method) or "julian" (the Julian
 * calendar's method, with its date converted to ISO). Either way the result is an ISO date.
 * Both are in use, so the caller names one; there is no default. `"gregory"` is the calendar
 * identifier of UTS #35.
 */
export type EasterComputus = "gregory" | "julian";

/**
 * A holiday written as a rule, not a list of dates. `name` is a label for the caller: it is never
 * read, returned or checked beyond being a string. Properties a kind does not define are ignored.
 *
 * No standard describes a rule made of functions; `"computedFixed"` and `"computedCycle"` are GMT
 * rules. Rules with functions cannot be stored as JSON. To store them, store the dates
 * `holidayDates` returns and use the `"dates"` kind.
 *
 * - `"fixed"`: the same ISO month and day every year. A date a year lacks (29 February in a common
 *   year) is skipped, never moved.
 * - `"calendarFixed"`: the same month code and day in another calendar's year (1 Shawwal in
 *   `islamic-umalqura`, whose months are calculated by King Abdulaziz City for Science and
 *   Technology), computed by the calendar's rules. A date a year lacks is skipped. Where the
 *   month starts on a sighting, list the announced dates with the `"dates"` kind.
 * - `"computedFixed"`: the same date of a calendar's year, computed by two functions of the
 *   caller's: `convertDate` reads a date's calendar year and `buildDate` gives the ISO date of the
 *   holiday in a year. Pass a `convertDateTo…Calendar` and a call to the matching
 *   `buildDateFrom…CalendarYear` (Julian Christmas, Tết). A calendar that takes a variant is
 *   closed over it. It gives every date of the ISO year, so none, one or two.
 * - `"computedCycle"`: a date that recurs in a cycle shorter than or unlike a year, computed by
 *   one function of the caller's, `nextDate`, which gives the first date on or after another
 *   (Galungan, a Javanese weton).
 * - `"nthWeekday"`: the `n`-th ISO weekday of an ISO month (third Monday of January).
 * - `"easterRelative"`: Easter Sunday of the year, by the reckoning `computus` names, plus
 *   `offsetDays`.
 * - `"dates"`: an explicit list of ISO dates, for sightings and one-off closures no rule computes.
 */
export type HolidayRule = {
  /** A label for the caller; never read into a result. Any string, including `""`. */
  name: string;
} & (
  | {
      /** Discriminant: a fixed month and day in the ISO calendar. */
      kind: "fixed";
      /** ISO month, 1 (January) to 12. */
      month: number;
      /**
       * Day of the month, 1 to the month's length (29 for February), or counted from the end:
       * `-1` is the last day. RFC 5545 §3.3.10 counts `BYMONTHDAY` the same way. A year whose
       * month is shorter has no date.
       */
      day: number;
      /**
       * Where the holiday is observed when it falls on a weekday the policy shifts. A shifted
       * holiday closes only its observed date.
       *
       * @defaultValue undefined (no shift: observed on its own date)
       */
      observed?: ObservancePolicy;
    }
  | {
      /** Discriminant: a month code and day in another calendar. */
      kind: "calendarFixed";
      /**
       * Calendar the month and day belong to. The type lists the canonical ids; at run time the
       * aliases a calendar guard accepts (such as `"islamicc"`) are tolerated too, and not typed
       * so that the public surface names one spelling per calendar.
       */
      calendar: CalendarSystem;
      /** Month code: `"M01"` to `"M12"`, plus `"M13"` (coptic, ethiopic, ethioaa), `"M05L"` (hebrew) and `"M01L"` to `"M12L"` (chinese, dangi). */
      monthCode: string;
      /**
       * Day of the month, from 1 to the most days the month has in any year: 30 for Hebrew `M01`,
       * 29 for Islamic civil `M02`, 6 for `M13`, or counted from the end: `-1` is the last day.
       * RFC 5545 §3.3.10 counts `BYMONTHDAY` the same way. A year whose month is shorter has no
       * date, as Heshvan 30 in a Hebrew year of 354 days. The day before Chinese New Year is
       * `calendar: "chinese"`, `monthCode: "M12"`, `day: -1`.
       */
      day: number;
      /**
       * Where the holiday is observed when it falls on a weekday the policy shifts.
       *
       * @defaultValue undefined (no shift: observed on its own date)
       */
      observed?: ObservancePolicy;
    }
  | {
      /**
       * Discriminant: a date of a calendar's year, given by two functions. Rules with functions
       * cannot be stored as JSON. To store them, store the dates `holidayDates` returns and use
       * the `"dates"` kind.
       */
      kind: "computedFixed";
      /**
       * The calendar date of an ISO PlainDate, of which only `year`, a safe integer, is read, such
       * as `convertDateToJulianCalendar`. `null` means the calendar does not cover the date, and
       * the rule then gives no answer for that year.
       */
      convertDate: (value: string) => { year: number } | null;
      /**
       * The ISO PlainDate of the holiday in a calendar year, or `""` when that year has no such
       * date, which skips it. Throw when the date cannot be computed: `""` would read as a year
       * without it. The date must be in that year as `convertDate` reads it; any other gives no
       * answer.
       *
       * The last day of a year is the day before the next year's first, and the rule asked for
       * `year` must give it:
       * `subtractDate(buildDateFromJulianCalendarYear(year + 1, "M01", 1), { days: 1 })`. A
       * month's last day is found the same way, from the next month: its leap month `MnnL` when
       * the year has one.
       *
       * Hindu lunisolar, Mongolian, Tibetan and Nepal Sambat skip days, so day 1 can be `""`. For
       * a year's last day there, ask for day 1, then day 2, of the leap month that can open the
       * next year (`M00L`, or `M07L` for `"vikram-kartikadi"`; Nepal Sambat has none), then of
       * its first month (`M01`, or `M08`). Take the first date found less one day, and throw if
       * there is none. For a month's last day, take the month's own highest day: 30, then 29
       * (Hindu and Nepal Sambat: 15, then 14, of the half that ends the month, `"shukla"` for a
       * `"vikram-purnimanta"` month without `L`), asking `repeatedDay` `"second"`, then
       * `"first"`.
       */
      buildDate: (year: number) => string;
      /**
       * Where the holiday is observed when it falls on a weekday the policy shifts.
       *
       * @defaultValue undefined (no shift: observed on its own date)
       */
      observed?: ObservancePolicy;
    }
  | {
      /**
       * Discriminant: a recurring date, given by one function. Rules with functions cannot be
       * stored as JSON. To store them, store the dates `holidayDates` returns and use the
       * `"dates"` kind.
       */
      kind: "computedCycle";
      /**
       * The first date of the cycle on or after an ISO PlainDate, as an ISO PlainDate, such as a
       * call to `buildDateFromBalinesePawukonOnOrAfter`. `""`, or a date before the one asked,
       * means there is no answer.
       */
      nextDate: (onOrAfter: string) => string;
      /**
       * Where the holiday is observed when it falls on a weekday the policy shifts. Two dates of
       * the rule that shift to the next working day take a day each.
       *
       * @defaultValue undefined (no shift: observed on its own date)
       */
      observed?: ObservancePolicy;
    }
  | {
      /** Discriminant: the n-th weekday of an ISO month. */
      kind: "nthWeekday";
      /** ISO month, 1 (January) to 12. */
      month: number;
      /** ISO weekday, 1 (Monday) to 7 (Sunday). */
      weekday: IsoWeekday;
      /** Which occurrence: `1`..`5` from the start, `-1`..`-5` or `"last"` from the end. */
      n: WeekdayOrdinal;
    }
  | {
      /** Discriminant: a fixed number of days from Easter Sunday. */
      kind: "easterRelative";
      /** Whole days after (positive) or before (negative) Easter Sunday. */
      offsetDays: number;
      /** Which reckoning's Easter to count from: `"gregory"` or `"julian"`. */
      computus: EasterComputus;
    }
  | {
      /** Discriminant: an explicit list of dates. */
      kind: "dates";
      /** ISO PlainDate strings (`"2026-03-20"`); the ones inside the requested year are returned. */
      dates: string[];
    }
);

/**
 * The input of `buildBusinessCalendar`: a weekend, a list of holiday rules and the years to
 * expand them over.
 */
export type BusinessCalendarSpec = {
  /** IANA time zone the calendar describes, as in `BusinessCalendar`. */
  timeZone: string;
  /** ISO weekdays that are closed every week, 1 (Monday) to 7 (Sunday). */
  weekend: number[];
  /** The holiday rules. Their order decides only which `nextWorkingDay` holiday takes which day. */
  rules: HolidayRule[];
  /** Inclusive range of ISO years to expand, at most 400 years. */
  years: {
    /** First ISO year to expand. */
    from: number;
    /** Last ISO year to expand; at most 399 years after `from`. */
    to: number;
  };
};

/** Options of `holidayDates`. */
export type HolidayDatesOptions = {
  /**
   * Open and closed days, needed by a rule whose policy shifts to `"nextWorkingDay"`. It is
   * validated even when the rule never uses it.
   *
   * @defaultValue undefined (no calendar: a `"nextWorkingDay"` policy gives `[]`)
   */
  calendar?: BusinessCalendar;
};
