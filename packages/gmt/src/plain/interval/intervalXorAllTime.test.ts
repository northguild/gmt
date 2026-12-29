import { mockTemporalPlainTimeFromThrow } from "../../test/mocks";
import { intervalXorAllTime } from "./intervalXorAllTime";
import { intervalXorTime } from "./intervalXorTime";

describe("intervalXorAllTime", () => {
  it("reduces to the pairwise result for two overlapping intervals", () => {
    const a = { start: "09:00:00", end: "12:00:00" };
    const b = { start: "11:00:00", end: "15:00:00" };

    const result = intervalXorAllTime([a, b]);

    expect(result).toEqual(intervalXorTime(a.start, a.end, b.start, b.end));
    expect(result).toEqual([
      { start: "09:00:00", end: "11:00:00" },
      { start: "12:00:00", end: "15:00:00" },
    ]);
  });

  it("returns both intervals unchanged for two disjoint intervals", () => {
    expect(
      intervalXorAllTime([
        { start: "06:00:00", end: "08:00:00" },
        { start: "20:00:00", end: "22:00:00" },
      ]),
    ).toEqual([
      { start: "06:00:00", end: "08:00:00" },
      { start: "20:00:00", end: "22:00:00" },
    ]);
  });

  it("returns [] when two identical intervals cancel out", () => {
    expect(
      intervalXorAllTime([
        { start: "09:00:00", end: "12:00:00" },
        { start: "09:00:00", end: "12:00:00" },
      ]),
    ).toEqual([]);
  });

  it("returns the single interval unchanged for a one-element list", () => {
    expect(
      intervalXorAllTime([{ start: "09:00:00", end: "12:00:00" }]),
    ).toEqual([{ start: "09:00:00", end: "12:00:00" }]);
  });

  it("returns [] for an empty list", () => {
    expect(intervalXorAllTime([])).toEqual([]);
  });

  it("handles a 3-way overlap, keeping only oddly-covered regions (odd-vs-even sweep)", () => {
    // Half-open A=[06,18) B=[10,20) C=[14,22): [06,10)=1x, [10,14)=2x, [14,18)=3x, [18,20)=2x, [20,22)=1x
    expect(
      intervalXorAllTime([
        { start: "06:00:00", end: "18:00:00" },
        { start: "10:00:00", end: "20:00:00" },
        { start: "14:00:00", end: "22:00:00" },
      ]),
    ).toEqual([
      { start: "06:00:00", end: "10:00:00" },
      { start: "14:00:00", end: "18:00:00" },
      { start: "20:00:00", end: "22:00:00" },
    ]);
  });

  it("does not depend on input order for a 3-way overlap", () => {
    expect(
      intervalXorAllTime([
        { start: "14:00:00", end: "22:00:00" },
        { start: "06:00:00", end: "18:00:00" },
        { start: "10:00:00", end: "20:00:00" },
      ]),
    ).toEqual([
      { start: "06:00:00", end: "10:00:00" },
      { start: "14:00:00", end: "18:00:00" },
      { start: "20:00:00", end: "22:00:00" },
    ]);
  });

  it.each`
    intervals                                                    | why
    ${"not-an-array"}                                            | ${"a string, not an array"}
    ${[{ start: "15:00:00", end: "09:00:00" }]}                  | ${"an end before the start"}
    ${[{ start: "invalid", end: "09:00:00" }]}                   | ${"an unparsable start"}
    ${[{ start: "09:00:00", end: "12:00:00" }, "not-an-object"]} | ${"an entry that is not an object"}
  `("returns [] for invalid intervals: $why", ({ intervals }) => {
    expect(intervalXorAllTime(intervals)).toEqual([]);
  });

  it("returns [] when Temporal.PlainTime.from throws", () => {
    mockTemporalPlainTimeFromThrow();
    expect(
      intervalXorAllTime([{ start: "09:00:00", end: "12:00:00" }]),
    ).toEqual([]);
  });

  // PlainTime has no day rollover, so an interval may end on the last nanosecond of the day and no
  // boundary may wrap to 00:00:00. Half-open runs end exactly where coverage parity changes (23:00,
  // 23:30), with no one-nanosecond step on either side.
  it.each`
    intervals                                                                                               | expected                                                                                      | description
    ${[{ start: "22:00:00", end: "23:59:59.999999999" }]}                                                   | ${[{ start: "22:00:00", end: "23:59:59.999999999" }]}                                         | ${"a run ending at the last nanosecond"}
    ${[{ start: "00:00:00", end: "23:59:59.999999999" }]}                                                   | ${[{ start: "00:00:00", end: "23:59:59.999999999" }]}                                         | ${"the whole day"}
    ${[{ start: "22:00:00", end: "23:59:59.999999999" }, { start: "23:00:00", end: "23:30:00" }]}           | ${[{ start: "22:00:00", end: "23:00:00" }, { start: "23:30:00", end: "23:59:59.999999999" }]} | ${"a nested run splits it in two"}
    ${[{ start: "22:00:00", end: "23:59:59.999999999" }, { start: "23:00:00", end: "23:59:59.999999999" }]} | ${[{ start: "22:00:00", end: "23:00:00" }]}                                                   | ${"two runs sharing the last nanosecond"}
  `(
    "returns the odd-coverage runs at the end of the day (no midnight wrap): $description",
    ({ intervals, expected }) => {
      expect(intervalXorAllTime(intervals)).toEqual(expected);
    },
  );

  it("returns one maximal run for touching intervals [09:00, 12:00) and [12:00, 15:00)", () => {
    // Each is covered once and they share no time, so there is no gap between them.
    expect(
      intervalXorAllTime([
        { start: "09:00:00", end: "12:00:00" },
        { start: "12:00:00", end: "15:00:00" },
      ]),
    ).toEqual([{ start: "09:00:00", end: "15:00:00" }]);
  });

  it("keeps two runs across a 1 ns gap: [09:00, 12:00) and [12:00:00.000000001, 15:00)", () => {
    expect(
      intervalXorAllTime([
        { start: "09:00:00", end: "12:00:00" },
        { start: "12:00:00.000000001", end: "15:00:00" },
      ]),
    ).toEqual([
      { start: "09:00:00", end: "12:00:00" },
      { start: "12:00:00.000000001", end: "15:00:00" },
    ]);
  });

  it("ignores an empty interval: [10:00, 10:00) inside [09:00, 12:00)", () => {
    expect(
      intervalXorAllTime([
        { start: "09:00:00", end: "12:00:00" },
        { start: "10:00:00", end: "10:00:00" },
      ]),
    ).toEqual([{ start: "09:00:00", end: "12:00:00" }]);
  });
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("intervalXorAllTime with a hole in the list", () => {
  it.each`
    list                                                                                                         | label
    ${Object.assign(new Array(3), { 0: { start: "01:00", end: "03:00" }, 2: { start: "05:00", end: "07:00" } })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: { start: "01:00", end: "03:00" } })}                                      | ${"a hole first"}
    ${new Array(1)}                                                                                              | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                                                                    | ${"2**32 - 1 holes, without walking them"}
  `("returns [] for '$label'", ({ list }) => {
    expect(intervalXorAllTime(list)).toEqual([]);
  });
});
