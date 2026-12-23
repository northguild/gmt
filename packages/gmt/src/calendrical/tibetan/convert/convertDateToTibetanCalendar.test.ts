import { describe, expect, it } from "vitest";
import { isoDateString, epochDayOf } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromTibetanCalendarYear } from "./buildDateFromTibetanCalendarYear";
import { convertDateToTibetanCalendar } from "./convertDateToTibetanCalendar";
import { TIBETAN_ROWS } from "../../../test/computedCalendar/tibetanRows";

describe("convertDateToTibetanCalendar", () => {
  it("reads 2025-11-20, the second 30 of M09, with every field", () => {
    expect(convertDateToTibetanCalendar("2025-11-20")).toEqual({
      year: 2025,
      month: 9,
      monthCode: "M09",
      day: 30,
      repeatedDay: "second",
      dayOfYear: 266,
      daysInMonth: 30,
      daysInYear: 355,
      monthsInYear: 12,
      inLeapYear: false,
      rabjung: 17,
      yearInRabjung: 39,
      royalYear: 2152,
    });
  });

  it.each`
    iso             | fields                                                                                                     | why
    ${"2024-02-10"} | ${{ year: 2024, month: 1, monthCode: "M01", day: 1, repeatedDay: null, daysInYear: 384, royalYear: 2151 }} | ${"Losar"}
    ${"2000-02-06"} | ${{ year: 2000, month: 1, monthCode: "M01L", day: 1 }}                                                     | ${"New Year in a leap month"}
    ${"2000-03-07"} | ${{ year: 2000, month: 2, monthCode: "M01", day: 1, dayOfYear: 31 }}                                       | ${"the common month after it"}
    ${"2003-10-30"} | ${{ year: 2003, monthCode: "M09", day: 6, repeatedDay: null }}                                             | ${"5 is skipped"}
    ${"2003-11-10"} | ${{ year: 2003, monthCode: "M09", day: 17, repeatedDay: "first" }}                                         | ${"almanac of 2003"}
    ${"2003-11-11"} | ${{ year: 2003, monthCode: "M09", day: 17, repeatedDay: "second" }}                                        | ${"almanac of 2003"}
    ${"2025-11-19"} | ${{ year: 2025, monthCode: "M09", day: 30, repeatedDay: "first" }}                                         | ${"published calendar"}
    ${"2025-11-20"} | ${{ year: 2025, monthCode: "M09", day: 30, repeatedDay: "second" }}                                        | ${"published calendar"}
    ${"2025-11-10"} | ${{ year: 2025, monthCode: "M09", day: 21, repeatedDay: null }}                                            | ${"20 is skipped"}
    ${"2000-03-06"} | ${{ year: 2000, month: 1, monthCode: "M01L", day: 30, repeatedDay: "second", dayOfYear: 30 }}              | ${"a leap month ending on a second 30"}
    ${"2003-10-29"} | ${{ year: 2003, monthCode: "M09", day: 4, repeatedDay: null, dayOfYear: 241 }}                             | ${"the day before the skipped 5"}
    ${"1977-02-20"} | ${{ year: 1977, monthCode: "M01", day: 2, repeatedDay: "second", dayOfYear: 2 }}                           | ${"the second day of the year"}
    ${"2011-03-05"} | ${{ year: 2011, monthCode: "M01", day: 1 }}                                                                | ${"a month after the Mongolian New Year"}
    ${"1977-02-19"} | ${{ year: 1977, monthCode: "M01", day: 2, repeatedDay: "first", dayOfYear: 1 }}                            | ${"New Year on a repeated 2"}
  `("reads $iso ($why)", ({ iso, fields }) => {
    expect(convertDateToTibetanCalendar(iso)).toMatchObject(fields);
  });

  it("reads 1447-01-26, the first date, as 1447 M01 1", () => {
    expect(convertDateToTibetanCalendar("1447-01-26")).toMatchObject({
      year: 1447,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
    });
  });

  it("returns a result for +275760-09-13, the last date", () => {
    expect(convertDateToTibetanCalendar("+275760-09-13")?.year).toBe(275_739);
  });

  it.each`
    value
    ${"1447-01-25"}
    ${"+275760-09-14"}
    ${"2024-02-30"}
    ${"2024-01-07T00:00"}
    ${"2025-02-28[u-ca=iso8601]"}
    ${"2025-02-28Z"}
    ${"2025-02-28+01:00"}
    ${" 2025-02-28"}
    ${"2025-02-28 "}
    ${"-000000-01-01"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToTibetanCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToTibetanCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns a fresh object each call: changing one result leaves the next unchanged", () => {
    const first = convertDateToTibetanCalendar("2025-11-20")!;
    first.day = 99;
    const second = convertDateToTibetanCalendar("2025-11-20");
    expect(second).not.toBe(first);
    expect(second?.day).toBe(30);
  });

  it.each`
    from    | to
    ${2000} | ${2007}
    ${2008} | ${2015}
    ${2016} | ${2023}
    ${2024} | ${2030}
  `("builds every day of $from to $to back from its fields", ({ from, to }) => {
    const problems: string[] = [];
    const last = epochDayOf(to, 12, 31);
    for (let day = epochDayOf(from, 1, 1); day <= last; day++) {
      const iso = isoDateString(day);
      const f = convertDateToTibetanCalendar(iso);
      if (
        f === null ||
        buildDateFromTibetanCalendarYear(f.year, f.monthCode, f.day, {
          repeatedDay: f.repeatedDay,
        }) !== iso
      ) {
        problems.push(iso);
      }
    }
    expect(problems).toEqual([]);
  });

  it.each(TIBETAN_ROWS)(
    "round-trips oracle row $iso, $fields.year $fields.monthCode $fields.day",
    ({ iso, fields }) => {
      expect(convertDateToTibetanCalendar(iso)).toMatchObject(fields);
      expect(
        buildDateFromTibetanCalendarYear(
          fields.year,
          fields.monthCode,
          fields.day,
          { repeatedDay: fields.repeatedDay },
        ),
      ).toBe(iso);
    },
  );
});
