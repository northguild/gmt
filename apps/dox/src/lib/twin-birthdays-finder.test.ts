/** The Twin Birthdays Finder's facts against the real library, one test per kind of reading. */
import { BAHAI_RANGE } from "~/data/calendar-ranges";
import { TWIN_AXIS } from "~/data/twin-birthdays-finder-presets";
import { holidayBuilderLink } from "./holiday-builder-link";
import { readArgs as readBuilderArgs } from "./holiday-rule-builder";
import {
  CUSTOM_PRESET_ID,
  TWIN_PRESETS,
  WEEKEND_VALUES,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  weekendDays,
  weekendValue,
  weekendWords,
  type TwinState,
} from "./twin-birthdays-finder";
import {
  LANE_COUNT,
  MAX_CALL_LINES,
  badiYearOfIso,
  callsOf,
  loadTwinLib,
  readingOf,
  twinFacts,
  type Reading,
  type TwinFacts,
  type TwinLib,
} from "./twin-birthdays-finder-read";
import {
  builderHref,
  handoffHint,
  workRow,
} from "./twin-birthdays-finder-view";
import { decodeWidgetPermalink } from "./widget-permalink";

let lib: TwinLib;
beforeAll(async () => {
  lib = await loadTwinLib();
});

const state = (year: string, weekend = "6,7"): TwinState => ({
  year,
  weekend,
  locale: "en",
});

const read = (
  year: string,
  weekend = "6,7",
  memo = new Map<number, TwinFacts>(),
) => readingOf(lib, memo, state(year, weekend));

const ok = (year: string, weekend = "6,7") => {
  const reading = read(year, weekend);
  if (reading.kind !== "ok") throw new Error(`refused: ${year}`);
  return reading;
};

const isoOf = (reading: Reading) =>
  reading.kind === "ok" ? reading.lane.days.map((d) => d.iso) : [];

describe("readingOf", () => {
  it("reads year 183 as 2026-11-10 and 2026-11-11, both closed", () => {
    const reading = ok("183");
    expect(isoOf(reading)).toEqual(["2026-11-10", "2026-11-11"]);
    expect(reading.placed.map((p) => p.code)).toEqual(["M13 7", "M13 8"]);
    expect(reading.closure.days?.map((d) => [d.iso, d.closed])).toEqual([
      ["2026-11-09", false],
      ["2026-11-10", true],
      ["2026-11-11", true],
      ["2026-11-12", false],
    ]);
  });

  it("reads year 181 across a month: M12 19 then M13 1", () => {
    const reading = ok("181");
    expect(isoOf(reading)).toEqual(["2024-11-02", "2024-11-03"]);
    expect(reading.placed.map((p) => p.code)).toEqual(["M12 19", "M13 1"]);
  });

  it("reads year 218 across a month in October", () => {
    const reading = ok("218");
    expect(isoOf(reading)).toEqual(["2061-10-14", "2061-10-15"]);
    expect(reading.placed.map((p) => p.code)).toEqual(["M11 19", "M12 1"]);
  });

  it("reads the last published year and the first computed one", () => {
    expect(isoOf(ok("221"))).toEqual(["2064-11-10", "2064-11-11"]);
    expect(isoOf(ok("222"))).toEqual(["2065-10-30", "2065-10-31"]);
  });

  it("reads the ends of the range with empty lanes beyond them", () => {
    const first = ok("172");
    expect(isoOf(first)[0]).toBe("2015-11-13");
    expect(first.lanes.slice(0, 4).every((l) => l.kind === "none")).toBe(true);
    const last = ok("361");
    expect(isoOf(last)[0]).toBe("2204-10-25");
    expect(last.lanes.slice(5).every((l) => l.kind === "none")).toBe(true);
  });

  it.each([
    ["171", "outside"],
    ["362", "outside"],
    ["abc", "refused"],
    ["", "refused"],
  ])("reads the year %j as %s", (year, kind) => {
    const reading = read(year);
    expect(reading.kind).toBe(kind);
    expect(callsOf(reading)).toHaveLength(1);
  });

  it("always has nine lanes", () => {
    for (const year of ["172", "183", "361"]) {
      expect(ok(year).lanes).toHaveLength(LANE_COUNT);
    }
    expect(LANE_COUNT).toBe(9);
  });

  it("gives the lane in the middle the chosen year", () => {
    const reading = ok("183");
    expect(reading.lanes[4]).toBe(reading.lane);
  });

  it("prints no more calls than the frame holds", () => {
    expect(callsOf(ok("183")).length).toBeLessThanOrEqual(MAX_CALL_LINES);
    expect(callsOf(ok("172")).length).toBeLessThanOrEqual(MAX_CALL_LINES);
  });

  it("asks the library for one new lane's worth of calls when the year steps", () => {
    const memo = new Map<number, TwinFacts>();
    readingOf(lib, memo, state("183"));
    const before = memo.size;
    readingOf(lib, memo, state("184"));
    expect(memo.size - before).toBe(1);
  });
});

