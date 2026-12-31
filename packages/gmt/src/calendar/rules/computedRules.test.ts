import { describe, expect, it, vi } from "vitest";
import { buildDateFromBalinesePawukonOnOrAfter } from "../../calendrical/balinese-pawukon/convert/buildDateFromBalinesePawukonOnOrAfter";
import { buildDateFromHinduLunisolarCalendarYear } from "../../calendrical/hindu-lunisolar/convert/buildDateFromHinduLunisolarCalendarYear";
import { convertDateToHinduLunisolarCalendar } from "../../calendrical/hindu-lunisolar/convert/convertDateToHinduLunisolarCalendar";
import { buildDateFromHinduSolarCalendarYear } from "../../calendrical/hindu-solar/convert/buildDateFromHinduSolarCalendarYear";
import { convertDateToHinduSolarCalendar } from "../../calendrical/hindu-solar/convert/convertDateToHinduSolarCalendar";
import { buildDateFromJavaneseWetonOnOrAfter } from "../../calendrical/javanese/convert/buildDateFromJavaneseWetonOnOrAfter";
import { buildDateFromJulianCalendarYear } from "../../calendrical/julian/convert/buildDateFromJulianCalendarYear";
import { convertDateToJulianCalendar } from "../../calendrical/julian/convert/convertDateToJulianCalendar";
import { buildDateFromNanakshahiCalendarYear } from "../../calendrical/nanakshahi/convert/buildDateFromNanakshahiCalendarYear";
import { convertDateToNanakshahiCalendar } from "../../calendrical/nanakshahi/convert/convertDateToNanakshahiCalendar";
import { buildDateFromNepalSambatCalendarYear } from "../../calendrical/nepal-sambat/convert/buildDateFromNepalSambatCalendarYear";
import { convertDateToNepalSambatCalendar } from "../../calendrical/nepal-sambat/convert/convertDateToNepalSambatCalendar";
import { buildDateFromVietnameseCalendarYear } from "../../calendrical/vietnamese/convert/buildDateFromVietnameseCalendarYear";
import { convertDateToVietnameseCalendar } from "../../calendrical/vietnamese/convert/convertDateToVietnameseCalendar";
import { subtractDate } from "../../plain/calculate/subtractDate";
import {
  everyDay,
  everyWeek,
  julian,
  revisedJulian,
} from "../../test/computedHolidayRules";
import type { HolidayRule, ObservancePolicy } from "../../types";
import { isValidHolidayRule } from "../validate/isValidHolidayRule";
import { buildBusinessCalendar } from "./buildBusinessCalendar";
import { holidayDates } from "./holidayDates";

const UTC = { weekend: [6, 7], holidays: [], timeZone: "UTC" };

const vietnameseNewYear = {
  name: "Tet",
  kind: "computedFixed",
  convertDate: convertDateToVietnameseCalendar,
  buildDate: (year: number) =>
    buildDateFromVietnameseCalendarYear(year, "M01", 1),
} as const;

const nanakshahiNewYear = {
  name: "Nanakshahi New Year",
  kind: "computedFixed",
  convertDate: convertDateToNanakshahiCalendar,
  buildDate: (year: number) =>
    buildDateFromNanakshahiCalendarYear(year, "M01", 1),
} as const;

const bengaliNewYear = {
  name: "Bengali New Year",
  kind: "computedFixed",
  convertDate: (value: string) =>
    convertDateToHinduSolarCalendar(value, "bengali"),
  buildDate: (year: number) =>
    buildDateFromHinduSolarCalendarYear(year, "M01", 1, "bengali"),
} as const;

const gudiPadwa = {
  name: "Gudi Padwa",
  kind: "computedFixed",
  convertDate: (value: string) =>
    convertDateToHinduLunisolarCalendar(value, "shaka-amanta"),
  buildDate: (year: number) =>
    buildDateFromHinduLunisolarCalendarYear(
      year,
      "M01",
      "shukla",
      1,
      "shaka-amanta",
    ),
} as const;

