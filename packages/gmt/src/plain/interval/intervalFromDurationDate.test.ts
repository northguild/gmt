import { intervalFromDurationDate } from "./intervalFromDurationDate";
import { mockTemporalPlainDateFromThrow } from "../../test/mocks";

describe("intervalFromDurationDate", () => {
  it.each`
    value           | duration  | anchor     | expected
    ${"2024-01-01"} | ${"P1M"}  | ${"start"} | ${{ start: "2024-01-01", end: "2024-02-01" }}
    ${"2024-02-01"} | ${"P1M"}  | ${"end"}   | ${{ start: "2024-01-01", end: "2024-02-01" }}
    ${"2024-01-01"} | ${"P1D"}  | ${"start"} | ${{ start: "2024-01-01", end: "2024-01-02" }}
    ${"2024-01-02"} | ${"P1D"}  | ${"end"}   | ${{ start: "2024-01-01", end: "2024-01-02" }}
    ${"2024-01-01"} | ${"P1Y"}  | ${"start"} | ${{ start: "2024-01-01", end: "2025-01-01" }}
    ${"2024-01-01"} | ${"P0D"}  | ${"start"} | ${{ start: "2024-01-01", end: "2024-01-01" }}
    ${"2024-01-01"} | ${"PT0S"} | ${"end"}   | ${{ start: "2024-01-01", end: "2024-01-01" }}
  `(
    "returns $expected for $value with duration $duration anchored at $anchor",
    ({ value, duration, anchor, expected }) => {
      expect(intervalFromDurationDate(value, duration, anchor)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value           | duration | anchor     | options                      | expected
    ${"2024-01-31"} | ${"P1M"} | ${"start"} | ${undefined}                 | ${{ start: "2024-01-31", end: "2024-02-29" }}
    ${"2024-01-31"} | ${"P1M"} | ${"start"} | ${{ overflow: "constrain" }} | ${{ start: "2024-01-31", end: "2024-02-29" }}
    ${"2024-01-31"} | ${"P1M"} | ${"start"} | ${{ overflow: "reject" }}    | ${null}
    ${"2024-01-01"} | ${"P1D"} | ${"start"} | ${{ overflow: "reject" }}    | ${{ start: "2024-01-01", end: "2024-01-02" }}
  `(
    "returns $expected for $value + $duration anchored at $anchor with options $options",
    ({ value, duration, anchor, options, expected }) => {
      expect(
        intervalFromDurationDate(value, duration, anchor, options),
      ).toEqual(expected);
    },
  );

  it.each`
    value           | duration   | anchor
    ${"2024-01-05"} | ${"-P10D"} | ${"start"}
    ${"2024-01-05"} | ${"-P10D"} | ${"end"}
  `(
    "returns null when $duration anchored at $anchor inverts the span from $value",
    ({ value, duration, anchor }) => {
      expect(intervalFromDurationDate(value, duration, anchor)).toBeNull();
    },
  );

  it.each`
    value           | duration | anchor
    ${"invalid"}    | ${"P1D"} | ${"start"}
    ${"2024-13-01"} | ${"P1D"} | ${"start"}
    ${123}          | ${"P1D"} | ${"start"}
    ${null}         | ${"P1D"} | ${"start"}
  `("returns null for invalid value $value", ({ value, duration, anchor }) => {
    expect(
      intervalFromDurationDate(value as never, duration, anchor),
    ).toBeNull();
  });

  it.each`
    value           | duration       | anchor     | label
    ${"2024-01-01"} | ${"not-a-dur"} | ${"start"} | ${"'not-a-dur'"}
    ${"2024-01-01"} | ${""}          | ${"start"} | ${"''"}
    ${"2024-01-01"} | ${123}         | ${"start"} | ${"123"}
    ${"2024-01-01"} | ${null}        | ${"start"} | ${"null"}
  `(
    "returns null for invalid duration $label",
    ({ value, duration, anchor }) => {
      expect(
        intervalFromDurationDate(value, duration as never, anchor),
      ).toBeNull();
    },
  );

  it.each`
    value           | duration | anchor       | label
    ${"2024-01-01"} | ${"P1D"} | ${"middle"}  | ${"'middle'"}
    ${"2024-01-01"} | ${"P1D"} | ${""}        | ${"''"}
    ${"2024-01-01"} | ${"P1D"} | ${null}      | ${"null"}
    ${"2024-01-01"} | ${"P1D"} | ${undefined} | ${"undefined"}
  `("returns null for invalid anchor $label", ({ value, duration, anchor }) => {
    expect(
      intervalFromDurationDate(value, duration, anchor as never),
    ).toBeNull();
  });

  it("returns null when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(intervalFromDurationDate("2024-01-01", "P1D", "start")).toBeNull();
  });
  // E5 (issue #78): accepts a GMT calendar-annotated PlainDate string; the computed endpoint
  // is resolved in value's own calendar and both endpoints are re-formatted in it, re-derived
  // from the actual result rather than copied from value's tag. Golden verified directly
  // against temporal-polyfill 1.0.8.
  it("constructs the span in value's calendar (Hebrew Adar I + 1 month -> Adar)", () => {
    expect(
      intervalFromDurationDate("2024-02-24[u-ca=hebrew]", "P1M", "start"),
    ).toEqual({
      start: "2024-02-24[u-ca=hebrew]",
      end: "2024-03-25[u-ca=hebrew]",
    });
  });

  // CORE-6: the other endpoint goes through the calendar-correct add. Polyfill 0.5.1 threw
  // `Invalid ISO date` for both edge rows (range limit) and "Missing month" for Hebrew year -41 (negative year).
  // Expected values: Chromium 152 (q2-xscan-chromium152.json); the Hebrew result through the
  // Dershowitz–Reingold oracle, which agrees with every Chromium read of Hebrew years <= 0.
  it.each`
    value                                  | duration   | anchor     | start                                  | end                                    | reason
    ${"+275759-09-13[u-ca=buddhist]"}      | ${"P1Y"}   | ${"start"} | ${"+275759-09-13[u-ca=buddhist]"}      | ${"+275760-09-13[u-ca=buddhist]"}      | ${"range limit at the maximum (xscan max[366])"}
    ${"-271820-05-23[u-ca=islamic-civil]"} | ${"P1Y"}   | ${"end"}   | ${"-271821-06-03[u-ca=islamic-civil]"} | ${"-271820-05-23[u-ca=islamic-civil]"} | ${"range limit near the minimum (xscan min[400])"}
    ${"-003801-01-03[u-ca=hebrew]"}        | ${"P1M"}   | ${"start"} | ${"-003801-01-03[u-ca=hebrew]"}        | ${"-003801-02-02[u-ca=hebrew]"}        | ${"negative year (xscan hebrew stride k=979)"}
    ${"2024-02-11[u-ca=hebrew]"}           | ${"PT48H"} | ${"start"} | ${"2024-02-11[u-ca=hebrew]"}           | ${"2024-02-13[u-ca=hebrew]"}           | ${"48 hours are 2 whole days (TC39 ToDateDurationRecordWithoutTime)"}
  `(
    "returns $start to $end for $value with $duration anchored at $anchor ($reason)",
    ({ value, duration, anchor, start, end }) => {
      expect(intervalFromDurationDate(value, duration, anchor)).toEqual({
        start,
        end,
      });
    },
  );
});

describe("intervalFromDurationDate chinese and dangi", () => {
  // Native Temporal: a month step across a leap month, from either anchor.
  it.each`
    calendar     | value           | anchor     | start           | end
    ${"chinese"} | ${"2017-06-01"} | ${"start"} | ${"2017-06-01"} | ${"2017-08-28"}
    ${"chinese"} | ${"2017-09-01"} | ${"end"}   | ${"2017-06-05"} | ${"2017-09-01"}
    ${"dangi"}   | ${"2012-04-01"} | ${"start"} | ${"2012-04-01"} | ${"2012-06-30"}
    ${"dangi"}   | ${"2012-08-01"} | ${"end"}   | ${"2012-05-04"} | ${"2012-08-01"}
  `(
    "anchors P3M at the $anchor of $value in $calendar",
    ({ calendar, value, anchor, start, end }) => {
      expect(
        intervalFromDurationDate(`${value}[u-ca=${calendar}]`, "P3M", anchor),
      ).toEqual({
        start: `${start}[u-ca=${calendar}]`,
        end: `${end}[u-ca=${calendar}]`,
      });
    },
  );
});
