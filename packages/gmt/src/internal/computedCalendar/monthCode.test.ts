import { describe, expect, it } from "vitest";
import {
  leapFirstMonthCodeKey,
  monthCodeKey,
  readMonthCode,
} from "./monthCode";

describe("readMonthCode", () => {
  it.each`
    label              | code      | expected
    ${"M01"}           | ${"M01"}  | ${{ number: 1, isLeap: false }}
    ${"M05L"}          | ${"M05L"} | ${{ number: 5, isLeap: true }}
    ${"M13"}           | ${"M13"}  | ${{ number: 13, isLeap: false }}
    ${"M99"}           | ${"M99"}  | ${{ number: 99, isLeap: false }}
    ${"M1"}            | ${"M1"}   | ${null}
    ${"m01"}           | ${"m01"}  | ${null}
    ${"M00"}           | ${"M00"}  | ${null}
    ${"M01l"}          | ${"M01l"} | ${null}
    ${"leading space"} | ${" M01"} | ${null}
    ${"M100"}          | ${"M100"} | ${null}
    ${"empty"}         | ${""}     | ${null}
    ${"number 5"}      | ${5}      | ${null}
    ${"null value"}    | ${null}   | ${null}
  `("reads $label as $expected", ({ code, expected }) => {
    expect(readMonthCode(code)).toEqual(expected);
  });
});

describe("monthCodeKey", () => {
  it("sorts a leap month after the common month and before the next number", () => {
    expect(monthCodeKey("M05")).toBeLessThan(monthCodeKey("M05L"));
    expect(monthCodeKey("M05L")).toBeLessThan(monthCodeKey("M06"));
  });

  it("throws RangeError for text that is not a month code", () => {
    expect(() => monthCodeKey("M1")).toThrow(RangeError);
  });
});

describe("leapFirstMonthCodeKey", () => {
  it("sorts a leap month after the month before and before the common month of its number", () => {
    expect(leapFirstMonthCodeKey("M04")).toBeLessThan(
      leapFirstMonthCodeKey("M05L"),
    );
    expect(leapFirstMonthCodeKey("M05L")).toBeLessThan(
      leapFirstMonthCodeKey("M05"),
    );
  });

  it("throws RangeError for text that is not a month code in the leap-first order", () => {
    expect(() => leapFirstMonthCodeKey("M1")).toThrow(RangeError);
  });
});
