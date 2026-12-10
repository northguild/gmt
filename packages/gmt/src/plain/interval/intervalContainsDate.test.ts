import { intervalContainsDate } from "./intervalContainsDate";
import { mockTemporalPlainDateFromThrow } from "../../test/mocks";

describe("intervalContainsDate", () => {
  it.each`
    intervalStart   | intervalEnd     | pointOrStart    | pointEnd     | expected
    // Half-open [start, end): start <= point < end, so the end date and every point of an empty
    // interval are outside (CORE-6 §3 intervalContains).
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-15"} | ${undefined} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${undefined} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-12-30"} | ${undefined} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-12-31"} | ${undefined} | ${false}
    ${"2024-01-01"} | ${"2024-01-01"} | ${"2024-01-01"} | ${undefined} | ${false}
    ${"2024-06-15"} | ${"2024-06-15"} | ${"2024-06-15"} | ${undefined} | ${false}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2023-12-31"} | ${undefined} | ${false}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2025-01-01"} | ${undefined} | ${false}
  `(
    "returns $expected for point $pointOrStart in date interval $intervalStart to $intervalEnd",
    ({ intervalStart, intervalEnd, pointOrStart, pointEnd, expected }) => {
      expect(
        intervalContainsDate(
          intervalStart,
          intervalEnd,
          pointOrStart,
          pointEnd,
        ),
      ).toBe(expected);
    },
  );

  it.each`
    intervalStart   | intervalEnd     | innerStart      | innerEnd        | expected
    // Inner within outer and overlapping it: an empty inner counts only strictly inside
    // (CORE-6 §3 clampInterval clamps an empty interval at an edge to null).
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-03-01"} | ${"2024-09-01"} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-12-31"} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-01"} | ${"2024-12-31"} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-01"} | ${"2024-06-01"} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-01-01"} | ${false}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-12-31"} | ${"2024-12-31"} | ${false}
    ${"2024-06-15"} | ${"2024-06-15"} | ${"2024-06-15"} | ${"2024-06-15"} | ${false}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2023-12-01"} | ${"2024-06-15"} | ${false}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-15"} | ${"2025-01-01"} | ${false}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-15"} | ${"2024-06-10"} | ${false}
  `(
    "returns $expected for inner interval $innerStart to $innerEnd inside $intervalStart to $intervalEnd",
    ({ intervalStart, intervalEnd, innerStart, innerEnd, expected }) => {
      expect(
        intervalContainsDate(intervalStart, intervalEnd, innerStart, innerEnd),
      ).toBe(expected);
    },
  );

  it.each`
    intervalStart   | intervalEnd     | pointOrStart    | pointEnd        | expected
    ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-06-15"} | ${undefined}    | ${false}
    ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-06-15"} | ${"2024-07-15"} | ${false}
    ${"2024-06-15"} | ${"2024-06-15"} | ${"2024-06-15"} | ${"2024-06-10"} | ${false}
  `(
    "returns $expected for reversed outer interval $intervalStart to $intervalEnd with $pointOrStart to $pointEnd",
    ({ intervalStart, intervalEnd, pointOrStart, pointEnd, expected }) => {
      expect(
        intervalContainsDate(
          intervalStart,
          intervalEnd,
          pointOrStart,
          pointEnd,
        ),
      ).toBe(expected);
    },
  );

  it.each`
    intervalStart   | intervalEnd     | innerStart      | innerEnd        | expected
    ${"2024-01-01"} | ${"2024-06-15"} | ${"2024-06-15"} | ${"2024-06-10"} | ${false}
    ${"2024-01-01"} | ${"2024-06-15"} | ${"2024-06-20"} | ${"2024-06-15"} | ${false}
  `(
    "returns $expected for reversed inner interval $intervalStart to $intervalEnd with $innerStart to $innerEnd",
    ({ intervalStart, intervalEnd, innerStart, innerEnd, expected }) => {
      expect(
        intervalContainsDate(intervalStart, intervalEnd, innerStart, innerEnd),
      ).toBe(expected);
    },
  );

  it.each`
    intervalStart   | intervalEnd     | pointOrStart
    ${"invalid"}    | ${"2024-12-31"} | ${"2024-06-15"}
    ${""}           | ${"2024-12-31"} | ${"2024-06-15"}
    ${"2024-13-01"} | ${"2024-12-31"} | ${"2024-06-15"}
    ${"2024-01-01"} | ${"invalid"}    | ${"2024-06-15"}
    ${"2024-01-01"} | ${""}           | ${"2024-06-15"}
    ${"2024-01-01"} | ${"2024-13-01"} | ${"2024-06-15"}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"invalid"}
    ${"2024-01-01"} | ${"2024-12-31"} | ${""}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"not-a-date"}
  `(
    "returns false for malformed date: '$intervalStart', '$intervalEnd', '$pointOrStart'",
    ({ intervalStart, intervalEnd, pointOrStart }) => {
      expect(
        intervalContainsDate(
          intervalStart,
          intervalEnd,
          pointOrStart,
          undefined,
        ),
      ).toBe(false);
    },
  );

  it.each`
    intervalStart   | intervalEnd     | pointOrStart    | pointEnd
    ${null}         | ${"2024-01-01"} | ${"2024-01-01"} | ${false}
    ${"2024-01-01"} | ${null}         | ${"2024-01-01"} | ${false}
    ${"2024-01-01"} | ${"2024-01-01"} | ${null}         | ${false}
  `(
    "returns false for non-string input: $intervalStart, $intervalEnd, $pointOrStart",
    ({ intervalStart, intervalEnd, pointOrStart }) => {
      expect(
        intervalContainsDate(
          intervalStart as never,
          intervalEnd as never,
          pointOrStart as never,
          undefined,
        ),
      ).toBe(false);
    },
  );

  it.each`
    intervalStart   | intervalEnd     | innerStart      | innerEnd
    ${null}         | ${"2024-12-31"} | ${"2024-06-15"} | ${"2024-07-15"}
    ${"2024-01-01"} | ${null}         | ${"2024-06-15"} | ${"2024-07-15"}
    ${"2024-01-01"} | ${"2024-12-31"} | ${null}         | ${"2024-07-15"}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-15"} | ${null}
  `(
    "returns false for non-string 4-arg input $intervalStart to $intervalEnd with $innerStart to $innerEnd",
    ({ intervalStart, intervalEnd, innerStart, innerEnd }) => {
      expect(
        intervalContainsDate(
          intervalStart as never,
          intervalEnd as never,
          innerStart as never,
          innerEnd as never,
        ),
      ).toBe(false);
    },
  );

  it("returns false when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(intervalContainsDate("2024-01-01", "2024-12-31", "2024-06-15")).toBe(
      false,
    );
  });
  // E5 (issue #78): accepts GMT calendar-annotated PlainDate strings; ordering is calendar-
  // independent so mixed calendars are accepted. Golden verified directly against
  // temporal-polyfill 1.0.8.
  it("accepts mixed calendars since containment is an ordering check, not a value", () => {
    expect(
      intervalContainsDate(
        "2024-10-01",
        "2024-10-31",
        "2024-10-03[u-ca=hebrew]",
      ),
    ).toBe(true);
  });
});

describe("intervalContainsDate chinese and dangi", () => {
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `("contains a point by ISO order in $calendar", ({ calendar }) => {
    const t = (d: string) => `${d}[u-ca=${calendar}]`;
    expect(
      intervalContainsDate(t("2024-10-01"), t("2024-10-31"), t("2024-10-03")),
    ).toBe(true);
    expect(
      intervalContainsDate(t("2024-10-01"), t("2024-10-31"), t("2024-10-31")),
    ).toBe(false);
  });
});
