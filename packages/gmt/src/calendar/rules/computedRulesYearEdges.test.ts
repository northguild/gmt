import { describe, expect, it } from "vitest";
import { buildDateFromHinduLunisolarCalendarYear } from "../../calendrical/hindu-lunisolar/convert/buildDateFromHinduLunisolarCalendarYear";
import { convertDateToHinduLunisolarCalendar } from "../../calendrical/hindu-lunisolar/convert/convertDateToHinduLunisolarCalendar";
import { buildDateFromJavaneseCalendarYear } from "../../calendrical/javanese/convert/buildDateFromJavaneseCalendarYear";
import { convertDateToJavaneseCalendar } from "../../calendrical/javanese/convert/convertDateToJavaneseCalendar";
import { buildDateFromJulianCalendarYear } from "../../calendrical/julian/convert/buildDateFromJulianCalendarYear";
import { convertDateToJulianCalendar } from "../../calendrical/julian/convert/convertDateToJulianCalendar";
import { buildDateFromJapaneseLunisolarCalendarYear } from "../../calendrical/japanese-lunisolar/convert/buildDateFromJapaneseLunisolarCalendarYear";
import { convertDateToJapaneseLunisolarCalendar } from "../../calendrical/japanese-lunisolar/convert/convertDateToJapaneseLunisolarCalendar";
import { buildDateFromMongolianCalendarYear } from "../../calendrical/mongolian/convert/buildDateFromMongolianCalendarYear";
import { convertDateToMongolianCalendar } from "../../calendrical/mongolian/convert/convertDateToMongolianCalendar";
import { buildDateFromNepalSambatCalendarYear } from "../../calendrical/nepal-sambat/convert/buildDateFromNepalSambatCalendarYear";
import { convertDateToNepalSambatCalendar } from "../../calendrical/nepal-sambat/convert/convertDateToNepalSambatCalendar";
import { buildDateFromTibetanCalendarYear } from "../../calendrical/tibetan/convert/buildDateFromTibetanCalendarYear";
import { convertDateToTibetanCalendar } from "../../calendrical/tibetan/convert/convertDateToTibetanCalendar";
import { Temporal } from "../../internal/temporal";
import { subtractDate } from "../../plain/calculate/subtractDate";
import { listedDates } from "../../test/computedHolidayRules";
import type {
  HinduLunisolarReckoning,
  HolidayRule,
  ObservancePolicy,
} from "../../types";
import { buildBusinessCalendar } from "./buildBusinessCalendar";
import { holidayDates } from "./holidayDates";

const UTC = { weekend: [6, 7], holidays: [], timeZone: "UTC" };

const WEEKENDS_WALK = { 6: "nextWorkingDay", 7: "nextWorkingDay" } as const;

const EVERY_DAY_WALKS = Object.fromEntries(
  [1, 2, 3, 4, 5, 6, 7].map((day) => [day, "nextWorkingDay"]),
) as ObservancePolicy;

function cycle(
  dates: readonly string[],
  observed: ObservancePolicy,
): HolidayRule {
  return {
    name: "x",
    kind: "computedCycle",
    nextDate: listedDates(dates),
    observed,
  };
}

/** Holidays of `rules` for the ISO years `from`..`to`, or `null` when the calendar is refused. */
function closed(
  rules: HolidayRule[],
  from: number,
  to = from,
  weekend = [6, 7],
): string[] | null {
  const calendar = buildBusinessCalendar({
    timeZone: "UTC",
    weekend,
    rules,
    years: { from, to },
  });

  return calendar === null ? null : calendar.holidays;
}

