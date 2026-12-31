import type { EasterComputus } from "../types/holiday-rule";
import {
  holidayEpochDay,
  parseHolidays,
  resolveParts,
  type ResolvedBusinessCalendar,
} from "./businessCalendar";
import { canonicalCalendarSystem } from "./calendarSystemIds";
import { easterEpochDay } from "./easter";
import {
  epochDayOf,
  epochDayOfDate,
  isoDateString,
  isoWeekdayOf,
  lowerBound,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
  sortedUnique,
} from "./epochDay";
import { isObject } from "./isObject";
import { isValidDayOfWeek } from "./isValidDayOfWeek";
import {
  isWeekdayOrdinal,
  nthWeekdayEpochDay,
  ordinalNumber,
} from "./nthWeekday";
import {
  observedEpochDay,
  parseObservancePolicy,
  policyNeedsCalendar,
  type ResolvedObservancePolicy,
} from "./observance";
import { Temporal } from "./temporal";
import {
  calendarDateFromMonthCode,
  calendarFieldsOf,
  daysInCalendarMonth,
  longestDayOfMonthCode,
} from "./temporalCompat";

/** Temporal's ISO year range (TC39 ISODateWithinLimits): -271821-04-19 to +275760-09-13. */
const MIN_YEAR = -271_821;
const MAX_YEAR = 275_760;
/** Mean Gregorian year, to estimate which computus year a date offset from Easter falls in. */
const MEAN_YEAR_DAYS = 365.2425;
/** Day of year of Easter Sunday on average (about 10 April); only seeds the estimate. */
const EASTER_DAY_OF_YEAR = 100;
/** Rounds of re-estimating the computus year; the estimate settles or alternates within two. */
const ESTIMATE_ROUNDS = 4;
/** The estimate is off by at most one computus year; two either side is a safe margin. */
const CANDIDATE_MARGIN = 2;
/** An Islamic year is 354 days, so a 366-day window touches at most three calendar years. */
const MAX_CALENDAR_YEARS = 3;
/** The most dates a `computedCycle` rule can have in one ISO year: one a day. */
const MAX_CYCLE_DATES = 366;
/** The furthest a `{ next }` or `{ previous }` shift moves a date. */
const MAX_WEEKDAY_SHIFT_DAYS = 6;

const MONTH_CODE = /^M(0[1-9]|1[0-3])L?$/;
const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const THIRTEEN_MONTH_CALENDARS: ReadonlySet<string> = new Set([
  "coptic",
  "ethiopic",
  "ethioaa",
]);

type Observed = ResolvedObservancePolicy | null;

/** A `HolidayRule` after validation: numbers checked, calendar canonical, policy resolved, dates as epoch days. */
export type ResolvedHolidayRule =
  | { kind: "fixed"; month: number; day: number; policy: Observed }
  | {
      kind: "calendarFixed";
      calendarId: string;
      monthCode: string;
      day: number;
      policy: Observed;
    }
  | {
      kind: "computedFixed";
      convertDate: (value: string) => unknown;
      buildDate: (year: number) => unknown;
      policy: Observed;
    }
  | {
      kind: "computedCycle";
      nextDate: (onOrAfter: string) => unknown;
      policy: Observed;
    }
  | { kind: "nthWeekday"; month: number; weekday: number; n: number }
  | { kind: "easterRelative"; offsetDays: number; computus: EasterComputus }
  | { kind: "dates"; days: Int32Array };

function isIntegerIn(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    Number.isInteger(value) &&
    (value as number) >= min &&
    (value as number) <= max
  );
}

