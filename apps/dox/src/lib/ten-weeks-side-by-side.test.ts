/** Ten Weeks Side by Side's facts, read through the real library on fixed days. */
import {
  MAX_CALL_LINES,
  WINDOW_DAYS,
  callText,
  heldLineOf,
  readArgs,
  runsOf,
  tenWeeksReader,
  type TenWeeksReader,
  type TwoWeeks,
} from "./ten-weeks-side-by-side";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";

let lib: PawukonLib;
let reader: TenWeeksReader;
beforeAll(async () => {
  lib = await loadPawukonLib();
  reader = tenWeeksReader(lib);
});

const windowOf = (date: string): TwoWeeks =>
  reader.windowOf(date, reader.read(date).day!);
const datesOf = (window: TwoWeeks) => window.days.map((d) => d.date);
const placeOf = (window: TwoWeeks, date: string) =>
  datesOf(window).indexOf(date);

describe("one day in the ten weeks", () => {
  /* kalenderbali.com, February 2000. */
  it("reads all ten values of 2000-02-29", () => {
    expect(reader.read("2000-02-29").day).toMatchObject({
      ekawara: 1,
      dwiwara: 2,
      triwara: 3,
      caturwara: 3,
      pancawara: 5,
      sadwara: 3,
      dayOfWeek: 2,
      astawara: 7,
      sangawara: 9,
      dasawara: 2,
    });
  });

  it("reads refused text as no day, and prints the one call", () => {
    const facts = reader.read("2026-02-30");
    expect(facts.day).toBeNull();
    expect(callText(facts, null)).toBe(
      'convertDateToBalinesePawukon("2026-02-30"); // null',
    );
  });

  it("prints the day read with all ten numbers", () => {
    const text = callText(reader.read("2000-02-29"), null);
    expect(text).toMatch(/; \/\/ \{ /);
    expect(text).toContain("sangawara: 9");
    expect(text).toContain("dasawara: 2");
  });

  it("opens on the date it is given, and on today without one", () => {
    expect(readArgs({ preset: "galungan" }, "2026-01-01").date).toBe(
      "2026-06-17",
    );
    expect(readArgs({}, "2026-01-01").date).toBe("2026-01-01");
  });
});

describe("the two weeks round a date", () => {
  it("is the week of the cycle before the date's, and its own", () => {
    const window = windowOf("2026-06-17");
    expect(window.days).toHaveLength(WINDOW_DAYS);
    expect(datesOf(window)[0]).toBe("2026-06-07");
    expect(datesOf(window).at(-1)).toBe("2026-06-20");
    expect(window.days.map((d) => d.day.wuku)).toEqual([
      ...Array<number>(7).fill(10),
      ...Array<number>(7).fill(11),
    ]);
  });

  it("is the same from every day of the week of the date", () => {
    const window = windowOf("2026-06-17");
    for (const date of datesOf(window).slice(7)) {
      expect(datesOf(windowOf(date))).toEqual(datesOf(window));
    }
  });

  it("prints the read, both finds and the step back", () => {
    const text = callText(reader.read("2026-06-17"), windowOf("2026-06-17"));
    const lines = text.split("\n");
    expect(lines).toHaveLength(MAX_CALL_LINES);
    expect(text).toContain("buildDateFromBalinesePawukonOnOrBefore(");
    expect(text).toContain("buildDateFromBalinesePawukonOnOrAfter(");
    expect(text).toContain('addDate("2026-06-14", { weeks: -1 })');
  });

  it("starts at the first supported date at the start of the range", () => {
    const window = windowOf("-271821-04-19");
    expect(datesOf(window)[0]).toBe("-271821-04-19");
    expect(window.days.length).toBeLessThanOrEqual(WINDOW_DAYS);
  });

  it("ends at the date where the week has no Saturday in the range", () => {
    const window = windowOf("+275760-09-13");
    expect(datesOf(window).at(-1)).toBe("+275760-09-13");
  });
});

describe("runs of one number", () => {
  /* The 4-day week holds 3 Jaya and the 8-day week 7 Kala for three days of wuku 11. */
  it("holds the three days of wuku 11 and says when", () => {
    const window = windowOf("2026-06-15");
    const at = placeOf(window, "2026-06-15");
    for (const week of ["caturwara", "astawara"] as const) {
      expect(heldLineOf(window.days, week, at)).toBe(
        "3 days in a row, 2026-06-14 to 2026-06-16",
      );
    }
    expect(heldLineOf(window.days, "pancawara", at)).toBe("");
  });

  it("holds the 9-day week for four days of wuku 1", () => {
    const window = windowOf("2026-04-07");
    expect(
      heldLineOf(window.days, "sangawara", placeOf(window, "2026-04-07")),
    ).toBe("4 days in a row, 2026-04-05 to 2026-04-08");
  });

  it("gives no line to a run at an edge of the window, which may be longer", () => {
    /* This window starts on the three held days. */
    const window = windowOf("2026-06-22");
    expect(datesOf(window)[0]).toBe("2026-06-14");
    expect(runsOf(window.days, "caturwara")[0]).toMatchObject({ span: 3 });
    expect(heldLineOf(window.days, "caturwara", 0)).toBe("");
  });

  it("keeps each day with no day in the 1-day week on its own", () => {
    const runs = runsOf(windowOf("2026-06-17").days, "ekawara");
    for (const run of runs.filter((r) => r.value === null)) {
      expect(run.span).toBe(1);
    }
    expect(runs.some((r) => r.value === null)).toBe(true);
  });
});
