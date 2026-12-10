import { afterEach, beforeEach, vi } from "vitest";
import { buildBusinessCalendar } from "../calendar/rules/buildBusinessCalendar";
import { holidayDates } from "../calendar/rules/holidayDates";
import { isValidHolidayRule } from "../calendar/validate/isValidHolidayRule";
import { Temporal } from "../internal/temporal";
import { compareDurations } from "../duration/compare/compareDurations";
import { normalizeDuration } from "../duration/normalize/normalizeDuration";
import { totalDuration } from "../duration/calculate/totalDuration";
import { addZoned } from "../zoned/calculate/addZoned";
import { diffZoned } from "../zoned/calculate/diffZoned";
import { diffZonedAsDuration } from "../zoned/calculate/diffZonedAsDuration";
import { subtractZoned } from "../zoned/calculate/subtractZoned";
import { convertZonedToCalendar } from "../zoned/convert/convertZonedToCalendar";
import { intervalContainsZoned } from "../zoned/interval/intervalContainsZoned";
import { intervalCountZoned } from "../zoned/interval/intervalCountZoned";
import { intervalFromDurationZoned } from "../zoned/interval/intervalFromDurationZoned";
import { intervalLengthZoned } from "../zoned/interval/intervalLengthZoned";
import { splitIntervalByUnitZoned } from "../zoned/interval/splitIntervalByUnitZoned";
import { isValidCalendarZonedDateTime } from "../zoned/validate/isValidCalendarZonedDateTime";
import { addDate } from "../plain/calculate/addDate";
import { diffDate } from "../plain/calculate/diffDate";
import { diffDateAsDuration } from "../plain/calculate/diffDateAsDuration";
import { subtractDate } from "../plain/calculate/subtractDate";
import { buildCalendarDateFromYear } from "../plain/convert/buildCalendarDateFromYear";
import { convertDateToCalendar } from "../plain/convert/convertDateToCalendar";
import { intervalCountDate } from "../plain/interval/intervalCountDate";
import { intervalDivideEquallyDate } from "../plain/interval/intervalDivideEquallyDate";
import { intervalFromDurationDate } from "../plain/interval/intervalFromDurationDate";
import { intervalLengthDate } from "../plain/interval/intervalLengthDate";
import { splitIntervalByUnitDate } from "../plain/interval/splitIntervalByUnitDate";
import { parseDayFromCalendarDate } from "../plain/parse/parseDayFromCalendarDate";
import { parseEraFromCalendarDate } from "../plain/parse/parseEraFromCalendarDate";
import { parseEraYearFromCalendarDate } from "../plain/parse/parseEraYearFromCalendarDate";
import { parseMonthCodeFromCalendarDate } from "../plain/parse/parseMonthCodeFromCalendarDate";
import { parseYearFromCalendarDate } from "../plain/parse/parseYearFromCalendarDate";
import { isValidCalendarDate } from "../plain/validate/isValidCalendarDate";
import {
  LUNISOLAR_ADD_ROWS,
  LUNISOLAR_FIELD_ROWS,
  LUNISOLAR_UNTIL_ROWS,
} from "./lunisolarRows";

/*
 * runtime-workarounds step 4 names `chinese` and `dangi` as the one calendar pair GMT computes
 * itself: a PlainDate in either must never reach a host or polyfill calendar read or calendar
 * operation (the host's ICU data is wrong for some years, so a read would answer from it).
 *
 * This file spies on the Temporal implementation in use (the polyfill, or the host's own under
 * `vitest.native.config.ts`) and fails any calendar-dependent getter or operation called on a
 * `chinese` or `dangi` value. Allowed: `withCalendar`, `toString`, `calendarId`, comparison, the
 * ISO fields of `date.withCalendar("iso8601")`, and `add`/`subtract` of days or weeks. Every call
 * below also asserts its value, so a function that avoided the host by returning nonsense fails.
 */

const LUNISOLAR = new Set(["chinese", "dangi"]);

const GETTERS = [
  "year",
  "month",
  "monthCode",
  "day",
  "era",
  "eraYear",
  "daysInMonth",
  "daysInYear",
  "monthsInYear",
  "inLeapYear",
  "dayOfYear",
  "weekOfYear",
  "yearOfWeek",
  "daysInWeek",
] as const;
const OPERATIONS = ["until", "since", "with"] as const;
const ARITHMETIC = ["add", "subtract"] as const;