const nepalSambatNewYear = {
  name: "Nepal Sambat New Year",
  kind: "computedFixed",
  convertDate: convertDateToNepalSambatCalendar,
  buildDate: (year: number) =>
    buildDateFromNepalSambatCalendarYear(year, "M01", "thva", 1),
} as const;

const galungan = {
  name: "Galungan",
  kind: "computedCycle",
  nextDate: (from: string) =>
    buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, from),
} as const;

const weton = {
  name: "Weton",
  kind: "computedCycle",
  nextDate: (from: string) =>
    buildDateFromJavaneseWetonOnOrAfter({ dayOfWeek: 2, pasaran: 5 }, from),
} as const;

/** The day before the first day of the month after `M02`: the last day of Julian February. */
const lastOfJulianFebruary = {
  name: "End of February",
  kind: "computedFixed",
  convertDate: convertDateToJulianCalendar,
  buildDate: (year: number) =>
    subtractDate(buildDateFromJulianCalendarYear(year, "M03", 1), { days: 1 }),
} as const;

/** 1 January of the ISO year, as a computed rule: what the calendar functions are not needed for. */
const isoNewYear = {
  name: "x",
  kind: "computedFixed",
  convertDate: (value: string) => ({ year: Number(value.slice(0, 4)) }),
  buildDate: (year: number) => `${year}-01-01`,
} as const;

const december19 = { name: "x", ...julian("M12", 19) } as const;
const december18 = { name: "x", ...julian("M12", 18) } as const;
const revisedLeapDay = { name: "x", ...revisedJulian("M02", 29) } as const;

const christmas = { name: "Christmas", ...julian("M12", 25) } as const;

/** Holidays of `rules` for the ISO years `from`..`to`, or `null` when the calendar is refused. */
function closed(
  rules: HolidayRule[],
  from: number,
  to = from,
): string[] | null {
  const calendar = buildBusinessCalendar({
    timeZone: "UTC",
    weekend: [6, 7],
    rules,
    years: { from, to },
  });

  return calendar === null ? null : calendar.holidays;
}

