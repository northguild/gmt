// The library reads behind Buddhist Year Check.
import { ORDER_HINT } from "./calendar-systems";
import { BUDDHIST_YEAR_PRESETS } from "~/data/buddhist-year-check-presets";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import {
  buddhistYearFacts,
  buddhistYearRuns,
  changeFrom,
  nextChange,
  loadBuddhistLib,
  sentenceOf,
  yearNumbersLine,
  type BuddhistLib,
} from "./buddhist-year-check";
import {
  isSeeded,
  matchPreset,
  permalinkOf,
  readArgs,
} from "./buddhist-year-check-state";
import { PRINTED_NOTE } from "./buddhist-year-check-template";

let lib: BuddhistLib;
beforeAll(async () => {
  lib = await loadBuddhistLib();
});

/** The Khmer, Lao, Thai and software numbers of a day, `null` for no date. */
function numbersOf(date: string): (number | null)[] {
  const facts = buddhistYearFacts(lib, date);
  if (facts.kind !== "ready") throw new Error("refused");
  return [...facts.calendars.map((c) => c.buddhistYear), facts.software];
}

const runsOf = (year: number) =>
  buddhistYearRuns(
    lib,
    year,
    { turn: async () => {} },
    new AbortController().signal,
  ).then((r) => r!);

