import { describe, expect, it } from "vitest";
import { readBahaiDate } from "../../../internal/computedCalendar/bahai";
import { bahaiWorldCentreRows } from "../../../test/computedCalendar/bahaiWorldCentreRows";
import { birthOfTheBab } from "./birthOfTheBab";

describe("birthOfTheBab against the World Centre's table", () => {
  it("has the 50 published years to check", () => {
    expect(bahaiWorldCentreRows).toHaveLength(50);
  });

  it.each(bahaiWorldCentreRows)(
    "year $year is on $birthOfTheBab",
    ({ year, birthOfTheBab: expected }) => {
      expect(birthOfTheBab(year)).toBe(expected);
    },
  );
});

describe("birthOfTheBab after the published years", () => {
  // The eighth new moon and the sunset at Tehran from JPL DE440. In 333 the moon comes 1.3 minutes
  // after sunset, so it belongs to the next Badíʿ day.
  it.each`
    year   | expected
    ${222} | ${"2065-10-30"}
    ${333} | ${"2176-11-03"}
    ${361} | ${"2204-10-25"}
  `("year $year is computed as $expected", ({ year, expected }) => {
    expect(birthOfTheBab(year)).toBe(expected);
  });
});

describe("birthOfTheBab as a Badíʿ date", () => {
  // 172: the House of Justice's message of 10 July 2014 prints 10 and 11 Qudrat (M13). The others
  // follow from the published ISO date and Naw-Rúz: 19 days a month from 1 Bahá.
  it.each`
    year   | monthCode | day
    ${172} | ${"M13"}  | ${10}
    ${173} | ${"M12"}  | ${18}
    ${181} | ${"M12"}  | ${19}
    ${184} | ${"M12"}  | ${15}
    ${191} | ${"M13"}  | ${10}
    ${210} | ${"M13"}  | ${9}
    ${218} | ${"M11"}  | ${19}
    ${221} | ${"M13"}  | ${8}
    ${222} | ${"M12"}  | ${16}
    ${333} | ${"M13"}  | ${1}
    ${361} | ${"M12"}  | ${10}
  `("year $year is on $monthCode day $day", ({ year, monthCode, day }) => {
    expect(readBahaiDate(birthOfTheBab(year))).toMatchObject({
      year,
      monthCode,
      day,
    });
  });

  it("falls in Mashíyyat, ʿIlm or Qudrat in every year from 172 to 361", () => {
    const monthCodes = Array.from(
      { length: 190 },
      (_, index) => readBahaiDate(birthOfTheBab(172 + index))?.monthCode,
    );

    expect([...new Set(monthCodes)].sort()).toEqual(["M11", "M12", "M13"]);
  });
});

describe("birthOfTheBab with an invalid year", () => {
  it.each`
    label          | year
    ${"171"}       | ${171}
    ${"362"}       | ${362}
    ${"0"}         | ${0}
    ${"-1"}        | ${-1}
    ${"183.5"}     | ${183.5}
    ${"NaN"}       | ${NaN}
    ${"Infinity"}  | ${Infinity}
    ${"'183'"}     | ${"183"}
    ${"null"}      | ${null}
    ${"undefined"} | ${undefined}
    ${"{}"}        | ${{}}
  `("returns '' for $label", ({ year }) => {
    expect(birthOfTheBab(year)).toBe("");
  });
});
