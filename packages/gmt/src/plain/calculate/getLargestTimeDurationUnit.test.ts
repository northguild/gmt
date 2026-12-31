import { getLargestTimeDurationUnit } from "./getLargestTimeDurationUnit";

describe("getLargestTimeDurationUnit", () => {
  it.each`
    units                               | expected
    ${["seconds", "minutes", "hours"]}  | ${"hours"}
    ${["milliseconds", "seconds"]}      | ${"seconds"}
    ${["microseconds", "milliseconds"]} | ${"milliseconds"}
  `("returns $expected for units $units", ({ units, expected }) => {
    expect(getLargestTimeDurationUnit(units)).toBe(expected);
  });

  // Temporal §13.17: a singular unit name is the same unit as its plural; the result is the plural name.
  it.each`
    units                   | expected
    ${["second", "minute"]} | ${"minutes"}
    ${["nanosecond"]}       | ${"nanoseconds"}
  `("returns $expected for units $units", ({ units, expected }) => {
    expect(getLargestTimeDurationUnit(units)).toBe(expected);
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
    expect(getLargestTimeDurationUnit(units)).toBe("");
  });
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("getLargestTimeDurationUnit with a hole in the list", () => {
  it.each`
    list                                                         | label
    ${Object.assign(new Array(3), { 0: "hours", 2: "minutes" })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: "hours" })}               | ${"a hole first"}
    ${new Array(1)}                                              | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                    | ${"2**32 - 1 holes, without walking them"}
  `("returns '' for '$label'", ({ list }) => {
    expect(getLargestTimeDurationUnit(list)).toBe("");
  });
});