describe("the four year numbers", () => {
  it.each([
    ["2026-01-15", 2569, 2568, 2569, 2569],
    ["2026-04-27", 2569, 2569, 2569, 2569],
    ["2025-05-12", 2569, 2568, 2568, 2568],
    ["2026-06-15", 2570, 2569, 2569, 2569],
  ])("reads %s", (date, ...expected) => {
    expect(numbersOf(date)).toEqual(expected);
  });

  it.each([
    ["2024-04-15", 1, 2566],
    ["2024-04-16", 1, 2567],
    ["2025-05-11", 0, 2568],
    ["2025-05-12", 0, 2569],
    ["2026-05-01", 0, 2569],
    ["2026-05-02", 0, 2570],
    ["2026-12-31", 2, 2569],
    ["2027-01-01", 2, 2570],
    ["2026-12-31", 3, 2569],
    ["2027-01-01", 3, 2570],
  ])("reads the change on %s", (date, place, number) => {
    expect(numbersOf(date)[place]).toBe(number);
  });

  it.each([1992, 1997, 2026, 2100])(
    "reads Thailand's number as the software calendar's on every day of %i",
    async (year) => {
      const read = await runsOf(year);
      expect(
        read.runs
          .get("thai-lunar")!
          .filter((r) => !r.empty)
          .map((r) => Number(r.key)),
      ).toEqual([read.software]);
    },
  );

  it("reads no date before a calendar's range", () => {
    expect(numbersOf("1990-06-15")).toEqual([2534, 2533, null, 2533]);
    expect(numbersOf("1950-06-15")).toEqual([2494, null, null, 2493]);
  });

  it("refuses typed text that is no ISO date", () => {
    expect(buddhistYearFacts(lib, "15 January").kind).toBe("refused");
    expect(buddhistYearFacts(lib, "").kind).toBe("refused");
  });

  it("builds the date back from the lunar year, not from the Buddhist year", () => {
    const facts = buddhistYearFacts(lib, "2026-12-22");
    if (facts.kind !== "ready") throw new Error("refused");
    for (const c of facts.calendars) {
      expect(c.calls[1]!.result).toBe("2026-12-22");
      const read = lib.adapters[c.id].read("2026-12-22");
      if (read.kind === "refused") throw new Error("refused");
      const field = (key: string) =>
        read.fields.find((f) => f.key === key)!.value;
      expect(
        lib.adapters[c.id].buildFromYear(
          c.buddhistYear!,
          field("monthCode"),
          Number(field("day")),
        ).result,
      ).not.toBe("2026-12-22");
    }
    expect(yearNumbersLine(facts.calendars[2]!)).toBe(
      "Lunar year 2570, Buddhist year 2569",
    );
  });

  it("says which calendars differ", () => {
    const say = (date: string) => {
      const facts = buddhistYearFacts(lib, date);
      return facts.kind === "ready" ? sentenceOf(facts) : "";
    };
    expect(say("2026-06-15")).toBe(
      "Khmer lunar is one more than the software calendar on this day; Lao lunar and Thai lunar are the same.",
    );
    expect(say("2026-01-15")).toBe(
      "Lao lunar is one less than the software calendar on this day; Khmer lunar and Thai lunar are the same.",
    );
    expect(say("2026-04-27")).toBe(
      "Khmer lunar, Lao lunar and Thai lunar are the same as the software calendar on this day.",
    );
    expect(say("1990-06-15")).toContain(
      "Thai lunar: no date in this calendar.",
    );
  });

  it("finds the change days by reading, forward and back", async () => {
    const read = await runsOf(2026);
    const lao = changeFrom(read, "2026-01-15", 1)!;
    expect(lao.names).toEqual(["Lao lunar"]);
    expect(lao.iso.startsWith("2026-04-")).toBe(true);
    const khmer = changeFrom(read, lao.iso, 1)!;
    expect(khmer).toEqual({ iso: "2026-05-02", names: ["Khmer lunar"] });
    expect(changeFrom(read, khmer.iso, 1)).toBeUndefined();
    expect((await runsOf(2027)).changes[0]).toEqual({
      iso: "2027-01-01",
      names: ["Thai lunar", "the software calendar"],
    });
    expect(changeFrom(read, khmer.iso, -1)).toEqual(lao);
  });

  it.each([
    [1912, "Khmer lunar", "1912-12-10", 1913],
    [1954, "Lao lunar", "1954-11-26", 1955],
    [1991, "Thai lunar", "1991-12-07", 1992],
  ])(
    "does not count the first day of a range as a change: %i, %s",
    async (year, name, start, next) => {
      const read = await runsOf(year);
      expect(read.changes.flatMap((c) => c.names)).not.toContain(name);
      expect(read.changes.map((c) => c.iso)).not.toContain(start);
      expect(nextChange(lib, read, `${year}-12-01`)?.iso).toBe(`${next}-01-01`);
      expect(changeFrom(read, `${year}-12-31`, -1)?.iso).not.toBe(start);
      // The calendar's first real change is in the next year.
      const names = (await runsOf(next)).changes.flatMap((c) => c.names);
      expect(names.filter((n) => n === name)).toEqual([name]);
    },
  );

  it("looks into the next year when this one holds no later change", async () => {
    const read = await runsOf(2026);
    expect(nextChange(lib, read, "2026-12-23")).toEqual({
      iso: "2027-01-01",
      names: ["Thai lunar", "the software calendar"],
    });
    expect(nextChange(lib, read, "2026-01-15")).toEqual(
      changeFrom(read, "2026-01-15", 1),
    );
  });

  it("stops reading a year when the signal aborts", async () => {
    const control = new AbortController();
    let turns = 0;
    const read = await buddhistYearRuns(
      lib,
      2026,
      {
        turn: async () => {
          if (++turns === 3) control.abort();
        },
      },
      control.signal,
    );
    expect(read).toBeNull();
    expect(turns).toBe(3);
  });
});

describe("controls and links", () => {
  it("round-trips a preset and a typed date", () => {
    for (const preset of BUDDHIST_YEAR_PRESETS) {
      const state = readArgs({ preset: preset.id });
      expect(permalinkOf(state)).toEqual({ preset: preset.id });
      expect(matchPreset(state)).toBe(preset.id);
    }
    expect(permalinkOf(readArgs({ date: "2026-12-22" }))).toEqual({
      date: "2026-12-22",
    });
    expect(readArgs({ date: "" })).toEqual({ date: "" });
    expect(isSeeded({ date: "" })).toBe(false);
  });

  it("uses no judging or ceremonial word in what the page says", () => {
    const said = [
      ...BUDDHIST_YEAR_PRESETS.flatMap((p) => [p.label, p.description]),
      ORDER_HINT,
      PRINTED_NOTE,
      HOLY_DAY_NOTE,
    ].join(" ");
    expect(said).not.toMatch(
      /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple)\b/i,
    );
  });
});
