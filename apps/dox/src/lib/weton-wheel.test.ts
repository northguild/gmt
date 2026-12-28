import type { JavaneseWeton } from "@northguild/gmt";
import { beforeAll } from "vitest";
import { WETON_WHEEL_PRESETS } from "~/data/weton-wheel-presets";
import { readerText } from "~/test/reader-text";
import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import {
  MAX_CALL_LINES,
  callText,
  matchPreset,
  permalinkOf,
  pickedCalls,
  placeIn,
  presetState,
  readArgs,
  roundOf,
  wetonWheel,
  type WetonWheelArgs,
} from "./weton-wheel";

const TODAY = "2026-12-27";

let lib: JavaneseLib;
beforeAll(async () => {
  lib = await loadJavaneseLib();
});

const read = (args: WetonWheelArgs, today = TODAY) =>
  wetonWheel(lib, readArgs(args), today);

const pair = (weekday: number, pasaran: number, from: string) =>
  read({ weekday, pasaran, from });

const dateOf = (side: ReturnType<typeof read>["before"]): string =>
  side.kind === "date" ? side.date : side.kind;

describe("the dates of a pair", () => {
  it.each([
    [2, 5, "2026-12-27", "2026-11-24", "2026-12-29"],
    [2, 5, "2026-12-29", "2026-12-29", "2026-12-29"],
    [2, 5, "2026-12-30", "2026-12-29", "2027-02-02"],
    [5, 1, "2026-12-27", "2026-12-25", "2027-01-29"],
  ])(
    "finds weekday %i, pasaran %i on both sides of %s",
    (weekday, pasaran, from, before, after) => {
      const facts = pair(weekday, pasaran, from);

      expect(dateOf(facts.before)).toBe(before);
      expect(dateOf(facts.after)).toBe(after);
    },
  );

  it("lists the next eight, each counted from the one before", () => {
    const facts = pair(2, 5, "2026-12-27");

    expect(facts.returns.map((r) => r.date)).toEqual([
      "2026-12-29",
      "2027-02-02",
      "2027-03-09",
      "2027-04-13",
      "2027-05-18",
      "2027-06-22",
      "2027-07-27",
      "2027-08-31",
    ]);
    expect(new Set(facts.returns.map((r) => r.since))).toEqual(new Set([35]));
    expect(facts.wait).toBe(2);
  });

  it("counts the first return from no date when the search date has the pair", () => {
    const facts = pair(2, 5, "2026-12-29");

    expect(facts.returns[0]).toEqual({ date: "2026-12-29", since: null });
    expect(facts.wait).toBe(0);
    expect(facts.returns[1]!.since).toBe(35);
  });
});

describe("the dates of a birth", () => {
  it.each([
    ["1945-08-17", false, "1945-08-17", 5, 1, []],
    ["2000-02-29", false, "2000-02-29", 2, 5, ["2000-04-04", "2000-05-09"]],
    ["2000-02-29", true, "2000-03-01", 3, 1, ["2000-04-05", "2000-05-10"]],
    ["2026-06-17", false, "2026-06-17", 3, 5, ["2026-07-22", "2026-08-26"]],
  ])(
    "reads %s (after sunset %s) and lists the returns that follow it",
    (birth, afterSunset, dateRead, dayOfWeek, pasaran, next) => {
      const facts = read({ birth, afterSunset, from: birth });

      expect(facts.dateRead).toBe(dateRead);
      expect(facts.weton).toEqual({ dayOfWeek, pasaran });
      expect(facts.returns.slice(0, next.length).map((r) => r.date)).toEqual(
        next,
      );
      // The birth is never listed as its own return, on either side.
      expect(facts.before).toEqual({ kind: "none" });
      expect(facts.returns[0]!.date > dateRead).toBe(true);
    },
  );

  it("searches from the reader's day when no date is given", () => {
    const facts = read({ preset: "leap-day" });

    expect(dateOf(facts.before)).toBe("2026-11-24");
    expect(dateOf(facts.after)).toBe("2026-12-29");
  });
});

describe("the ends of the library's range", () => {
  it("gives no date before the first date the library holds", () => {
    const first = lib.calendar.addDate("-271821-04-20", { days: 0 });
    const facts = pair(2, 5, first);

    expect(first).not.toBe("");
    expect(facts.status).toBe("read");
    expect(facts.before.kind).toBe("none");
    expect(facts.after.kind).toBe("date");
  });

  it("gives no date after the last date the library holds", () => {
    const last = "+275760-09-13";
    const facts = pair(2, 5, last);

    expect(facts.status).toBe("read");
    expect(facts.before.kind).toBe("date");
    expect(facts.returns.slice(1).every((r) => r.date === "")).toBe(true);
  });

  it("reads a birth after sunset on the last date as outside the range", () => {
    const facts = read({ birth: "+275760-09-13", afterSunset: true });

    expect(facts.status).toBe("outside");
    expect(facts.weton).toBeNull();
  });
});

