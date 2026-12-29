import { getLargestDateTimeDurationUnit } from "./getLargestDateTimeDurationUnit";

describe("getLargestDateTimeDurationUnit", () => {
  it.each`
    units                               | expected
    ${["seconds", "minutes", "hours"]}  | ${"hours"}
    ${["milliseconds", "seconds"]}      | ${"seconds"}
    ${["microseconds", "milliseconds"]} | ${"milliseconds"}
    ${["days", "months", "years"]}      | ${"years"}
    ${["weeks", "days"]}                | ${"weeks"}
    ${["months", "days"]}               | ${"months"}
  `("returns $expected for units $units", ({ units, expected }) => {
    expect(getLargestDateTimeDurationUnit(units)).toBe(expected);
  });

  // Temporal §13.17: a singular unit name is the same unit as its plural; the result is the plural name.
  it.each`
    units                         | expected
    ${["hour", "day"]}            | ${"days"}
    ${["millisecond", "seconds"]} | ${"seconds"}
  `("returns $expected for units $units", ({ units, expected }) => {
    expect(getLargestDateTimeDurationUnit(units)).toBe(expected);
  });

  // An empty list, a non-array, or a list holding anything but a duration unit is invalid input, so the
  // result is the string sentinel. Singular names count as their plural (Temporal §13.17).
  it.each`
    units
    ${[]}
    ${null}
    ${undefined}
    ${"days"}
    ${{}}
    ${0}
    ${["days", "bananas"]}
    ${["fortnights"]}
    ${[1]}
  `("returns an empty string for invalid units $units", ({ units }) => {
    expect(getLargestDateTimeDurationUnit(units)).toBe("");
  });
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("getLargestDateTimeDurationUnit with a hole in the list", () => {
  it.each`
    list                                                        | label
    ${Object.assign(new Array(3), { 0: "months", 2: "hours" })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: "months" })}             | ${"a hole first"}
    ${new Array(1)}                                             | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                   | ${"2**32 - 1 holes, without walking them"}
  `("returns '' for '$label'", ({ list }) => {
    expect(getLargestDateTimeDurationUnit(list)).toBe("");
  });
});