/** Longest day count the month can have in any year: 29 for February. */
function maxDayOfMonth(month: number): number {
  return month === 2 ? 29 : DAYS_IN_MONTH[month - 1];
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * A `day` a rule may name in a month of at most `longest` days: 1 to `longest` counted from the
 * start, -1 to -`longest` from the end (RFC 5545 §3.3.10, `monthdaynum`, which has no 0).
 */
function isDayOfMonth(day: unknown, longest: number): day is number {
  return isIntegerIn(day, -longest, longest) && day !== 0;
}

/**
 * The day, counted from the start, that `day` names in a month of `length` days, or `null` when
 * the month lacks it: such a date is skipped, never moved (RFC 5545 §3.3.10; RFC 7529 §4.1,
 * `SKIP=OMIT`).
 */
function dayFromStart(day: number, length: number): number | null {
  const fromStart = day < 0 ? length + 1 + day : day;

  return fromStart >= 1 && fromStart <= length ? fromStart : null;
}

/** `undefined` observed is no policy; anything else must be a valid one. `false` when invalid. */
function parseObserved(observed: unknown): Observed | false {
  if (observed === undefined) {
    return null;
  }

  return parseObservancePolicy(observed) ?? false;
}

/** The month codes Intl Era and Month Code `table-calendar-types` gives `canonical`. */
function isMonthCodeOf(canonical: string, monthCode: string): boolean {
  if (!MONTH_CODE.test(monthCode)) {
    return false;
  }
  if (monthCode.endsWith("L")) {
    // Intl era/monthCode Table 3: Hebrew has the one leap month M05L; chinese and dangi may add a
    // leap month after any of M01-M12.
    return (
      (canonical === "hebrew" && monthCode === "M05L") ||
      canonical === "chinese" ||
      canonical === "dangi"
    );
  }

  return monthCode !== "M13" || THIRTEEN_MONTH_CALENDARS.has(canonical);
}

function parseFixed(rule: Record<string, unknown>): ResolvedHolidayRule | null {
  const { month, day } = rule;

  if (!isIntegerIn(month, 1, 12) || !isDayOfMonth(day, maxDayOfMonth(month))) {
    return null;
  }

  const policy = parseObserved(rule.observed);

  return policy === false ? null : { kind: "fixed", month, day, policy };
}

function parseCalendarFixed(
  rule: Record<string, unknown>,
): ResolvedHolidayRule | null {
  const { calendar, monthCode, day } = rule;
  const canonical =
    typeof calendar === "string" ? canonicalCalendarSystem(calendar) : null;

  if (
    canonical === null ||
    typeof monthCode !== "string" ||
    !isMonthCodeOf(canonical, monthCode)
  ) {
    return null;
  }

  // A day the month never has (Hebrew M01 day 31) is no holiday in any year, so the rule is invalid.
  if (!isDayOfMonth(day, longestDayOfMonthCode(canonical, monthCode))) {
    return null;
  }

  const policy = parseObserved(rule.observed);

  return policy === false
    ? null
    : {
        kind: "calendarFixed",
        calendarId: canonical,
        monthCode,
        day,
        policy,
      };
}

/** Only the shape is checked here: the functions are called when a rule is expanded. */
function parseComputedFixed(
  rule: Record<string, unknown>,
): ResolvedHolidayRule | null {
  const { convertDate, buildDate } = rule;

  if (typeof convertDate !== "function" || typeof buildDate !== "function") {
    return null;
  }

  const policy = parseObserved(rule.observed);

  return policy === false
    ? null
    : {
        kind: "computedFixed",
        convertDate: convertDate as (value: string) => unknown,
        buildDate: buildDate as (year: number) => unknown,
        policy,
      };
}

function parseComputedCycle(
  rule: Record<string, unknown>,
): ResolvedHolidayRule | null {
  const { nextDate } = rule;

  if (typeof nextDate !== "function") {
    return null;
  }

  const policy = parseObserved(rule.observed);

  return policy === false
    ? null
    : {
        kind: "computedCycle",
        nextDate: nextDate as (onOrAfter: string) => unknown,
        policy,
      };
}

function parseNthWeekday(
  rule: Record<string, unknown>,
): ResolvedHolidayRule | null {
  const { month, weekday, n } = rule;

  return isIntegerIn(month, 1, 12) &&
    typeof weekday === "number" &&
    isValidDayOfWeek(weekday) &&
    isWeekdayOrdinal(n)
    ? { kind: "nthWeekday", month, weekday, n: ordinalNumber(n) }
    : null;
}

function parseEasterRelative(
  rule: Record<string, unknown>,
): ResolvedHolidayRule | null {
  const { offsetDays, computus } = rule;

  return Number.isSafeInteger(offsetDays) &&
    (computus === "gregory" || computus === "julian")
    ? { kind: "easterRelative", offsetDays: offsetDays as number, computus }
    : null;
}

function parseDates(rule: Record<string, unknown>): ResolvedHolidayRule | null {
  const days = parseHolidays(rule.dates);

  return days === null ? null : { kind: "dates", days };
}

/**
 * Validate a caller-supplied `HolidayRule` and reduce it to what the expansion needs, or `null`
 * when it is not one. A `name` must be a string but is never output; properties a kind does not
 * define are ignored, as TC39 option reading ignores unknown keys. Reads the rule's properties,
 * so a hostile getter can throw: callers wrap this in `try`.
 */
export function parseHolidayRule(rule: unknown): ResolvedHolidayRule | null {
  if (!isObject(rule) || Array.isArray(rule)) {
    return null;
  }

  const fields = rule as Record<string, unknown>;

  if (typeof fields.name !== "string") {
    return null;
  }

  switch (fields.kind) {
    case "fixed":
      return parseFixed(fields);
    case "calendarFixed":
      return parseCalendarFixed(fields);
    case "computedFixed":
      return parseComputedFixed(fields);
    case "computedCycle":
      return parseComputedCycle(fields);
    case "nthWeekday":
      return parseNthWeekday(fields);
    case "easterRelative":
      return parseEasterRelative(fields);
    case "dates":
      return parseDates(fields);
    default:
      return null;
  }
}

/** The kinds that can carry an `observed` policy. */
const POLICY_KINDS: ReadonlySet<string> = new Set([
  "fixed",
  "calendarFixed",
  "computedFixed",
  "computedCycle",
]);

/** True for a rule that carries a `policy`: the kinds in `POLICY_KINDS`. */
function hasPolicy(
  rule: ResolvedHolidayRule,
): rule is Extract<ResolvedHolidayRule, { policy: Observed }> {
  return POLICY_KINDS.has(rule.kind);
}

/** True when the rule's policy shifts some weekday to `"nextWorkingDay"`, which needs a calendar. */
export function ruleNeedsCalendar(rule: ResolvedHolidayRule): boolean {
  return (
    hasPolicy(rule) && rule.policy !== null && policyNeedsCalendar(rule.policy)
  );
}

/** Easter-relative days in `[first, last]`: at most five computus years are tried. */
function easterRelativeDays(
  rule: Extract<ResolvedHolidayRule, { kind: "easterRelative" }>,
  year: number,
  first: number,
  last: number,
): number[] {
  // The Julian-to-ISO drift belongs to the computus year being looked for, not to `year`: at an
  // offset of tens of millions of days the two differ by thousands of days. The estimate is
  // refined until it is stable; the drift moves by under 0.0075 days per year, so it settles in
  // two or three rounds, or, where the drift steps at a century, alternates between two adjacent
  // years. The true computus year is within one of either, which CANDIDATE_MARGIN covers.
  let estimate = year;

  for (let round = 0; round < ESTIMATE_ROUNDS; round++) {
    const drift =
      rule.computus === "julian"
        ? Math.floor(estimate / 100) - Math.floor(estimate / 400) - 2
        : 0;
    const next =
      year -
      Math.floor(
        (rule.offsetDays + EASTER_DAY_OF_YEAR + drift) / MEAN_YEAR_DAYS,
      );

    if (next === estimate) {
      break;
    }
    estimate = next;
  }

  const days: number[] = [];

  for (
    let computusYear = estimate - CANDIDATE_MARGIN;
    computusYear <= estimate + CANDIDATE_MARGIN;
    computusYear++
  ) {
    const easter = easterEpochDay(computusYear, rule.computus);
    const day = easter === null ? NaN : easter + rule.offsetDays;

    if (day >= first && day <= last) {
      days.push(day);
    }
  }

  return days;
}

/** Epoch days of a calendar-fixed date whose ISO date lies in `[first, last]`. */
function calendarFixedDays(
  rule: Extract<ResolvedHolidayRule, { kind: "calendarFixed" }>,
  first: number,
  last: number,
): number[] {
  const yearOf = (day: number): number =>
    calendarFieldsOf(
      Temporal.PlainDate.from(isoDateString(day)),
      rule.calendarId,
    ).year;
  const firstYear = yearOf(first);
  const lastYear = yearOf(last);

  if (lastYear - firstYear >= MAX_CALENDAR_YEARS) {
    throw new RangeError(
      "a year spans more calendar years than any calendar has",
    );
  }

  const days: number[] = [];

  for (let calendarYear = firstYear; calendarYear <= lastYear; calendarYear++) {
    // Every year here holds a date of the window, so none lies wholly outside Temporal's range: a
    // date beyond a limit is null, never a throw.
    // A day counted from the end needs that year's month length; a day from the start does not,
    // and a month that lacks it gives a null date.
    const dayOfMonth =
      rule.day > 0
        ? rule.day
        : dayFromStart(
            rule.day,
            daysInCalendarMonth(rule.calendarId, calendarYear, rule.monthCode),
          );

    if (dayOfMonth === null) {
      continue;
    }

    const date = calendarDateFromMonthCode(
      rule.calendarId,
      calendarYear,
      rule.monthCode,
      dayOfMonth,
    );
    const day = date === null ? NaN : epochDayOfDate(date);

    if (day >= first && day <= last) {
      days.push(day);
    }
  }

  return days;
}

/** The epoch day of a date a caller's function answered; anything but a strict ISO date throws. */
function answeredDay(value: unknown): number {
  const day = holidayEpochDay(value);

  if (day === null) {
    throw new RangeError("a holiday rule function did not answer an ISO date");
  }

  return day;
}

/** The calendar year `convertDate` reads for `day`; anything but a safe integer throws. */
function answeredYear(
  convertDate: (value: string) => unknown,
  day: number,
): number {
  const date = convertDate(isoDateString(day));
  const year = isObject(date) ? (date as { year?: unknown }).year : undefined;

  // Past 2**53 a year counted up by one stays the same, and a loop over years would not end.
  if (!Number.isSafeInteger(year)) {
    throw new RangeError("convertDate did not answer a calendar year");
  }

  return year as number;
}

/**
 * Epoch days in `[first, last]` of a `computedFixed` rule. `convertDate` names the calendar years
 * of the two ends, and `buildDate` gives the date of each of them, or `""` when that year has
 * none. A date it gives must lie in the year asked for: one in a neighbouring year would leave
 * that year's holiday unseen. A window of at most one ISO year touches at most
 * `MAX_CALENDAR_YEARS` calendar years, so this is at most five calls of `convertDate` and three of
 * `buildDate`.
 */
function computedFixedDays(
  rule: Extract<ResolvedHolidayRule, { kind: "computedFixed" }>,
  first: number,
  last: number,
): number[] {
  const firstYear = answeredYear(rule.convertDate, first);
  const lastYear = answeredYear(rule.convertDate, last);

  if (!(lastYear >= firstYear && lastYear - firstYear < MAX_CALENDAR_YEARS)) {
    throw new RangeError("convertDate did not answer consecutive years");
  }

  const days: number[] = [];

  for (let calendarYear = firstYear; calendarYear <= lastYear; calendarYear++) {
    const value = rule.buildDate(calendarYear);

    // The calendar lacks that date that year: skipped, never moved (RFC 7529 §4.1, `SKIP=OMIT`).
    if (value === "") {
      continue;
    }

    const day = answeredDay(value);

    if (answeredYear(rule.convertDate, day) !== calendarYear) {
      throw new RangeError("buildDate answered a date of another year");
    }

    if (day >= first && day <= last) {
      days.push(day);
    }
  }

  return ascending(days);
}

/**
 * Epoch days in `[first, last]` of a `computedCycle` rule: ask for the next date, then ask again
 * from the day after it. Each answer is later than the one before, and at most `MAX_CYCLE_DATES`
 * are asked for.
 */
function computedCycleDays(
  rule: Extract<ResolvedHolidayRule, { kind: "computedCycle" }>,
  first: number,
  last: number,
): number[] {
  const days: number[] = [];
  let asked = first;

  for (let count = 0; count < MAX_CYCLE_DATES && asked <= last; count++) {
    const day = answeredDay(rule.nextDate(isoDateString(asked)));

    if (day < asked) {
      throw new RangeError("nextDate answered a date before the one asked");
    }

    if (day > last) {
      break;
    }

    days.push(day);
    asked = day + 1;
  }

  return days;
}

/** `fixed`: the day when the month has it that year (RFC 5545 §3.3.10 / RFC 7529 §4.1: skipped, never clamped). */
function fixedDays(
  rule: Extract<ResolvedHolidayRule, { kind: "fixed" }>,
  year: number,
  first: number,
  last: number,
): number[] {
  const length =
    rule.month === 2 && !isLeapYear(year) ? 28 : maxDayOfMonth(rule.month);
  const dayOfMonth = dayFromStart(rule.day, length);

  if (dayOfMonth === null) {
    return [];
  }

  const day = epochDayOf(year, rule.month, dayOfMonth);

  return day >= first && day <= last ? [day] : [];
}

function nthWeekdayDays(
  rule: Extract<ResolvedHolidayRule, { kind: "nthWeekday" }>,
  year: number,
  first: number,
  last: number,
): number[] {
  const day = nthWeekdayEpochDay(year, rule.month, rule.weekday, rule.n);

  return day !== null && day >= first && day <= last ? [day] : [];
}

/** The listed dates inside `[first, last]`: a binary search to the start, then a scan. */
function listedDays(days: Int32Array, first: number, last: number): number[] {
  const found: number[] = [];

  for (
    let index = lowerBound(days, first);
    index < days.length && days[index] <= last;
    index++
  ) {
    found.push(days[index]);
  }

  return found;
}

/** The occurrences of a rule whose unshifted date lies in ISO `year`, as epoch days in ascending order. */
function occurrences(
  rule: ResolvedHolidayRule,
  year: number,
  first: number,
  last: number,
): number[] {
  switch (rule.kind) {
    case "fixed":
      return fixedDays(rule, year, first, last);
    case "nthWeekday":
      return nthWeekdayDays(rule, year, first, last);
    case "easterRelative":
      return easterRelativeDays(rule, year, first, last);
    case "calendarFixed":
      return calendarFixedDays(rule, first, last);
    case "computedFixed":
      return computedFixedDays(rule, first, last);
    case "computedCycle":
      return computedCycleDays(rule, first, last);
    case "dates":
      return listedDays(rule.days, first, last);
  }
}

/**
 * The occurrences of a rule whose unshifted date lies in ISO `year` (an integer in
 * -271821..275760) and in `[from, to]`, ascending. A year wholly outside `[from, to]` has none, and
 * a computed rule's functions are not called for it.
 */
function occurrencesInYear(
  rule: ResolvedHolidayRule,
  year: number,
  from = MIN_EPOCH_DAY,
  to = MAX_EPOCH_DAY,
): number[] {
  const first = Math.max(epochDayOf(year, 1, 1), from);
  const last = Math.min(epochDayOf(year, 12, 31), to);

  return first <= last ? occurrences(rule, year, first, last) : [];
}

/** The policy of a rule that can move its occurrences, or `null` for a rule that never moves. */
function policyOf(rule: ResolvedHolidayRule): Observed {
  return hasPolicy(rule) ? rule.policy : null;
}

/** True when `policy` walks an occurrence on `day` to the next working day. */
function walksOn(policy: ResolvedObservancePolicy, day: number): boolean {
  return policy[isoWeekdayOf(day)] === "nextWorkingDay";
}

/**
 * The observed day of one occurrence, a walk starting after `walkedTo` and passing over the days
 * in `staying`: `null` when the shift fails, `undefined` when `skipOutOfRange` drops the day.
 * Otherwise a walk that leaves Temporal's range throws a `RangeError`.
 */
function shiftedDay(
  day: number,
  policy: ResolvedObservancePolicy,
  calendar: ResolvedBusinessCalendar | null,
  walkedTo: number,
  staying: ReadonlySet<number>,
  skipOutOfRange: boolean,
): number | null | undefined {
  const walks = walksOn(policy, day);

  try {
    let moved = observedEpochDay(
      day,
      policy,
      calendar,
      Math.max(day, walkedTo),
    );

    // Only walking days come with a `staying` set.
    while (moved !== null && staying.has(moved)) {
      moved = observedEpochDay(day, policy, calendar, moved);
    }

    // `{ next }` and `{ previous }` fail only by leaving the range; a `nextWorkingDay` walk that
    // fails inside it (no calendar, too many steps) fails in every year.
    return moved === null && skipOutOfRange && !walks ? undefined : moved;
  } catch (error) {
    if (skipOutOfRange && error instanceof RangeError) {
      return undefined;
    }

    throw error;
  }
}

/** A `staying` set with no dates, shared so that no call allocates one. */
const NO_DAYS: ReadonlySet<number> = new Set();

/**
 * The observed day of each of `days`, occurrences under `policy`, or `null` when a shift fails
 * (no calendar for `nextWorkingDay`, out of range, or longer than `maxShiftDays`). Throws a
 * `RangeError` when a walk leaves Temporal's range.
 *
 * Two dates of one rule that walk take a day each, as two rules on one day do: a walk starts after
 * the rule's last walked day (`walkedTo`) and passes over the rule's own dates in `staying`.
 *
 * With `skipOutOfRange` a day whose observed day leaves Temporal's range is dropped instead of
 * failing the call (a walk that passes the limit counts the same way). A caller sets it for a
 * margin year, whose days can never fall inside the window it is building.
 */
function observedDays(
  days: readonly number[],
  policy: ResolvedObservancePolicy,
  calendar: ResolvedBusinessCalendar | null,
  maxShiftDays: number,
  skipOutOfRange: boolean,
  staying: ReadonlySet<number> = NO_DAYS,
  walkedTo = -Infinity,
): number[] | null {
  const observed: number[] = [];

  let taken = walkedTo;

  for (const day of days) {
    const moved = shiftedDay(
      day,
      policy,
      calendar,
      taken,
      staying,
      skipOutOfRange,
    );

    if (moved === undefined) {
      continue;
    }

    if (moved === null || !(Math.abs(moved - day) <= maxShiftDays)) {
      return null;
    }

    if (walksOn(policy, day)) {
      taken = moved;
    }

    observed.push(moved);
  }

  return observed;
}

/** True when `policy` moves some weekday back, so a later date can be observed earlier. */
function movesBack(policy: Observed): boolean {
  return (
    policy?.some(
      (shift) => typeof shift === "object" && "previous" in shift,
    ) === true
  );
}

/** `days` split into those `policy` walks to the next working day and the rest. */
function splitWalks(
  days: readonly number[],
  policy: ResolvedObservancePolicy,
): { walks: number[]; others: number[] } {
  return {
    walks: days.filter((day) => walksOn(policy, day)),
    others: days.filter((day) => !walksOn(policy, day)),
  };
}

/** `days` sorted without repeats, as a plain array. */
function ascending(days: readonly number[]): number[] {
  return Array.from(sortedUnique(Int32Array.from(days)));
}

function sameDays(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) {
    return false;
  }

  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) {
      return false;
    }
  }

  return true;
}