describe("what the library refuses", () => {
  it.each(["2026-02-30", "17 June 2026", " 2026-06-17"])(
    "reads no weton for the birth %j",
    (birth) => {
      expect(read({ birth }).status).toBe("refused");
    },
  );

  it("asks for a blank birth date", () => {
    expect(read({ birth: "" }).status).toBe("blank");
  });

  it.each([
    ["", "blank"],
    ["2026-13-01", "refused"],
  ])("finds no dates from the search text %j", (from, status) => {
    const facts = pair(2, 5, from);

    expect(facts.fromStatus).toBe(status);
    expect(facts.before).toEqual({ kind: "unread" });
    expect(facts.returns).toEqual([]);
    expect(facts.weton).toEqual({ dayOfWeek: 2, pasaran: 5 });
  });

  it.each([
    [0, 1],
    [8, 1],
    [1, 0],
    [1, 6],
  ])("refuses the pair %i, %i", (weekday, pasaran) => {
    const facts = pair(weekday, pasaran, TODAY);

    expect(facts.status).toBe("refused");
    expect(facts.weton).toBeNull();
    expect(facts.returns).toEqual([]);
  });
});

describe("the round", () => {
  const weton: JavaneseWeton = { dayOfWeek: 2, pasaran: 5 };

  it("holds each day from one date with the pair up to the next", () => {
    const round = roundOf(lib, weton, "2026-12-07")!;

    expect(round.days).toHaveLength(35);
    expect(round.days[0]).toEqual({ date: "2026-11-24", weton });
    expect(round.days[13]).toEqual({
      date: "2026-12-07",
      weton: { dayOfWeek: 1, pasaran: 3 },
    });
    expect(round.next).toEqual({ date: "2026-12-29", weton });
    expect(placeIn(round, "2026-12-07")).toBe(13);
    expect(placeIn(round, "2026-12-29")).toBe(35);
    expect(placeIn(round, "2027-01-01")).toBe(-1);
  });

  it("has no round where no date with the pair comes before", () => {
    expect(roundOf(lib, weton, "-271821-04-20")).toBeNull();
    expect(pickedCalls(lib, null, "-271821-04-20")).toEqual([]);
  });

  it("stops at the last date the library holds", () => {
    const round = roundOf(lib, weton, "+275760-09-13")!;

    expect(round.next).toBeNull();
    expect(round.days.at(-1)!.date).toBe("+275760-09-13");
  });

  it("prints no more lines than the frame holds", () => {
    const facts = read({ birth: "2000-02-29", afterSunset: true });
    const round = roundOf(lib, weton, "2026-12-28");
    const lines = callText([
      ...facts.calls,
      ...pickedCalls(lib, round, "2026-12-28"),
    ]).split("\n");

    expect(lines.length).toBeLessThanOrEqual(MAX_CALL_LINES);
    expect(lines).toContain(
      'addDate("2000-02-29", { days: 1 }); // "2000-03-01"',
    );
  });
});

describe("state", () => {
  it("opens on the first preset", () => {
    expect(readArgs({})).toEqual({
      start: { kind: "pair", weekday: 2, pasaran: 5 },
      from: null,
    });
    expect(matchPreset(readArgs({}), TODAY)).toBe("next-tuesday-kliwon");
  });

  it.each(WETON_WHEEL_PRESETS.map((p) => p.id))(
    "keeps the preset %s through its link",
    (id) => {
      const state = presetState(id)!;

      expect(readArgs(permalinkOf(state))).toEqual(state);
      expect(matchPreset(state, TODAY)).toBe(id);
    },
  );

  it("links one kind's keys alone", () => {
    expect(permalinkOf(readArgs({ preset: "leap-day" }))).toEqual({
      birth: "2000-02-29",
    });
    expect(permalinkOf(readArgs({ birth: "2000-02-29", weekday: 1 }))).toEqual({
      birth: "2000-02-29",
    });
    expect(permalinkOf(readArgs({ pasaran: 1, from: TODAY }))).toEqual({
      weekday: 2,
      pasaran: 1,
      from: TODAY,
    });
  });
});

describe("the line about a date of birth", () => {
  const line = (slug: string): string | undefined =>
    /\*\*Your date of birth\.\*\*[^\n]*(\n[^\n]+)*/
      .exec(readerText(`content/docs/tools/${slug}.mdx`))?.[0]
      .replace(/\s+/g, " ");

  it("has the same words here as on Balinese Birthday", () => {
    expect(line("balinese-birthday")).toBeDefined();
    expect(line("weton-wheel")).toBe(line("balinese-birthday"));
  });
});