describe("computedFixed", () => {
  it.each`
    rule                    | year    | expected          | label
    ${vietnameseNewYear}    | ${1899} | ${[]}             | ${"before the table"}
    ${vietnameseNewYear}    | ${1900} | ${[]}             | ${"January before the table"}
    ${vietnameseNewYear}    | ${1901} | ${["1901-02-19"]} | ${"Tet of the first covered year"}
    ${vietnameseNewYear}    | ${1968} | ${["1968-01-29"]} | ${"Tet"}
    ${vietnameseNewYear}    | ${2025} | ${["2025-01-29"]} | ${"Tet"}
    ${vietnameseNewYear}    | ${2026} | ${["2026-02-17"]} | ${"Tet"}
    ${vietnameseNewYear}    | ${2102} | ${["2102-02-17"]} | ${"Tet of the last covered year"}
    ${vietnameseNewYear}    | ${2103} | ${[]}             | ${"past the table"}
    ${nanakshahiNewYear}    | ${2026} | ${["2026-03-14"]} | ${"1 Chet"}
    ${bengaliNewYear}       | ${2026} | ${["2026-04-15"]} | ${"1 Boishakh, Hindu solar rule"}
    ${nepalSambatNewYear}   | ${2024} | ${[]}             | ${"Nepal Sambat, before its range"}
    ${december19}           | ${2024} | ${["2024-01-01"]} | ${"Julian 19 December, first ISO day"}
    ${december18}           | ${2024} | ${["2024-12-31"]} | ${"Julian 18 December, last ISO day"}
    ${revisedLeapDay}       | ${2796} | ${["2796-02-29"]} | ${"Revised Julian leap day"}
    ${lastOfJulianFebruary} | ${2023} | ${["2023-03-13"]} | ${"last day of Julian February"}
    ${lastOfJulianFebruary} | ${2024} | ${["2024-03-13"]} | ${"last day of Julian February"}
    ${lastOfJulianFebruary} | ${2100} | ${["2100-03-14"]} | ${"last day of Julian February"}
  `("$label in $year is $expected", ({ rule, year, expected }) => {
    expect(holidayDates(rule, year)).toEqual(expected);
  });

  // 2023-01-07, Julian Christmas 2022, is a Saturday.
  it.each`
    observed                   | expected          | label
    ${{ 6: { next: 1 } }}      | ${["2023-01-09"]} | ${"Saturday to the next Monday"}
    ${{ 6: { previous: 5 } }}  | ${["2023-01-06"]} | ${"Saturday to the Friday before"}
    ${{ 6: "nextWorkingDay" }} | ${["2023-01-09"]} | ${"Saturday to the next open day"}
    ${{ 7: { next: 1 } }}      | ${["2023-01-07"]} | ${"no shift for a Saturday"}
  `("shifts Julian Christmas: $label", ({ observed, expected }) => {
    const rule = { ...christmas, observed: observed as ObservancePolicy };

    expect(holidayDates(rule, 2023, { calendar: UTC })).toEqual(expected);
    expect(closed([rule], 2023)?.filter((date) => date < "2023-02-01")).toEqual(
      expected,
    );
  });

  // 2028-01-01 is a Saturday; its Friday is in 2027.
  it("keeps a date shifted into the window from the year after it", () => {
    const rule = { ...isoNewYear, observed: { 6: { previous: 5 } } } as const;

    expect(closed([rule], 2027)).toEqual(["2027-01-01", "2027-12-31"]);
  });

  it.each`
    observed                   | weekly | expected                                                                                | label
    ${undefined}               | ${0}   | ${["2026-01-01", "2026-12-31"]}                                                         | ${"no shift"}
    ${{ 6: { next: 1 } }}      | ${0}   | ${["2025-12-26", "2025-12-31", "2026-01-01", "2026-12-31"]}                             | ${"a next shift adds 6 days before"}
    ${{ 6: { previous: 5 } }}  | ${0}   | ${["2025-12-26", "2025-12-31", "2026-01-01", "2026-12-31", "2027-01-01", "2027-01-06"]} | ${"a previous shift adds 6 days each side"}
    ${{ 6: "nextWorkingDay" }} | ${0}   | ${["2025-10-31", "2025-12-31", "2026-01-01", "2026-12-31"]}                             | ${"one nextWorkingDay rule adds 62 days before"}
    ${undefined}               | ${1}   | ${["2025-10-31", "2025-12-31", "2026-01-01", "2026-12-31"]}                             | ${"another rule that walks adds 62 days before"}
  `(
    "asks convertDate only for the window: $label",
    ({ observed, weekly, expected }) => {
      const convertDate = vi.fn(isoNewYear.convertDate);
      const buildDate = vi.fn(() => "");
      const walker: HolidayRule = {
        name: "w",
        kind: "fixed",
        month: 6,
        day: 1,
        observed: { 1: "nextWorkingDay" },
      };

      closed(
        [
          { ...isoNewYear, convertDate, buildDate, observed },
          ...(weekly === 1 ? [walker] : []),
        ],
        2026,
      );

      expect(convertDate.mock.calls.map(([value]) => value)).toEqual(expected);
      expect(buildDate.mock.calls.length).toBe(expected.length / 2);
    },
  );

  it("asks buildDate for each year convertDate spans", () => {
    const convertDate = vi.fn(convertDateToJulianCalendar);
    const buildDate = vi.fn(christmas.buildDate);

    holidayDates({ ...christmas, convertDate, buildDate }, 2026);

    // The two ends of the year, then each answer of buildDate to check its year.
    expect(convertDate.mock.calls).toEqual([
      ["2026-01-01"],
      ["2026-12-31"],
      ["2026-01-07"],
      ["2027-01-07"],
    ]);
    expect(buildDate.mock.calls).toEqual([[2025], [2026]]);
  });

  /** Calendar year 1 is January and February 2026, year 2 the rest. */
  const twoPartYear = (value: string) => ({
    year: value < "2026-03-01" ? 1 : 2,
  });

  it("gives the dates of each calendar year in order", () => {
    const rule = {
      ...isoNewYear,
      convertDate: twoPartYear,
      buildDate: (year: number) => (year === 1 ? "2026-02-02" : "2026-03-01"),
    };

    expect(holidayDates(rule, 2026)).toEqual(["2026-02-02", "2026-03-01"]);
  });

  it("skips a year buildDate answers with an empty string", () => {
    const rule = {
      ...isoNewYear,
      convertDate: twoPartYear,
      buildDate: (year: number) => (year === 1 ? "" : "2026-03-01"),
    };

    expect(holidayDates(rule, 2026)).toEqual(["2026-03-01"]);
  });

  const broken = () => {
    throw new Error("boom");
  };

  it.each`
    members                                                                       | label
    ${{ convertDate: () => null }}                                                | ${"convertDate gives null"}
    ${{ convertDate: (v: string) => (v.endsWith("01-01") ? null : { year: 1 }) }} | ${"convertDate gives null at the start"}
    ${{ convertDate: (v: string) => (v.endsWith("12-31") ? null : { year: 1 }) }} | ${"convertDate gives null at the end"}
    ${{ convertDate: () => undefined }}                                           | ${"convertDate gives undefined"}
    ${{ convertDate: () => 2026 }}                                                | ${"convertDate gives a number"}
    ${{ convertDate: () => ({}) }}                                                | ${"convertDate gives no year"}
    ${{ convertDate: () => ({ year: "2026" }) }}                                  | ${"convertDate gives a string year"}
    ${{ convertDate: () => ({ year: 2026.5 }) }}                                  | ${"convertDate gives a fraction year"}
    ${{ convertDate: () => ({ year: NaN }) }}                                     | ${"convertDate gives a NaN year"}
    ${{ convertDate: (v: string) => ({ year: v.endsWith("01-01") ? 1 : 4 }) }}    | ${"convertDate spans four years"}
    ${{ convertDate: (v: string) => ({ year: v.endsWith("01-01") ? 2 : 1 }) }}    | ${"convertDate goes backwards"}
    ${{ convertDate: broken }}                                                    | ${"convertDate throws"}
    ${{ buildDate: broken }}                                                      | ${"buildDate throws"}
    ${{ buildDate: () => 20260101 }}                                              | ${"buildDate gives a number"}
    ${{ buildDate: () => null }}                                                  | ${"buildDate gives null"}
    ${{ buildDate: () => "2026-1-1" }}                                            | ${"buildDate gives '2026-1-1'"}
    ${{ buildDate: () => "2026-02-30" }}                                          | ${"buildDate gives 30 February"}
    ${{ buildDate: () => "2026-01-01T00:00" }}                                    | ${"buildDate gives a date-time"}
  `("gives the sentinel when $label", ({ members }) => {
    const rule = { ...isoNewYear, ...members } as HolidayRule;

    expect(holidayDates(rule, 2026)).toEqual([]);
    expect(closed([rule], 2026)).toBeNull();
  });

  it.each`
    members                                                                       | label
    ${{ convertDate: undefined }}                                                 | ${"no convertDate"}
    ${{ convertDate: "julian" }}                                                  | ${"convertDate 'julian'"}
    ${{ buildDate: undefined }}                                                   | ${"no buildDate"}
    ${{ buildDate: "2026-01-01" }}                                                | ${"buildDate '2026-01-01'"}
    ${{ convertDate: undefined, buildDate: undefined, monthCode: "M01", day: 1 }} | ${"monthCode and day in place of the functions"}
    ${{ observed: { 6: "none" } }}                                                | ${"observed 6 none"}
  `("refuses a rule with $label", ({ members }) => {
    const rule = { ...isoNewYear, ...members } as HolidayRule;

    expect(isValidHolidayRule(rule)).toBe(false);
    expect(holidayDates(rule, 2026)).toEqual([]);
    expect(closed([rule], 2026)).toBeNull();
  });
});

