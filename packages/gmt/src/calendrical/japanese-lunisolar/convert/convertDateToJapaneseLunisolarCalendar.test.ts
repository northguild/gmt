import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { japaneseLunisolarOracleCore } from "../../../test/computedCalendar/japaneseLunisolarCore";
import { japaneseLunisolarRows } from "../../../test/computedCalendar/japaneseLunisolarRows";
import { describeCalendarOracle } from "../../../test/computedCalendar/oracle";
import { convertDateToJapaneseLunisolarCalendar } from "./convertDateToJapaneseLunisolarCalendar";

const RESOLUTIONS = ["leap-month-11", "leap-month-7", "leap-month-1"] as const;

for (const resolution of RESOLUTIONS) {
  describeCalendarOracle(`japanese lunisolar convert ${resolution}`, {
    ...japaneseLunisolarOracleCore(resolution),
    rows: japaneseLunisolarRows(resolution),
  });
}

// Fields are written year month monthCode day dayOfYear daysInMonth daysInYear monthsInYear
// inLeapYear.
function fieldsOf(text: string) {
  const [year, month, monthCode, day, dayOfYear, dim, diy, miy, leap] =
    text.split(" ");
  return {
    year: Number(year),
    month: Number(month),
    monthCode,
    day: Number(day),
    dayOfYear: Number(dayOfYear),
    daysInMonth: Number(dim),
    daysInYear: Number(diy),
    monthsInYear: Number(miy),
    inLeapYear: leap === "true",
  };
}

