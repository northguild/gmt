import { describe, expect, it } from "vitest";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatZonedRange } from "../zoned/format/formatZonedRange";

/*
 * D37. `zu` writes a year and a numeric month with nothing between ("209212" is December 2092), so
 * the year is part of a longer digit run. Buddhist year = ISO year + 543; roc = ISO year - 1911,
 * and 1912 - ISO year before the Republic. Each expected layout is the engine's own for two later
 * dates of the same months and weekdays.
 */

describe("ranges that join a year's digits to the month's", () => {
  it.each`
    end             | calendar      | options                                                   | expected
    ${"1549-12-31"} | ${"buddhist"} | ${{ year: "numeric", month: "numeric" }}                  | ${"209212"}
    ${"1549-12-31"} | ${"buddhist"} | ${{ year: "2-digit", month: "numeric" }}                  | ${"9212"}
    ${"1550-03-04"} | ${"buddhist"} | ${{ year: "numeric", month: "numeric", weekday: "long" }} | ${"209212 ULwesine - 20933 UMgqibelo"}
    ${"2024-03-04"} | ${"roc"}      | ${{ year: "numeric", month: "numeric", weekday: "long" }} | ${"36312 ULwesine - 1133 UMsombuluko"}
  `(
    "prints 1549-12-29 to $end in $calendar as '$expected'",
    ({ end, calendar, options, expected }) => {
      expect(
        formatDateRange("1549-12-29", end, "zu", { calendar, ...options }),
      ).toBe(expected);
    },
  );

  it("prints a zoned range with a two-digit year, a time and a zone name", () => {
    expect(
      formatZonedRange(
        "1500-03-05T09:00:00+00:00[UTC]",
        "1500-05-05T21:00:00+00:00[UTC]",
        "zu-u-ca-buddhist",
        {
          year: "2-digit",
          month: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZoneName: "short",
        },
      ),
    ).toBe("433 09:00 UTC - 435 21:00 UTC");
  });
});