// The Hindu lunisolar range starts on 1983-04-14 and 1984-04-02 is its 1 Chaitra 1906 Shaka.
describe("computedFixed at the end of a calendar's range", () => {
  const walkers = (count: number): HolidayRule[] =>
    Array.from({ length: count }, () => ({
      ...gudiPadwa,
      observed: { 6: "nextWorkingDay" },
    }));

  it.each`
    rules          | year    | expected          | label
    ${[gudiPadwa]} | ${1983} | ${null}           | ${"a year the range does not cover"}
    ${[gudiPadwa]} | ${1984} | ${["1984-04-02"]} | ${"no shift"}
    ${walkers(1)}  | ${1984} | ${["1984-04-02"]} | ${"reach stops in 1983-10"}
  `("buildBusinessCalendar in $year: $label", ({ rules, year, expected }) => {
    expect(closed(rules, year)).toEqual(expected);
  });

  // 31 * (K + 1) days before 1984-01-01: K = 7 is 248 days (1983-04-28), K = 8 is 279 (1983-03-28).
  it.each`
    count | refused  | label
    ${7}  | ${false} | ${"reach stops inside the range"}
    ${8}  | ${true}  | ${"reach passes the start of the range"}
  `("$count rules that walk: $label", ({ count, refused }) => {
    expect(closed(walkers(count), 1984) === null).toBe(refused);
  });

  it("gives [] from holidayDates for a year the range does not cover", () => {
    expect(holidayDates(gudiPadwa, 1983)).toEqual([]);
  });

  // Nepal Sambat ends on 2028-10-18; 1147 begins on 2026-11-10, a Tuesday.
  it.each`
    observed              | year    | expected          | label
    ${undefined}          | ${2026} | ${["2026-11-10"]} | ${"no shift"}
    ${{ 2: { next: 3 } }} | ${2026} | ${["2026-11-11"]} | ${"Tuesday to Wednesday"}
    ${undefined}          | ${2028} | ${null}           | ${"the range ends inside the year"}
  `("Nepal Sambat in $year: $label", ({ observed, year, expected }) => {
    expect(closed([{ ...nepalSambatNewYear, observed }], year)).toEqual(
      expected,
    );
  });
});