/**
 * The furthest a `nextWorkingDay` shift may move a holiday when a calendar is built, and in
 * `holidayDates` for a computed rule (GMT rule).
 */
const MAX_SHIFT_DAYS = 31;

/** How far before an ISO year `holidayDates` reads a computed rule that walks. */
const WALK_LOOK_BACK_DAYS = 2 * MAX_SHIFT_DAYS;

/** How far after it: a walk's furthest day, plus a `{ previous }` shift back onto it. */
const WALK_LOOK_AHEAD_DAYS = MAX_SHIFT_DAYS + MAX_WEEKDAY_SHIFT_DAYS;

type ComputedRule = Extract<
  ResolvedHolidayRule,
  { kind: "computedFixed" | "computedCycle" }
>;

function isComputed(rule: ResolvedHolidayRule): rule is ComputedRule {
  return rule.kind === "computedFixed" || rule.kind === "computedCycle";
}

/**
 * The observed days of ISO `year`'s occurrences of a computed rule that walks. A caller's dates
 * can be days apart, so walks of the year before, and dates of the years either side that stay,
 * move them: those are read too.
 *
 * Walks from still earlier cannot be read. None is longer than `MAX_SHIFT_DAYS`, so they end
 * before the look-back's day `MAX_SHIFT_DAYS`. The walks are run twice, with those days open and
 * with all of them taken; the truth lies between (linear probing only moves later as more days
 * are taken), so equal answers are the answer and different ones give `null`.
 */