describe("the pair and the axis", () => {
  const years = Array.from(
    { length: BAHAI_RANGE.lastYear - BAHAI_RANGE.firstYear + 1 },
    (_, i) => BAHAI_RANGE.firstYear + i,
  );

  it("holds one pair for every year of the range, 190 in all", () => {
    expect(years).toHaveLength(190);
    for (const year of years) {
      const facts = twinFacts(lib, new Map(), year);
      if (facts.kind !== "year") throw new Error(`no pair for ${year}`);
      for (const day of facts.days) {
        expect(day.offset).toBeGreaterThanOrEqual(0);
        expect(day.offset).toBeLessThanOrEqual(TWIN_AXIS.days);
      }
    }
  });

  it("makes the two days consecutive in every year", () => {
    for (const year of years) {
      const facts = twinFacts(lib, new Map(), year);
      if (facts.kind !== "year") throw new Error(`no pair for ${year}`);
      expect(
        lib.plain.diffDate(facts.days[0].iso, facts.days[1].iso, "days"),
      ).toBe(1);
      expect(facts.days[1].offset - facts.days[0].offset).toBe(1);
    }
  });

  it("labels the axis with the dates its offsets name", () => {
    for (const t of TWIN_AXIS.ticks) {
      expect(
        lib.plain
          .addDate(`2026-${TWIN_AXIS.start}`, { days: t.offset })
          .slice(5),
      ).toBe(t.label);
    }
  });
});

describe("the work calendar", () => {
  it.each([
    ["6,7", "2026-11-09"],
    ["5,6", "2027-10-29"],
    ["7", "2026-11-09"],
  ])("agrees with isBusinessDay for weekend %s", (weekend, firstOpen) => {
    const year = weekend === "5,6" ? "184" : "183";
    const reading = ok(year, weekend);
    const calendar = lib.buildBusinessCalendar({
      timeZone: "UTC",
      weekend: weekendDays(weekend),
      rules: reading.closure.rules,
      years: { from: reading.lane.isoYear, to: reading.lane.isoYear },
    });
    for (const day of reading.closure.days ?? []) {
      expect(day.closed).toBe(!lib.isBusinessDay(day.iso, calendar!));
    }
    if (year === "183") expect(reading.closure.days?.[0]?.iso).toBe(firstOpen);
  });

  it("calls a holy day on a weekend closed for both reasons", () => {
    const reading = ok("184", "5,6");
    expect(reading.lane.days[0].iso).toBe("2027-10-30");
    expect(reading.closure.days?.[1]).toMatchObject({
      closed: true,
      reason: "both",
    });
  });

  it("names the reason of each of the four days in words", () => {
    const text = workRow(ok("183")).toString();
    expect(text).toContain("open");
    expect(text).toContain("closed: holiday");
    expect(workRow(null).toString()).toContain("no days");
  });
});

describe("the hand-off to the Holiday Rule Builder", () => {
  const argsOf = (link: string) =>
    decodeWidgetPermalink(new URL(link, "https://x.test").search)!
      .args as Record<string, unknown>;

  it("opens the Builder on the same two rules, weekend and year", () => {
    const reading = ok("183");
    const href = builderHref(reading, state("183"))!;
    const builder = readBuilderArgs(argsOf(href));
    expect(builder.weekend).toEqual([6, 7]);
    expect(builder.year).toBe("2026");
    expect(builder.rows).toHaveLength(2);
    expect(href).toBe(holidayBuilderLink(reading.closure.rules, 2026, [6, 7]));
  });

  it("leaves the year out after 2100 and says the Builder keeps its own", () => {
    const reading = ok("361");
    expect(argsOf(builderHref(reading, state("361"))!)["year"]).toBeUndefined();
    expect(handoffHint(reading)).toContain("its own year");
  });

  it("has no link and says why while the library refuses the year", () => {
    const reading = read("abc");
    expect(builderHref(reading, state("abc"))).toBeUndefined();
    expect(handoffHint(reading)).toContain("no calendar");
  });
});

describe("state", () => {
  it("opens on the first preset and matches presets back", () => {
    for (const preset of TWIN_PRESETS) {
      expect(matchPreset(presetState(preset))).toBe(preset.id);
      expect(permalinkOf(presetState(preset))).toEqual({ preset: preset.id });
    }
  });

  it("writes the values when the state matches no preset", () => {
    const custom = { ...presetState(TWIN_PRESETS[0]!), year: "190" };
    expect(matchPreset(custom)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(custom)).toEqual({
      year: "190",
      weekend: "6,7",
      locale: "en",
    });
  });

  it("keeps a year that is no number so the reading can refuse it", () => {
    expect(readArgs({ year: "abc" }).year).toBe("abc");
    expect(readArgs({ year: 190 }).year).toBe("190");
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: "190" })).toBe(true);
  });

  it("reads weekends through the shared normaliser", () => {
    expect(WEEKEND_VALUES.map(weekendValue)).toEqual([...WEEKEND_VALUES]);
    expect(weekendValue("5,6")).toBe("5,6");
    expect(weekendValue("nonsense")).toBe("6,7");
    expect(weekendWords("6,7")).toContain("Sat");
  });

  it("describes each preset as the library reads it", () => {
    for (const preset of TWIN_PRESETS) {
      const reading = ok(String(preset.year), preset.weekend);
      expect(preset.description.length).toBeGreaterThan(0);
      expect(reading.lane.year).toBe(preset.year);
    }
  });
});

describe("badiYearOfIso", () => {
  it("finds the Badíʿ year whose two days fall in an ISO year", () => {
    expect(badiYearOfIso(lib, 2026).year).toBe("183");
    expect(badiYearOfIso(lib, 2024).year).toBe("181");
  });
});
