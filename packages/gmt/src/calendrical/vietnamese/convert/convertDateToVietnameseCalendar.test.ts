import { describe, expect, it } from "vitest";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { lunisolarFieldsOf } from "../../../internal/lunisolar/fields";
import { isoOfString } from "../../../internal/lunisolar/testHelpers";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromVietnameseCalendarYear } from "./buildDateFromVietnameseCalendarYear";
import { convertDateToVietnameseCalendar } from "./convertDateToVietnameseCalendar";

const rows = [
  {
    iso: "2026-12-20",
    year: 2026,
    month: 11,
    monthCode: "M11",
    day: 12,
    dayOfYear: 307,
    daysInMonth: 30,
    daysInYear: 354,
    monthsInYear: 12,
    inLeapYear: false,
  },
  {
    iso: "2026-02-17",
    year: 2026,
    month: 1,
    monthCode: "M01",
    day: 1,
    dayOfYear: 1,
    daysInMonth: 30,
    daysInYear: 354,
    monthsInYear: 12,
    inLeapYear: false,
  },
  {
    iso: "2026-02-16",
    year: 2025,
    month: 13,
    monthCode: "M12",
    day: 29,
    dayOfYear: 384,
    daysInMonth: 29,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "1985-01-21",
    year: 1985,
    month: 1,
    monthCode: "M01",
    day: 1,
    dayOfYear: 1,
    daysInMonth: 30,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "1985-02-20",
    year: 1985,
    month: 2,
    monthCode: "M02",
    day: 1,
    dayOfYear: 31,
    daysInMonth: 29,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "1985-03-21",
    year: 1985,
    month: 3,
    monthCode: "M02L",
    day: 1,
    dayOfYear: 60,
    daysInMonth: 30,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "1985-04-20",
    year: 1985,
    month: 4,
    monthCode: "M03",
    day: 1,
    dayOfYear: 90,
    daysInMonth: 30,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "1985-01-20",
    year: 1984,
    month: 12,
    monthCode: "M12",
    day: 30,
    dayOfYear: 354,
    daysInMonth: 30,
    daysInYear: 354,
    monthsInYear: 12,
    inLeapYear: false,
  },
  {
    iso: "2025-07-25",
    year: 2025,
    month: 7,
    monthCode: "M06L",
    day: 1,
    dayOfYear: 178,
    daysInMonth: 29,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "2023-04-19",
    year: 2023,
    month: 3,
    monthCode: "M02L",
    day: 29,
    dayOfYear: 88,
    daysInMonth: 29,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "1967-12-31",
    year: 1967,
    month: 12,
    monthCode: "M12",
    day: 1,
    dayOfYear: 326,
    daysInMonth: 29,
    daysInYear: 354,
    monthsInYear: 12,
    inLeapYear: false,
  },
  {
    iso: "-271821-04-19",
    year: -271_821,
    month: 3,
    monthCode: "M03",
    day: 17,
    dayOfYear: 76,
    daysInMonth: 30,
    daysInYear: 354,
    monthsInYear: 12,
    inLeapYear: false,
  },
  {
    iso: "+275760-09-13",
    year: 275_760,
    month: 7,
    monthCode: "M07",
    day: 30,
    dayOfYear: 207,
    daysInMonth: 30,
    daysInYear: 354,
    monthsInYear: 12,
    inLeapYear: false,
  },
  // The next three rows were checked against the polyfill's chinese calendar, which agrees with
  // Vietnam in 2001, 2020 and 2024 (the calendars differ in New Year or leap month only in 1968,
  // 1969, 1984, 1985, 1987, 2007, 2030 and 2053).
  {
    iso: "2024-02-10",
    year: 2024,
    month: 1,
    monthCode: "M01",
    day: 1,
    dayOfYear: 1,
    daysInMonth: 29,
    daysInYear: 354,
    monthsInYear: 12,
    inLeapYear: false,
  },
  {
    iso: "2020-05-23",
    year: 2020,
    month: 5,
    monthCode: "M04L",
    day: 1,
    dayOfYear: 120,
    daysInMonth: 29,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
  {
    iso: "2001-05-23",
    year: 2001,
    month: 5,
    monthCode: "M04L",
    day: 1,
    dayOfYear: 120,
    daysInMonth: 29,
    daysInYear: 384,
    monthsInYear: 13,
    inLeapYear: true,
  },
];

describe("convertDateToVietnameseCalendar", () => {
  it.each(rows)(
    "reads $iso as $year $monthCode $day with every field",
    ({ iso, ...fields }) => {
      expect(convertDateToVietnameseCalendar(iso)).toEqual(fields);
    },
  );

  it.each(rows)(
    "round-trips $iso through the build function",
    ({ iso, year, monthCode, day }) => {
      expect(buildDateFromVietnameseCalendarYear(year, monthCode, day)).toBe(
        iso,
      );
    },
  );

  it("reads 1985-01-21 as 1985 M01 1, where chinese has 1984 M12 1", () => {
    const vietnamese = convertDateToVietnameseCalendar("1985-01-21");
    const chinese = lunisolarFieldsOf(isoOfString("1985-01-21"), "chinese");
    expect([vietnamese?.year, vietnamese?.monthCode, vietnamese?.day]).toEqual([
      1985,
      "M01",
      1,
    ]);
    expect([chinese.year, chinese.monthCode, chinese.day]).toEqual([
      1984,
      "M12",
      1,
    ]);
  });

  it.each`
    value
    ${"2024-02-30"}
    ${"2024-01-07T00:00"}
    ${"2026-12-20[u-ca=chinese]"}
    ${"+275760-09-14"}
    ${"-271821-04-18"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToVietnameseCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToVietnameseCalendar(make() as never), kind).toBeNull();
    }
  });

  it("returns a fresh object each call: changing one result leaves the next unchanged", () => {
    const first = convertDateToVietnameseCalendar("2026-12-20")!;
    first.day = 99;
    first.monthCode = "M99";
    expect(convertDateToVietnameseCalendar("2026-12-20")).toMatchObject({
      day: 12,
      monthCode: "M11",
    });
  });

  it("round-trips 500 seeded days through the build function", () => {
    let state = 119;
    const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1;
    const problems: string[] = [];
    for (let i = 0; i < 500; i++) {
      state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
      const iso = isoDateString(MIN_EPOCH_DAY + (state % span));
      const f = convertDateToVietnameseCalendar(iso);
      if (
        f === null ||
        buildDateFromVietnameseCalendarYear(f.year, f.monthCode, f.day) !== iso
      ) {
        problems.push(iso);
      }
    }
    expect(problems).toEqual([]);
  });
});
