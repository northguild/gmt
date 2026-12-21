import { describe, expect, it } from "vitest";
import { BAHAI_CALENDAR } from "../../../internal/computedCalendar/bahai";
import { addComputedDate } from "../../../internal/computedCalendar/dateOps";
import { birthOfBahaullah } from "./birthOfBahaullah";
import { birthOfTheBab } from "./birthOfTheBab";

describe("birthOfBahaullah", () => {
  // The day after the Birth of the Báb: the World Centre's table up to 221, then JPL DE440. In 181
  // and 218 the two days lie in different Badíʿ months.
  it.each`
    year   | expected
    ${172} | ${"2015-11-14"}
    ${173} | ${"2016-11-02"}
    ${181} | ${"2024-11-03"}
    ${184} | ${"2027-10-31"}
    ${191} | ${"2034-11-13"}
    ${210} | ${"2053-11-12"}
    ${218} | ${"2061-10-15"}
    ${221} | ${"2064-11-11"}
    ${222} | ${"2065-10-31"}
    ${333} | ${"2176-11-04"}
    ${361} | ${"2204-10-26"}
  `("year $year is on $expected", ({ year, expected }) => {
    expect(birthOfBahaullah(year)).toBe(expected);
  });

  it("is one Badíʿ day after the Birth of the Báb in every year from 172 to 361", () => {
    const years = Array.from({ length: 190 }, (_, index) => 172 + index);

    expect(years.map((year) => birthOfBahaullah(year))).toEqual(
      years.map((year) =>
        addComputedDate(
          BAHAI_CALENDAR,
          birthOfTheBab(year),
          { days: 1 },
          undefined,
          1,
        ),
      ),
    );
    // "" on both sides would also be equal.
    expect(years.filter((year) => birthOfBahaullah(year) === "")).toEqual([]);
  });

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
    expect(birthOfBahaullah(year)).toBe("");
  });
});