function computedWalkDays(
  rule: ComputedRule,
  policy: ResolvedObservancePolicy,
  year: number,
  calendar: ResolvedBusinessCalendar | null,
  maxShiftDays: number,
  skipOutOfRange: boolean,
): number[] | null {
  const low = Math.max(
    epochDayOf(year, 1, 1) - WALK_LOOK_BACK_DAYS,
    MIN_EPOCH_DAY,
  );
  const yearLast = Math.min(epochDayOf(year, 12, 31), MAX_EPOCH_DAY);
  // A later date blocks a walk of this year only when a walk lands past the year, or when
  // `{ previous }` moves it back into the year: otherwise it is not asked for.
  const nearHigh = Math.min(
    yearLast + (movesBack(policy) ? MAX_WEEKDAY_SHIFT_DAYS : 0),
    MAX_EPOCH_DAY,
  );
  const farHigh = Math.min(yearLast + WALK_LOOK_AHEAD_DAYS, MAX_EPOCH_DAY);
  const read = (at: number, high: number) =>
    isIntegerIn(at, MIN_YEAR, MAX_YEAR)
      ? splitWalks(occurrencesInYear(rule, at, low, high), policy)
      : { walks: [], others: [] };
  const before = read(year - 1, nearHigh);
  const own = read(year, nearHigh);
  const stay = (days: number[], skip: boolean) =>
    observedDays(days, policy, null, maxShiftDays, skip);
  const ownStays = stay(own.others, skipOutOfRange);

  if (ownStays === null) {
    return null;
  }

  const walkWith = (high: number): number[] | null => {
    const otherStays = stay(
      [...before.others, ...read(year + 1, high).others],
      true,
    );

    if (otherStays === null) {
      return null;
    }

    const staying = new Set([...ownStays, ...otherStays]);
    const walkFrom = (taken: number, limit: number): number[] | null => {
      const earlier = observedDays(
        before.walks,
        policy,
        calendar,
        limit,
        true,
        staying,
        taken,
      );

      return earlier === null
        ? null
        : observedDays(
            own.walks,
            policy,
            calendar,
            limit,
            skipOutOfRange,
            staying,
            earlier.at(-1) ?? taken,
          );
    };
    const walked = walkFrom(-Infinity, Math.min(maxShiftDays, MAX_SHIFT_DAYS));

    if (walked === null || low === MIN_EPOCH_DAY) {
      return walked;
    }

    const latest = walkFrom(low + MAX_SHIFT_DAYS - 1, Infinity);

    return latest !== null && sameDays(walked, latest) ? walked : null;
  };
  let walked = walkWith(nearHigh);

  if (walked !== null && (walked.at(-1) ?? low) > yearLast) {
    walked = walkWith(farHigh);
  }

  return walked === null ? null : ascending([...ownStays, ...walked]);
}

