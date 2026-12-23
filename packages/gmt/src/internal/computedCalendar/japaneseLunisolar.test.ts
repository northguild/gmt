import { describe, expect, it } from "vitest";
import { isoDateString } from "../epochDay";
import { computedDateAdd } from "./arithmetic";
import {
  buildJapaneseLunisolarDateFromYear,
  japaneseLunisolarCalendarOf,
  readJapaneseLunisolarDate,
} from "./japaneseLunisolar";

// 1888-02-12 and 2103-02-06 as days from 1970-01-01.
const FIRST = -29_908;
const LAST = 48_613;

describe("japaneseLunisolarCalendarOf", () => {
  it.each`
    resolution
    ${"leap-month-11"}
    ${"leap-month-7"}
    ${"leap-month-1"}
  `("builds the $resolution calendar once", ({ resolution }) => {
    const calendar = japaneseLunisolarCalendarOf(resolution);
    expect(calendar).not.toBeNull();
    expect(japaneseLunisolarCalendarOf(resolution)).toBe(calendar);
    expect([calendar?.firstEpochDay, calendar?.lastEpochDay]).toEqual([
      FIRST,
      LAST,
    ]);
  });

  it.each`
    resolution                     | label
    ${undefined}                   | ${"undefined"}
    ${null}                        | ${"null"}
    ${""}                          | ${"''"}
    ${"11"}                        | ${"'11'"}
    ${"M11L"}                      | ${"'M11L'"}
    ${"constructor"}               | ${"'constructor'"}
    ${"toString"}                  | ${"'toString'"}
    ${"__proto__"}                 | ${"'__proto__'"}
    ${new String("leap-month-11")} | ${"new String('leap-month-11')"}
    ${["leap-month-11"]}           | ${"['leap-month-11']"}
  `("is null for $label", ({ resolution }) => {
    expect(japaneseLunisolarCalendarOf(resolution)).toBeNull();
  });

  it.each`
    epochDay     | label
    ${FIRST - 1} | ${"1888-02-11"}
    ${LAST + 1}  | ${"2103-02-07"}
    ${NaN}       | ${"NaN"}
  `("fieldsAt throws RangeError for $label", ({ epochDay }) => {
    expect(() =>
      japaneseLunisolarCalendarOf("leap-month-11")?.fieldsAt(epochDay),
    ).toThrow(RangeError);
  });

  // 2103-03-01 is day 48636; 60 days earlier is inside the range, so only a check of the start
  // date refuses it.
  it("refuses an add that starts past the range", () => {
    const calendar = japaneseLunisolarCalendarOf("leap-month-11")!;
    expect(() =>
      computedDateAdd(
        calendar,
        48_636,
        { years: 0, months: 0, weeks: 0, days: -60 },
        "constrain",
      ),
    ).toThrow(RangeError);
  });

  it.each`
    resolution
    ${"leap-month-11"}
    ${"leap-month-7"}
    ${"leap-month-1"}
  `(
    "$resolution: every day of the range round-trips and follows the day before",
    ({ resolution }) => {
      const calendar = japaneseLunisolarCalendarOf(resolution)!;
      const problems: string[] = [];
      let days = 0;
      let previous = calendar.fieldsAt(FIRST);
      for (let epochDay = FIRST; epochDay <= LAST; epochDay++) {
        days++;
        const f = calendar.fieldsAt(epochDay);
        const iso = isoDateString(epochDay);
        const built = buildJapaneseLunisolarDateFromYear(
          f.year,
          f.monthCode,
          f.day,
          resolution,
        );
        if (built !== iso) problems.push(`${iso}: built ${built}`);
        if (epochDay === FIRST) continue;
        const newMonth = f.day === 1;
        const newYear = newMonth && f.month === 1;
        const follows =
          (newMonth
            ? previous.day === previous.daysInMonth
            : f.day === previous.day + 1) &&
          (newYear
            ? f.year === previous.year + 1 &&
              previous.month === previous.monthsInYear &&
              previous.dayOfYear === previous.daysInYear &&
              f.dayOfYear === 1
            : f.year === previous.year &&
              f.month === previous.month + (newMonth ? 1 : 0) &&
              f.dayOfYear === previous.dayOfYear + 1);
        if (!follows) problems.push(`${iso}: does not follow`);
        previous = f;
      }
      expect(days).toBe(78_522);
      expect(problems).toEqual([]);
    },
  );
});

describe("readJapaneseLunisolarDate", () => {
  it("reads an ISO date", () => {
    expect(readJapaneseLunisolarDate("2026-02-17", "leap-month-7")).toEqual({
      year: 2026,
      month: 1,
      monthCode: "M01",
      day: 1,
      dayOfYear: 1,
      daysInMonth: 30,
      daysInYear: 355,
      monthsInYear: 12,
      inLeapYear: false,
    });
  });

  it("is null for an unknown resolution or a value that is no date", () => {
    expect(readJapaneseLunisolarDate("2026-02-17", "11")).toBeNull();
    expect(readJapaneseLunisolarDate("2026-02-30", "leap-month-7")).toBeNull();
  });
});

describe("buildJapaneseLunisolarDateFromYear", () => {
  it("builds the ISO date", () => {
    expect(
      buildJapaneseLunisolarDateFromYear(2026, "M08", 15, "leap-month-11"),
    ).toBe("2026-09-25");
  });

  it("never moves a missing day", () => {
    expect(
      buildJapaneseLunisolarDateFromYear(2025, "M06L", 30, "leap-month-1"),
    ).toBe("");
  });
});
