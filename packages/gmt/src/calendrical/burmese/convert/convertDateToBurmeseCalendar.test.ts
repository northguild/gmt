import { describe, expect, it } from "vitest";
import { BURMESE_FIRST_EPOCH_DAY } from "../../../internal/computedCalendar/burmese";
import { isoDateString, MAX_EPOCH_DAY } from "../../../internal/epochDay";
import { BURMESE_ROWS } from "../../../test/computedCalendar/burmeseRows";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromBurmeseCalendarYear } from "./buildDateFromBurmeseCalendarYear";
import { convertDateToBurmeseCalendar } from "./convertDateToBurmeseCalendar";

describe("convertDateToBurmeseCalendar", () => {
  it("reads 2026-12-21 with every field", () => {
    expect(convertDateToBurmeseCalendar("2026-12-21")).toEqual({
      year: 1388,
      month: 10,
      monthCode: "M09",
      day: 12,
      dayOfYear: 279,
      daysInMonth: 29,
      daysInYear: 385,
      monthsInYear: 13,
      inLeapYear: true,
      solarYear: 1388,
      moonPhase: "waxing",
      fortnightDay: 12,
    });
  });

  it("reads the first day, 1855-04-15, as 1217 M01 29, the new moon of a 384-day year", () => {
    expect(convertDateToBurmeseCalendar("1855-04-15")).toEqual({
      year: 1217,
      month: 1,
      monthCode: "M01",
      day: 29,
      dayOfYear: 29,
      daysInMonth: 29,
      daysInYear: 384,
      monthsInYear: 13,
      inLeapYear: true,
      solarYear: 1217,
      moonPhase: "new",
      fortnightDay: 14,
    });
  });

  it.each(BURMESE_ROWS)(
    "reads oracle row $iso as $fields.year $fields.monthCode $fields.day, solarYear $fields.solarYear",
    ({ iso, fields }) => {
      expect(convertDateToBurmeseCalendar(iso)).toMatchObject(fields);
    },
  );

  it.each(BURMESE_ROWS)(
    "builds oracle row $iso back from $fields.year $fields.monthCode $fields.day",
    ({ iso, fields }) => {
      expect(
        buildDateFromBurmeseCalendarYear(
          fields.year,
          fields.monthCode,
          fields.day,
        ),
      ).toBe(iso);
    },
  );

  it("gives solarYear 1385 in year 1386 on 2024-04-16, late Tagu before New Year", () => {
    const f = convertDateToBurmeseCalendar("2024-04-16");
    expect([f?.year, f?.solarYear]).toEqual([1386, 1385]);
  });

  it("reads 2015-07-01 as the intercalary month M03L", () => {
    expect(convertDateToBurmeseCalendar("2015-07-01")?.monthCode).toBe("M03L");
  });

  // 1388 is a 385-day watat year: Tagu 29 + Kason 30 + Nayon 30 = 89 days before 1st Waso.
  it("reads 2026-06-29 as M03L 15 in month 4, a 30-day intercalary month, day 104 of 385", () => {
    expect(convertDateToBurmeseCalendar("2026-06-29")).toMatchObject({
      year: 1388,
      month: 4,
      monthCode: "M03L",
      day: 15,
      dayOfYear: 104,
      daysInMonth: 30,
      daysInYear: 385,
      monthsInYear: 13,
      inLeapYear: true,
    });
  });

  // 1389 is a common year: Tagu 29 + Kason 30 + Nayon 29 = 88 days before Waso.
  it("reads 2027-07-18 as M04 15 in month 4, day 103 of 354 in a 12-month common year", () => {
    expect(convertDateToBurmeseCalendar("2027-07-18")).toMatchObject({
      year: 1389,
      month: 4,
      monthCode: "M04",
      day: 15,
      dayOfYear: 103,
      daysInMonth: 30,
      daysInYear: 354,
      monthsInYear: 12,
      inLeapYear: false,
      moonPhase: "full",
    });
  });

  it("reads 2015-07-31 as the full moon of Waso", () => {
    const f = convertDateToBurmeseCalendar("2015-07-31");
    expect([f?.monthCode, f?.day, f?.moonPhase]).toEqual(["M04", 15, "full"]);
  });

  it("reads 2025-04-17 as M01 20, waning, fortnight day 5", () => {
    const f = convertDateToBurmeseCalendar("2025-04-17");
    expect([f?.monthCode, f?.day, f?.moonPhase, f?.fortnightDay]).toEqual([
      "M01",
      20,
      "waning",
      5,
    ]);
  });

  it("reads 2026-06-14 as Nayon 30, the new moon, fortnight day 15", () => {
    const f = convertDateToBurmeseCalendar("2026-06-14");
    expect([f?.monthCode, f?.day, f?.moonPhase, f?.fortnightDay]).toEqual([
      "M03",
      30,
      "new",
      15,
    ]);
  });

  it("gives fortnight day 14 on the last day of a 29-day month", () => {
    const f = convertDateToBurmeseCalendar("2026-12-21")!;
    // 2026-12-21 is M09 12 of a 29-day month; 17 days later is its last day.
    const last = convertDateToBurmeseCalendar("2027-01-07")!;
    expect([
      f.daysInMonth,
      last.day,
      last.moonPhase,
      last.fortnightDay,
    ]).toEqual([29, 29, "new", 14]);
  });

  it("returns a result for +275760-09-13 whose year is the lunar year 275110", () => {
    expect(convertDateToBurmeseCalendar("+275760-09-13")?.year).toBe(275_110);
  });

  it.each`
    value
    ${"1855-04-14"}
    ${"0638-03-26"}
    ${"+275760-09-14"}
    ${"2024-02-30"}
    ${"2024-01-07T00:00"}
    ${"2026-12-21[u-ca=iso8601]"}
    ${"2026-12-21Z"}
    ${"2026-12-21+01:00"}
    ${" 2026-12-21"}
    ${"2026-12-21 "}
    ${"-000000-01-01"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToBurmeseCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToBurmeseCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns a fresh object each call: changing one result leaves the next unchanged", () => {
    const first = convertDateToBurmeseCalendar("2026-12-21")!;
    first.day = 99;
    first.monthCode = "M99";
    const second = convertDateToBurmeseCalendar("2026-12-21");
    expect(second).not.toBe(first);
    expect(second).toMatchObject({ day: 12, monthCode: "M09" });
  });

  it("round-trips 300 seeded days through the build function", () => {
    let state = 122;
    const span = MAX_EPOCH_DAY - BURMESE_FIRST_EPOCH_DAY + 1;
    const problems: string[] = [];
    for (let i = 0; i < 300; i++) {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
      const iso = isoDateString(BURMESE_FIRST_EPOCH_DAY + (state % span));
      const f = convertDateToBurmeseCalendar(iso);
      if (
        f === null ||
        buildDateFromBurmeseCalendarYear(f.year, f.monthCode, f.day) !== iso
      ) {
        problems.push(iso);
      }
    }
    expect(problems).toEqual([]);
  });
});