const READ_TYPES = ["PlainDate", "PlainDateTime", "ZonedDateTime"] as const;

/** Whether a duration argument carries a years or months amount. */
function hasCalendarUnits(duration: unknown): boolean {
  if (duration instanceof Temporal.Duration) {
    return duration.years !== 0 || duration.months !== 0;
  }
  if (typeof duration === "object" && duration !== null) {
    const { years, months } = duration as { years?: number; months?: number };
    return (years ?? 0) !== 0 || (months ?? 0) !== 0;
  }
  return (
    typeof duration === "string" && /[YM]/.test(duration.split("T")[0] ?? "")
  );
}

const reads: string[] = [];

function spy(
  proto: object,
  name: string,
  kind: "get" | "value",
  forbidden: (self: { calendarId: string }, args: unknown[]) => boolean,
): void {
  const descriptor = Object.getOwnPropertyDescriptor(proto, name);
  if (descriptor === undefined) return;
  const original = (kind === "get" ? descriptor.get : descriptor.value) as (
    this: { calendarId: string },
    ...args: unknown[]
  ) => unknown;
  const guard = function (this: { calendarId: string }, ...args: unknown[]) {
    if (LUNISOLAR.has(this.calendarId) && forbidden(this, args)) {
      reads.push(`${this.calendarId}.${name}`);
    }
    return original.apply(this, args);
  };
  Object.defineProperty(proto, name, {
    ...descriptor,
    ...(kind === "get" ? { get: guard } : { value: guard }),
  });
}

const restore: Array<() => void> = [];

/** Whether a `relativeTo` option names a `chinese` or `dangi` value. */
function lunisolarRelativeTo(options: unknown): boolean {
  const relativeTo =
    typeof options === "object" && options !== null
      ? (options as { relativeTo?: { calendarId?: string } }).relativeTo
      : undefined;
  return LUNISOLAR.has(relativeTo?.calendarId ?? "");
}

/** Spies on a `Duration` method that reads its `relativeTo`'s calendar. */
function spyDuration(
  target: object,
  name: "total" | "round" | "compare",
  optionsIndex: number,
): void {
  const descriptor = Object.getOwnPropertyDescriptor(target, name);
  if (descriptor === undefined) return;
  const original = descriptor.value as (...args: unknown[]) => unknown;
  restore.push(() => {
    Object.defineProperty(target, name, descriptor);
  });
  Object.defineProperty(target, name, {
    ...descriptor,
    value: function (this: unknown, ...args: unknown[]) {
      if (lunisolarRelativeTo(args[optionsIndex])) {
        reads.push(`Duration.${name}`);
      }
      return original.apply(this, args);
    },
  });
}

/** Spies on `PlainDate.from` given a property bag that names `chinese` or `dangi`. */
function spyPlainDateFrom(): void {
  const descriptor = Object.getOwnPropertyDescriptor(
    Temporal.PlainDate,
    "from",
  );
  if (descriptor === undefined) return;
  const original = descriptor.value as (...args: unknown[]) => unknown;
  restore.push(() => {
    Object.defineProperty(Temporal.PlainDate, "from", descriptor);
  });
  Object.defineProperty(Temporal.PlainDate, "from", {
    ...descriptor,
    value: function (this: unknown, ...args: unknown[]) {
      const bag = args[0] as { calendar?: unknown } | string;
      if (
        typeof bag === "object" &&
        bag !== null &&
        LUNISOLAR.has(String(bag.calendar))
      ) {
        reads.push("PlainDate.from(bag)");
      }
      return original.apply(this, args);
    },
  });
}

beforeEach(() => {
  reads.length = 0;
  for (const type of READ_TYPES) {
    const proto = Temporal[type].prototype as object;
    for (const name of [...GETTERS, ...OPERATIONS, ...ARITHMETIC]) {
      const descriptor = Object.getOwnPropertyDescriptor(proto, name);
      if (descriptor === undefined) continue;
      restore.push(() => {
        Object.defineProperty(proto, name, descriptor);
      });
    }
    for (const name of GETTERS) spy(proto, name, "get", () => true);
    for (const name of OPERATIONS) spy(proto, name, "value", () => true);
    for (const name of ARITHMETIC) {
      spy(proto, name, "value", (_self, args) => hasCalendarUnits(args[0]));
    }
  }
  spyPlainDateFrom();
  for (const name of ["toPlainYearMonth", "toPlainMonthDay"] as const) {
    const proto = Temporal.PlainDate.prototype as object;
    const descriptor = Object.getOwnPropertyDescriptor(proto, name);
    if (descriptor === undefined) continue;
    restore.push(() => {
      Object.defineProperty(proto, name, descriptor);
    });
    spy(proto, name, "value", () => true);
  }
  spyDuration(Temporal.Duration.prototype, "total", 0);
  spyDuration(Temporal.Duration.prototype, "round", 0);
  spyDuration(Temporal.Duration, "compare", 2);
});