/**
 * The observed day of each occurrence of the rule whose unshifted date lies in ISO `year` (the
 * occurrence itself when its policy does not move it), sorted, without repeats. Returns `null`
 * when a shift fails (no calendar for `nextWorkingDay`, out of range, or longer than
 * `maxShiftDays`), or as in `computedWalkDays`. Throws a `RangeError` when a calendar cannot be
 * read or a walk leaves Temporal's range. `year` outside -271821..275760 gives `[]`.
 * `skipOutOfRange` is as in `observedDays`.
 */
export function holidayEpochDays(
  rule: ResolvedHolidayRule,
  year: number,
  calendar: ResolvedBusinessCalendar | null,
  maxShiftDays = Infinity,
  skipOutOfRange = false,
): number[] | null {
  if (!isIntegerIn(year, MIN_YEAR, MAX_YEAR)) {
    return [];
  }

  const found = occurrencesInYear(rule, year);
  const policy = policyOf(rule);

  if (policy === null) {
    return found;
  }

  const shift = (days: number[], staying?: ReadonlySet<number>) =>
    observedDays(days, policy, calendar, maxShiftDays, skipOutOfRange, staying);

  // One date has nothing to be split from. A computed rule that walks reads other years too.
  if (found.length < 2 && !isComputed(rule)) {
    return shift(found);
  }

  const { walks, others } = splitWalks(found, policy);

  if (isComputed(rule) && walks.length > 0) {
    return computedWalkDays(
      rule,
      policy,
      year,
      calendar,
      maxShiftDays,
      skipOutOfRange,
    );
  }

  const stayed = shift(others);

  if (stayed === null) {
    return null;
  }

  const walked = shift(walks, new Set(stayed));

  return walked === null ? null : ascending([...stayed, ...walked]);
}
/** The fewest days in a year, so the margin bound below holds whichever years it spans. */
const DAYS_PER_YEAR = 365;

