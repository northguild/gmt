import { plainDateUntil } from "./plainDateUntil";
import { Temporal } from "./temporal";

const plain = (iso: string, calendar: string): Temporal.PlainDate =>
  Temporal.PlainDate.from(iso).withCalendar(calendar);

describe("plainDateUntil", () => {
  it.each`
    one             | two             | largestUnit | expected
    ${"2024-01-31"} | ${"2024-03-01"} | ${"months"} | ${"P1M1D"}
    ${"2024-03-01"} | ${"2024-01-31"} | ${"months"} | ${"-P1M1D"}
    ${"2024-01-01"} | ${"2024-01-15"} | ${"weeks"}  | ${"P2W"}
  `(
    "iso8601 $one to $two by $largestUnit is $expected",
    ({ one, two, largestUnit, expected }) => {
      expect(
        plainDateUntil(
          plain(one, "iso8601"),
          plain(two, "iso8601"),
          largestUnit,
        ).toString(),
      ).toBe(expected);
    },
  );
});

// chinese and dangi come from the GMT engine. The rounded rows are the TC39 DifferenceTemporalPlainDate
// results (the unrounded difference nudged to the smallest unit at the origin), read from native
// Temporal on Node 26: 2024-02-10 is 1 of month 1 of Chinese 2024, 2024-07-10 is 5 of month 6.
describe("plainDateUntil, lunisolar", () => {
  it.each`
    calendar     | one             | two             | options                                                                                        | expected
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-26"} | ${{ largestUnit: "month" }}                                                                    | ${"P5M20D"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-10"} | ${{ largestUnit: "month", smallestUnit: "month", roundingMode: "ceil" }}                       | ${"P6M"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-10"} | ${{ largestUnit: "year", smallestUnit: "month", roundingMode: "halfExpand" }}                  | ${"P5M"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-26"} | ${{ largestUnit: "month", smallestUnit: "month", roundingMode: "halfExpand" }}                 | ${"P6M"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-26"} | ${{ largestUnit: "month", smallestUnit: "month", roundingMode: "trunc" }}                      | ${"P5M"}
    ${"chinese"} | ${"2024-07-26"} | ${"2024-02-10"} | ${{ largestUnit: "month", smallestUnit: "month", roundingMode: "halfExpand" }}                 | ${"-P6M"}
    ${"chinese"} | ${"2024-02-10"} | ${"2025-01-10"} | ${{ largestUnit: "year", smallestUnit: "year", roundingMode: "ceil" }}                         | ${"P1Y"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-02-27"} | ${{ largestUnit: "week", smallestUnit: "week", roundingMode: "halfExpand" }}                   | ${"P2W"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-03-02"} | ${{ largestUnit: "day", smallestUnit: "day", roundingIncrement: 5, roundingMode: "ceil" }}     | ${"P25D"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-07-10"} | ${{ largestUnit: "month", smallestUnit: "month", roundingIncrement: 2, roundingMode: "ceil" }} | ${"P6M"}
    ${"chinese"} | ${"2024-02-10"} | ${"2024-02-10"} | ${{ largestUnit: "month", smallestUnit: "month" }}                                             | ${"PT0S"}
    ${"dangi"}   | ${"2027-02-06"} | ${"2027-02-07"} | ${{ largestUnit: "year" }}                                                                     | ${"P1D"}
  `(
    "$calendar $one to $two with $options is $expected",
    ({ calendar, one, two, options, expected }) => {
      const { largestUnit, ...rounding } = options;
      expect(
        plainDateUntil(
          plain(one, calendar),
          plain(two, calendar),
          largestUnit,
          rounding,
        ).toString(),
      ).toBe(expected);
    },
  );

  it.each`
    options                                              | why
    ${{ largestUnit: "month", smallestUnit: "year" }}    | ${"the smallest unit is larger than the largest"}
    ${{ largestUnit: "day", smallestUnit: "hour" }}      | ${"hour is not a date unit"}
    ${{ largestUnit: "month", roundingMode: "nearest" }} | ${"not a rounding mode"}
    ${{ largestUnit: "month", roundingIncrement: 0 }}    | ${"an increment below 1"}
  `("chinese rejects $options: $why", ({ options }) => {
    const { largestUnit, ...rounding } = options;
    expect(() =>
      plainDateUntil(
        plain("2024-02-10", "chinese"),
        plain("2024-07-10", "chinese"),
        largestUnit,
        rounding,
      ),
    ).toThrow(RangeError);
  });
});
