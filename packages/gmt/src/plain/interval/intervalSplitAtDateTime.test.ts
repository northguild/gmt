import { mockTemporalPlainDateTimeFromThrow } from "../../test/mocks";
import { intervalSplitAtDateTime } from "./intervalSplitAtDateTime";

describe("intervalSplitAtDateTime", () => {
  it("splits at a single in-range point", () => {
    expect(
      intervalSplitAtDateTime("2024-01-01T00:00:00", "2024-01-10T00:00:00", [
        "2024-01-05T00:00:00",
      ]),
    ).toEqual([
      { start: "2024-01-01T00:00:00", end: "2024-01-05T00:00:00" },
      { start: "2024-01-05T00:00:00", end: "2024-01-10T00:00:00" },
    ]);
  });

  it("sorts unsorted points before splitting into 3+ segments", () => {
    expect(
      intervalSplitAtDateTime("2024-01-01T00:00:00", "2024-01-10T00:00:00", [
        "2024-01-07T00:00:00",
        "2024-01-03T00:00:00",
      ]),
    ).toEqual([
      { start: "2024-01-01T00:00:00", end: "2024-01-03T00:00:00" },
      { start: "2024-01-03T00:00:00", end: "2024-01-07T00:00:00" },
      { start: "2024-01-07T00:00:00", end: "2024-01-10T00:00:00" },
    ]);
  });

  it("drops points outside the interval", () => {
    expect(
      intervalSplitAtDateTime("2024-01-01T00:00:00", "2024-01-10T00:00:00", [
        "2024-06-01T00:00:00",
      ]),
    ).toEqual([{ start: "2024-01-01T00:00:00", end: "2024-01-10T00:00:00" }]);
  });

  it("drops points exactly on the boundaries", () => {
    expect(
      intervalSplitAtDateTime("2024-01-01T00:00:00", "2024-01-10T00:00:00", [
        "2024-01-01T00:00:00",
        "2024-01-10T00:00:00",
      ]),
    ).toEqual([{ start: "2024-01-01T00:00:00", end: "2024-01-10T00:00:00" }]);
  });

  it("collapses duplicate points to a single boundary", () => {
    expect(
      intervalSplitAtDateTime("2024-01-01T00:00:00", "2024-01-10T00:00:00", [
        "2024-01-05T00:00:00",
        "2024-01-05T00:00:00",
      ]),
    ).toEqual([
      { start: "2024-01-01T00:00:00", end: "2024-01-05T00:00:00" },
      { start: "2024-01-05T00:00:00", end: "2024-01-10T00:00:00" },
    ]);
  });

  it("returns the whole interval unsplit for an empty points array", () => {
    expect(
      intervalSplitAtDateTime("2024-01-01T00:00:00", "2024-01-10T00:00:00", []),
    ).toEqual([{ start: "2024-01-01T00:00:00", end: "2024-01-10T00:00:00" }]);
  });

  it.each`
    start                    | end
    ${"invalid"}             | ${"2024-01-10T00:00:00"}
    ${"2024-01-10T00:00:00"} | ${"2024-01-01T00:00:00"}
  `("returns [] for invalid $start, $end", ({ start, end }) => {
    expect(
      intervalSplitAtDateTime(start, end, ["2024-01-05T00:00:00"]),
    ).toEqual([]);
  });

  it.each`
    points
    ${"not-an-array"}
    ${["not-a-datetime"]}
    ${["2024-01-05"]}
    ${[123]}
    ${[null]}
  `("returns [] for invalid points $points", ({ points }) => {
    expect(
      intervalSplitAtDateTime(
        "2024-01-01T00:00:00",
        "2024-01-10T00:00:00",
        points,
      ),
    ).toEqual([]);
  });

  it("returns [] when Temporal.PlainDateTime.from throws", () => {
    mockTemporalPlainDateTimeFromThrow();
    expect(
      intervalSplitAtDateTime("2024-01-01T00:00:00", "2024-01-10T00:00:00", [
        "2024-01-05T00:00:00",
      ]),
    ).toEqual([]);
  });
});

// A point on `start` or `end` is dropped, and no point lies strictly inside a zero-length
// interval, so the whole interval comes back unsplit: one piece whose `end` equals its `start`.
// This is the only way a piece can be empty.
describe("intervalSplitAtDateTime on a zero-length interval", () => {
  it.each`
    points                     | why
    ${[]}                      | ${"no points"}
    ${["2024-01-05T12:00:00"]} | ${"a point on the interval's only value"}
  `(
    "returns the one empty piece for start = end = 2024-01-05T12:00:00 with points $points ($why)",
    ({ points }) => {
      expect(
        intervalSplitAtDateTime(
          "2024-01-05T12:00:00",
          "2024-01-05T12:00:00",
          points,
        ),
      ).toEqual([{ start: "2024-01-05T12:00:00", end: "2024-01-05T12:00:00" }]);
    },
  );
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("intervalSplitAtDateTime with a hole in the list", () => {
  it.each`
    list                                                                                   | label
    ${Object.assign(new Array(3), { 0: "2026-02-01T00:00:00", 2: "2026-03-01T00:00:00" })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: "2026-02-01T00:00:00" })}                           | ${"a hole first"}
    ${new Array(1)}                                                                        | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                                              | ${"2**32 - 1 holes, without walking them"}
  `("returns [] for '$label'", ({ list }) => {
    expect(
      intervalSplitAtDateTime(
        "2026-01-01T00:00:00",
        "2026-04-01T00:00:00",
        list,
      ),
    ).toEqual([]);
  });
});
