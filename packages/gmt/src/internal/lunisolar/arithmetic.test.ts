import { describe, expect, it } from "vitest";
import { epochDayOf, isoFieldsOf } from "../epochDay";
import {
  LUNISOLAR_ADD_ROWS,
  LUNISOLAR_UNTIL_ROWS,
  type LunisolarId,
} from "../../test/lunisolarRows";
import { lunisolarDateAdd, lunisolarDateUntil } from "./arithmetic";
import { isoOfString, stringOfIso } from "./testHelpers";

const ZERO = { years: 0, months: 0, weeks: 0, days: 0 };

describe("lunisolarDateAdd", () => {
  it.each(LUNISOLAR_ADD_ROWS)(
    "$calendar $start: $label ($overflow)",
    ({ calendar, start, duration, overflow, expected }) => {
      const run = () =>
        lunisolarDateAdd(
          isoOfString(start),
          calendar,
          { ...ZERO, ...duration },
          overflow,
        );
      if (expected === "RangeError") {
        expect(run).toThrow(RangeError);
      } else {
        expect(stringOfIso(run())).toBe(expected);
      }
    },
  );

  it("throws RangeError for a months amount past Temporal's date range", () => {
    expect(() =>
      lunisolarDateAdd(
        isoOfString("2024-07-10"),
        "chinese",
        { ...ZERO, months: 1_000_000_000 },
        "constrain",
      ),
    ).toThrow(RangeError);
  });

  it("throws RangeError for a years amount past Temporal's date range", () => {
    expect(() =>
      lunisolarDateAdd(
        isoOfString("2024-07-10"),
        "dangi",
        { ...ZERO, years: -1_000_000_000_000 },
        "constrain",
      ),
    ).toThrow(RangeError);
  });
});

describe("lunisolarDateUntil", () => {
  it.each(LUNISOLAR_UNTIL_ROWS)(
    "$calendar $one to $two by $largestUnit: $label",
    ({ calendar, one, two, largestUnit, expected }) => {
      expect(
        lunisolarDateUntil(
          isoOfString(one),
          isoOfString(two),
          calendar,
          largestUnit,
        ),
      ).toEqual(expected);
    },
  );
});

describe("lunisolarDateUntil across the whole Temporal range, by month", () => {
  // Native Temporal never finishes this span, so there is no native row. Oracle: the month
  // count sits near 547 581 years of 12.3683 mean months (one synodic month is 29.530589 days,
  // §4.1.19 counts whole months), and adding the difference back to the first date lands on
  // the second (the add/until contract of §4.1.18 and §4.1.19).
  it.each(["chinese", "dangi"] as const)(
    "%s: from -271821-04-19 to +275760-09-13 is about 6.77 million months and adds back",
    (calendar) => {
      const one = isoOfString("-271821-04-19");
      const two = isoOfString("+275760-09-13");
      const diff = lunisolarDateUntil(one, two, calendar, "month");
      expect(diff.years).toBe(0);
      expect(diff.months).toBeGreaterThan(6_770_000);
      expect(diff.months).toBeLessThan(6_775_000);
      expect(
        stringOfIso(lunisolarDateAdd(one, calendar, diff, "constrain")),
      ).toBe("+275760-09-13");
    },
  );
});

describe("lunisolarDateAdd and lunisolarDateUntil together", () => {
  // Temporal guarantees one.add(one.until(two)) is two (TC39 Temporal `DifferenceTemporalPlainDate`
  // with `NonISODateUntil` leaving only whole days after the calendar units).
  const starts = [
    "1900-01-31",
    "1917-03-23",
    "2001-06-20",
    "2012-02-21",
    "2017-07-23",
    "2024-07-10",
    "2102-12-31",
  ];
  const spans = [1, 29, 30, 59, 354, 355, 384, 385, 1000, 4000, 20_000];
  const pairs = starts.flatMap((one) =>
    spans.flatMap((span) => {
      const base = isoOfString(one);
      const epoch = epochDayOf(base.year, base.month, base.day);
      return [span, -span].map((delta) => {
        const [year, month, day] = isoFieldsOf(epoch + delta);
        return { one, two: stringOfIso({ year, month, day }) };
      });
    }),
  );

  it.each(
    (["chinese", "dangi"] as const).flatMap((calendar) =>
      (["year", "month"] as const).map((largestUnit) => ({
        calendar,
        largestUnit,
      })),
    ),
  )(
    "$calendar by $largestUnit: adding the difference to the first date gives the second",
    ({
      calendar,
      largestUnit,
    }: {
      calendar: LunisolarId;
      largestUnit: "year" | "month";
    }) => {
      const bad: string[] = [];
      for (const { one, two } of pairs) {
        const diff = lunisolarDateUntil(
          isoOfString(one),
          isoOfString(two),
          calendar,
          largestUnit,
        );
        const sum = lunisolarDateAdd(
          isoOfString(one),
          calendar,
          diff,
          "constrain",
        );
        if (stringOfIso(sum) !== two) {
          bad.push(`${one} -> ${two}`);
        }
      }
      expect(bad).toEqual([]);
    },
  );
});
