import { describe, expect, it } from "vitest";
import { buildDateFromNanakshahiCalendarYear } from "./buildDateFromNanakshahiCalendarYear";

/** An object whose every conversion to a primitive throws. */
const throwingObject = (): unknown =>
  Object.defineProperties(
    {},
    {
      [Symbol.toPrimitive]: {
        get: () => {
          throw new Error("read");
        },
      },
      valueOf: {
        get: () => {
          throw new Error("read");
        },
      },
      toString: {
        get: () => {
          throw new Error("read");
        },
      },
    },
  );

describe("buildDateFromNanakshahiCalendarYear", () => {
  it.each`
    year       | monthCode | day   | expected
    ${535}     | ${"M12"}  | ${31} | ${"2004-03-13"}
    ${534}     | ${"M12"}  | ${31} | ${""}
    ${531}     | ${"M01"}  | ${1}  | ${"1999-03-14"}
    ${555}     | ${"M12"}  | ${31} | ${"2024-03-13"}
    ${535}     | ${"M01"}  | ${31} | ${"2003-04-13"}
    ${535}     | ${"M06"}  | ${31} | ${""}
    ${1}       | ${"M01"}  | ${1}  | ${"1469-03-14"}
    ${0}       | ${"M01"}  | ${1}  | ${"1468-03-14"}
    ${-1}      | ${"M12"}  | ${31} | ${"1468-03-13"}
    ${-273289} | ${"M02"}  | ${6}  | ${"-271821-04-19"}
    ${-273289} | ${"M02"}  | ${5}  | ${""}
    ${274292}  | ${"M06"}  | ${29} | ${"+275760-09-13"}
    ${274292}  | ${"M06"}  | ${30} | ${""}
  `(
    "builds $year $monthCode $day as '$expected'",
    ({ year, monthCode, day, expected }) => {
      expect(buildDateFromNanakshahiCalendarYear(year, monthCode, day)).toBe(
        expected,
      );
    },
  );

  it.each`
    monthCode
    ${"M13"}
    ${"M00"}
    ${"M01L"}
    ${"m01"}
    ${"1"}
  `("returns '' for month code '$monthCode'", ({ monthCode }) => {
    expect(buildDateFromNanakshahiCalendarYear(535, monthCode, 1)).toBe("");
  });

  it.each`
    day         | label
    ${0}        | ${"0"}
    ${-1}       | ${"-1"}
    ${1.5}      | ${"1.5"}
    ${NaN}      | ${"NaN"}
    ${Infinity} | ${"Infinity"}
    ${"1"}      | ${'"1"'}
  `("returns '' for day $label", ({ day }) => {
    expect(buildDateFromNanakshahiCalendarYear(535, "M01", day as never)).toBe(
      "",
    );
  });

  it.each`
    year        | label
    ${535.5}    | ${"535.5"}
    ${NaN}      | ${"NaN"}
    ${Infinity} | ${"Infinity"}
    ${"535"}    | ${'"535"'}
    ${1e300}    | ${"1e300"}
  `("returns '' for year $label", ({ year }) => {
    expect(buildDateFromNanakshahiCalendarYear(year as never, "M01", 1)).toBe(
      "",
    );
  });

  it.each`
    label                                | make
    ${"null"}                            | ${() => null}
    ${"undefined"}                       | ${() => undefined}
    ${"a symbol"}                        | ${() => Symbol("535")}
    ${"an object with throwing getters"} | ${throwingObject}
  `("returns '' for $label in each position", ({ make }) => {
    const bad = (make as () => never)();

    expect(buildDateFromNanakshahiCalendarYear(bad, "M01", 1)).toBe("");
    expect(buildDateFromNanakshahiCalendarYear(535, bad, 1)).toBe("");
    expect(buildDateFromNanakshahiCalendarYear(535, "M01", bad)).toBe("");
  });

  it.each`
    year     | monthCode | day   | iso
    ${530}   | ${"M12"}  | ${30} | ${"1999-03-13"}
    ${531}   | ${"M12"}  | ${18} | ${"2000-02-29"}
    ${531}   | ${"M12"}  | ${31} | ${"2000-03-13"}
    ${534}   | ${"M12"}  | ${30} | ${"2003-03-13"}
    ${535}   | ${"M02"}  | ${1}  | ${"2003-04-14"}
    ${535}   | ${"M12"}  | ${17} | ${"2004-02-28"}
    ${535}   | ${"M12"}  | ${18} | ${"2004-02-29"}
    ${535}   | ${"M12"}  | ${19} | ${"2004-03-01"}
    ${536}   | ${"M01"}  | ${1}  | ${"2004-03-14"}
    ${546}   | ${"M12"}  | ${29} | ${"2015-03-12"}
    ${547}   | ${"M01"}  | ${1}  | ${"2015-03-14"}
    ${547}   | ${"M12"}  | ${29} | ${"2016-03-11"}
    ${431}   | ${"M12"}  | ${18} | ${"1900-03-01"}
    ${631}   | ${"M12"}  | ${30} | ${"2100-03-13"}
    ${558}   | ${"M10"}  | ${13} | ${"2026-12-26"}
    ${0}     | ${"M12"}  | ${30} | ${"1469-03-13"}
    ${-1}    | ${"M12"}  | ${18} | ${"1468-02-29"}
    ${-1468} | ${"M10"}  | ${19} | ${"0001-01-01"}
  `(
    "builds $year $monthCode $day back to $iso",
    ({ year, monthCode, day, iso }) => {
      expect(buildDateFromNanakshahiCalendarYear(year, monthCode, day)).toBe(
        iso,
      );
    },
  );
});
