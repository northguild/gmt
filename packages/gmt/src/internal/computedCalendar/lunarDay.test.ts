import { describe, expect, it } from "vitest";
import { lunarDayKey, wantsSecondDay } from "./lunarDay";

describe("lunarDayKey", () => {
  it.each`
    day   | second   | expected
    ${1}  | ${false} | ${2}
    ${1}  | ${true}  | ${3}
    ${30} | ${false} | ${60}
    ${30} | ${true}  | ${61}
  `(
    "orders day $day, second $second, as $expected",
    ({ day, second, expected }) => {
      expect(lunarDayKey(day, second)).toBe(expected);
    },
  );
});

describe("wantsSecondDay", () => {
  it.each`
    label                    | options                      | expected
    ${"omitted"}             | ${undefined}                 | ${false}
    ${"empty"}               | ${{}}                        | ${false}
    ${"repeatedDay null"}    | ${{ repeatedDay: null }}     | ${false}
    ${"repeatedDay first"}   | ${{ repeatedDay: "first" }}  | ${false}
    ${"repeatedDay second"}  | ${{ repeatedDay: "second" }} | ${true}
    ${"repeatedDay third"}   | ${{ repeatedDay: "third" }}  | ${null}
    ${"a string of options"} | ${"second"}                  | ${null}
    ${"a number of options"} | ${2}                         | ${null}
  `("reads $label as $expected", ({ options, expected }) => {
    expect(wantsSecondDay(options)).toBe(expected);
  });
});
