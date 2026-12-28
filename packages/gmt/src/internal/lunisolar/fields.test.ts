import { describe, expect, it } from "vitest";
import { epochDayOf, isoFieldsOf } from "../epochDay";
import {
  LUNISOLAR_FIELD_ROWS,
  type LunisolarId,
} from "../../test/lunisolarRows";
import {
  fieldsInYears,
  lunisolarDateFromFields,
  lunisolarFieldsOf,
  ordinalOfMonthCode,
} from "./fields";
import { isoOfString, stringOfIso } from "./testHelpers";
import { lunisolarYear } from "./yearData";

const CALENDARS: readonly LunisolarId[] = ["chinese", "dangi"];

describe("lunisolarFieldsOf", () => {
  it.each(LUNISOLAR_FIELD_ROWS)(
    "$calendar $iso reads as year $year $monthCode day $day ($why)",
    (row) => {
      expect(lunisolarFieldsOf(isoOfString(row.iso), row.calendar)).toEqual({
        year: row.year,
        month: row.month,
        monthCode: row.monthCode,
        day: row.day,
        daysInMonth: row.daysInMonth,
        daysInYear: row.daysInYear,
        monthsInYear: row.monthsInYear,
        inLeapYear: row.inLeapYear,
      });
    },
  );

  it.each([
    { iso: "-271821-04-18" },
    { iso: "+275760-09-14" },
    { iso: "+275761-01-01" },
  ])("throws RangeError for $iso, outside Temporal's range", ({ iso }) => {
    expect(() => lunisolarFieldsOf(isoOfString(iso), "chinese")).toThrow(
      RangeError,
    );
  });
});

describe("ordinalOfMonthCode", () => {
  it.each`
    overflow
    ${"constrain"}
    ${"reject"}
  `(
    "throws RangeError for M00L, no month of this calendar, with $overflow",
    ({ overflow }) => {
      const year = { newYearEpochDays: 0, monthLengths: 0xfff, leapMonth: 0 };
      expect(() => ordinalOfMonthCode(year, "M00L", overflow)).toThrow(
        RangeError,
      );
    },
  );
});

describe("fieldsInYears", () => {
  // A toy calendar of 12 months of 30 days whose year `n` starts on epoch day 360·n + 400: the
  // date's guessed year can be two years past its own, which no in-range caller passes but the loop must still handle.
  const toyYear = (year: number) => ({
    newYearEpochDays: 360 * year + 400,
    monthLengths: 0xfff,
    leapMonth: 0,
  });

  it("steps back two years when the date is before the guessed year's start and the one before it", () => {
    // Epoch day 50 is day 11 of toy year -1 (starts at 40); years 1 (760) and 0 (400) start after it.
    expect(fieldsInYears(50, 1, toyYear)).toMatchObject({
      year: -1,
      month: 1,
      monthCode: "M01",
      day: 11,
    });
  });
});

