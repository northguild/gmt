/** Watat Year Map's facts against the real library, and the scan against a counting stub. */
import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { WATAT_PRESETS } from "~/data/watat-year-map-presets";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import {
  MAX_CALL_LINES,
  ROW_COUNT,
  ROW_WIDTH,
  rowAligned,
  rowStart,
  watatWindow,
  watatYear,
  type WatatWindow,
} from "./watat-year-map";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const never = new AbortController().signal;
const windowOf = async (firstYear: number): Promise<WatatWindow> =>
  (await watatWindow(lib, { firstYear }, never))!;

describe("rowAligned", () => {
  it("narrows the ends to row starts, so a slider that steps a row lands on one", () => {
    const { min, max } = rowAligned({ min: 1218, max: 1518 });
    expect(min % ROW_WIDTH).toBe(0);
    expect(max % ROW_WIDTH).toBe(0);
    expect(min).toBeGreaterThanOrEqual(1218);
    expect(max).toBeLessThanOrEqual(1518);
    expect(min - 1218).toBeLessThan(ROW_WIDTH);
    expect(1518 - max).toBeLessThan(ROW_WIDTH);
  });
});

describe("watatWindow", () => {
  it.each(WATAT_PRESETS.map((p) => [p.id, p] as const))(
    "reads the %s window as ten rows of nineteen years",
    async (_id, preset) => {
      const w = await windowOf(preset.firstYear);
      expect(w.firstYear).toBe(rowStart(preset.firstYear));
      expect(w.rows).toHaveLength(ROW_COUNT);
      for (const row of w.rows) expect(row).toHaveLength(ROW_WIDTH);
      expect(w.rows[0]![0]!.year).toBe(w.firstYear);
    },
  );

  it("agrees with the library's own year length for every year it classes", async () => {
    const w = await windowOf(1292);
    const expected = { common: 354, watat: 384, "big watat": 385 } as const;
    for (const cell of w.rows.flat()) {
      if (cell.kind === "none") continue;
      const facts = watatYear(lib, cell.year);
      expect(facts.kind === "ready" && facts.daysInYear).toBe(
        expected[cell.kind],
      );
    }
  });

  it("tallies counts that sum to the cells and reads them back from the cells", async () => {
    const w = await windowOf(1218);
    const cells = w.rows.flat();
    const sum = Object.values(w.counts).reduce((a, b) => a + b, 0);
    expect(sum).toBe(cells.length);
    expect(w.counts.watat).toBe(cells.filter((c) => c.kind === "watat").length);
    expect(w.counts.none).toBe(cells.filter((c) => c.year < 1218).length);
  });

  it("reads the years before the first whole year as none", async () => {
    const w = await windowOf(1218);
    const before = w.rows
      .flat()
      .filter((c) => c.year < BURMESE_RANGE.firstWholeYear);
    expect(before.length).toBeGreaterThan(0);
    expect(before.every((c) => c.kind === "none")).toBe(true);
  });

  it("reads 1377 as a year with the extra month", async () => {
    const w = await windowOf(1292);
    const cell = w.rows.flat().find((c) => c.year === 1377)!;
    expect(["watat", "big watat"]).toContain(cell.kind);
  });

  it("stops reading once aborted, and reads nothing after", async () => {
    let reads = 0;
    const stub = {
      adapters: {
        burmese: {
          buildFromYear: () => {
            reads += 1;
            return { result: "2000-01-01" };
          },
        },
      },
    };
    const control = new AbortController();
    let turns = 0;
    const slicer = {
      turn: async () => {
        turns += 1;
        if (turns === 2) control.abort();
      },
    };
    const w = await watatWindow(stub, { firstYear: 1300 }, control.signal, {
      slicer,
    });
    expect(w).toBeNull();
    const after = reads;
    await Promise.resolve();
    expect(reads).toBe(after);
    expect(reads).toBeLessThan(ROW_COUNT * ROW_WIDTH);
  });
});

describe("watatYear", () => {
  it("lists the months of a year with the extra month, with the library's calls", () => {
    const facts = watatYear(lib, 1377);
    if (facts.kind !== "ready") throw new Error("not ready");
    expect(facts.months.some((m) => m.code === "M03L")).toBe(true);
    expect(facts.calls.length).toBeGreaterThan(0);
    expect(facts.nayon30 === "").toBe(facts.cell.kind === "watat");
  });

  it("reads a common year with no extra month", () => {
    const facts = watatYear(lib, 1221);
    if (facts.kind !== "ready") throw new Error("not ready");
    expect(facts.cell.kind).toBe("common");
    expect(facts.months.some((m) => m.code === "M03L")).toBe(false);
  });

  it("answers a year the library does not read as out of range, never as no signal", () => {
    expect(watatYear(lib, 1000).kind).toBe("out-of-range");
    expect(NO_CALENDAR_DATE).not.toBe("");
  });

  it("refuses a year that is no whole number", () => {
    expect(watatYear(lib, Number.NaN).kind).toBe("refused");
  });
});

describe("MAX_CALL_LINES", () => {
  it("holds the calls of every year in the widest windows", () => {
    let most = 0;
    for (let year = 1218; year < 1218 + 1900; year += 1) {
      const facts = watatYear(lib, year);
      if (facts.kind === "ready") most = Math.max(most, facts.calls.length);
    }
    expect(most).toBeLessThanOrEqual(MAX_CALL_LINES);
  });
});
