import { intervalUnionDate } from "./intervalUnionDate";
import { mockTemporalPlainDateFromThrow } from "../../test/mocks";

describe("intervalUnionDate", () => {
  // Half-open: the union is the single run of mergeIntervals([a, b]) (CORE-6 §1.2 coalesce).
  // Touching intervals join; a stranded empty interval is the empty set and drops out; two empty
  // intervals have no non-empty union, so they return null.
  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-01-01"} | ${"2024-01-01"} | ${"2024-01-01"} | ${"2024-01-01"} | ${null}
    ${"2024-01-01"} | ${"2024-01-01"} | ${"2024-06-15"} | ${"2024-06-15"} | ${null}
    ${"2024-01-05"} | ${"2024-01-05"} | ${"2024-06-15"} | ${"2024-06-30"} | ${{ start: "2024-06-15", end: "2024-06-30" }}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-06-30"} | ${"2024-06-30"} | ${{ start: "2024-01-01", end: "2024-06-30" }}
  `(
    "returns $expected for zero-length A=$aStart to $aEnd union B=$bStart to $bEnd",
    ({ aStart, aEnd, bStart, bEnd, expected }) => {
      expect(intervalUnionDate(aStart, aEnd, bStart, bEnd)).toEqual(expected);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"} | ${{ start: "2024-01-01", end: "2024-12-31" }}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-06-30"} | ${{ start: "2024-01-01", end: "2024-12-31" }}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-06-30"} | ${"2024-12-31"} | ${{ start: "2024-01-01", end: "2024-12-31" }}
    ${"2024-04-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-06-30"} | ${{ start: "2024-01-01", end: "2024-12-31" }}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-06-29"} | ${"2024-06-29"} | ${{ start: "2024-01-01", end: "2024-06-30" }}
    ${"2024-06-30"} | ${"2024-06-30"} | ${"2024-06-30"} | ${"2024-06-30"} | ${null}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-02-01"} | ${"2024-03-01"} | ${{ start: "2024-01-01", end: "2024-06-30" }}
  `(
    "returns merged interval when $aStart to $aEnd overlaps $bStart to $bEnd",
    ({ aStart, aEnd, bStart, bEnd, expected }) => {
      expect(intervalUnionDate(aStart, aEnd, bStart, bEnd)).toEqual(expected);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-07-01"} | ${"2024-12-31"} | ${null}
    ${"2024-07-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-06-30"} | ${null}
  `(
    "returns null when $aStart to $aEnd is disjoint from $bStart to $bEnd",
    ({ aStart, aEnd, bStart, bEnd }) => {
      expect(intervalUnionDate(aStart, aEnd, bStart, bEnd)).toBeNull();
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-06-30"} | ${"2024-12-31"} | ${{ start: "2024-01-01", end: "2024-12-31" }}
    ${"2024-06-30"} | ${"2024-06-30"} | ${"2024-01-01"} | ${"2024-06-30"} | ${{ start: "2024-01-01", end: "2024-06-30" }}
  `(
    "returns merged interval when $aEnd equals $bStart (adjacent)",
    ({ aStart, aEnd, bStart, bEnd, expected }) => {
      expect(intervalUnionDate(aStart, aEnd, bStart, bEnd)).toEqual(expected);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-04-01"} | ${"2024-12-31"} | ${null}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-06-15"} | ${"2024-06-10"} | ${null}
  `(
    "returns null when $aStart is after $aEnd (reversed)",
    ({ aStart, aEnd, bStart, bEnd }) => {
      expect(intervalUnionDate(aStart, aEnd, bStart, bEnd)).toBeNull();
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | param
    ${"invalid"}    | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"} | ${"aStart"}
    ${"2024-01-01"} | ${"invalid"}    | ${"2024-04-01"} | ${"2024-12-31"} | ${"aEnd"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"invalid"}    | ${"2024-12-31"} | ${"bStart"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${"invalid"}    | ${"bEnd"}
    ${""}           | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"} | ${"aStart"}
    ${"2024-01-01"} | ${""}           | ${"2024-04-01"} | ${"2024-12-31"} | ${"aEnd"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${""}           | ${"2024-12-31"} | ${"bStart"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${""}           | ${"bEnd"}
    ${"2024-13-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"} | ${"aStart"}
    ${"2024-01-01"} | ${"2024-13-01"} | ${"2024-04-01"} | ${"2024-12-31"} | ${"aEnd"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-13-01"} | ${"2024-12-31"} | ${"bStart"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-13-01"} | ${"bEnd"}
  `(
    "returns null for malformed $param: A='$aStart' to '$aEnd', B='$bStart' to '$bEnd'",
    ({ aStart, aEnd, bStart, bEnd }) => {
      expect(intervalUnionDate(aStart, aEnd, bStart, bEnd)).toBeNull();
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | param
    ${null}         | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"} | ${"aStart"}
    ${"2024-01-01"} | ${null}         | ${"2024-04-01"} | ${"2024-12-31"} | ${"aEnd"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${null}         | ${"2024-12-31"} | ${"bStart"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${null}         | ${"bEnd"}
  `("returns null for non-string $param", ({ aStart, aEnd, bStart, bEnd }) => {
    expect(
      intervalUnionDate(
        aStart as never,
        aEnd as never,
        bStart as never,
        bEnd as never,
      ),
    ).toBeNull();
  });

  it("returns null when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(
      intervalUnionDate("2024-01-01", "2024-06-30", "2024-04-01", "2024-12-31"),
    ).toBeNull();
  });
  // E5 (issue #78): accepts GMT calendar-annotated PlainDate strings when all four arguments
  // share the same tag -- the output's date value is re-derived in that calendar. A mismatch
  // returns null rather than guessing an output calendar. Goldens verified directly against
  // temporal-polyfill 1.0.8.
  it("merges in the shared calendar when all four arguments carry the same tag", () => {
    expect(
      intervalUnionDate(
        "2024-02-24[u-ca=hebrew]",
        "2024-02-29[u-ca=hebrew]",
        "2024-02-27[u-ca=hebrew]",
        "2024-03-11[u-ca=hebrew]",
      ),
    ).toEqual({
      start: "2024-02-24[u-ca=hebrew]",
      end: "2024-03-11[u-ca=hebrew]",
    });
  });

  it("returns null when calendars mismatch across the four arguments", () => {
    expect(
      intervalUnionDate(
        "2024-02-24[u-ca=hebrew]",
        "2024-02-29[u-ca=hebrew]",
        "2024-01-01",
        "2024-01-05",
      ),
    ).toBeNull();
  });
});

describe("intervalUnionDate chinese and dangi", () => {
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `("unions in the shared calendar in $calendar", ({ calendar }) => {
    const t = (d: string) => `${d}[u-ca=${calendar}]`;
    expect(
      intervalUnionDate(
        t("2024-02-24"),
        t("2024-02-29"),
        t("2024-02-27"),
        t("2024-03-11"),
      ),
    ).toEqual({ start: t("2024-02-24"), end: t("2024-03-11") });
  });
});
