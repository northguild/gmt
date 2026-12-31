/** The Sunset Day Switch's facts against the real library, one test per state. */
import { BAHAI_RANGE } from "~/data/calendar-ranges";
import {
  CUSTOM_PRESET_ID,
  SUNSET_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type SunsetState,
} from "./sunset-day-switch";
import {
  MAX_CALL_LINES,
  callsOf,
  loadSunsetLib,
  sunsetFacts,
  type SunsetFacts,
  type SunsetLib,
} from "./sunset-day-switch-read";
import {
  linksOf,
  sunsetPlates,
  verdictLine,
  ghostsOf,
} from "./sunset-day-switch-view";
import { printCalls } from "./calendrical-text";

let lib: SunsetLib;
beforeAll(async () => {
  lib = await loadSunsetLib();
});

const LONDON = (time: string) => `2026-12-20T${time}+00:00[Europe/London]`;
const facts = (moment: string, sunset: string): SunsetFacts =>
  sunsetFacts(lib, { moment, sunset });
const codeOf = (f: SunsetFacts) =>
  f.kind === "read" ? (f.shown?.code ?? null) : undefined;

describe("sunsetFacts", () => {
  it.each([
    ["15:52:00", "before", "183 M15 9", "2026-12-20"],
    ["15:53:00", "at", "183 M15 10", "2026-12-21"],
    ["23:30:00", "after", "183 M15 10", "2026-12-21"],
  ])("reads %s as %s sunset", (time, phase, code, endsOn) => {
    const f = facts(LONDON(time), "15:53");
    expect(f).toMatchObject({ kind: "read", phase, endsOn });
    expect(codeOf(f)).toBe(code);
  });

  it("counts seconds: one second either side of sunset", () => {
    expect(facts(LONDON("15:52:59"), "15:53")).toMatchObject({
      phase: "before",
    });
    expect(facts(LONDON("15:53:00"), "15:53")).toMatchObject({ phase: "at" });
    expect(facts(LONDON("15:53:01"), "15:53")).toMatchObject({
      phase: "after",
    });
    expect(facts(LONDON("15:53:00"), "15:53:01")).toMatchObject({
      phase: "before",
    });
  });

  it("compares the local date alone with the day shown", () => {
    const before = facts(LONDON("15:52:00"), "15:53");
    const after = facts(LONDON("23:30:00"), "15:53");
    expect(before.kind === "read" && before.local?.code).toBe("183 M15 9");
    expect(after.kind === "read" && after.local?.code).toBe("183 M15 9");
  });

  it("starts year 222 in the evening of 2065-03-19", () => {
    const f = facts("2065-03-19T18:30:00+09:00[Asia/Tokyo]", "17:52");
    expect(codeOf(f)).toBe("222 M01 1");
  });

  it("has no date for a day before the first or after the last", () => {
    const before = facts(
      "2015-03-20T10:00:00-03:00[America/Sao_Paulo]",
      "18:17",
    );
    expect(codeOf(before)).toBeNull();
    const first = facts(
      "2015-03-20T19:00:00-03:00[America/Sao_Paulo]",
      "18:17",
    );
    expect(codeOf(first)).toBe(`${BAHAI_RANGE.firstYear} M01 1`);
    expect(first.kind === "read" && first.local).toBeNull();
    const last = facts("2205-03-20T20:00:00+00:00[Europe/London]", "18:00");
    expect(codeOf(last)).toBeNull();
    expect(last.kind).toBe("read");
  });

  it("waits for a sunset that is not typed yet", () => {
    expect(facts(LONDON("23:00:00"), "")).toMatchObject({ kind: "awaiting" });
    expect(facts(LONDON("23:00:00"), "   ")).toMatchObject({
      kind: "awaiting",
    });
  });

  it.each(["25:00", "sunset", "1553", "T15:53", "15:60"])(
    "refuses the sunset %s and never reads it as after sunset",
    (sunset) => {
      const f = facts(LONDON("23:00:00"), sunset);
      expect(f).toMatchObject({ kind: "refused", of: "sunset" });
      expect(f.calls.some((c) => c.call.startsWith("isBeforeTime"))).toBe(
        false,
      );
    },
  );

  it.each(["", "2026-12-20", "2026-12-20T15:52:00", "not a moment"])(
    "refuses the moment %j",
    (moment) => {
      const f = facts(moment, "15:53");
      expect(f).toMatchObject({ kind: "refused", of: "moment" });
      expect(f.calls[0]?.result).toBe("");
    },
  );

  it("refuses a moment with no zone from a permalink or a tool argument, as the field does", () => {
    const text = "2026-12-20T23:00:00";
    const typed = sunsetFacts(lib, { moment: text, sunset: "15:53" });
    const seeded = sunsetFacts(lib, {
      ...readArgs({ moment: text, sunset: "15:53" }),
    });
    expect(typed).toMatchObject({ kind: "refused", of: "moment" });
    expect(seeded).toEqual(typed);
    expect(readArgs({ moment: text }).moment).toBe(text);
  });

  it("reads the local time on a clock-change day", () => {
    const f = facts("2026-03-29T02:30:00+01:00[Europe/London]", "18:00");
    expect(f).toMatchObject({ kind: "read", phase: "before" });
    const next = facts("2026-10-25T01:30:00+00:00[Europe/London]", "17:00");
    expect(next).toMatchObject({ kind: "read", phase: "before" });
  });

  it("prints calls that run in order and give the printed results", () => {
    const f = facts(LONDON("23:30:00"), "15:53");
    const calls = callsOf(f);
    expect(calls.length).toBeLessThanOrEqual(MAX_CALL_LINES);
    expect(calls.map((c) => c.call.split("(")[0])).toEqual([
      "parseDateFromZoned",
      "parseTimeFromZoned",
      "parseTimeZoneFromZoned",
      "isValidTime",
      "isBeforeTime",
      "convertDateToBahaiCalendar",
      "areTimesEqual",
      "addDate",
      "convertDateToBahaiCalendar",
    ]);
    expect(calls[4]?.result).toBe(false);
    expect(calls[7]?.result).toBe("2026-12-21");
    expect(printCalls(calls)).toContain("isBeforeTime");
    const early = callsOf(facts(LONDON("15:00:00"), "15:53"));
    expect(early.map((c) => c.call.split("(")[0])).toEqual([
      "parseDateFromZoned",
      "parseTimeFromZoned",
      "parseTimeZoneFromZoned",
      "isValidTime",
      "isBeforeTime",
      "convertDateToBahaiCalendar",
      "addDate",
      "convertDateToBahaiCalendar",
    ]);
    expect(early[6]?.result).toBe("2026-12-21");
  });

  it("gives both days of the lane their codes before sunset", () => {
    const f = facts(LONDON("15:00:00"), "15:53");
    expect(f.kind === "read" && [f.local?.code, f.next?.code]).toEqual([
      "183 M15 9",
      "183 M15 10",
    ]);
  });
});

