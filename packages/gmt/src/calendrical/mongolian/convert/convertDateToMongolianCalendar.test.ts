import { describe, expect, it } from "vitest";
import { isoDateString, epochDayOf } from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromMongolianCalendarYear } from "./buildDateFromMongolianCalendarYear";
import { convertDateToMongolianCalendar } from "./convertDateToMongolianCalendar";
import { MONGOLIAN_ROWS } from "../../../test/computedCalendar/mongolianRows";

describe("convertDateToMongolianCalendar", () => {
  it("reads 2025-02-22, the second 24 of M12, with every field", () => {
    expect(convertDateToMongolianCalendar("2025-02-22")).toEqual({
      year: 2024,
      month: 13,
      monthCode: "M12",
      day: 24,
      repeatedDay: "second",
      dayOfYear: 379,
      daysInMonth: 30,
      daysInYear: 385,
      monthsInYear: 13,
      inLeapYear: true,
      rabjung: 17,
      yearInRabjung: 38,
    });
  });

  it.each`
    iso             | fields                                                                                         | why
    ${"2025-03-01"} | ${{ year: 2025, monthCode: "M01", day: 2, dayOfYear: 1, daysInMonth: 29 }}                     | ${"1 is skipped at New Year"}
    ${"2025-02-22"} | ${{ year: 2024, month: 13, monthCode: "M12", day: 24, repeatedDay: "second", dayOfYear: 379 }} | ${"the 13th month"}
    ${"2006-01-30"} | ${{ year: 2006, month: 1, monthCode: "M01L", day: 1, dayOfYear: 1 }}                           | ${"New Year in a leap month"}
    ${"2006-03-01"} | ${{ year: 2006, month: 2, monthCode: "M01", day: 2, dayOfYear: 31 }}                           | ${"1 is skipped after the leap month"}
    ${"2011-02-03"} | ${{ year: 2011, monthCode: "M01", day: 1, repeatedDay: "first" }}                              | ${"a month before the Tibetan New Year"}
    ${"1992-02-12"} | ${{ year: 1992, monthCode: "M01", day: 9 }}                                                    | ${"Janson A.3 footnote"}
    ${"2024-11-02"} | ${{ year: 2024, monthCode: "M10", day: 1 }}                                                    | ${"published date"}
  `("reads $iso ($why)", ({ iso, fields }) => {
    expect(convertDateToMongolianCalendar(iso)).toMatchObject(fields);
  });

  it("reads 1747-02-10, the first date, as 1747 M01 1", () => {
    expect(convertDateToMongolianCalendar("1747-02-10")).toMatchObject({
      year: 1747,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
    });
  });

  it("returns a result for +275760-09-13, the last date", () => {
    expect(convertDateToMongolianCalendar("+275760-09-13")?.year).toBe(275_739);
  });

  it.each`
    value
    ${"1747-02-09"}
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
    expect(convertDateToMongolianCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToMongolianCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns a fresh object each call: changing one result leaves the next unchanged", () => {
    const first = convertDateToMongolianCalendar("2025-02-22")!;
    first.day = 99;
    const second = convertDateToMongolianCalendar("2025-02-22");
    expect(second).not.toBe(first);
    expect(second?.day).toBe(24);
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
      const f = convertDateToMongolianCalendar(iso);
      if (
        f === null ||
        buildDateFromMongolianCalendarYear(f.year, f.monthCode, f.day, {
          repeatedDay: f.repeatedDay,
        }) !== iso
      ) {
        problems.push(iso);
      }
    }
    expect(problems).toEqual([]);
  });

  it.each(MONGOLIAN_ROWS)(
    "round-trips oracle row $iso, $fields.year $fields.monthCode $fields.day",
    ({ iso, fields }) => {
      expect(convertDateToMongolianCalendar(iso)).toMatchObject(fields);
      expect(
        buildDateFromMongolianCalendarYear(
          fields.year,
          fields.monthCode,
          fields.day,
          { repeatedDay: fields.repeatedDay },
        ),
      ).toBe(iso);
    },
  );
});
