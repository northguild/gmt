import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToBikramSambatCalendar } from "./convertDateToBikramSambatCalendar";

describe("convertDateToBikramSambatCalendar", () => {
  it.each`
    iso             | year    | month | day   | dayOfYear | daysInMonth | daysInYear
    ${"1943-04-14"} | ${2000} | ${1}  | ${1}  | ${1}      | ${30}       | ${365}
    ${"1967-07-15"} | ${2024} | ${3}  | ${31} | ${93}     | ${31}       | ${365}
    ${"1967-07-16"} | ${2024} | ${4}  | ${1}  | ${94}     | ${32}       | ${365}
    ${"1978-05-14"} | ${2035} | ${2}  | ${1}  | ${31}     | ${32}       | ${365}
    ${"1979-01-14"} | ${2035} | ${9}  | ${30} | ${276}    | ${30}       | ${365}
    ${"1979-01-15"} | ${2035} | ${10} | ${1}  | ${277}    | ${29}       | ${365}
    ${"1990-02-12"} | ${2046} | ${11} | ${1}  | ${306}    | ${30}       | ${366}
    ${"1994-07-16"} | ${2051} | ${4}  | ${1}  | ${94}     | ${32}       | ${365}
    ${"2005-05-14"} | ${2062} | ${1}  | ${31} | ${31}     | ${31}       | ${365}
    ${"2005-05-15"} | ${2062} | ${2}  | ${1}  | ${32}     | ${31}       | ${365}
    ${"2010-03-14"} | ${2066} | ${12} | ${1}  | ${335}    | ${31}       | ${365}
    ${"2017-02-12"} | ${2073} | ${11} | ${1}  | ${306}    | ${30}       | ${366}
    ${"2025-04-13"} | ${2081} | ${12} | ${31} | ${366}    | ${31}       | ${366}
    ${"2025-04-14"} | ${2082} | ${1}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"2026-04-14"} | ${2083} | ${1}  | ${1}  | ${1}      | ${31}       | ${365}
    ${"2026-12-24"} | ${2083} | ${9}  | ${9}  | ${255}    | ${30}       | ${365}
    ${"2027-04-14"} | ${2084} | ${1}  | ${1}  | ${1}      | ${31}       | ${366}
    ${"2123-04-15"} | ${2179} | ${12} | ${30} | ${365}    | ${30}       | ${365}
  `(
    "reads $iso as $year-$month-$day",
    ({ iso, year, month, day, dayOfYear, daysInMonth, daysInYear }) => {
      expect(convertDateToBikramSambatCalendar(iso)).toEqual({
        year,
        month,
        monthCode: `M${String(month).padStart(2, "0")}`,
        day,
        dayOfYear,
        daysInMonth,
        daysInYear,
        monthsInYear: 12,
        inLeapYear: daysInYear === 366,
      });
    },
  );

  it.each`
    value
    ${"1943-04-13"}
    ${"2123-04-16"}
    ${"2026-02-30"}
    ${"2026-1-07"}
    ${"2026-01-07[u-ca=gregory]"}
    ${"2026-01-07[UTC]"}
    ${"2026-01-07T00:00"}
    ${""}
  `("returns null for '$value'", ({ value }) => {
    expect(convertDateToBikramSambatCalendar(value)).toBeNull();
  });

  it("returns null for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToBikramSambatCalendar(make() as never),
        kind,
      ).toBeNull();
    }
  });

  it("returns a fresh object each call", () => {
    expect(convertDateToBikramSambatCalendar("2026-12-24")).not.toBe(
      convertDateToBikramSambatCalendar("2026-12-24"),
    );
  });
});