describe("a computed rule's walks across a year boundary", () => {
  // 2022-12-31 is a Saturday, 2023-01-01 a Sunday, 2023-01-02 a Monday.
  it.each`
    dates                                                                     | earlier                                                     | later             | label
    ${["2022-12-31", "2023-01-02"]}                                           | ${["2023-01-03"]}                                           | ${["2023-01-02"]} | ${"a walk passes next year's date that stays"}
    ${["2022-12-31", "2023-01-01"]}                                           | ${["2023-01-02"]}                                           | ${["2023-01-03"]} | ${"next year's walk takes the day after"}
    ${["2022-12-28", "2022-12-29", "2022-12-30", "2022-12-31", "2023-01-02"]} | ${["2022-12-29", "2022-12-30", "2023-01-02", "2023-01-03"]} | ${["2023-01-04"]} | ${"a chain four dates long"}
  `("$label", ({ dates, earlier, later }) => {
    const observed = dates.length > 2 ? EVERY_DAY_WALKS : WEEKENDS_WALK;
    const rule = cycle(dates, observed);

    expect(holidayDates(rule, 2022, { calendar: UTC })).toEqual(earlier);
    expect(holidayDates(rule, 2023, { calendar: UTC })).toEqual(later);
    expect(closed([rule], 2022, 2023)).toEqual([...earlier, ...later].sort());
  });

  /** Every Monday to Friday from `from` to `to`, and the Saturday 2025-09-06. */
  function workingDays(from: string, to: string): string[] {
    const dates = ["2025-09-06"];

    let date = Temporal.PlainDate.from(from);

    while (date.toString() <= to) {
      if (date.dayOfWeek <= 5) {
        dates.push(date.toString());
      }

      date = date.add({ days: 1 });
    }

    return dates.sort();
  }

  // The Saturday makes every later walk two working days long, and no gap ever ends the queue.
  it("gives the sentinel when the start of a chain cannot be seen", () => {
    const rule = cycle(
      workingDays("2025-09-01", "2026-01-30"),
      EVERY_DAY_WALKS,
    );

    expect(holidayDates(rule, 2026, { calendar: UTC })).toEqual([]);
    expect(closed([rule], 2026)).toBeNull();
    expect(closed([rule], 2025, 2026)).toContain("2026-02-03");
  });

  // A queue that ends soon after New Year: walked from 1 January alone, 2026-01-13 stays open.
  it("never leaves the end of a season's queue open", () => {
    const rule = cycle(
      [...workingDays("2025-10-01", "2026-01-09"), "2025-10-04"].sort(),
      EVERY_DAY_WALKS,
    );

    expect(holidayDates(rule, 2026, { calendar: UTC })).toEqual([]);
    expect(closed([rule], 2026)).toBeNull();
    expect(closed([rule], 2025, 2026)).toContain("2026-01-13");
  });

  it("refuses a computed walk of more than 31 days in holidayDates", () => {
    const calendar = {
      ...UTC,
      holidays: workingDays("2026-01-05", "2026-02-06").slice(1),
    };

    expect(
      holidayDates(cycle(["2026-01-03"], WEEKENDS_WALK), 2026, { calendar }),
    ).toEqual([]);
  });
});

describe("a year's holidays and the other years asked for", () => {
  // Only Monday is open: nine Mondays and one Tuesday queue up into January.
  const mondays = cycle(
    [
      "2025-10-27",
      "2025-10-28",
      "2025-11-03",
      "2025-11-10",
      "2025-11-17",
      "2025-11-24",
      "2025-12-01",
      "2025-12-08",
      "2025-12-15",
      "2025-12-22",
    ],
    EVERY_DAY_WALKS,
  );

  it("sees the whole queue when both years are asked for", () => {
    expect(closed([mondays], 2025, 2026, [2, 3, 4, 5, 6, 7])).toContain(
      "2026-01-05",
    );
  });

  it("refuses the later year alone when it cannot see the queue's start", () => {
    expect(closed([mondays], 2026, 2026, [2, 3, 4, 5, 6, 7])).toBeNull();
  });
});

// A cycle whose function has no answer after 2027-01-05.
describe("a computed rule whose function stops soon after the year", () => {
  const stops = (dates: readonly string[]): HolidayRule => ({
    name: "x",
    kind: "computedCycle",
    nextDate: (from) => dates.find((date) => date >= from) ?? "",
    observed: WEEKENDS_WALK,
  });
  // 2026-06-06 is a Saturday.
  const rule = stops(["2026-06-06", "2027-01-05"]);

  it("is not read past the year when no walk leaves it", () => {
    expect(holidayDates(rule, 2026, { calendar: UTC })).toEqual(["2026-06-08"]);
    expect(closed([rule], 2026)).toEqual(["2026-06-08"]);
  });

  // 2026-12-26 is a Saturday: its walk lands in 2026, so nothing later is read either.
  it("is not read past the year for a walk that lands on 2026-12-28", () => {
    expect(
      holidayDates(stops(["2026-12-26", "2027-01-05"]), 2026, {
        calendar: UTC,
      }),
    ).toEqual(["2026-12-28"]);
  });
});