describe("lunisolarDateFromFields", () => {
  it.each(LUNISOLAR_FIELD_ROWS)(
    "$calendar $iso: the month code builds the date back",
    ({ calendar, iso, year, monthCode, day }) => {
      const built = lunisolarDateFromFields(
        calendar,
        { year, monthCode, day },
        "reject",
      );
      expect(stringOfIso(built)).toBe(iso);
    },
  );

  it.each(LUNISOLAR_FIELD_ROWS)(
    "$calendar $iso: the ordinal month builds the date back",
    ({ calendar, iso, year, month, day }) => {
      const built = lunisolarDateFromFields(
        calendar,
        { year, month, day },
        "reject",
      );
      expect(stringOfIso(built)).toBe(iso);
    },
  );

  it("accepts a month and a month code that agree: 2017 month 7 is M06L", () => {
    const built = lunisolarDateFromFields(
      "chinese",
      { year: 2017, month: 7, monthCode: "M06L", day: 15 },
      "reject",
    );
    expect(stringOfIso(built)).toBe("2017-08-06");
  });

  it("throws RangeError when month 8 and M06L disagree in 2017", () => {
    expect(() =>
      lunisolarDateFromFields(
        "chinese",
        { year: 2017, month: 8, monthCode: "M06L", day: 15 },
        "constrain",
      ),
    ).toThrow(RangeError);
  });

  it("constrains the missing leap month M06L of 2018 to the common month M06", () => {
    const built = lunisolarDateFromFields(
      "chinese",
      { year: 2018, monthCode: "M06L", day: 15 },
      "constrain",
    );
    expect(stringOfIso(built)).toBe("2018-07-27");
  });

  it("rejects the missing leap month M06L of 2018", () => {
    expect(() =>
      lunisolarDateFromFields(
        "chinese",
        { year: 2018, monthCode: "M06L", day: 15 },
        "reject",
      ),
    ).toThrow(RangeError);
  });

  it("constrains month 13 of the 12-month year 2018 to month 12", () => {
    const built = lunisolarDateFromFields(
      "chinese",
      { year: 2018, month: 13, day: 1 },
      "constrain",
    );
    expect(stringOfIso(built)).toBe("2019-01-06");
  });

  it("rejects month 13 of the 12-month year 2018", () => {
    expect(() =>
      lunisolarDateFromFields(
        "chinese",
        { year: 2018, month: 13, day: 1 },
        "reject",
      ),
    ).toThrow(RangeError);
  });

  it("clamps day 30 of the 29-day month 2024 M06 to day 29", () => {
    const built = lunisolarDateFromFields(
      "chinese",
      { year: 2024, monthCode: "M06", day: 30 },
      "constrain",
    );
    expect(stringOfIso(built)).toBe("2024-08-03");
  });

  it("rejects day 30 of the 29-day month 2024 M06", () => {
    expect(() =>
      lunisolarDateFromFields(
        "chinese",
        { year: 2024, monthCode: "M06", day: 30 },
        "reject",
      ),
    ).toThrow(RangeError);
  });

  it.each([
    { monthCode: "M13" },
    { monthCode: "M00" },
    { monthCode: "M00L" },
    { monthCode: "M5L" },
    { monthCode: "m05" },
  ])("throws RangeError for the month code $monthCode", ({ monthCode }) => {
    expect(() =>
      lunisolarDateFromFields(
        "chinese",
        { year: 2018, monthCode, day: 1 },
        "constrain",
      ),
    ).toThrow(RangeError);
  });

  it.each([
    { overflow: "constrain" as const },
    { overflow: "reject" as const },
  ])("throws RangeError for day 0 with $overflow", ({ overflow }) => {
    expect(() =>
      lunisolarDateFromFields(
        "chinese",
        { year: 2018, monthCode: "M01", day: 0 },
        overflow,
      ),
    ).toThrow(RangeError);
  });

  it.each([{ year: 275761 }, { year: -271823 }])(
    "throws RangeError for year $year, outside Temporal's range",
    ({ year }) => {
      expect(() =>
        lunisolarDateFromFields(
          "dangi",
          { year, monthCode: "M01", day: 1 },
          "constrain",
        ),
      ).toThrow(RangeError);
    },
  );
});

describe("every day of 1900 to 2103", () => {
  const first = epochDayOf(1900, 1, 1);
  const last = epochDayOf(2103, 12, 31);

  it.each(CALENDARS)(
    "%s: the fields of each day build that day back, by month code and by month",
    (calendar) => {
      let mismatches = 0;
      for (let epoch = first; epoch <= last; epoch++) {
        const [year, month, day] = isoFieldsOf(epoch);
        const iso = { year, month, day };
        const f = lunisolarFieldsOf(iso, calendar);
        const byCode = lunisolarDateFromFields(
          calendar,
          { year: f.year, monthCode: f.monthCode, day: f.day },
          "reject",
        );
        const byMonth = lunisolarDateFromFields(
          calendar,
          { year: f.year, month: f.month, day: f.day },
          "reject",
        );
        if (stringOfIso(byCode) !== stringOfIso(iso)) {
          mismatches++;
        }
        if (stringOfIso(byMonth) !== stringOfIso(iso)) {
          mismatches++;
        }
      }
      expect(mismatches).toBe(0);
    },
  );

  it.each(CALENDARS)(
    "%s: daysInYear is the sum of the month lengths of each year",
    (calendar) => {
      const bad: number[] = [];
      for (let year = 1899; year <= 2103; year++) {
        const data = lunisolarYear(calendar, year);
        let sum = 0;
        const months = data.leapMonth === 0 ? 12 : 13;
        for (let month = 1; month <= months; month++) {
          sum += 29 + ((data.monthLengths >> (month - 1)) & 1);
        }
        const day1 = lunisolarFieldsOf(
          isoFieldsToObject(isoFieldsOf(data.newYearEpochDays)),
          calendar,
        );
        if (day1.daysInYear !== sum) {
          bad.push(year);
        }
      }
      expect(bad).toEqual([]);
    },
  );
});

function isoFieldsToObject(fields: [number, number, number]) {
  return { year: fields[0], month: fields[1], day: fields[2] };
}
