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
 * Which Easter computus to apply: "gregorian" (the Gregorian method) or "julian" (the Julian
 * calendar's method, with its date converted to ISO). Either way the result is an ISO date.
 */
export type EasterComputus = "gregorian" | "julian";

/**
 * A holiday written as a rule, not a list of dates. `name` is a label for the caller: it is never
 * read, returned or checked beyond being a string. Properties a kind does not define are ignored.
 *
 * - `"fixed"`: the same ISO month and day every year. A date a year lacks (29 February in a common
 *   year) is skipped, never moved.
 * - `"calendarFixed"`: the same month code and day in another calendar's year (1 Shawwal in
 *   `islamic-umalqura`), computed by the calendar's rules. A date a year lacks is skipped.
 * - `"julianFixed"`: the same month code and day every Julian year (Christmas on Julian `M12` 25
 *   falls on 7 January from 1901 to 2100). A date a year lacks (Julian 29 February in a common
 *   Julian year) is skipped. It gives 0 or 1 dates in an ISO year.
 * - `"revisedJulianFixed"`: the same, in the Revised Julian calendar (Milanković 1923), which
 *   matches the ISO calendar from 1600-03-01 to 2800-02-28. It gives 0, 1 or 2 dates in an ISO
 *   year: ISO 2800 holds Revised Julian `M01` 1 of 2800 and of 2801.
 * - `"nthWeekday"`: the `n`-th ISO weekday of an ISO month (third Monday of January).
 * - `"easterRelative"`: Easter Sunday of the year plus `offsetDays`.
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
      /** Day of the month, 1 to the month's length (29 for February). */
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
      /** Month code: `"M01"` to `"M12"`, plus `"M13"` (coptic, ethiopic, ethioaa) and `"M05L"` (hebrew). */
      monthCode: string;
      /**
       * Day of the month, from 1 to the most days the month has in any year: 30 for Hebrew `M01`,
       * 29 for Islamic civil `M02`, 6 for `M13`. A year whose month is shorter has no date, as
       * Heshvan 30 in a Hebrew year of 354 days.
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
      /** Discriminant: a month and day in the Julian calendar, read on the ISO calendar. */
      kind: "julianFixed";
      /** `"M01"` to `"M12"`. */
      monthCode: string;
      /** 1 to the month's longest length (29 for `"M02"`). */
      day: number;
      /**
       * Where the holiday is observed when it falls on a weekday the policy shifts.
       *
       * @defaultValue undefined (no shift: observed on its own date)
       */
      observed?: ObservancePolicy;
    }
  | {
      /** Discriminant: a month and day in the Revised Julian calendar, read on the ISO calendar. */
      kind: "revisedJulianFixed";
      /** `"M01"` to `"M12"`. */
      monthCode: string;
      /** 1 to the month's longest length (29 for `"M02"`). */
      day: number;
      /**
       * Where the holiday is observed when it falls on a weekday the policy shifts.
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
      /**
       * Which Easter to count from.
       *
       * @defaultValue "gregorian"
       */
      computus?: EasterComputus;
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
