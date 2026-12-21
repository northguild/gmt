import { describe, expect, it } from "vitest";
import {
  epochDayOf as isoEpochDayOf,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../internal/epochDay";
import { julianOracleCore } from "./julianCore";
import { julianRows, type JulianOracleFields } from "./julianRows";
import {
  epochDayOfIso,
  FIRST_ISO_DATE,
  LAST_ISO_DATE,
  publishedRowProblems,
  rangeProblems,
  randomAnchors,
  rowConversionProblems,
  rowSourceProblems,
  SCAN_STEP,
  scanAnchors,
  scanProblems,
  TEMPORAL_RANGE,
  type CalendarOracleCore,
  type OracleRow,
} from "./oracle";

const julianCore = julianOracleCore;

describe("the oracle harness catches a wrong calendar or row set", () => {
  const rightRow = julianRows[10] as OracleRow<JulianOracleFields>;

  it("passes the 1582 reform row on a correct core", () => {
    expect(rowConversionProblems(rightRow, julianCore)).toEqual([]);
  });

  it("fails a row whose ISO date is off by one, forward and backward", () => {
    const wrong = { ...rightRow, iso: "1582-10-13" };
    const problems = rowConversionProblems(wrong, julianCore);
    expect(problems).toHaveLength(2);
    expect(problems[0]).toContain("forward 1582-10-13");
    expect(problems[1]).toContain("backward");
  });

  it("fails a row with no source", () => {
    expect(rowSourceProblems({ ...rightRow, sources: [] })).toEqual([
      "1582-10-14: no source",
    ]);
  });

  it("fails a disagreeing source with an empty note", () => {
    const row = {
      ...rightRow,
      sources: [{ cite: "x", kind: "published" as const, agrees: false }],
      note: "",
    };
    expect(rowSourceProblems(row)).toEqual([
      "1582-10-14: a source disagrees but the note is empty",
    ]);
  });

  it("fails a note on a row whose sources all agree", () => {
    expect(rowSourceProblems({ ...rightRow, note: "stray" })).toEqual([
      "1582-10-14: every source agrees but the row has a note",
    ]);
  });

  it("fails a calendar whose rows are all formula rows", () => {
    const formulaOnly = julianRows.filter((row) =>
      row.sources.every((source) => source.kind === "formula"),
    );
    expect(publishedRowProblems(formulaOnly)).toEqual([
      "no row has a published source",
    ]);
  });

  it("fails a fieldsAt that skips a day at a month end", () => {
    const skipping: CalendarOracleCore<JulianOracleFields> = {
      ...julianCore,
      fieldsAt(epochDay) {
        const fields = julianCore.fieldsAt(epochDay);

        return fields.monthCode === "M01" && fields.day === 31
          ? julianCore.fieldsAt(epochDay + 1)
          : fields;
      },
    };
    // 1600-01-31 Julian is epoch day of ISO 1600-02-10.
    const anchor = epochDayOfIso("1600-02-01");
    expect(scanProblems(skipping, anchor).length).toBeGreaterThan(0);
  });

  it("fails a core that does not throw one day past Temporal's range", () => {
    const lax: CalendarOracleCore<JulianOracleFields> = {
      ...julianCore,
      fieldsAt: (epochDay) =>
        julianCore.fieldsAt(
          Math.min(Math.max(epochDay, MIN_EPOCH_DAY), MAX_EPOCH_DAY),
        ),
    };
    expect(rangeProblems(lax)).toHaveLength(2);
  });

  // The Julian core reads every Temporal date, so it accepts the days around a smaller range.
  it("fails a core that accepts the day before and the day after its range", () => {
    const narrow: CalendarOracleCore<JulianOracleFields> = {
      ...julianCore,
      range: { first: "2015-03-21", last: "2205-03-20" },
    };
    expect(rangeProblems(narrow)).toEqual([
      "2015-03-20 did not throw",
      "2205-03-21 did not throw",
    ]);
  });

  it("fails a core that accepts only the day before its range", () => {
    const lastDay = epochDayOfIso("2205-03-20");
    const lax: CalendarOracleCore<JulianOracleFields> = {
      ...julianCore,
      range: { first: "2015-03-21", last: "2205-03-20" },
      fieldsAt(epochDay) {
        if (epochDay > lastDay) throw new RangeError("past the range");

        return julianCore.fieldsAt(epochDay);
      },
    };
    expect(rangeProblems(lax)).toEqual(["2015-03-20 did not throw"]);
  });

  it("stops the scan at the last day of the core's range", () => {
    const lastDay = epochDayOfIso("2205-03-20");
    const narrow: CalendarOracleCore<JulianOracleFields> = {
      ...julianCore,
      range: { first: "2015-03-21", last: "2205-03-20" },
      fieldsAt(epochDay) {
        if (epochDay > lastDay) throw new RangeError("past the range");

        return julianCore.fieldsAt(epochDay);
      },
    };
    expect(scanProblems(narrow, lastDay - 5)).toEqual([]);
  });

  it("draws the same 5,000 anchors from Temporal's range on every run", () => {
    const anchors = randomAnchors();
    expect(anchors.slice(0, 4)).toEqual([
      -87_653_497, -31_401_733, -99_898_672, 76_371_725,
    ]);
    expect(anchors.at(-1)).toBe(58_400_664);
    expect(anchors.reduce((total, anchor) => total + anchor, 0)).toBe(
      -498_221_889,
    );
    expect(scanAnchors(TEMPORAL_RANGE)).toEqual(anchors);
  });

  it("steps through a small range so that no day and no day-to-day step is missed", () => {
    // 69,396 days: 174 anchors 399 days apart, each scan of 400 days ending on the next anchor.
    const range = { first: "2015-03-21", last: "2205-03-20" };
    const anchors = scanAnchors(range);
    expect(anchors).toHaveLength(174);
    expect(anchors[0]).toBe(epochDayOfIso(range.first));
    expect(
      anchors.every(
        (anchor, index) =>
          index === 0 || anchor === anchors[index - 1] + SCAN_STEP - 1,
      ),
    ).toBe(true);
    expect(anchors[173] + SCAN_STEP - 1).toBeGreaterThanOrEqual(
      epochDayOfIso(range.last),
    );
  });

  it("holds the range ends and the fixed-seed draw", () => {
    expect(epochDayOfIso(FIRST_ISO_DATE)).toBe(MIN_EPOCH_DAY);
    expect(epochDayOfIso(LAST_ISO_DATE)).toBe(MAX_EPOCH_DAY);
    expect(isoEpochDayOf(1970, 1, 1)).toBe(0);
    expect(randomAnchors()).toHaveLength(5000);
    expect(randomAnchors()).toEqual(randomAnchors());
  });
});

/** Two days a month; a year is M01, M02, M02L, M03 (8 days), so M02 has a leap month after it. */
function toyCore(
  months: readonly string[],
): CalendarOracleCore<{ year: number; monthCode: string; day: number }> {
  const yearLength = months.length * 2;

  return {
    range: TEMPORAL_RANGE,
    toFields: () => {
      throw new Error("unused");
    },
    fromFields: () => {
      throw new Error("unused");
    },
    fieldsAt(epochDay) {
      const year = Math.floor(epochDay / yearLength);
      const offset = epochDay - year * yearLength;

      return {
        year,
        monthCode: months[Math.floor(offset / 2)] as string,
        day: (offset % 2) + 1,
      };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      year * yearLength + months.indexOf(monthCode) * 2 + day - 1,
  };
}

describe("the continuity scan reads leap month codes", () => {
  it("accepts M02 then M02L then M03 and M03 then M04 in a leap-month toy calendar", () => {
    const toy = toyCore(["M01", "M02", "M02L", "M03"]);
    expect(scanProblems(toy, 0)).toEqual([]);
    expect(scanProblems(toy, -37)).toEqual([]);
  });

  it("accepts a toy year with no leap month at all", () => {
    expect(scanProblems(toyCore(["M01", "M02", "M03"]), 0)).toEqual([]);
  });

  it.each`
    label                     | months
    ${"M01 jumping to M02L"}  | ${["M01", "M02L", "M02", "M03"]}
    ${"M02L jumping to M03L"} | ${["M01", "M02", "M02L", "M03L"]}
    ${"M01 jumping to M03"}   | ${["M01", "M03", "M04"]}
  `("rejects a year that goes $label", ({ months }) => {
    expect(scanProblems(toyCore(months), 0).length).toBeGreaterThan(0);
  });
});
