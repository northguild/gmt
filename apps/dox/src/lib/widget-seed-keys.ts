/**
 * Which values a page takes from its own permalink beyond the usual rule, a string of 1 to 64
 * characters: the keys with a longer bound, and the keys where an empty string is an answer.
 * `widget-permalink.ts` reads them.
 */
import { SCHEDULE_TEXT_MAX } from "./schedule-text-max";
import type { WidgetKind } from "./widget-kinds";

/**
 * Keys whose value is a list of lines, so 64 characters would drop all but one
 * short line. `values` is the chat schema's own bound (`showStoredTimeAuditInput`);
 * `rules` and `holidays` hold a year's rules or closing dates.
 */
export const LONG_STRING_KEYS: Readonly<Record<string, number>> = {
  values: 1000,
  // A rule per line (the Holiday Rule Builder). The bound is the longest list
  // `showHolidayRuleBuilderInput` accepts, so no list the chat sends is dropped
  // from its own link: 12 `dates` rules, each a 64-character name, `;d;`, 60
  // dates of up to 64 characters and 59 commas. A name or date of separators
  // doubles when escaped (`formatRuleLine`), so that is 12 × 7,870 characters
  // and 11 newlines, 94,451. Twelve rules of 60 real dates are about 9,000.
  rules: 95_000,
  // A calendar's dates (the Free Time Ledger and the Cut-off Stack read
  // `holidays` too: a year of closures runs past 64 characters, six dates).
  holidays: 1000,
  // A trip's stop_times.txt rows (the GTFS Trip Board): 12 rows of up to 150 characters, and the
  // reader and the chat schema refuse a paste over 2,000.
  stopTimes: 2000,
  // An OperatingSchedule's JSON text (the Operating Schedule Checker): the chat schema's own bound.
  schedule: SCHEDULE_TEXT_MAX,
};

/**
 * Keys whose empty string is a value, an empty list: no weekend (the Holiday
 * Rule Builder, the Observance Comparator, the Free Time Ledger) or no offsets
 * (Moving Feasts). Every other empty string is a missing value, so the widget
 * keeps its default.
 */
export const EMPTY_LIST_KEYS: ReadonlySet<string> = new Set([
  "weekend",
  "offsets",
]);

/**
 * The string bound for the two id decoder tools, in place of the default 64: a
 * zoned value runs to about 70 characters, so their fields and links take 96.
 * Other tools keep 64.
 */
export const KIND_STRING_CAPS: Readonly<Partial<Record<WidgetKind, number>>> = {
  iddecode: 96,
  colbridge: 96,
  dbstamp: 96,
  "sunset-day-switch": 96,
};

/**
 * Keys whose empty string is a real answer for one tool: the ID Timestamp
 * Decoder's blank identifier must come back blank, not as the default UUID.
 */
export const EMPTY_KEYS_BY_KIND: Readonly<
  Partial<Record<WidgetKind, ReadonlySet<string>>>