/** One expanded year's `nextWorkingDay` occurrences of a rule, waiting for the calendar. */
type PendingWalks = { days: number[]; margin: boolean };

/** A rule's policy and its pending walks, year by year. */
type WalkingRule = { policy: ResolvedObservancePolicy; years: PendingWalks[] };

/**
 * How far outside the window a computed rule's dates can still change it: every walking rule can
 * carry a change `MAX_SHIFT_DAYS` on, and without one only the rule's own shift reaches in.
 */
function reachOf(policy: Observed, calendarRules: number): number {
  if (calendarRules > 0) {
    return MAX_SHIFT_DAYS * (calendarRules + 1);
  }

  return policy?.some((shift) => shift !== undefined)
    ? MAX_WEEKDAY_SHIFT_DAYS
    : 0;
}

/** The ISO years and epoch days one build expands. */
type Expansion = {
  from: number;
  to: number;
  firstYear: number;
  lastYear: number;
  calendarRules: number;
  windowFirst: number;
  windowLast: number;
};

/** The span of a rule read for whole years. */
const EVERY_DAY = [MIN_EPOCH_DAY, MAX_EPOCH_DAY] as const;

/**
 * The span of a computed rule's dates to read; any other rule is read for whole years. Walks and
 * `{ next }` only move later, so only a `{ previous }` shift brings a later date back.
 */
