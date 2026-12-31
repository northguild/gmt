import { mockTemporalPlainDateFromThrow } from "../../test/mocks";
import { intervalXorAllDate } from "./intervalXorAllDate";
import { intervalXorDate } from "./intervalXorDate";

describe("intervalXorAllDate", () => {
  it("reduces to the pairwise result for two overlapping intervals", () => {
    const a = { start: "2024-01-01", end: "2024-06-30" };
    const b = { start: "2024-04-01", end: "2024-12-31" };

    const result = intervalXorAllDate([a, b]);

    expect(result).toEqual(intervalXorDate(a.start, a.end, b.start, b.end));
    expect(result).toEqual([
      { start: "2024-01-01", end: "2024-04-01" },
      { start: "2024-06-30", end: "2024-12-31" },
    ]);
  });

  it("returns both intervals unchanged for two disjoint intervals", () => {
    expect(
      intervalXorAllDate([
        { start: "2024-01-01", end: "2024-01-05" },
        { start: "2024-01-10", end: "2024-01-15" },
      ]),
    ).toEqual([
      { start: "2024-01-01", end: "2024-01-05" },
      { start: "2024-01-10", end: "2024-01-15" },
    ]);
  });

  it("returns [] when two identical intervals cancel out", () => {
    expect(
      intervalXorAllDate([
        { start: "2024-01-01", end: "2024-01-05" },
        { start: "2024-01-01", end: "2024-01-05" },
      ]),
    ).toEqual([]);
  });

  it("returns the single interval unchanged for a one-element list", () => {
    expect(
      intervalXorAllDate([{ start: "2024-01-01", end: "2024-01-05" }]),
    ).toEqual([{ start: "2024-01-01", end: "2024-01-05" }]);
  });

  it("returns [] for an empty list", () => {
    expect(intervalXorAllDate([])).toEqual([]);
  });

  it("handles a 3-way overlap, keeping only oddly-covered regions (odd-vs-even sweep)", () => {
    // Half-open A=[1,10) B=[5,15) C=[8,20): [1,5)=1x(odd), [5,8)=2x(even), [8,10)=3x(odd), [10,15)=2x(even), [15,20)=1x(odd)
    expect(
      intervalXorAllDate([
        { start: "2024-01-01", end: "2024-01-10" },
        { start: "2024-01-05", end: "2024-01-15" },
        { start: "2024-01-08", end: "2024-01-20" },
      ]),
    ).toEqual([
      { start: "2024-01-01", end: "2024-01-05" },
      { start: "2024-01-08", end: "2024-01-10" },
      { start: "2024-01-15", end: "2024-01-20" },
    ]);
  });

  it("does not depend on input order for a 3-way overlap", () => {
    expect(
      intervalXorAllDate([
        { start: "2024-01-08", end: "2024-01-20" },
        { start: "2024-01-01", end: "2024-01-10" },
        { start: "2024-01-05", end: "2024-01-15" },
      ]),
    ).toEqual([
      { start: "2024-01-01", end: "2024-01-05" },
      { start: "2024-01-08", end: "2024-01-10" },
      { start: "2024-01-15", end: "2024-01-20" },
    ]);
  });

  it.each`
    intervals                                                        | why
    ${"not-an-array"}                                                | ${"a string, not an array"}
    ${[{ start: "2024-01-10", end: "2024-01-01" }]}                  | ${"an end before the start"}
    ${[{ start: "invalid", end: "2024-01-01" }]}                     | ${"an unparsable start"}
    ${[{ start: "2024-01-01", end: "2024-01-10" }, "not-an-object"]} | ${"an entry that is not an object"}
  `("returns [] for invalid intervals: $why", ({ intervals }) => {
    expect(intervalXorAllDate(intervals)).toEqual([]);
  });

  it("returns [] when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(
      intervalXorAllDate([{ start: "2024-01-01", end: "2024-01-10" }]),
    ).toEqual([]);
  });
  // E5 (issue #78): every start/end across the whole list must share the same calendar tag -- this
  // also keeps the .equals() dedup of coincident sweep events safe, since same-calendar PlainDates
  // compare equal correctly (verified during E5 research). Golden verified directly against
  // temporal-polyfill 1.0.8.
  it("computes the symmetric difference in the shared calendar when every interval carries the same tag", () => {
    expect(
      intervalXorAllDate([
        { start: "2023-09-16[u-ca=hebrew]", end: "2023-09-25[u-ca=hebrew]" },
        { start: "2023-09-20[u-ca=hebrew]", end: "2023-09-30[u-ca=hebrew]" },
      ]),
    ).toEqual([
      { start: "2023-09-16[u-ca=hebrew]", end: "2023-09-20[u-ca=hebrew]" },
      { start: "2023-09-25[u-ca=hebrew]", end: "2023-09-30[u-ca=hebrew]" },
    ]);
  });

  it("returns [] when any interval in the list carries a mismatched calendar tag", () => {
    expect(
      intervalXorAllDate([
        { start: "2023-09-16[u-ca=hebrew]", end: "2023-09-25[u-ca=hebrew]" },
        { start: "2024-01-05", end: "2024-01-15" },
      ]),
    ).toEqual([]);
  });

  // The last representable PlainDate is +275760-09-13, so no boundary may be computed as
  // `end + 1 day`. Nested: [09-11, 09-12) is covered twice, leaving [09-10, 09-11) and
  // [09-12, 09-13) covered once.
  it.each`
    intervals                                                                                               | expected
    ${[{ start: "+275760-09-10", end: "+275760-09-13" }]}                                                   | ${[{ start: "+275760-09-10", end: "+275760-09-13" }]}
    ${[{ start: "+275760-09-10", end: "+275760-09-13" }, { start: "+275760-09-11", end: "+275760-09-12" }]} | ${[{ start: "+275760-09-10", end: "+275760-09-11" }, { start: "+275760-09-12", end: "+275760-09-13" }]}
  `(
    "returns $expected for $intervals (an end at the maximum PlainDate)",
    ({ intervals, expected }) => {
      expect(intervalXorAllDate(intervals)).toEqual(expected);
    },
  );
});

describe("intervalXorAllDate chinese and dangi", () => {
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `("xors in the shared calendar in $calendar", ({ calendar }) => {
    const t = (d: string) => `${d}[u-ca=${calendar}]`;
    expect(
      intervalXorAllDate([
        { start: t("2023-09-16"), end: t("2023-09-25") },
        { start: t("2023-09-20"), end: t("2023-09-30") },
      ]),
    ).toEqual([
      { start: t("2023-09-16"), end: t("2023-09-20") },
      { start: t("2023-09-25"), end: t("2023-09-30") },
    ]);
  });
});

/* oxlint-disable unicorn/no-new-array -- the holes are the point of these rows */
describe("intervalXorAllDate with a hole in the list", () => {
  it.each`
    list                                                                                                                             | label
    ${Object.assign(new Array(3), { 0: { start: "2026-01-01", end: "2026-02-01" }, 2: { start: "2026-03-01", end: "2026-04-01" } })} | ${"a hole in the middle"}
    ${Object.assign(new Array(2), { 1: { start: "2026-01-01", end: "2026-02-01" } })}                                                | ${"a hole first"}
    ${new Array(1)}                                                                                                                  | ${"nothing but a hole"}
    ${new Array(2 ** 32 - 1)}                                                                                                        | ${"2**32 - 1 holes, without walking them"}
  `("returns [] for '$label'", ({ list }) => {
    expect(intervalXorAllDate(list)).toEqual([]);
  });
});