> = {
  iddecode: new Set(["id"]),
  // A reader may clear the field, and an empty value is the NO SIGNAL state.
  leapday: new Set(["value"]),
  "calendar-converter": new Set(["date"]),
  "lunar-birthday": new Set(["birth"]),
  "calendrical-converter": new Set(["date"]),
  "calendrical-bench": new Set(["start", "years", "months", "weeks", "days"]),
  // A cleared year is the empty state: the link must open on the empty year, not the default.
  "calendar-lag-ruler": new Set(["year"]),
  // A cleared day or year is the NO SIGNAL state: the link must open on it, not the default.
  "fixed-feast-finder": new Set(["day", "year"]),
  "nineteen-day-year": new Set(["year"]),
  "twin-birthdays-finder": new Set(["year"]),
  // A cleared moment or sunset is a state of its own: awaiting or NO SIGNAL, not the default.
  "sunset-day-switch": new Set(["moment", "sunset"]),
  "lunar-calendars-compared": new Set(["year"]),
  "lunar-anniversary-dates": new Set(["day", "year"]),
  // A cleared or refused date is the NO SIGNAL state: the link must open on it, not the default.
  "lunar-wall-calendar": new Set(["date"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "new-year-inside-tagu": new Set(["year"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "watat-year-map": new Set(["firstYear", "year"]),
  // A cleared year, fortnight day or date is the NO SIGNAL state: the link must open on it, not the default.
  "waxing-and-waning-dates": new Set(["year", "fortnightDay", "date"]),
  // A cleared year or day is the NO SIGNAL state: the link must open on it, not the default.
  "holy-day-across-three-calendars": new Set(["year", "dayOfMonth"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "four-moon-days-planner": new Set(["year"]),
  // A cleared date is the NO SIGNAL state: the link must open on it, not on today.
  "buddhist-year-check": new Set(["date"]),
  // A cleared start is the NO SIGNAL state: the link must open on it, not the default.
  "same-lunar-day": new Set(["start"]),
  // A cleared year is the NO SIGNAL state: the link must open on it, not the default.
  "skipped-and-repeated-days": new Set(["year"]),
  // A cleared first year is the NO SIGNAL state: the link must open on it, not the default.
  "losar-and-tsagaan-sar": new Set(["from"]),
  "almanac-year-grid": new Set(["year"]),
  // A cleared date is NO SIGNAL: the link must open cleared, not on today.
  "bangla-rule-split": new Set(["date"]),
  "one-festival-three-dates": new Set(["day", "year"]),
  "days-before-new-year": new Set(["year"]),
  "birthday-by-sunrise": new Set(["date", "first"]),
  "one-day-three-month-names": new Set(["date"]),
  "bikram-sambat-date-check": new Set(["year", "day", "date"]),
  "when-each-solar-month-begins": new Set(["date"]),
  "india-and-nepal-day-by-day": new Set(["date"]),
  "printed-bangla-date-check": new Set(["year", "day", "date"]),
  "printed-nanakshahi-date-check": new Set(["year", "day", "date"]),
  // A cleared week day is "Any day", and a cleared date is NO SIGNAL.
  "pawukon-cycle-map": new Set(["date", "first", "second"]),
  "galungan-across-the-years": new Set(["firstYear"]),
  "ten-weeks-side-by-side": new Set(["date"]),
  // A cleared date is NO SIGNAL: the link must open cleared, not on the preset.
  "balinese-birthday": new Set(["birth", "from"]),
  // A cleared year or value is the NO SIGNAL state: the link must open on it, not the preset.
  "javanese-month-starts": new Set([
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  // A cleared year is NO SIGNAL: the link must open cleared, not on the reader's own year.
  "eight-year-windu": new Set(["year"]),
  // A cleared date is a state of its own: the link must open cleared, not on the preset.
  "weton-wheel": new Set(["birth", "from"]),
  "one-day-two-kurup": new Set(["date"]),
  // A cleared year or day is NO SIGNAL: the link must open cleared, not on the preset.
  "bangla-anniversary-dates": new Set(["year", "day"]),
  "nanakshahi-dates-across-years": new Set(["year", "day"]),
  "where-29-february-goes": new Set(["year"]),
  // A cleared year or value is the NO SIGNAL state: the link must open on it, not the default.
  "crescent-month-starts": new Set([
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  // A cleared year, date or value is a state of its own: the link must open on it.
  "ramadan-across-years": new Set([
    "firstYear",
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  "crescent-threshold-map": new Set([
    "year",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  "announced-month-start": new Set([
    "year",
    "announced",
    "before",
    "altitude",
    "elongation",
    "latitude",
    "longitude",
    "zone",
  ]),
  "lent-window": new Set([
    "firstYear",
    "year",
    "startMonth",
    "startDay",
    "endMonth",
    "endDay",
  ]),
  // A cleared correlation or value is the empty state: the link must open on it, not the default.
  "maya-correlation-split": new Set(["a", "b", "value"]),
  // A cleared field is a state of its own: blank or NO SIGNAL, not the preset.
  "calendar-round-finder": new Set([
    "tzNumber",
    "tzName",
    "haabMonth",
    "haabDay",
    "onOrBefore",
    "correlation",
  ]),
  "long-count-odometer": new Set(["longCount", "correlation"]),
  "maya-twin-wheels": new Set(["end", "correlation"]),
  // A cleared date or lunar field is NO SIGNAL: the link must open cleared, not on the default.
  "winter-2033-split": new Set(["date", "year", "monthCode", "day"]),
  // A cleared year is NO SIGNAL: the link must open cleared, not on the reader's year.
  "rokuyo-day-finder": new Set(["year"]),
  // A cleared date is NO SIGNAL: the link must open cleared, not on today.
  "rokuyo-calendar": new Set(["date"]),
  // A cleared amount or start is the `no result` state, not a missing value.
  expiry: new Set(["amount", "start"]),
  // A cleared field or zone is a state of its own: the form reads it, not the default.
  dbstamp: new Set(["value", "value2", "value3", "zone"]),
  // A cleared stamp or instant is the empty state: the link must open cleared, not on the default.
  fixstamp: new Set(["stamp", "write"]),
  // A cleared value, window or date is a state of its own: a blank window is the no-date reason, and the link must open on it.
  ssim: new Set(["value", "window", "date"]),
  // A blank group, reference, item or window is a state of its own: a blank reference is the no-reference reason and a blank window the no-window reason.
  reporttime: new Set(["group", "ref", "b", "c", "window"]),
  // A cleared code or instant is the empty state: the link must open cleared, not on the default.
  ccsds: new Set(["code", "instant"]),
  // A cleared year is the empty state: the link must open on the empty year, not the default.
  dayruler: new Set(["year", "compare"]),
  // A cleared value or date is a real answer: the link must open cleared, not on the default preset.
  swiftdate: new Set(["value", "date"]),
  // A cleared time or seconds box is the empty state: the link must open cleared, not on the default preset.
  gtfstime: new Set(["value", "seconds", "dayOverflow"]),
  // A cleared box is the empty state: the link must open cleared, not on the default preset.
  gtfsday: new Set(["serviceDate", "time", "timeZone"]),
  gtfstrip: new Set(["stopTimes", "date", "zone"]),
  ptpclock: new Set(["seconds", "nanoseconds", "offset", "instant"]),
};

/**
 * The keys a page reads as a number or a switch. A permalink's other numbers reach the page as
 * the text they were written as, and the page judges them like typed text.
 */
export const NUMBER_SEED_KEYS: Partial<Record<WidgetKind, readonly string[]>> =
  {
    cronzone: ["year"],
    dst: ["year"],
    "galungan-across-the-years": ["wuku", "dayOfWeek"],
    "maya-twin-wheels": ["day"],
    "weton-wheel": ["weekday", "pasaran"],
  };

export const BOOLEAN_SEED_KEYS: Partial<Record<WidgetKind, readonly string[]>> =
  {
    "balinese-birthday": ["beforeSunrise"],
    "lunar-wall-calendar": ["compare"],
    "weton-wheel": ["afterSunset"],
  };
