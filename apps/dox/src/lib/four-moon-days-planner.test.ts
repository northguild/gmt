// The library reads behind Four Moon Days Planner, and what its readouts write from them.
import {
  MOON_DAY_CALENDARS,
  MOON_DAY_PRESETS,
  type MoonDayCalendar,
} from "~/data/four-moon-days-planner-presets";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { WIDEST_LUNAR_READ } from "./calendrical-calls";
import { printCalls } from "./calendrical-text";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  MOON_DAY_RANGES,
  moonDayFacts,
  type MoonYear,
} from "./four-moon-days-planner";
import {
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./four-moon-days-planner-state";
import {
  WHY_TEXTS,
  gridRows,
  listText,
  monthOfToday,
  moonPlates,
  nextText,
  summaryOf,
  whyText,
} from "./four-moon-days-planner-view";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const atOnce = { turn: () => Promise.resolve() };

async function read(
  calendar: MoonDayCalendar,
  year: number,
): Promise<MoonYear> {
  const facts = await moonDayFacts(lib, { calendar, year }, atOnce);
  if (facts === null) throw new Error("stopped");
  return facts;
}

const monthOf = (facts: MoonYear, code: string) =>
  facts.months.find((m) => m.code === code)!;
const dayOf = (facts: MoonYear, code: string, phase: string) =>
  monthOf(facts, code).picks.find((p) => p.phase === phase)!;

describe("the calls' reserved width", () => {
  it.each(MOON_DAY_CALENDARS.map((c) => c.id))(
    "holds every line %s prints, at the end of its range too",
    async (id) => {
      for (const year of [2569, 2570, MOON_DAY_RANGES[id].lastWholeYear]) {
        const { calls } = await read(id, year);
        expect(calls.length).toBeGreaterThan(0);
        for (const line of printCalls(calls).split("\n")) {
          expect(line.length).toBeLessThanOrEqual(WIDEST_LUNAR_READ.length);
        }
      }
    },
  );
});

describe("the moon days of a year", () => {
  it("lists 52 days for Thai 2569, with month 8 twice", async () => {
    const facts = await read("thai-lunar", 2569);
    expect(facts).toMatchObject({
      total: 52,
      monthsInYear: 13,
      daysInYear: 384,
      kind: "extra-month",
      extraMonth: "M07L",
    });
    expect(dayOf(facts, "M07L", "full").iso).toBe("2026-06-29");
    expect(dayOf(facts, "M08", "full").iso).toBe("2026-07-29");
    expect(dayOf(facts, "M08", "waning-8").iso).toBe("2026-08-06");
  });

  it("gives Khmer 2569 a 30th day in month 7", async () => {
    const facts = await read("khmer-lunar", 2569);
    expect(facts).toMatchObject({
      total: 48,
      daysInYear: 355,
      kind: "extra-day",
    });
    expect(monthOf(facts, "M07")).toMatchObject({ days: 30, extraDay: 30 });
    expect(dayOf(facts, "M07", "last")).toMatchObject({
      day: 30,
      iso: "2025-06-25",
    });
  });

  it("reads Lao 2571 as a common year", async () => {
    const facts = await read("lao-lunar", 2571);
    expect(facts).toMatchObject({
      total: 48,
      daysInYear: 354,
      kind: "common",
      extraMonth: null,
    });
  });

  it.each(MOON_DAY_CALENDARS.map((c) => c.id))(
    "gives every month of 60 %s years four days in order",
    async (calendar) => {
      const from = MOON_DAY_RANGES[calendar].firstWholeYear;
      for (let year = from; year < from + 60; year += 1) {
        const facts = await read(calendar, year);
        expect(facts.total).toBe(4 * facts.monthsInYear!);
        for (const month of facts.months) {
          expect(month.picks.map((p) => p.phase)).toEqual([
            "waxing-8",
            "full",
            "waning-8",
            "last",
          ]);
          const dates = month.picks.map((p) => p.iso);
          expect(dates).toEqual([...dates].sort());
        }
      }
    },
  );

  it.each(MOON_DAY_CALENDARS.map((c) => c.id))(
    "has days from the first year of %s and none the year before",
    async (calendar) => {
      const from = MOON_DAY_RANGES[calendar].firstWholeYear;
      const first = await read(calendar, from);
      const dates = first.months.flatMap((m) => m.picks.map((p) => p.iso));
      expect(dates).toHaveLength(48);
      for (const iso of dates) expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const before = await read(calendar, from - 1);
      expect(before).toMatchObject({
        months: [],
        total: 0,
        monthsInYear: null,
        kind: null,
      });
      expect(gridRows(before).flatMap((r) => r.marks)).toEqual([]);
      expect(moonPlates(before).map((p) => p.value)).toEqual(
        Array(5).fill("no date in this calendar"),
      );
    },
  );

  it("stops reading once aborted", async () => {
    const stop = new AbortController();
    let turns = 0;
    const slicer = {
      turn: () => {
        turns += 1;
        if (turns === 3) stop.abort();
        return Promise.resolve();
      },
    };
    await expect(
      moonDayFacts(
        lib,
        { calendar: "thai-lunar", year: 2569 },
        slicer,
        stop.signal,
      ),
    ).resolves.toBeNull();
    expect(turns).toBe(3);
  });
});

describe("what the planner writes", () => {
  it("copies one line a day with the note last", async () => {
    const lines = listText(await read("thai-lunar", 2569)).split("\n");
    expect(lines).toHaveLength(53);
    expect(lines[0]).toBe("2025-11-28, M01, 8");
    expect(lines.at(-1)).toBe(HOLY_DAY_NOTE);
  });

  it("names the next moon day only in the year that holds today", async () => {
    const facts = await read("thai-lunar", 2569);
    expect(monthOfToday(facts, "2025-11-20")).toBe(-1);
    expect(nextText(facts, "2025-11-20")).toBe("");
    expect(nextText(facts, "2026-06-29")).toBe(
      "Next moon day from today: 2026-06-29, full moon",
    );
    expect(nextText(facts, "2026-12-10")).toBe("");
    expect(summaryOf(facts, "2025-11-20")).toBe(
      "Lunar year 2569: 52 moon days in 13 months, 384 days in the year. This year has month 8 twice.",
    );
  });

  it("says why a year is the length it is", async () => {
    expect(whyText(await read("khmer-lunar", 2569))).toBe(
      WHY_TEXTS["extra-day"],
    );
    expect(whyText(await read("lao-lunar", 2571))).toBe(WHY_TEXTS.common);
  });

  it("reads NO SIGNAL only for a year that is no number", () => {
    expect(moonPlates("refused").map((p) => p.value)).toEqual(
      Array(5).fill(null),
    );
  });

  it("finds a preset again in its own state and permalink", () => {
    for (const preset of MOON_DAY_PRESETS) {
      const state = presetState(preset);
      expect(matchPreset(state)).toBe(preset.id);
      expect(readArgs(permalinkOf(state))).toEqual(state);
    }
    const custom = readArgs({ calendar: "lao-lunar", year: "2580" });
    expect(readArgs(permalinkOf(custom))).toEqual(custom);
  });

  it("uses no word the page must not say", () => {
    const words = [
      ...MOON_DAY_PRESETS.flatMap((p) => [p.label, p.description]),
      ...Object.values(WHY_TEXTS),
      HOLY_DAY_NOTE,
    ].join(" ");
    expect(words).not.toMatch(
      /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple|sabbath)\b/i,
    );
  });
});