describe("the view of a reading", () => {
  it("links to the Nineteen-Day Year and the Calendrical Converter for a shown day", () => {
    const html = String(linksOf(facts(LONDON("23:30:00"), "15:53")));
    expect(html).toContain("nineteen-day-year");
    expect(html).toContain("calendrical-converter");
    expect(html).toContain("2026-12-21");
  });

  it("gives no link while there is no shown day", () => {
    expect(String(linksOf(facts("", "15:53")))).not.toContain("href");
  });

  it("says the same day or one day behind", () => {
    const ghosts = ghostsOf(lib);
    expect(
      String(verdictLine(facts(LONDON("15:52:00"), "15:53"), ghosts)),
    ).toContain("the same day");
    expect(
      String(verdictLine(facts(LONDON("23:30:00"), "15:53"), ghosts)),
    ).toContain("one day behind");
  });

  it("gives the plates a value for a read day and none for a refusal", () => {
    const ghosts = ghostsOf(lib);
    const read = sunsetPlates(facts(LONDON("23:30:00"), "15:53"), ghosts);
    const refused = sunsetPlates(facts("", "15:53"), ghosts);
    expect(JSON.stringify(read)).toContain("183 M15 10");
    expect(JSON.stringify(refused)).not.toContain("183");
  });
});

describe("the state", () => {
  it("opens on the first preset and matches presets back", () => {
    const state = readArgs({});
    expect(matchPreset(state)).toBe(SUNSET_PRESETS[0]!.id);
    expect(isSeeded({})).toBe(false);
  });

  it("drops the preset from the link once a field is edited", () => {
    const first = presetState(SUNSET_PRESETS[0]!);
    expect(permalinkOf(first)).toEqual({ preset: SUNSET_PRESETS[0]!.id });
    const edited: SunsetState = { ...first, sunset: "15:54" };
    expect(matchPreset(edited)).toBe(CUSTOM_PRESET_ID);
    expect(permalinkOf(edited)).toEqual({
      moment: first.moment,
      sunset: "15:54",
    });
  });

  it("keeps the sunset empty for a moment given with no sunset", () => {
    expect(readArgs({ moment: LONDON("23:00:00") }).sunset).toBe("");
  });
});