// The Japanese lunisolar range ends with 2103-02-06, the last day of its year 2102.
describe("how far past the years asked for a computed rule is read", () => {
  const japaneseNewYear: HolidayRule = {
    name: "New Year",
    kind: "computedFixed",
    convertDate: (value) =>
      convertDateToJapaneseLunisolarCalendar(value, "leap-month-11"),
    buildDate: (year) =>
      buildDateFromJapaneseLunisolarCalendarYear(
        year,
        "M01",
        1,
        "leap-month-11",
      ),
  };

  // 2102-01-01 is a Sunday; 2102-02-17 is 1 M01 of year 2102.
  it("answers the last covered year beside a rule that walks", () => {
    const newYearsDay: HolidayRule = {
      name: "1 January",
      kind: "fixed",
      month: 1,
      day: 1,
      observed: WEEKENDS_WALK,
    };

    expect(closed([japaneseNewYear, newYearsDay], 2102)).toEqual([
      "2102-01-02",
      "2102-02-17",
    ]);
  });
});

describe("a buildDate answer outside the calendar year asked for", () => {
  const computed = (
    convertDate: (value: string) => { year: number } | null,
    buildDate: (year: number) => string,
  ): HolidayRule => ({
    name: "eve",
    kind: "computedFixed",
    convertDate,
    buildDate,
  });
  // 1 Sura less a day is the last day of the year before the one asked for.
  const javaneseBefore = computed(
    (value) => convertDateToJavaneseCalendar(value, "aboge"),
    (year) =>
      subtractDate(buildDateFromJavaneseCalendarYear(year, "M01", 1, "aboge"), {
        days: 1,
      }),
  );
  const julianEve = computed(convertDateToJulianCalendar, (year) =>
    subtractDate(buildDateFromJulianCalendarYear(year + 1, "M01", 1), {
      days: 1,
    }),
  );

  it.each`
    rule                                                                              | year    | label
    ${javaneseBefore}                                                                 | ${2073} | ${"the day before 1 Sura"}
    ${computed((v) => ({ year: Number(v.slice(0, 4)) }), (y) => `${y - 1}-12-31`)}    | ${2026} | ${"an answer of the year before"}
    ${computed((v) => (v === "2026-03-01" ? null : { year: 1 }), () => "2026-03-01")} | ${2026} | ${"an answer convertDate does not cover"}
  `("gives the sentinel for $label in $year", ({ rule, year }) => {
    expect(holidayDates(rule, year)).toEqual([]);
    expect(closed([rule], year)).toBeNull();
  });

  // Julian 31 December 2025 is 13 January 2026.
  it("gives the last day of a year as the next year's first day less one", () => {
    expect(holidayDates(julianEve, 2026)).toEqual(["2026-01-13"]);
  });
});

describe("a convertDate year that is not a safe integer", () => {
  it.each`
    year              | label
    ${2 ** 53}        | ${"2 ** 53"}
    ${1e20}           | ${"1e20"}
    ${-(2 ** 53) - 2} | ${"-(2 ** 53) - 2"}
  `("gives the sentinel for $label", ({ year }) => {
    const rule: HolidayRule = {
      name: "x",
      kind: "computedFixed",
      convertDate: () => ({ year }),
      buildDate: () => "",
    };

    expect(holidayDates(rule, 2026)).toEqual([]);
    expect(closed([rule], 2026)).toBeNull();
  });
});