afterEach(() => {
  for (const undo of restore.splice(0).reverse()) undo();
  vi.restoreAllMocks();
});

const tagged = (iso: string, calendar: string): string =>
  `${iso}[u-ca=${calendar}]`;

describe("chinese and dangi never reach a host calendar read", () => {
  it.each(LUNISOLAR_FIELD_ROWS)(
    "reads the fields of $iso in $calendar",
    ({ calendar, iso, year, monthCode, day }) => {
      const value = tagged(iso, calendar);
      expect([
        parseYearFromCalendarDate(value),
        parseMonthCodeFromCalendarDate(value),
        parseDayFromCalendarDate(value),
        parseEraFromCalendarDate(value),
        parseEraYearFromCalendarDate(value),
        isValidCalendarDate(value),
        convertDateToCalendar(iso, calendar),
      ]).toEqual([String(year), monthCode, String(day), "", "", true, value]);
      expect(reads).toEqual([]);
    },
  );

  it.each(LUNISOLAR_ADD_ROWS)(
    "adds to $start in $calendar: $label ($overflow)",
    ({ calendar, start, duration, overflow, expected }) => {
      const value = tagged(start, calendar);
      const negated = Object.fromEntries(
        Object.entries(duration).map(([unit, amount]) => [unit, -amount]),
      );
      const result = addDate(value, duration, { overflow });
      expect(result).toBe(
        expected === "RangeError" ? "" : tagged(expected, calendar),
      );
      // subtractDate is addDate of the negated duration: the same engine path, the opposite sign.
      expect(subtractDate(value, negated, { overflow })).toBe(result);
      expect(reads).toEqual([]);
    },
  );

  it.each(LUNISOLAR_UNTIL_ROWS)(
    "differs $one to $two in $calendar by $largestUnit: $label",
    ({ calendar, one, two, largestUnit, expected }) => {
      expect(
        diffDateAsDuration(
          tagged(one, calendar),
          tagged(two, calendar),
          largestUnit,
        ),
      ).toBe(Temporal.Duration.from(expected).toString());
      expect(reads).toEqual([]);
    },
  );

  it.each`
    calendar     | one             | two             | unit       | expected
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-10"} | ${"month"} | ${5}
    ${"chinese"} | ${"2024-02-10"} | ${"2025-01-29"} | ${"month"} | ${12}
    ${"dangi"}   | ${"2027-02-06"} | ${"2027-02-07"} | ${"day"}   | ${1}
  `(
    "diffDate counts whole $unit from $one to $two in $calendar: $expected",
    ({ calendar, one, two, unit, expected }) => {
      expect(diffDate(tagged(one, calendar), tagged(two, calendar), unit)).toBe(
        expected,
      );
      expect(reads).toEqual([]);
    },
  );

  it("diffDateAsDuration rounds a chinese span to the nearest month", () => {
    expect(
      diffDateAsDuration(
        tagged("2024-02-10", "chinese"),
        tagged("2024-07-26", "chinese"),
        "month",
        { smallestUnit: "month", roundingMode: "halfExpand" },
      ),
    ).toBe("P6M");
    expect(reads).toEqual([]);
  });

  it("builds a date from a year, month code and day", () => {
    expect([
      buildCalendarDateFromYear(1917, "M02L", 1, "chinese"),
      buildCalendarDateFromYear(2017, "M02", 1, "dangi"),
      buildCalendarDateFromYear(2024, "M02L", 1, "chinese"),
    ]).toEqual(["1917-03-23[u-ca=chinese]", "2017-02-26[u-ca=dangi]", ""]);
    expect(reads).toEqual([]);
  });

  it("counts, measures, builds and splits intervals in chinese months", () => {
    const start = tagged("2024-02-10", "chinese");
    const end = tagged("2024-07-10", "chinese");
    expect(intervalCountDate(start, end, "month")).toBe(6);
    expect(intervalLengthDate(start, end, "month")).toBeCloseTo(5 + 4 / 29, 12);
    expect(
      intervalFromDurationDate(tagged("2001-06-20", "chinese"), "P1Y", "start"),
    ).toEqual({
      start: tagged("2001-06-20", "chinese"),
      end: tagged("2002-06-09", "chinese"),
    });
    expect(
      splitIntervalByUnitDate(
        start,
        tagged("2024-05-08", "chinese"),
        "month",
        1,
      ),
    ).toEqual([
      { start, end: tagged("2024-03-10", "chinese") },
      {
        start: tagged("2024-03-10", "chinese"),
        end: tagged("2024-04-09", "chinese"),
      },
      {
        start: tagged("2024-04-09", "chinese"),
        end: tagged("2024-05-08", "chinese"),
      },
    ]);
    expect(reads).toEqual([]);
  });

  it.each`
    calendar     | year    | expected
    ${"chinese"} | ${2027} | ${["2027-02-06"]}
    ${"dangi"}   | ${2027} | ${["2027-02-07"]}
    ${"chinese"} | ${1917} | ${["1917-03-23"]}
  `(
    "holiday rules give $expected for $calendar in $year",
    ({ calendar, year, expected }) => {
      const rule = {
        name: "x",
        kind: "calendarFixed" as const,
        calendar,
        monthCode: year === 1917 ? "M02L" : "M01",
        day: 1,
      };
      expect(isValidHolidayRule(rule)).toBe(true);
      expect(holidayDates(rule, year)).toEqual(expected);
      expect(reads).toEqual([]);
    },
  );

  it.each`
    calendar     | expected
    ${"chinese"} | ${["2026-02-17"]}
    ${"dangi"}   | ${["2026-02-17"]}
  `(
    "buildBusinessCalendar expands a $calendar new year rule to $expected",
    ({ calendar, expected }) => {
      const built = buildBusinessCalendar({
        timeZone: "UTC",
        weekend: [6, 7],
        years: { from: 2026, to: 2026 },
        rules: [
          {
            name: "x",
            kind: "calendarFixed",
            calendar,
            monthCode: "M01",
            day: 1,
          },
        ],
      });
      expect(built?.holidays).toEqual(expected);
      expect(reads).toEqual([]);
    },
  );

  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `(
    "intervalDivideEquallyDate splits a $calendar interval into three days",
    ({ calendar }) => {
      const a = tagged("2024-02-10", calendar);
      const b = tagged("2024-02-11", calendar);
      const c = tagged("2024-02-12", calendar);
      const d = tagged("2024-02-13", calendar);
      expect(intervalDivideEquallyDate(a, d, 3)).toEqual([
        { start: a, end: b },
        { start: b, end: c },
        { start: c, end: d },
      ]);
      expect(reads).toEqual([]);
    },
  );
});

const SHANGHAI = "Asia/Shanghai";
const LEAP_MONTH_START = `1917-03-23T10:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
const IN_APRIL = `1917-04-10T15:30:00+08:00[${SHANGHAI}][u-ca=chinese]`;
const LONDON_GAP_START =
  "2024-03-02T01:30:00+00:00[Europe/London][u-ca=chinese]";
const MARCH_1 = `1917-03-01T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
const JULY_1 = `1917-07-01T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
const NEW_YEAR_1917 = `1917-01-23T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
const NEW_YEAR_1918 = `1918-02-11T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
const SEOUL_EVE = "2017-01-27T12:00:00+09:00[Asia/Seoul][u-ca=dangi]";
const SEOUL_NEW_YEAR = "2017-01-28T12:00:00+09:00[Asia/Seoul][u-ca=dangi]";

describe("chinese and dangi zoned values never reach a host calendar read", () => {
  it.each`
    label                            | value               | units                    | options                          | expected
    ${"a month from the leap month"} | ${LEAP_MONTH_START} | ${{ months: 1 }}         | ${undefined}                     | ${`1917-04-21T10:00:00+08:00[${SHANGHAI}][u-ca=chinese]`}
    ${"a year from the leap month"}  | ${LEAP_MONTH_START} | ${{ years: 1 }}          | ${undefined}                     | ${`1918-03-13T10:00:00+08:00[${SHANGHAI}][u-ca=chinese]`}
    ${"days and hours"}              | ${IN_APRIL}         | ${{ days: 3, hours: 2 }} | ${undefined}                     | ${`1917-04-13T17:30:00+08:00[${SHANGHAI}][u-ca=chinese]`}
    ${"hours only"}                  | ${IN_APRIL}         | ${{ hours: 2 }}          | ${undefined}                     | ${`1917-04-10T17:30:00+08:00[${SHANGHAI}][u-ca=chinese]`}
    ${"a month into a London gap"}   | ${LONDON_GAP_START} | ${{ months: 1 }}         | ${undefined}                     | ${"2024-03-31T02:30:00+01:00[Europe/London][u-ca=chinese]"}
    ${"a month into a gap, earlier"} | ${LONDON_GAP_START} | ${{ months: 1 }}         | ${{ disambiguation: "earlier" }} | ${"2024-03-31T00:30:00+00:00[Europe/London][u-ca=chinese]"}
    ${"a month into a gap, reject"}  | ${LONDON_GAP_START} | ${{ months: 1 }}         | ${{ disambiguation: "reject" }}  | ${""}
    ${"a dangi year"}                | ${SEOUL_NEW_YEAR}   | ${{ years: 1 }}          | ${undefined}                     | ${"2018-02-16T12:00:00+09:00[Asia/Seoul][u-ca=dangi]"}
  `(
    "addZoned adds to $value: $label",
    ({ value, units, options, expected }) => {
      expect(addZoned(value, units, options)).toBe(expected);
      expect(reads).toEqual([]);
    },
  );

  it("subtractZoned takes a month off the leap month's first day", () => {
    expect(subtractZoned(LEAP_MONTH_START, { months: 1 })).toBe(
      `1917-02-22T10:00:00+08:00[${SHANGHAI}][u-ca=chinese]`,
    );
    expect(reads).toEqual([]);
  });

  it.each`
    label                                  | one                                                    | two               | units       | expected
    ${"months over the leap month"}        | ${MARCH_1}                                             | ${JULY_1}         | ${"months"} | ${4}
    ${"a whole chinese year is 13 months"} | ${NEW_YEAR_1917}                                       | ${NEW_YEAR_1918}  | ${"months"} | ${13}
    ${"New Year's Eve to New Year, years"} | ${SEOUL_EVE}                                           | ${SEOUL_NEW_YEAR} | ${"years"}  | ${0}
    ${"a year and 13 days, dangi"}         | ${"2016-01-27T12:00:00+09:00[Asia/Seoul][u-ca=dangi]"} | ${SEOUL_NEW_YEAR} | ${"years"}  | ${1}
  `(
    "diffZoned counts whole $units from $one to $two: $label",
    ({ one, two, units, expected }) => {
      expect(diffZoned(one, two, units)).toBe(expected);
      expect(reads).toEqual([]);
    },
  );

  it.each`
    label                                  | one          | two               | unit        | expected
    ${"months over the leap month"}        | ${MARCH_1}   | ${JULY_1}         | ${"months"} | ${"P4M5D"}
    ${"New Year's Eve to New Year, days"}  | ${SEOUL_EVE} | ${SEOUL_NEW_YEAR} | ${"days"}   | ${"P1D"}
    ${"New Year's Eve to New Year, years"} | ${SEOUL_EVE} | ${SEOUL_NEW_YEAR} | ${"years"}  | ${"P1D"}
  `(
    "diffZonedAsDuration measures $one to $two in $unit: $label",
    ({ one, two, unit, expected }) => {
      expect(diffZonedAsDuration(one, two, unit)).toBe(expected);
      expect(reads).toEqual([]);
    },
  );

  it("counts, measures, builds and splits zoned intervals in chinese months", () => {
    const june19 = `1917-06-19T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
    const march23 = `1917-03-23T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
    const april21 = `1917-04-21T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
    const may21 = `1917-05-21T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`;
    expect([
      intervalCountZoned(NEW_YEAR_1917, NEW_YEAR_1918, "month"),
      intervalCountZoned(MARCH_1, JULY_1, "month"),
      intervalLengthZoned(MARCH_1, JULY_1, "month"),
      intervalFromDurationZoned(MARCH_1, "P1M", "start"),
      intervalFromDurationZoned(SEOUL_NEW_YEAR, "P1Y", "start"),
      splitIntervalByUnitZoned(march23, june19, "month", 1),
    ]).toEqual([
      13,
      5,
      4 + 5 / 30,
      {
        start: MARCH_1,
        end: `1917-03-30T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`,
      },
      {
        start: SEOUL_NEW_YEAR,
        end: "2018-02-16T12:00:00+09:00[Asia/Seoul][u-ca=dangi]",
      },
      [
        { start: march23, end: april21 },
        { start: april21, end: may21 },
        { start: may21, end: june19 },
      ],
    ]);
    expect(reads).toEqual([]);
  });

  it("accepts and converts zoned chinese and dangi values", () => {
    expect([
      isValidCalendarZonedDateTime(LEAP_MONTH_START),
      isValidCalendarZonedDateTime(SEOUL_EVE),
      convertZonedToCalendar(
        `1917-03-23T10:00:00+08:00[${SHANGHAI}]`,
        "chinese",
      ),
      intervalContainsZoned(MARCH_1, JULY_1, LEAP_MONTH_START),
    ]).toEqual([true, true, LEAP_MONTH_START, true]);
    expect(reads).toEqual([]);
  });

  it.each`
    label                                | value                                                     | unit      | options                | expected
    ${"the leap month's length"}         | ${"1917-03-23[u-ca=chinese]"}                             | ${"days"} | ${undefined}           | ${29}
    ${"a leap year's length"}            | ${"1917-03-23[u-ca=chinese]"}                             | ${"days"} | ${{ duration: "P1Y" }} | ${355}
    ${"a month from a zoned relativeTo"} | ${`1917-03-23T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]`} | ${"days"} | ${undefined}           | ${29}
  `(
    "totalDuration totals relative to $value: $label",
    ({ value, unit, options, expected }) => {
      expect(
        totalDuration(options?.duration ?? "P1M", unit, { relativeTo: value }),
      ).toBe(expected);
      expect(reads).toEqual([]);
    },
  );

  it.each`
    label                                 | one      | two       | relativeTo                                                  | expected
    ${"P1M against P30D, a 29-day month"} | ${"P1M"} | ${"P30D"} | ${"2024-02-10[u-ca=chinese]"}                               | ${-1}
    ${"P1M against P30D, a 30-day month"} | ${"P1M"} | ${"P30D"} | ${"2024-03-10[u-ca=chinese]"}                               | ${0}
    ${"P1M against P29D, a 29-day month"} | ${"P1M"} | ${"P29D"} | ${"2024-02-10[u-ca=chinese]"}                               | ${0}
    ${"P1M against P29D, a 30-day month"} | ${"P1M"} | ${"P29D"} | ${"2024-03-10[u-ca=chinese]"}                               | ${1}
    ${"a zoned relativeTo"}               | ${"P1M"} | ${"P30D"} | ${"2024-02-10T00:00:00+00:00[Europe/London][u-ca=chinese]"} | ${-1}
  `(
    "compareDurations compares $one with $two relative to $relativeTo: $label",
    ({ one, two, relativeTo, expected }) => {
      expect(compareDurations(one, two, { relativeTo })).toBe(expected);
      expect(reads).toEqual([]);
    },
  );

  it.each`
    label                               | duration     | options                                                                                         | expected
    ${"P13M in a leap year"}            | ${"P13M"}    | ${{ largestUnit: "year", relativeTo: "1917-01-23[u-ca=chinese]" }}                              | ${"P1Y"}
    ${"P13M in a common year"}          | ${"P13M"}    | ${{ largestUnit: "year", relativeTo: "1918-02-11[u-ca=chinese]" }}                              | ${"P1Y1M"}
    ${"days into months, zoned"}        | ${"P45D"}    | ${{ largestUnit: "month", relativeTo: `1917-03-23T00:00:00+08:00[${SHANGHAI}][u-ca=chinese]` }} | ${"P1M16D"}
    ${"a month and 25 hours into days"} | ${"P1MT25H"} | ${{ largestUnit: "day", relativeTo: "2024-02-10[u-ca=chinese]" }}                               | ${"P30DT1H"}
  `(
    "normalizeDuration rebalances $duration with $options: $label",
    ({ duration, options, expected }) => {
      expect(normalizeDuration(duration, options)).toBe(expected);
      expect(reads).toEqual([]);
    },
  );
});
