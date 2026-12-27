import { describe, expect, it } from "vitest";
import { readJavaneseWeton, wetonAt, wetonDayFrom } from "./javaneseWeton";

describe("javaneseWeton", () => {
  it.each`
    epochDay
    ${0.5}
    ${NaN}
    ${Infinity}
    ${2 ** 53}
  `("throws RangeError for epoch day $epochDay", ({ epochDay }) => {
    expect(() => wetonAt(epochDay)).toThrow(RangeError);
  });

  it("reads only the two members of a weton", () => {
    expect(
      readJavaneseWeton({ dayOfWeek: 2, pasaran: 5, other: 1 }),
    ).toStrictEqual({ dayOfWeek: 2, pasaran: 5 });
  });

  it.each`
    direction | expected
    ${1}      | ${26}
    ${-1}     | ${-9}
  `(
    "finds the Tuesday Kliwon nearest epoch day 0 in direction $direction at day $expected",
    ({ direction, expected }) => {
      expect(wetonDayFrom({ dayOfWeek: 2, pasaran: 5 }, 0, direction)).toBe(
        expected,
      );
    },
  );
});
