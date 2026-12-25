import { describe, expect, it } from "vitest";
import {
  epochDayOf as isoEpochDayOf,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../internal/epochDay";
import {
  GLOBAL_GEOCENTRIC,
  ANNOUNCED_SHAWWAL,
  KUALA_LUMPUR,
} from "./islamicCrescentCriteria";
import {
  globalTopocentricOracleCore,
  INDONESIA,
  INDONESIA_THREE_DEGREES,
  islamicCrescentOracleCore,
  kualaLumpurOracleCore,
  SINGAPORE,
} from "./islamicCrescentCore";
import {
  indonesiaRows,
  indonesiaThreeDegreeRows,
  malaysiaRows,
  muhammadiyahRows,
  singaporeRows,
  turkiyeRows,
  type IslamicCrescentOracleFields,
  type IslamicCrescentRow,
} from "./islamicCrescentRows";
import { julianOracleCore } from "./julianCore";
import { isKalacakraSuccessor } from "./kalacakraCore";
import { julianRows, type JulianOracleFields } from "./julianRows";
import {
  describeCalendarOracle,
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
  type ScanFields,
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

describe("the continuity scan takes a calendar's own successor", () => {
  // A toy lunar calendar: month M01 runs day 1, day 3 (day 2 is skipped), then M02 does the same.
  const skippingDays: CalendarOracleCore<{
    year: number;
    monthCode: string;
    day: number;
  }> = {
    ...toyCore(["M01", "M02"]),
    fieldsAt(epochDay) {
      const fields = toyCore(["M01", "M02"]).fieldsAt(epochDay);

      return { ...fields, day: fields.day === 2 ? 3 : 1 };
    },
    epochDayOf: ({ year, monthCode, day }) =>
      year * 4 + (monthCode === "M02" ? 2 : 0) + (day === 3 ? 1 : 0),
  };

  it("rejects a skipped day under the default successor", () => {
    expect(scanProblems(skippingDays, 0).length).toBeGreaterThan(0);
  });

  it("accepts a skipped day that the calendar's successor allows", () => {
    const core = {
      ...skippingDays,
      isSuccessor: (previous: ScanFields, next: ScanFields) =>
        next.day === (previous.day === 1 ? 3 : 1),
    };
    expect(scanProblems(core, 0)).toEqual([]);
  });

  it("reports a day that the calendar's successor refuses", () => {
    const core = {
      ...toyCore(["M01", "M02"]),
      isSuccessor: () => false,
    };
    expect(scanProblems(core, 0)).toEqual([
      'epoch day 1: {"year":0,"monthCode":"M01","day":2} does not follow {"year":0,"monthCode":"M01","day":1}',
    ]);
  });
});

describe("the Kalacakra successor", () => {
  const at = (
    year: number,
    monthCode: string,
    day: number,
    repeatedDay: "first" | "second" | null = null,
  ) => ({ year, monthCode, day, repeatedDay });

  it.each`
    label                                 | previous                         | next
    ${"the next day"}                     | ${at(2003, "M09", 4)}            | ${at(2003, "M09", 5)}
    ${"a skipped day"}                    | ${at(2003, "M09", 4)}            | ${at(2003, "M09", 6)}
    ${"into the first of a repeated day"} | ${at(2003, "M09", 16)}           | ${at(2003, "M09", 17, "first")}
    ${"a skip onto a repeated day"}       | ${at(2003, "M09", 15)}           | ${at(2003, "M09", 17, "first")}
    ${"first to second"}                  | ${at(2003, "M09", 17, "first")}  | ${at(2003, "M09", 17, "second")}
    ${"past a second day"}                | ${at(2003, "M09", 17, "second")} | ${at(2003, "M09", 18)}
    ${"day 30 to the next month"}         | ${at(2003, "M09", 30)}           | ${at(2003, "M10", 1)}
    ${"day 29 to a month starting at 2"}  | ${at(2003, "M09", 29)}           | ${at(2003, "M10", 2)}
    ${"into a leap month"}                | ${at(2002, "M09", 30)}           | ${at(2002, "M10L", 1)}
    ${"a leap month to its namesake"}     | ${at(2002, "M10L", 30)}          | ${at(2002, "M10", 1)}
    ${"a new year"}                       | ${at(2003, "M12", 30)}           | ${at(2004, "M01", 1)}
    ${"a new year in a leap month"}       | ${at(1999, "M12", 30)}           | ${at(2000, "M01L", 1)}
  `("accepts $label", ({ previous, next }) => {
    expect(isKalacakraSuccessor(previous, next)).toBe(true);
  });

  it.each`
    label                                 | previous                        | next
    ${"two skipped days"}                 | ${at(2003, "M09", 4)}           | ${at(2003, "M09", 7)}
    ${"the same day twice, not repeated"} | ${at(2003, "M09", 4)}           | ${at(2003, "M09", 4)}
    ${"a day going back"}                 | ${at(2003, "M09", 4)}           | ${at(2003, "M09", 3)}
    ${"a second day with no first"}       | ${at(2003, "M09", 16)}          | ${at(2003, "M09", 17, "second")}
    ${"a first day with no second"}       | ${at(2003, "M09", 17, "first")} | ${at(2003, "M09", 18)}
    ${"a month ending at 28"}             | ${at(2003, "M09", 28)}          | ${at(2003, "M10", 1)}
    ${"a month ending on a first day"}    | ${at(2025, "M09", 30, "first")} | ${at(2025, "M10", 1)}
    ${"a month starting at 3"}            | ${at(2003, "M09", 30)}          | ${at(2003, "M10", 3)}
    ${"a skipped month"}                  | ${at(2003, "M09", 30)}          | ${at(2003, "M11", 1)}
    ${"a leap month after its namesake"}  | ${at(2002, "M10", 30)}          | ${at(2002, "M10L", 1)}
    ${"a leap month to the next number"}  | ${at(2002, "M10L", 30)}         | ${at(2002, "M11", 1)}
    ${"a new year before month 12"}       | ${at(2003, "M11", 30)}          | ${at(2004, "M01", 1)}
    ${"a new year two years on"}          | ${at(2003, "M12", 30)}          | ${at(2005, "M01", 1)}
  `("rejects $label", ({ previous, next }) => {
    expect(isKalacakraSuccessor(previous, next)).toBe(false);
  });
});

/** The day before a month's first day, which must end the month before at 29 or 30 days. */
function monthEndProblems(
  row: IslamicCrescentRow,
  core: CalendarOracleCore<IslamicCrescentOracleFields>,
): string[] {
  const before = core.fieldsAt(epochDayOfIso(row.iso) - 1);

  return before.monthCode !== row.fields.monthCode &&
    (before.day === 29 || before.day === 30)
    ? []
    : [`day before ${row.iso}: ${JSON.stringify(before)}`];
}

const announced = islamicCrescentOracleCore(
  KUALA_LUMPUR,
  kualaLumpurOracleCore.range,
  [ANNOUNCED_SHAWWAL],
);
/* The ranges of the cores below are not scanned, so they are the range of their kind of criterion. */
const globalRange = globalTopocentricOracleCore.range;
const placeRange = kualaLumpurOracleCore.range;

describeCalendarOracle("Islamic crescent, Malaysia", {
  ...kualaLumpurOracleCore,
  rows: malaysiaRows,
  anchorsPerTest: 40,
});
describeCalendarOracle("Islamic crescent, Türkiye", {
  ...globalTopocentricOracleCore,
  rows: turkiyeRows,
  anchorsPerTest: 40,
});

describe.each([
  {
    name: "Muhammadiyah",
    rows: muhammadiyahRows,
    core: islamicCrescentOracleCore(GLOBAL_GEOCENTRIC, globalRange),
  },
  {
    name: "Indonesia at 2.76 degrees",
    rows: indonesiaRows,
    core: islamicCrescentOracleCore(INDONESIA, placeRange),
  },
  {
    name: "Indonesia at 3 degrees",
    rows: indonesiaThreeDegreeRows,
    core: islamicCrescentOracleCore(INDONESIA_THREE_DEGREES, placeRange),
  },
  {
    name: "Singapore",
    rows: singaporeRows,
    core: islamicCrescentOracleCore(SINGAPORE, placeRange),
  },
])("Islamic crescent, $name oracle", ({ name, rows, core }) => {
  it.each(rows.map((row) => ({ name, iso: row.iso, row })))(
    "$name oracle: $iso is day 1",
    ({ row }) => {
      expect(rowConversionProblems(row, core)).toEqual([]);
      expect(rowSourceProblems(row)).toEqual([]);
    },
  );
});

describe("Islamic crescent: each published month follows a month of 29 or 30 days", () => {
  it.each([
    {
      name: "Malaysia",
      rows: malaysiaRows,
      core: kualaLumpurOracleCore,
    },
    {
      name: "Türkiye",
      rows: turkiyeRows,
      core: globalTopocentricOracleCore,
    },
    {
      name: "Muhammadiyah",
      rows: muhammadiyahRows,
      core: islamicCrescentOracleCore(GLOBAL_GEOCENTRIC, globalRange),
    },
    {
      name: "Indonesia at 2.76 degrees",
      rows: indonesiaRows,
      core: islamicCrescentOracleCore(INDONESIA, placeRange),
    },
    {
      name: "Indonesia at 3 degrees",
      rows: indonesiaThreeDegreeRows,
      core: islamicCrescentOracleCore(INDONESIA_THREE_DEGREES, placeRange),
    },
    {
      name: "Singapore",
      rows: singaporeRows,
      core: islamicCrescentOracleCore(SINGAPORE, placeRange),
    },
  ])("$name", ({ rows, core }) => {
    expect(rows.flatMap((row) => monthEndProblems(row, core))).toEqual([]);
  });
});

/** `year-month` of each row an authority publishes another date for. */
function missedMonths(rows: readonly IslamicCrescentRow[]): string[] {
  return rows
    .filter((row) => row.sources.some((source) => !source.agrees))
    .map(({ fields }) => `${fields.year}-${fields.monthCode.slice(1)}`);
}

describe("Islamic crescent, the rows of each authority", () => {
  it.each([
    {
      name: "Malaysia",
      rows: malaysiaRows,
      count: 80,
      missed: ["1443-10", "1449-08"],
    },
    { name: "Türkiye", rows: turkiyeRows, count: 174, missed: ["1444-11"] },
    {
      name: "Muhammadiyah",
      rows: muhammadiyahRows,
      count: 240,
      missed: [
        "1450-07",
        "1451-01",
        "1451-08",
        "1452-01",
        "1452-04",
        "1454-02",
        "1457-08",
        "1457-12",
        "1458-12",
        "1459-03",
        "1459-12",
        "1460-06",
        "1460-11",
        "1461-01",
        "1461-12",
        "1462-02",
        "1462-04",
        "1463-03",
        "1464-10",
        "1465-01",
        "1465-10",
        "1466-11",
      ],
    },
    {
      name: "Indonesia at 2.76 degrees",
      rows: indonesiaRows,
      count: 12,
      missed: [],
    },
    {
      name: "Indonesia at 3 degrees",
      rows: indonesiaThreeDegreeRows,
      count: 12,
      missed: ["1448-11"],
    },
    { name: "Singapore", rows: singaporeRows, count: 2, missed: [] },
  ])(
    "$name has every published row and records each that differs",
    ({ rows, count, missed }) => {
      expect(rows).toHaveLength(count);
      expect(missedMonths(rows)).toEqual(missed);
    },
  );
});

describe("Islamic crescent, a month start the caller supplies", () => {
  it("gives Shawwal 1443 the date Malaysia announced", () => {
    const row = {
      ...(malaysiaRows.find(
        ({ fields }) => fields.year === 1443 && fields.monthCode === "M10",
      ) as IslamicCrescentRow),
      iso: "2022-05-02",
    };
    expect(rowConversionProblems(row, announced)).toEqual([]);
    expect(monthEndProblems(row, announced)).toEqual([]);
  });
});