describe("computedCycle", () => {
  it.each`
    year    | expected                        | label
    ${2026} | ${["2026-06-17"]}               | ${"one Galungan"}
    ${2027} | ${["2027-01-13", "2027-08-11"]} | ${"two Galungan, 210 days apart"}
  `("$label in $year: $expected", ({ year, expected }) => {
    expect(holidayDates(galungan, year)).toEqual(expected);
  });

  it("gives every Tuesday Kliwon of 2026, 35 days apart", () => {
    const nextDate = vi.fn(weton.nextDate);

    expect(holidayDates({ ...weton, nextDate }, 2026)).toEqual([
      "2026-01-13",
      "2026-02-17",
      "2026-03-24",
      "2026-04-28",
      "2026-06-02",
      "2026-07-07",
      "2026-08-11",
      "2026-09-15",
      "2026-10-20",
      "2026-11-24",
      "2026-12-29",
    ]);
    expect(nextDate).toHaveBeenCalledTimes(12);
    expect(nextDate.mock.calls.slice(0, 2)).toEqual([
      ["2026-01-01"],
      ["2026-01-14"],
    ]);
  });

  it.each`
    year    | days
    ${2026} | ${365}
    ${2028} | ${366}
  `("gives all $days days of $year for a daily cycle", ({ year, days }) => {
    const nextDate = vi.fn(everyDay);
    const found = holidayDates(
      { name: "x", kind: "computedCycle", nextDate },
      year,
    );

    expect(found).toHaveLength(days);
    expect(found[0]).toBe(`${year}-01-01`);
    expect(found[days - 1]).toBe(`${year}-12-31`);
    expect(nextDate).toHaveBeenCalledTimes(days);
  });

  // In 2026, 01-03 and 01-10 are Saturdays and 01-05..01-09 is Monday to Friday.
  const week: HolidayRule[] = [5, 6, 7, 8, 9].map((day) => ({
    name: "x",
    kind: "fixed",
    month: 1,
    day,
  }));
  const saturdays = {
    name: "s",
    kind: "computedCycle",
    nextDate: everyWeek(6),
    observed: { 6: "nextWorkingDay" },
  } as const;

  it("gives two dates of one rule that walk together a day each", () => {
    expect(
      closed([...week, saturdays], 2026)?.filter(
        (date) => date >= "2026-01-01" && date < "2026-02-01",
      ),
    ).toEqual([
      "2026-01-05",
      "2026-01-06",
      "2026-01-07",
      "2026-01-08",
      "2026-01-09",
      "2026-01-12",
      "2026-01-13",
      "2026-01-19",
      "2026-01-26",
    ]);
  });

  it("gives the same days from holidayDates", () => {
    const calendar = {
      ...UTC,
      holidays: [
        "2026-01-05",
        "2026-01-06",
        "2026-01-07",
        "2026-01-08",
        "2026-01-09",
      ],
    };

    expect(holidayDates(saturdays, 2026, { calendar }).slice(0, 3)).toEqual([
      "2026-01-12",
      "2026-01-13",
      "2026-01-19",
    ]);
  });

  // Saturday 01-03 walks past Monday 01-05, a date of the same rule that does not walk.
  it("does not walk onto a date of the same rule that stays", () => {
    const rule = {
      name: "x",
      kind: "computedCycle",
      nextDate: (from: string) =>
        ["2026-01-03", "2026-01-05"].find((date) => date >= from) ??
        "2028-01-01",
      observed: { 6: "nextWorkingDay" },
    } as const;
    const expected = ["2026-01-05", "2026-01-06"];

    expect(holidayDates(rule, 2026, { calendar: UTC })).toEqual(expected);
    expect(closed([rule], 2026)?.slice(0, 2)).toEqual(expected);
  });

  it("refuses a daily cycle that walks further than a shift may", () => {
    const observed = Object.fromEntries(
      [1, 2, 3, 4, 5, 6, 7].map((day) => [day, "nextWorkingDay"]),
    ) as ObservancePolicy;

    expect(
      closed(
        [{ name: "x", kind: "computedCycle", nextDate: everyDay, observed }],
        2026,
      ),
    ).toBeNull();
  });

  it.each`
    nextDate                             | label
    ${() => ""}                          | ${"an empty string"}
    ${() => "2025-12-31"}                | ${"a date before the one asked"}
    ${() => "2026-1-1"}                  | ${"'2026-1-1'"}
    ${() => 20260101}                    | ${"a number"}
    ${() => null}                        | ${"null"}
    ${(from: string) => `${from}T00:00`} | ${"a date-time"}
    ${() => {
  throw new Error("boom");
}} | ${"an error"}
  `("gives the sentinel when nextDate answers $label", ({ nextDate }) => {
    const rule = { name: "x", kind: "computedCycle", nextDate } as const;

    expect(holidayDates(rule, 2026)).toEqual([]);
    expect(closed([rule], 2026)).toBeNull();
  });

  // The last weton cycle before +275760-09-13 has no date after it for the finder to give.
  it("gives [] in the last year of Temporal's range", () => {
    expect(holidayDates(weton, 275760)).toEqual([]);
  });
});