function spanOf(
  rule: ResolvedHolidayRule,
  { calendarRules, windowFirst, windowLast }: Expansion,
): readonly [number, number] {
  if (!isComputed(rule)) {
    return EVERY_DAY;
  }

  return [
    Math.max(windowFirst - reachOf(rule.policy, calendarRules), MIN_EPOCH_DAY),
    Math.min(
      windowLast + (movesBack(rule.policy) ? MAX_WEEKDAY_SHIFT_DAYS : 0),
      MAX_EPOCH_DAY,
    ),
  ];
}

/**
 * Expands one rule: its days that do not walk go into `placed`, its walking days are returned,
 * year by year. `null` when a shift fails.
 */
function expandRule(
  rule: ResolvedHolidayRule,
  expansion: Expansion,
  placed: number[],
): PendingWalks[] | null {
  const { from, to, firstYear, lastYear } = expansion;
  const policy = policyOf(rule);
  const [low, high] = spanOf(rule, expansion);
  const pending: PendingWalks[] = [];

  for (let year = firstYear; year <= lastYear; year++) {
    const found = occurrencesInYear(rule, year, low, high);
    const margin = year < from || year > to;

    if (policy === null) {
      placed.push(...found);
      continue;
    }

    const { walks, others } = splitWalks(found, policy);
    const moved = observedDays(others, policy, null, MAX_SHIFT_DAYS, margin);

    if (moved === null) {
      return null;
    }

    placed.push(...moved);

    if (walks.length > 0) {
      pending.push({ days: walks, margin });
    }
  }

  return pending;
}

/**
 * Pass 2: every rule's walks, in list order, each rule against the days placed before it.
 * `taken` is the latest day counted as already closed for walks. Returns all closed days, sorted,
 * or `null` when a walk fails or exceeds `limit`.
 */
function walkRules(
  walking: readonly WalkingRule[],
  weekend: Set<number>,
  unwalked: readonly number[],
  taken: number,
  limit: number,
): Int32Array | null {
  // With no walks nothing is added, so the days need no copy.
  if (walking.length === 0) {
    return sortedUnique(Int32Array.from(unwalked));
  }

  const placed = [...unwalked];

  for (const { policy, years } of walking) {
    const calendar = resolveParts(
      weekend,
      sortedUnique(Int32Array.from(placed)),
    );

    let walkedTo = taken;

    for (const { days, margin } of years) {
      const walked = observedDays(
        days,
        policy,
        calendar,
        limit,
        // A walk taken past Temporal's range by days only supposed closed is outside any window.
        margin || limit === Infinity,
        undefined,
        walkedTo,
      );

      if (walked === null) {
        return null;
      }

      walkedTo = walked.at(-1) ?? walkedTo;
      placed.push(...walked);
    }
  }

  return sortedUnique(Int32Array.from(placed));
}

/** The part of `days`, sorted, inside `[first, last]`. */
function within(days: Int32Array, first: number, last: number): Int32Array {
  return days.subarray(lowerBound(days, first), lowerBound(days, last + 1));
}

/** `walking` without the dates before `first`. */
function walksFrom(
  walking: readonly WalkingRule[],
  first: number,
): WalkingRule[] {
  return walking.map(({ policy, years }) => ({
    policy,
    years: years.map(({ days, margin }) => ({
      days: days.filter((day) => day >= first),
      margin,
    })),
  }));
}

