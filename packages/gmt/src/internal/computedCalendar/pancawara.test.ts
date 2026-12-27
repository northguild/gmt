import { describe, expect, it } from "vitest";
import { pancawaraAt } from "./pancawara";

/* 1 Umanis, 2 Paing, 3 Pon, 4 Wage, 5 Kliwon (Wariga Siddhi p. 40). */
describe("pancawaraAt", () => {
  it.each`
    epochDay | iso             | expected
    ${0}     | ${"1970-01-01"} | ${4}
    ${20548} | ${"2026-04-05"} | ${2}
    ${-7}    | ${"1969-12-25"} | ${2}
    ${-6}    | ${"1969-12-26"} | ${3}
    ${-5}    | ${"1969-12-27"} | ${4}
    ${-4}    | ${"1969-12-28"} | ${5}
    ${-3}    | ${"1969-12-29"} | ${1}
  `(
    "reads epoch day $epochDay ($iso) as day $expected of the 5-day week",
    ({ epochDay, expected }) => {
      expect(pancawaraAt(epochDay)).toBe(expected);
    },
  );

  it.each`
    epochDay   | label
    ${NaN}     | ${"NaN"}
    ${1.5}     | ${"1.5"}
    ${2 ** 53} | ${"2 ** 53"}
  `("throws RangeError for epoch day $label", ({ epochDay }) => {
    expect(() => pancawaraAt(epochDay)).toThrow(RangeError);
  });
});
