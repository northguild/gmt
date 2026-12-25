/**
 * The facts against the real library: each preset, each reason, and the ends of the calendar's
 * years.
 */
import { ANNOUNCED_PRESETS } from "~/data/announced-month-start-presets";
import {
  announcedFacts,
  MONTHS_DRAWN,
  type AnnouncedInput,
} from "./announced-month-start";
import {
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
} from "./announced-month-start-state";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";

let lib: CrescentLib;
beforeAll(async () => {
  lib = await loadCrescentLib();
});

const preset = (id: string): AnnouncedInput =>
  presetState(ANNOUNCED_PRESETS.find((p) => p.id === id)!);
const read = (change: Partial<AnnouncedInput> = {}) =>
  announcedFacts(lib, { ...preset("one-day-early"), ...change });
const reasonOf = (change: Partial<AnnouncedInput>): string => {
  const { verdict } = read(change);
  return verdict.status === "refused" ? verdict.reason : verdict.status;
};

describe("the presets", () => {
  it("takes a date a day early and moves the lengths round it", () => {
    const facts = read();
    expect(facts.verdict).toEqual({ status: "accepted" });
    expect(facts.computed).toEqual({ start: "2022-05-03", daysBefore: 30 });
    expect(facts.announced).toEqual({ start: "2022-05-02", daysBefore: 29 });
    expect(facts.months.slice(0, 3).map((m) => m.changes)).toEqual([
      ["has 29 days instead of 30"],
      ["starts 1 day earlier", "has 30 days instead of 29"],
      [],
    ]);
    expect(facts.agreesFrom).toEqual({ year: 1443, code: "M11" });
    expect(facts.days.map((d) => d.word)).toEqual([
      "refused",
      "refused",
      "accepted",
      "computed",
      "refused",
      "refused",
      "refused",
    ]);
  });

  it("moves nothing for the computed date", () => {
    const facts = announcedFacts(lib, preset("as-computed"));
    expect(facts.verdict).toEqual({ status: "computed" });
    expect(facts.announced).toEqual(facts.computed);
    expect(facts.months.every((m) => m.changes.length === 0)).toBe(true);
  });

  it("refuses two days early on its own, for the month before", () => {
    const facts = announcedFacts(lib, preset("refused-two-days"));
    expect(facts.verdict).toEqual({
      status: "refused",
      reason: "The month before would have 28 days.",
    });
    expect(facts.announced).toBeNull();
    expect(facts.months.every((m) => m.announced === null)).toBe(true);
  });

  it("takes a second month only with the month before it", () => {
    const facts = announcedFacts(lib, preset("two-months"));
    expect(facts.beforeVerdict).toEqual({ status: "accepted" });
    expect(facts.verdict).toEqual({ status: "accepted" });
    expect(facts.agreesFrom).toEqual({ year: 1444, code: "M01" });
    const alone = announcedFacts(lib, {
      ...preset("two-months"),
      before: null,
    });
    expect(alone.verdict.status).toBe("refused");
  });

  it("matches each preset to its own state and links it by id", () => {
    for (const { id } of ANNOUNCED_PRESETS) {
      expect(matchPreset(preset(id))).toBe(id);
      expect(permalinkOf(preset(id))).toEqual({ preset: id });
    }
  });

  it("links every control of a state that is no preset", () => {
    const state: AnnouncedInput = {
      ...preset("one-day-early"),
      announced: "",
      before: "",
    };
    expect(readArgs(permalinkOf(state))).toEqual(state);
  });
});

describe("a date the library does not take", () => {
  it("states the month before's length, early and late", () => {
    expect(reasonOf({ announced: "2022-04-30" })).toBe(
      "3 days from the computed start. The month before would have 27 days.",
    );
    expect(reasonOf({ announced: "2022-05-04" })).toBe(
      "1 day from the computed start. The month before would have 31 days.",
    );
  });

  it("states the distance alone where there is no month before", () => {
    const first = { year: "1438", month: "M01" };
    expect(reasonOf({ ...first, announced: "2016-09-30" })).toBe(
      "3 days from the computed start.",
    );
    expect(reasonOf({ ...first, announced: "2016-10-04" })).toBe(
      "1 day from the computed start.",
    );
  });

  it("prints no count for a month outside the years the calendar reads", () => {
    const facts = read({
      year: "1438",
      month: "M01",
      announced: "2016-10-02",
      before: "2016-09-02",
    });
    expect(facts.beforeVerdict).toEqual({
      status: "refused",
      reason: "The month before is outside the years the calendar reads.",
    });
  });

  it("says when a date is no later than the month before's start", () => {
    expect(reasonOf({ announced: "2022-03-01" })).toBe(
      "63 days from the computed start. It is no later than the start of the month before.",
    );
  });

  it("does not read a month after a refused month before", () => {
    const facts = read({ before: "2022-01-01" });
    expect(facts.beforeVerdict?.status).toBe("refused");
    expect(facts.verdict).toEqual({
      status: "refused",
      reason: "The month before is not accepted, so this one is not read.",
    });
  });

  it("tells a date that is not one from a date that is refused", () => {
    expect(read({ announced: "2022-02-30" }).verdict).toEqual({
      status: "not-a-date",
    });
  });
});

describe("the calls and the ends of the range", () => {
  it("reads only the computed months while no date is typed", () => {
    const facts = read({ announced: "" });
    expect(facts.verdict).toEqual({ status: "blank" });
    expect(facts.calls).toHaveLength(1);
    expect(facts.calls[0]!.call).not.toContain("monthStarts");
  });

  it("starts at the chosen month where there is no month before", () => {
    const facts = read({ year: "1438", month: "M01", announced: "" });
    expect(facts.months[0]).toMatchObject({ year: 1438, code: "M01" });
    expect(facts.computed?.daysBefore).toBeNull();
    expect(facts.months).toHaveLength(MONTHS_DRAWN);
  });

  it("draws what is left at the last month", () => {
    const facts = read({ year: "1631", month: "M12", announced: "" });
    expect(facts.months.map((m) => m.code)).toEqual(["M11", "M12"]);
  });

  it("reads no year outside the calendar", () => {
    for (const year of ["", "1437", "1632"]) {
      expect(read({ year })).toMatchObject({ year: null, months: [] });
    }
  });
});