// Hindu lunisolar, Mongolian, Tibetan and Nepal Sambat number their days by the Moon and can skip a
// number. Each expected date is the one a day-by-day `convertDate` walk gives.
describe("a month's or year's last day in a calendar that skips days", () => {
  /** The day before the first date found among days 1 and 2 of `months`, in the order given. */
  function dayBeforeOpening(
    first: (monthCode: string, day: number) => string,
    months: readonly string[],
  ): string {
    for (const monthCode of months) {
      for (const day of [1, 2]) {
        const date = first(monthCode, day);

        if (date) {
          return subtractDate(date, { days: 1 });
        }
      }
    }

    throw new RangeError("the next year's first day is out of range");
  }

  /** The first date found among `days`, highest first, the second of a repeated one before. */
  function highestDay(
    build: (day: number, repeatedDay: "first" | "second") => string,
    days: readonly number[],
  ): string {
    for (const day of days) {
      for (const repeatedDay of ["second", "first"] as const) {
        const date = build(day, repeatedDay);

        if (date) {
          return date;
        }
      }
    }

    return "";
  }

  function hinduYearEnd(reckoning: HinduLunisolarReckoning): HolidayRule {
    const months =
      reckoning === "vikram-kartikadi" ? ["M07L", "M08"] : ["M00L", "M01"];

    return {
      name: "x",
      kind: "computedFixed",
      convertDate: (value) =>
        convertDateToHinduLunisolarCalendar(value, reckoning),
      buildDate: (year) =>
        dayBeforeOpening(
          (monthCode, day) =>
            buildDateFromHinduLunisolarCalendarYear(
              year + 1,
              monthCode,
              "shukla",
              day,
              reckoning,
            ),
          months,
        ),
    };
  }

  const YEAR_END = {
    "shaka-amanta": hinduYearEnd("shaka-amanta"),
    "vikram-purnimanta": hinduYearEnd("vikram-purnimanta"),
    "vikram-kartikadi": hinduYearEnd("vikram-kartikadi"),
    Mongolian: {
      name: "x",
      kind: "computedFixed",
      convertDate: convertDateToMongolianCalendar,
      buildDate: (year) =>
        dayBeforeOpening(
          (monthCode, day) =>
            buildDateFromMongolianCalendarYear(year + 1, monthCode, day),
          ["M00L", "M01"],
        ),
    },
    Tibetan: {
      name: "x",
      kind: "computedFixed",
      convertDate: convertDateToTibetanCalendar,
      buildDate: (year) =>
        dayBeforeOpening(
          (monthCode, day) =>
            buildDateFromTibetanCalendarYear(year + 1, monthCode, day),
          ["M00L", "M01"],
        ),
    },
    "Nepal Sambat": {
      name: "x",
      kind: "computedFixed",
      convertDate: convertDateToNepalSambatCalendar,
      buildDate: (year) =>
        dayBeforeOpening(
          (monthCode, day) =>
            buildDateFromNepalSambatCalendarYear(
              year + 1,
              monthCode,
              "thva",
              day,
            ),
          ["M01"],
        ),
    },
  } satisfies Record<string, HolidayRule>;

  it.each`
    calendar               | year    | expected        | opening
    ${"vikram-kartikadi"}  | ${2029} | ${"2029-11-06"} | ${"with day 1 skipped"}
    ${"shaka-amanta"}      | ${2026} | ${"2026-03-19"} | ${"with day 1 skipped"}
    ${"vikram-purnimanta"} | ${2026} | ${"2026-03-19"} | ${"with day 1 skipped"}
    ${"Mongolian"}         | ${2025} | ${"2025-02-28"} | ${"with day 1 skipped"}
    ${"Tibetan"}           | ${1977} | ${"1977-02-18"} | ${"with day 1 skipped"}
    ${"shaka-amanta"}      | ${2029} | ${"2029-03-15"} | ${"in a leap month"}
    ${"vikram-purnimanta"} | ${2029} | ${"2029-03-15"} | ${"in a leap month"}
    ${"Mongolian"}         | ${2006} | ${"2006-01-29"} | ${"in a leap month"}
    ${"Tibetan"}           | ${2000} | ${"2000-02-05"} | ${"in a leap month"}
    ${"Nepal Sambat"}      | ${2026} | ${"2026-11-09"} | ${"on day 1"}
  `(
    "gives $expected, the last day before the $calendar year that opens $opening in $year",
    ({ calendar, year, expected }) => {
      const rule = YEAR_END[calendar as keyof typeof YEAR_END];

      expect(holidayDates(rule, year)).toEqual([expected]);
      expect(closed([rule], year, year, [])).toEqual([expected]);
    },
  );

  // NS 1148 ends past the calendar's range, so its last day is not known.
  it("gives no answer for a year whose next year is out of range", () => {
    expect(closed([YEAR_END["Nepal Sambat"]], 2027)).toBeNull();
  });

  function monthEnd(
    convertDate: (value: string) => { year: number } | null,
    days: readonly number[],
    build: (
      year: number,
      day: number,
      repeatedDay: "first" | "second",
    ) => string,
  ): HolidayRule {
    return {
      name: "x",
      kind: "computedFixed",
      convertDate,
      buildDate: (year) =>
        highestDay((day, repeatedDay) => build(year, day, repeatedDay), days),
    };
  }

  function mongolianMonthEnd(monthCode: string): HolidayRule {
    return monthEnd(
      convertDateToMongolianCalendar,
      [30, 29],
      (year, day, repeatedDay) =>
        buildDateFromMongolianCalendarYear(year, monthCode, day, {
          repeatedDay,
        }),
    );
  }

  function tibetanMonthEnd(monthCode: string): HolidayRule {
    return monthEnd(
      convertDateToTibetanCalendar,
      [30, 29],
      (year, day, repeatedDay) =>
        buildDateFromTibetanCalendarYear(year, monthCode, day, { repeatedDay }),
    );
  }

  function hinduMonthEnd(
    reckoning: HinduLunisolarReckoning,
    monthCode: string,
    fortnight: "shukla" | "krishna",
  ): HolidayRule {
    return monthEnd(
      (value) => convertDateToHinduLunisolarCalendar(value, reckoning),
      [15, 14],
      (year, day, repeatedDay) =>
        buildDateFromHinduLunisolarCalendarYear(
          year,
          monthCode,
          fortnight,
          day,
          reckoning,
          { repeatedDay },
        ),
    );
  }

  const MONTH_END = {
    "Mongolian M10": mongolianMonthEnd("M10"),
    "Tibetan M09": tibetanMonthEnd("M09"),
    "Tibetan M10L": tibetanMonthEnd("M10L"),
    "shaka-amanta M11": hinduMonthEnd("shaka-amanta", "M11", "krishna"),
    "shaka-amanta M02": hinduMonthEnd("shaka-amanta", "M02", "krishna"),
    "vikram-kartikadi M08": hinduMonthEnd("vikram-kartikadi", "M08", "krishna"),
    "vikram-purnimanta M03": hinduMonthEnd(
      "vikram-purnimanta",
      "M03",
      "shukla",
    ),
    "Nepal Sambat M07": monthEnd(
      convertDateToNepalSambatCalendar,
      [15, 14],
      (year, day, repeatedDay) =>
        buildDateFromNepalSambatCalendarYear(year, "M07", "ga", day, {
          repeatedDay,
        }),
    ),
  } satisfies Record<string, HolidayRule>;

  it.each`
    month                      | year    | expected        | ending
    ${"Mongolian M10"}         | ${2028} | ${"2028-12-15"} | ${"on day 29, day 30 skipped"}
    ${"Tibetan M09"}           | ${2025} | ${"2025-11-20"} | ${"on a second day 30"}
    ${"Tibetan M10L"}          | ${2030} | ${"2030-01-03"} | ${"a leap month on day 29"}
    ${"shaka-amanta M11"}      | ${2034} | ${"2034-02-18"} | ${"on tithi 14"}
    ${"shaka-amanta M02"}      | ${2026} | ${"2026-05-16"} | ${"before a leap month"}
    ${"vikram-kartikadi M08"}  | ${2036} | ${"2036-11-17"} | ${"on tithi 14"}
    ${"vikram-purnimanta M03"} | ${2026} | ${"2026-06-30"} | ${"on a second full moon"}
    ${"Nepal Sambat M07"}      | ${2026} | ${"2026-05-16"} | ${"before a leap month"}
  `(
    "gives $expected for the end of $month in $year, $ending",
    ({ month, year, expected }) => {
      const rule = MONTH_END[month as keyof typeof MONTH_END];

      expect(holidayDates(rule, year)).toEqual([expected]);
    },
  );
});