describe("convertDateToJapaneseLunisolarCalendar", () => {
  it.each`
    iso             | fields                                  | why
    ${"1888-02-12"} | ${"1888 1 M01 1 1 30 354 12 false"}     | ${"the first date"}
    ${"1890-01-21"} | ${"1889 13 M12L 1 356 29 384 13 true"}  | ${"a leap month 12"}
    ${"1984-11-23"} | ${"1984 11 M10L 1 296 29 384 13 true"}  | ${"a leap month 10"}
    ${"2005-12-02"} | ${"2005 11 M11 1 297 29 354 12 false"}  | ${"a moon at 00:00:56"}
    ${"2025-07-25"} | ${"2025 7 M06L 1 178 29 384 13 true"}   | ${"a leap month 6"}
    ${"2026-02-17"} | ${"2026 1 M01 1 1 30 355 12 false"}     | ${"a New Year"}
    ${"2026-12-23"} | ${"2026 11 M11 15 310 30 355 12 false"} | ${"an ordinary day"}
    ${"2051-11-03"} | ${"2051 10 M10 1 266 30 355 12 false"}  | ${"a moon at 23:59:25"}
    ${"2074-08-23"} | ${"2074 8 M07 1 209 29 384 13 true"}    | ${"a moon at 00:00:23"}
    ${"2103-02-06"} | ${"2102 12 M12 29 355 29 355 12 false"} | ${"the last date"}
  `("reads $iso ($why) with every field in every resolution", (row) => {
    for (const resolution of RESOLUTIONS) {
      expect(
        convertDateToJapaneseLunisolarCalendar(row.iso, resolution),
        resolution,
      ).toEqual(fieldsOf(row.fields));
    }
  });

  // The official almanac for 1908 prints each month as long (30 days) or short (29).
  it.each`
    iso             | monthCode | days
    ${"1908-08-27"} | ${"M08"}  | ${29}
    ${"1908-09-25"} | ${"M09"}  | ${30}
    ${"1908-10-25"} | ${"M10"}  | ${30}
    ${"1908-11-24"} | ${"M11"}  | ${29}
  `(
    "gives the month '$monthCode' from $iso its printed $days days",
    ({ iso, monthCode, days }) => {
      expect(
        convertDateToJapaneseLunisolarCalendar(iso, "leap-month-11"),
      ).toMatchObject({ monthCode, day: 1, daysInMonth: days });
    },
  );

  // year month monthCode day, then dayOfYear daysInYear monthsInYear (not for the last day of
  // 2032), under leap months 11, 7 and 1 of the winter of 2033-34.
  it.each`
    iso             | eleven                          | seven                          | one
    ${"2033-01-30"} | ${"2032 12 M12 30"}             | ${"2032 12 M12 30"}            | ${"2032 12 M12 30"}
    ${"2033-01-31"} | ${"2033 1 M01 1 1 384 13"}      | ${"2033 1 M01 1 1 384 13"}     | ${"2033 1 M01 1 1 354 12"}
    ${"2033-08-24"} | ${"2033 7 M07 30 206 384 13"}   | ${"2033 7 M07 30 206 384 13"}  | ${"2033 7 M07 30 206 354 12"}
    ${"2033-08-25"} | ${"2033 8 M08 1 207 384 13"}    | ${"2033 8 M07L 1 207 384 13"}  | ${"2033 8 M08 1 207 354 12"}
    ${"2033-09-23"} | ${"2033 9 M09 1 236 384 13"}    | ${"2033 9 M08 1 236 384 13"}   | ${"2033 9 M09 1 236 354 12"}
    ${"2033-10-23"} | ${"2033 10 M10 1 266 384 13"}   | ${"2033 10 M09 1 266 384 13"}  | ${"2033 10 M10 1 266 354 12"}
    ${"2033-11-22"} | ${"2033 11 M11 1 296 384 13"}   | ${"2033 11 M10 1 296 384 13"}  | ${"2033 11 M11 1 296 354 12"}
    ${"2033-12-22"} | ${"2033 12 M11L 1 326 384 13"}  | ${"2033 12 M11 1 326 384 13"}  | ${"2033 12 M12 1 326 354 12"}
    ${"2034-01-19"} | ${"2033 12 M11L 29 354 384 13"} | ${"2033 12 M11 29 354 384 13"} | ${"2033 12 M12 29 354 354 12"}
    ${"2034-01-20"} | ${"2033 13 M12 1 355 384 13"}   | ${"2033 13 M12 1 355 384 13"}  | ${"2034 1 M01 1 1 384 13"}
    ${"2034-02-19"} | ${"2034 1 M01 1 1 354 12"}      | ${"2034 1 M01 1 1 354 12"}     | ${"2034 2 M01L 1 31 384 13"}
    ${"2034-03-20"} | ${"2034 2 M02 1 30 354 12"}     | ${"2034 2 M02 1 30 354 12"}    | ${"2034 3 M02 1 60 384 13"}
    ${"2035-02-07"} | ${"2034 12 M12 29 354 354 12"}  | ${"2034 12 M12 29 354 354 12"} | ${"2034 13 M12 29 384 384 13"}
    ${"2035-02-08"} | ${"2035 1 M01 1 1 354 12"}      | ${"2035 1 M01 1 1 354 12"}     | ${"2035 1 M01 1 1 354 12"}
  `(
    "reads $iso as '$eleven', '$seven', '$one' under leap months 11, 7, 1",
    ({ iso, eleven, seven, one }) => {
      const read = RESOLUTIONS.map((resolution) => {
        const f = convertDateToJapaneseLunisolarCalendar(iso, resolution)!;
        const columns = [f.year, f.month, f.monthCode, f.day];
        if (eleven.split(" ").length > 4) {
          columns.push(f.dayOfYear, f.daysInYear, f.monthsInYear);
          expect(f.inLeapYear).toBe(f.monthsInYear === 13);
        }
        return columns.join(" ");
      });
      expect(read).toEqual([eleven, seven, one]);
    },
  );

  it.each`
    value
    ${"1888-02-11"}
    ${"2103-02-07"}
    ${"2024-02-30"}
    ${"2026-02-17T00:00"}
    ${"2026-02-17[u-ca=chinese]"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    for (const resolution of RESOLUTIONS) {
      expect(
        convertDateToJapaneseLunisolarCalendar(value, resolution),
      ).toBeNull();
    }
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToJapaneseLunisolarCalendar(
          make() as never,
          "leap-month-11",
        ),
        kind,
      ).toBeNull();
    }
  });

  // 2026-02-17 does not depend on the resolution, and still needs a valid one.
  it.each`
    resolution                     | label
    ${undefined}                   | ${"undefined"}
    ${null}                        | ${"null"}
    ${""}                          | ${"''"}
    ${"11"}                        | ${"'11'"}
    ${"M11L"}                      | ${"'M11L'"}
    ${"constructor"}               | ${"'constructor'"}
    ${new String("leap-month-11")} | ${"new String('leap-month-11')"}
    ${["leap-month-11"]}           | ${"['leap-month-11']"}
  `("returns null with resolution $label", ({ resolution }) => {
    expect(
      convertDateToJapaneseLunisolarCalendar("2026-02-17", resolution),
    ).toBeNull();
  });

  it("returns null when the resolution is missing", () => {
    const call = convertDateToJapaneseLunisolarCalendar as (
      value: string,
    ) => unknown;
    expect(call("2026-02-17")).toBeNull();
  });

  it("returns a fresh object each call: changing one result leaves the next unchanged", () => {
    const first = convertDateToJapaneseLunisolarCalendar(
      "2026-12-23",
      "leap-month-11",
    )!;
    first.day = 99;
    expect(
      convertDateToJapaneseLunisolarCalendar("2026-12-23", "leap-month-11")
        ?.day,
    ).toBe(15);
  });
});
