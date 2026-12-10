import { intervalEngulfsDate } from "./intervalEngulfsDate";

describe("intervalEngulfsDate", () => {
  it.each`
    outerStart      | outerEnd        | innerStart      | innerEnd        | expected
    // Half-open: B within A and overlapping it, so an empty B counts only strictly inside A
    // (CORE-6 §3 clampInterval clamps an empty interval at an edge to null).
    ${"2024-01-01"} | ${"2024-01-01"} | ${"2024-01-01"} | ${"2024-01-01"} | ${false}
    ${"2024-01-01"} | ${"2024-01-01"} | ${"2024-01-02"} | ${"2024-01-02"} | ${false}
    ${"2024-01-01"} | ${"2024-01-10"} | ${"2024-01-01"} | ${"2024-01-01"} | ${false}
    ${"2024-01-01"} | ${"2024-01-10"} | ${"2024-01-05"} | ${"2024-01-05"} | ${true}
    ${"2024-01-01"} | ${"2024-01-10"} | ${"2024-01-10"} | ${"2024-01-10"} | ${false}
  `(
    "returns $expected for zero-length inner interval $innerStart to $innerEnd inside $outerStart to $outerEnd",
    ({ outerStart, outerEnd, innerStart, innerEnd, expected }) => {
      expect(
        intervalEngulfsDate(outerStart, outerEnd, innerStart, innerEnd),
      ).toBe(expected);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-01"} | ${"2024-07-01"} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-12-31"} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-06-30"} | ${true}
    ${"2024-01-01"} | ${"2024-12-31"} | ${"2024-06-01"} | ${"2024-12-31"} | ${true}
  `(
    "returns $expected when B is inside A ($aStart to $aEnd, $bStart to $bEnd)",
    ({ aStart, aEnd, bStart, bEnd, expected }) => {
      expect(intervalEngulfsDate(aStart, aEnd, bStart, bEnd)).toBe(expected);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-06-01"} | ${"2024-07-01"} | ${"2024-01-01"} | ${"2024-12-31"} | ${false}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-06-01"} | ${"2024-12-31"} | ${false}
    ${"2024-07-01"} | ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-06-30"} | ${false}
  `(
    "returns $expected when B is not inside A: A=$aStart to $aEnd, B=$bStart to $bEnd",
    ({ aStart, aEnd, bStart, bEnd, expected }) => {
      expect(intervalEngulfsDate(aStart, aEnd, bStart, bEnd)).toBe(expected);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd            | expected
    ${"2024-12-31"} | ${"2024-01-01"} | ${"2024-04-01"} | ${"2024-12-31"} | ${false}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-06-15"} | ${"2024-06-10"} | ${false}
  `(
    "returns $expected for reversed intervals: A=$aStart to $aEnd, B=$bStart to $bEnd",
    ({ aStart, aEnd, bStart, bEnd, expected }) => {
      expect(intervalEngulfsDate(aStart, aEnd, bStart, bEnd)).toBe(expected);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd
    ${"invalid"}    | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"}
    ${""}           | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"}
    ${"2024-13-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"}
    ${"2024-01-01"} | ${"invalid"}    | ${"2024-04-01"} | ${"2024-12-31"}
    ${"2024-01-01"} | ${""}           | ${"2024-04-01"} | ${"2024-12-31"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"invalid"}    | ${"2024-12-31"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${""}           | ${"2024-12-31"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${"invalid"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${""}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-13-01"}
  `(
    "returns false for malformed date: '$aStart', '$aEnd', '$bStart', '$bEnd'",
    ({ aStart, aEnd, bStart, bEnd }) => {
      expect(intervalEngulfsDate(aStart, aEnd, bStart, bEnd)).toBe(false);
    },
  );

  it.each`
    aStart          | aEnd            | bStart          | bEnd
    ${null}         | ${"2024-06-30"} | ${"2024-04-01"} | ${"2024-12-31"}
    ${"2024-01-01"} | ${undefined}    | ${"2024-04-01"} | ${"2024-12-31"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${null}         | ${"2024-12-31"}
    ${"2024-01-01"} | ${"2024-06-30"} | ${"2024-04-01"} | ${undefined}
  `(
    "returns false for non-string input: A=$aStart to $aEnd, B=$bStart to $bEnd",
    ({ aStart, aEnd, bStart, bEnd }) => {
      expect(intervalEngulfsDate(aStart, aEnd, bStart, bEnd)).toBe(false);
    },
  );
  // E5 (issue #78): accepts GMT calendar-annotated PlainDate strings; mixed calendars are
  // accepted. Golden verified directly against temporal-polyfill 1.0.8.
  it("accepts mixed calendars since engulfment is an ordering check, not a value", () => {
    expect(
      intervalEngulfsDate(
        "2024-10-01",
        "2024-10-31",
        "2024-10-03[u-ca=hebrew]",
        "2024-10-03[u-ca=hebrew]",
      ),
    ).toBe(true);
  });
});

describe("intervalEngulfsDate chinese and dangi", () => {
  it.each`
    calendar
    ${"chinese"}
    ${"dangi"}
  `("engulfs by ISO order in $calendar", ({ calendar }) => {
    const t = (d: string) => `${d}[u-ca=${calendar}]`;
    expect(
      intervalEngulfsDate(
        t("2024-10-01"),
        t("2024-10-31"),
        t("2024-10-03"),
        t("2024-10-03"),
      ),
    ).toBe(true);
    expect(
      intervalEngulfsDate(
        t("2024-10-01"),
        t("2024-10-31"),
        t("2024-09-30"),
        t("2024-10-03"),
      ),
    ).toBe(false);
  });
});
