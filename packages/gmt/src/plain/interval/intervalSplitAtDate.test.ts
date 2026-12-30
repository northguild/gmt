import { mockTemporalPlainDateFromThrow } from "../../test/mocks";
import { intervalSplitAtDate } from "./intervalSplitAtDate";

describe("intervalSplitAtDate", () => {
  it("splits at a single in-range point", () => {
    expect(
      intervalSplitAtDate("2024-01-01", "2024-01-10", ["2024-01-05"]),
    ).toEqual([
      { start: "2024-01-01", end: "2024-01-05" },
      { start: "2024-01-05", end: "2024-01-10" },
    ]);
  });

  it("sorts unsorted points before splitting", () => {
    expect(
      intervalSplitAtDate("2024-01-01", "2024-01-10", [
        "2024-01-07",
        "2024-01-03",
      ]),
    ).toEqual([
      { start: "2024-01-01", end: "2024-01-03" },
      { start: "2024-01-03", end: "2024-01-07" },
      { start: "2024-01-07", end: "2024-01-10" },
    ]);
  });

  it("drops points outside the interval", () => {
    expect(
      intervalSplitAtDate("2024-01-01", "2024-01-10", ["2024-06-01"]),
    ).toEqual([{ start: "2024-01-01", end: "2024-01-10" }]);
  });

  it("drops points exactly on the boundaries", () => {
    expect(
      intervalSplitAtDate("2024-01-01", "2024-01-10", [
        "2024-01-01",
        "2024-01-10",
      ]),
    ).toEqual([{ start: "2024-01-01", end: "2024-01-10" }]);
  });

  it("collapses duplicate points to a single boundary", () => {
    expect(
      intervalSplitAtDate("2024-01-01", "2024-01-10", [
        "2024-01-05",
        "2024-01-05",
      ]),
    ).toEqual([
      { start: "2024-01-01", end: "2024-01-05" },
      { start: "2024-01-05", end: "2024-01-10" },
    ]);
  });

  it("sorts, dedupes, and drops out-of-range/boundary points all in one call", () => {
    expect(
      intervalSplitAtDate("2024-01-01", "2024-01-10", [
        "2024-01-07",
        "2024-01-01",
        "2024-01-03",
        "2024-01-07",
        "2024-06-01",
        "2024-01-10",
      ]),
    ).toEqual([
      { start: "2024-01-01", end: "2024-01-03" },
      { start: "2024-01-03", end: "2024-01-07" },
      { start: "2024-01-07", end: "2024-01-10" },
    ]);
  });

  it("returns the whole interval unsplit for an empty points array", () => {
    expect(intervalSplitAtDate("2024-01-01", "2024-01-10", [])).toEqual([
      { start: "2024-01-01", end: "2024-01-10" },
    ]);
  });

  it.each`
    start           | end             | points
    ${"invalid"}    | ${"2024-01-10"} | ${["2024-01-05"]}
    ${"2024-01-10"} | ${"2024-01-01"} | ${["2024-01-05"]}
  `("returns [] for invalid $start, $end", ({ start, end, points }) => {
    expect(intervalSplitAtDate(start, end, points)).toEqual([]);
  });

  it.each`
    points
    ${"not-an-array"}
    ${["not-a-date"]}
    ${[123]}
    ${[null]}
  `("returns [] for invalid points $points", ({ points }) => {
    expect(intervalSplitAtDate("2024-01-01", "2024-01-10", points)).toEqual([]);
  });

  it("returns [] when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(
      intervalSplitAtDate("2024-01-01", "2024-01-10", ["2024-01-05"]),
    ).toEqual([]);
  });
  // E5 (issue #78): start, end, and every element of points must share the same calendar tag --
  // this also keeps the .equals() dedup of duplicate points safe. Golden verified directly against
  // temporal-polyfill 1.0.8.
  it("splits in the shared calendar when start, end, and every point carry the same tag", () => {
    expect(
      intervalSplitAtDate(
        "2023-09-16[u-ca=hebrew]",
        "2023-09-26[u-ca=hebrew]",
        ["2023-09-20[u-ca=hebrew]"],
      ),
    ).toEqual([
      { start: "2023-09-16[u-ca=hebrew]", end: "2023-09-20[u-ca=hebrew]" },
      { start: "2023-09-20[u-ca=hebrew]", end: "2023-09-26[u-ca=hebrew]" },
    ]);
  });

  it("returns [] when a point carries a mismatched calendar tag", () => {
    expect(
      intervalSplitAtDate(
        "2023-09-16[u-ca=hebrew]",
        "2023-09-26[u-ca=hebrew]",
        ["2024-01-05"],
      ),
    ).toEqual([]);
  });
});

// A point on `start` or `end` is dropped, and no point lies strictly inside a zero-length
// interval, so the whole interval comes back unsplit: one piece whose `end` equals its `start`.
// This is the only way a piece can be empty.
describe("intervalSplitAtDate on a zero-length interval", () => {
  it.each`
    points            | why
    ${[]}             | ${"no points"}
    ${["2024-01-05"]} | ${"a point on the interval's only value"}
  `(
    "returns the one empty piece for start = end = 2024-01-05 with points $points ($why)",
    ({ points }) => {
      expect(intervalSplitAtDate("2024-01-05", "2024-01-05", points)).toEqual([
        { start: "2024-01-05", end: "2024-01-05" },
      ]);
    },
  );
});

describe("intervalSplitAtDate chinese and dangi", () => {
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `("splits at a point in the shared calendar in $calendar", ({ calendar }) => {
    const t = (d: string) => `${d}[u-ca=${calendar}]`;
    expect(
      intervalSplitAtDate(t("2023-09-16"), t("2023-09-26"), [t("2023-09-20")]),
    ).toEqual([
      { start: t("2023-09-16"), end: t("2023-09-20") },
      { start: t("2023-09-20"), end: t("2023-09-26") },
    ]);
  });
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("intervalSplitAtDate with a hole in the list", () => {
  it.each`
    list                                                                 | label
    ${Object.assign(new Array(3), { 0: "2026-02-01", 2: "2026-03-01" })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: "2026-02-01" })}                  | ${"a hole first"}
    ${new Array(1)}                                                      | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                            | ${"2**32 - 1 holes, without walking them"}
  `("returns [] for '$label'", ({ list }) => {
    expect(intervalSplitAtDate("2026-01-01", "2026-04-01", list)).toEqual([]);
  });
});
