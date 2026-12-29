import { mockTemporalPlainTimeFromThrow } from "../../test/mocks";
import { intervalSplitAtTime } from "./intervalSplitAtTime";

describe("intervalSplitAtTime", () => {
  it("splits at a single in-range point", () => {
    expect(intervalSplitAtTime("09:00:00", "17:00:00", ["12:00:00"])).toEqual([
      { start: "09:00:00", end: "12:00:00" },
      { start: "12:00:00", end: "17:00:00" },
    ]);
  });

  it("sorts unsorted points before splitting", () => {
    expect(
      intervalSplitAtTime("09:00:00", "17:00:00", ["15:00:00", "11:00:00"]),
    ).toEqual([
      { start: "09:00:00", end: "11:00:00" },
      { start: "11:00:00", end: "15:00:00" },
      { start: "15:00:00", end: "17:00:00" },
    ]);
  });

  it("drops points outside the interval and on the boundaries", () => {
    expect(
      intervalSplitAtTime("09:00:00", "17:00:00", [
        "09:00:00",
        "17:00:00",
        "20:00:00",
      ]),
    ).toEqual([{ start: "09:00:00", end: "17:00:00" }]);
  });

  it("collapses duplicate points to a single boundary", () => {
    expect(
      intervalSplitAtTime("09:00:00", "17:00:00", ["12:00:00", "12:00:00"]),
    ).toEqual([
      { start: "09:00:00", end: "12:00:00" },
      { start: "12:00:00", end: "17:00:00" },
    ]);
  });

  it("returns the whole interval unsplit for an empty points array", () => {
    expect(intervalSplitAtTime("09:00:00", "17:00:00", [])).toEqual([
      { start: "09:00:00", end: "17:00:00" },
    ]);
  });

  it.each`
    start         | end           | points
    ${"invalid"}  | ${"17:00:00"} | ${["12:00:00"]}
    ${"17:00:00"} | ${"09:00:00"} | ${["12:00:00"]}
  `("returns [] for invalid $start, $end", ({ start, end, points }) => {
    expect(intervalSplitAtTime(start, end, points)).toEqual([]);
  });

  it.each`
    points
    ${"not-an-array"}
    ${["not-a-time"]}
  `("returns [] for invalid points $points", ({ points }) => {
    expect(intervalSplitAtTime("09:00:00", "17:00:00", points)).toEqual([]);
  });

  it("returns [] when Temporal.PlainTime.from throws", () => {
    mockTemporalPlainTimeFromThrow();
    expect(intervalSplitAtTime("09:00:00", "17:00:00", ["12:00:00"])).toEqual(
      [],
    );
  });
});

// A point on `start` or `end` is dropped, and no point lies strictly inside a zero-length
// interval, so the whole interval comes back unsplit: one piece whose `end` equals its `start`.
// This is the only way a piece can be empty.
describe("intervalSplitAtTime on a zero-length interval", () => {
  it.each`
    points          | why
    ${[]}           | ${"no points"}
    ${["12:00:00"]} | ${"a point on the interval's only value"}
  `(
    "returns the one empty piece for start = end = 12:00:00 with points $points ($why)",
    ({ points }) => {
      expect(intervalSplitAtTime("12:00:00", "12:00:00", points)).toEqual([
        { start: "12:00:00", end: "12:00:00" },
      ]);
    },
  );
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("intervalSplitAtTime with a hole in the list", () => {
  it.each`
    list                                                       | label
    ${Object.assign(new Array(3), { 0: "03:00", 2: "05:00" })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: "03:00" })}             | ${"a hole first"}
    ${new Array(1)}                                            | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                  | ${"2**32 - 1 holes, without walking them"}
  `("returns [] for '$label'", ({ list }) => {
    expect(intervalSplitAtTime("01:00", "07:00", list)).toEqual([]);
  });
});
