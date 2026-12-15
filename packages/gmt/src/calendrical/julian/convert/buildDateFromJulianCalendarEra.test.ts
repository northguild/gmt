import { describe, expect, it } from "vitest";
import { buildDateFromJulianCalendarEra } from "./buildDateFromJulianCalendarEra";

describe("buildDateFromJulianCalendarEra", () => {
  it.each`
    era      | eraYear   | monthCode | day   | expected
    ${"ce"}  | ${2023}   | ${"M12"}  | ${25} | ${"2024-01-07"}
    ${"ad"}  | ${2023}   | ${"M12"}  | ${25} | ${"2024-01-07"}
    ${"bce"} | ${1}      | ${"M12"}  | ${31} | ${"0000-12-29"}
    ${"bc"}  | ${1}      | ${"M12"}  | ${31} | ${"0000-12-29"}
    ${"bce"} | ${4713}   | ${"M01"}  | ${1}  | ${"-004713-11-24"}
    ${"bce"} | ${1}      | ${"M02"}  | ${29} | ${"0000-02-27"}
    ${"ce"}  | ${0}      | ${"M12"}  | ${31} | ${"0000-12-29"}
    ${"bce"} | ${0}      | ${"M01"}  | ${1}  | ${"0000-12-30"}
    ${"bce"} | ${271817} | ${"M11"}  | ${19} | ${"-271821-04-19"}
    ${"ce"}  | ${275755} | ${"M01"}  | ${17} | ${"+275760-09-13"}
    ${"bc"}  | ${5}      | ${"M02"}  | ${29} | ${"-000004-02-27"}
    ${"ad"}  | ${100}    | ${"M02"}  | ${29} | ${"0100-02-27"}
  `(
    "builds $era $eraYear $monthCode $day as $expected",
    ({ era, eraYear, monthCode, day, expected }) => {
      expect(buildDateFromJulianCalendarEra(era, eraYear, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it("returns '' for an empty era", () => {
    expect(buildDateFromJulianCalendarEra("", 2023, "M12", 25)).toBe("");
  });

  it.each`
    era              | eraYear       | monthCode | day   | why
    ${"bce"}         | ${2}          | ${"M02"}  | ${29} | ${"2 BCE is year -1, not a leap year"}
    ${"CE"}          | ${2023}       | ${"M12"}  | ${25} | ${"era in capitals"}
    ${"AD"}          | ${2023}       | ${"M12"}  | ${25} | ${"alias in capitals"}
    ${"bce "}        | ${1}          | ${"M12"}  | ${31} | ${"trailing space"}
    ${"gregory"}     | ${2023}       | ${"M12"}  | ${25} | ${"a calendar id is not an era"}
    ${"julian"}      | ${2023}       | ${"M12"}  | ${25} | ${"a calendar id is not an era"}
    ${"ce"}          | ${1.5}        | ${"M12"}  | ${25} | ${"fractional era year"}
    ${"ce"}          | ${2023}       | ${"M13"}  | ${25} | ${"no thirteenth month"}
    ${"ce"}          | ${1e9}        | ${"M01"}  | ${1}  | ${"far outside the range"}
    ${1}             | ${2023}       | ${"M12"}  | ${25} | ${"era not a string"}
    ${undefined}     | ${2023}       | ${"M12"}  | ${25} | ${"era undefined"}
    ${"constructor"} | ${2023}       | ${"M12"}  | ${25} | ${"an Object.prototype name is not an era"}
    ${"__proto__"}   | ${2023}       | ${"M12"}  | ${25} | ${"an Object.prototype name is not an era"}
    ${"ce"}          | ${"2023"}     | ${"M12"}  | ${25} | ${"string era year"}
    ${"ce"}          | ${Number.NaN} | ${"M12"}  | ${25} | ${"NaN era year"}
    ${"ce"}          | ${2023}       | ${"M12"}  | ${32} | ${"day 32"}
    ${"ce"}          | ${1}          | ${"M02"}  | ${29} | ${"year 1 is not a leap year"}
    ${"bce"}         | ${271817}     | ${"M11"}  | ${18} | ${"one day before Temporal's first date"}
    ${"ce"}          | ${275755}     | ${"M01"}  | ${18} | ${"one day after Temporal's last date"}
  `(
    "returns '' for $era $eraYear $monthCode $day ($why)",
    ({ era, eraYear, monthCode, day }) => {
      expect(buildDateFromJulianCalendarEra(era, eraYear, monthCode, day)).toBe(
        "",
      );
    },
  );
});