/**
 * Epoch days of every holiday the rules produce in years `from`..`to` (integers in
 * -271821..275760, `from <= to`, as the caller checks), sorted without repeats; only the result
 * is clipped to the window and to Temporal's range. Returns `null` when a shift fails or exceeds
 * `MAX_SHIFT_DAYS` (in any expanded year) or a shift inside the window leaves Temporal's range.
 * Throws a `RangeError` when a calendar cannot be read.
 *
 * Two passes, so the order of `rules` never changes which days are closed:
 *
 * 1. Every occurrence that does not walk is placed: unmoved, or moved by `{ next }` or
 *    `{ previous }`, which never read the calendar.
 * 2. The `nextWorkingDay` occurrences walk, rule by rule, each to the first day after it that is
 *    neither a weekend day nor a holiday placed so far. A walk never lands on another holiday.
 *
 * The days pass 2 closes are those of linear probing, which do not depend on the order of the
 * walks (Knuth, *TAOCP* vol. 3, §6.4). Only which walk takes which day does, and so the length
 * of each shift: rules walk in list order, which a shift over 31 days can expose only through a
 * run of 31 closed days.
 *
 * A rule's own walks can meet only when its dates are fewer than `MAX_SHIFT_DAYS` apart. No other
 * kind's dates are under 353 days apart and GMT's shortest cycle, the 35-day weton, is longer
 * than the longest shift, so only a caller's function can do it. Such walks take a day each, as
 * two rules on one day do: each starts after the rule's last walked day, where a calendar holding
 * that day would have sent it, so one calendar per walking rule still serves all its years.
 *
 * Margin. Years `to + 1` are expanded after the window: walks only move forward, and
 * `previous`/`next` shifts never read the calendar. Before the window `M` years are expanded,
 * `M = max(1, ceil(31 * (K + 1) / 365))` with `K` the rules that read the calendar. Each such
 * rule walks once, against the days placed before it, so it can push a changed day at most 31
 * days later, once; a change that starts in year
 * `from - M - 1` (never expanded) moves at most 31 * (K + 1) days, which stays before `from`
 * while `31 * (K + 1) <= 365 * M`. `M` is 1 for ten rules or fewer. In a margin year an observed
 * day outside Temporal's range is dropped, since it could never fall in the window.
 *
 * A computed rule's functions are asked for the window alone, so a calendar with a short range
 * answers for every year it covers. The window grows backwards by the reach of a shift
 * (31 * (K + 1) days when a rule walks, otherwise 6 days for a `next` or `previous` shift) and
 * forwards by 6 days only for a `previous` shift.
 *
 * Unseen dates. A caller's dates can be days apart, which the margin proof above does not cover.
 * With a computed rule, walks of unread dates are taken to end within `MAX_SHIFT_DAYS`, so before
 * day `MAX_SHIFT_DAYS` of the look-back. Pass 2 runs again with all those days taken; the truth
 * lies between the two runs, so a window they disagree on gives `null`.
 *
 * Loop bound: rules x at most 400 + M + 1 years, plus one calendar per rule that uses
 * `nextWorkingDay` (two with a computed rule). A year of a `computedFixed` rule calls
 * `convertDate` at most five times and `buildDate` three; a year of a `computedCycle` rule calls
 * `nextDate` at most 366 times.
 */
export function buildHolidayEpochDays(
  rules: readonly ResolvedHolidayRule[],
  weekend: Set<number>,
  from: number,
  to: number,
): Int32Array | null {
  const calendarRules = rules.filter(ruleNeedsCalendar).length;
  const margin = Math.max(
    1,
    Math.ceil((MAX_SHIFT_DAYS * (calendarRules + 1)) / DAYS_PER_YEAR),
  );
  const expansion: Expansion = {
    from,
    to,
    firstYear: Math.max(from - margin, MIN_YEAR),
    lastYear: Math.min(to + 1, MAX_YEAR),
    calendarRules,
    windowFirst: Math.max(epochDayOf(from, 1, 1), MIN_EPOCH_DAY),
    windowLast: Math.min(epochDayOf(to, 12, 31), MAX_EPOCH_DAY),
  };
  const { windowFirst, windowLast } = expansion;
  const placed: number[] = [];
  const walking: WalkingRule[] = [];

  for (const rule of rules) {
    const years = expandRule(rule, expansion, placed);
    const policy = policyOf(rule);

    if (years === null) {
      return null;
    }

    if (policy !== null && years.length > 0) {
      walking.push({ policy, years });
    }
  }

  const all = walkRules(walking, weekend, placed, -Infinity, MAX_SHIFT_DAYS);

  if (all === null) {
    return null;
  }

  const closed = within(all, windowFirst, windowLast);
  const low = windowFirst - reachOf(null, calendarRules);

  if (walking.length > 0 && low > MIN_EPOCH_DAY && rules.some(isComputed)) {
    const latest = walkRules(
      walksFrom(walking, low),
      weekend,
      placed,
      low + MAX_SHIFT_DAYS - 1,
      Infinity,
    );

    if (
      latest === null ||
      !sameDays(closed, within(latest, windowFirst, windowLast))
    ) {
      return null;
    }
  }

  return closed;
}
