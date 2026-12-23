/** Same Lunar Day Every Month's facts against the real library. */
import { SAME_LUNAR_DAY_PRESETS } from "~/data/same-lunar-day-presets";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  MAX_CALL_LINES,
  STEP_COUNT,
  sameLunarDay,
  type SameDayInput,
  type SameDayStep,
} from "./same-lunar-day";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

const startOf = (id: string): Pick<SameDayInput, "calendar" | "start"> => {
  const p = SAME_LUNAR_DAY_PRESETS.find((x) => x.id === id)!;
  const { year, monthCode, day, repeatedDay } = p.start!;
  return {
    calendar: p.calendar,
    start: lib.adapters[p.calendar].buildFromYear(
      year,
      monthCode,
      day,
      repeatedDay,
    ).result,
  };
};

const readyOf = (input: SameDayInput) => {
  const facts = sameLunarDay(lib, input);
  if (facts.kind !== "ready") throw new Error(facts.kind);
  return facts;
};

const line = (s: SameDayStep): string => {
  switch (s.kind) {
    case "once":
      return `${s.code} ${s.date}`;
    case "twice":
      return `${s.code} ${s.date} twice ${s.other}`;
    case "moved":
      return `${s.code} ${s.date} moved ${s.number}`;
    case "none":
      return `${s.code} ${s.why}`;
    case "outside":
      return "outside";
  }
};
const linesOf = (id: string, overflow: "constrain" | "reject") =>
  readyOf({ ...startOf(id), overflow }).steps.map(line);

describe("sameLunarDay", () => {
  it("keeps Tibetan day 25 of 2012, moving in M02 and printed twice in M07", () => {
    expect(linesOf("tibetan-25-2012", "constrain")).toEqual([
      "M01 2012-03-17",
      "M02 2012-04-15 moved 24",
      "M03 2012-05-15",
      "M04 2012-06-14",
      "M05 2012-07-13",
      "M06 2012-08-12",
      expect.stringMatching(/^M07 2012-09-10 twice 2012-09-/),
      "M08 2012-10-10",
      "M09 2012-11-09",
      "M10 2012-12-08",
      "M11 2013-01-07",
      "M12 2013-02-05",
      "M01 2013-03-07",
    ]);
  });

  it("changes only the moved months under reject", () => {
    for (const { id } of SAME_LUNAR_DAY_PRESETS.slice(0, 4)) {
      const constrain = linesOf(id, "constrain");
      expect(linesOf(id, "reject")).toEqual(
        constrain.map((text) => text.replace(/ \S+ moved \d+$/, " skipped")),
      );
    }
  });

  it.each([
    ["tibetan-20-2025", 8, "M09 2025-11-09 moved 19"],
    ["tibetan-30-2025", 8, /^M09 2025-11-19 twice 2025-11-20$/],
    ["mongolian-28-2012", 4, /^M05 2012-07-16 twice /],
    ["mongolian-28-2012", 10, "M11 2013-01-09 moved 27"],
  ] as const)("reads step %s %i", (id, step, expected) => {
    const text = linesOf(id, "constrain")[step];
    if (typeof expected === "string") expect(text).toBe(expected);
    else expect(text).toMatch(expected);
  });

  it("returns to the start's number after a moved step", () => {
    const steps = readyOf({
      ...startOf("tibetan-20-2025"),
      overflow: "constrain",
    }).steps;
    expect(steps.map((s) => s.kind).slice(8, 10)).toEqual(["moved", "once"]);
    expect(
      lib.adapters.tibetan.read((steps[9] as { date: string }).date),
    ).toMatchObject({
      fields: expect.arrayContaining([
        expect.objectContaining({ key: "day", value: "20" }),
      ]),
    });
  });

  it("keeps the number for the second of two, and reject finds it printed once", () => {
    const input = startOf("tibetan-5-second-2012");
    const constrain = readyOf({ ...input, overflow: "constrain" }).steps;
    expect(constrain.map((s) => s.kind)).toEqual([
      "twice",
      ...Array.from({ length: 7 }, () => "once"),
      "moved",
      ...Array.from({ length: 4 }, () => "once"),
    ]);
    expect(readyOf({ ...input, overflow: "reject" }).steps.map(line)).toEqual([
      expect.stringMatching(/^M01 2012-02-27 twice 2012-02-26$/),
      ...["M02", "M03", "M04", "M05", "M06", "M07", "M08"].map(
        (code) => `${code} single`,
      ),
      "M09 skipped",
      ...["M10", "M11", "M12", "M01"].map((code) => `${code} single`),
    ]);
  });

  it.each([
    ["2024-02-13", "constrain", "M02 2024-03-13 moved 3"],
    ["2024-02-13", "reject", "M02 skipped"],
    ["2024-03-24", "constrain", "M03 2024-04-22"],
    ["2024-03-24", "reject", "M03 single"],
  ] as const)("adds a month to %s under %s", (start, overflow, expected) => {
    const { steps } = readyOf({ calendar: "tibetan", start, overflow });
    expect(line(steps[1]!)).toBe(expected);
  });

  it("reaches M12 at step 12 in a year with M06L, which comes before M06", () => {
    const start = lib.adapters.tibetan.buildFromYear(2024, "M01", 10).result;
    const codes = readyOf({
      calendar: "tibetan",
      start,
      overflow: "constrain",
    }).steps.map((s) => ("code" in s ? s.code : ""));
    expect(codes[12]).toBe("M12");
    expect(codes.indexOf("M06L")).toBeLessThan(codes.indexOf("M06"));
  });

  it("never refuses under constrain, never goes backwards, and keeps the number where it says so", () => {
    let seed = 7;
    const next = (n: number): number => {
      seed = (seed * 48271) % 2147483647;
      return seed % n;
    };
    for (let i = 0; i < 40; i += 1) {
      const calendar = i % 2 === 0 ? "tibetan" : "mongolian";
      const start = lib.plain.addDate("1990-01-01", { days: next(18262) });
      const facts = readyOf({ calendar, start, overflow: "constrain" });
      const day = String(facts.start.day);
      let last = "";
      for (const step of facts.steps) {
        expect(step.kind, `${calendar} ${start}`).not.toBe("none");
        if (step.kind === "outside" || step.kind === "none") continue;
        expect(step.date > last).toBe(true);
        last = step.date;
        if (step.kind === "moved") continue;
        const read = lib.adapters[calendar].read(step.date);
        expect(read).toMatchObject({
          fields: expect.arrayContaining([
            expect.objectContaining({ key: "day", value: day }),
          ]),
        });
      }
    }
  });

  it("marks only the steps past the range as outside it", () => {
    const { steps } = readyOf({
      calendar: "tibetan",
      start: "+275760-07-01",
      overflow: "constrain",
    });
    const kinds = steps.map((s) => s.kind);
    const first = kinds.indexOf("outside");
    expect(first).toBeGreaterThan(0);
    expect(kinds.slice(first).every((k) => k === "outside")).toBe(true);
  });

  it("tells refused text from a date before the calendar", () => {
    const of = (start: string) =>
      sameLunarDay(lib, { calendar: "mongolian", start, overflow: "reject" });
    expect(of("not a date").kind).toBe("refused");
    expect(of("").kind).toBe("refused");
    expect(of("1500-01-01").kind).toBe("out-of-range");
  });

  it("makes one add for each step, always from the start", () => {
    const input = startOf("tibetan-20-2025");
    const { steps, calls } = readyOf({ ...input, overflow: "constrain" });
    expect(steps).toHaveLength(STEP_COUNT);
    calls.forEach((lines, step) => {
      expect(lines.length).toBeLessThanOrEqual(MAX_CALL_LINES);
      const adds = lines.filter((c) => c.call.startsWith("addDate"));
      expect(adds).toHaveLength(1);
      expect(adds[0]!.call).toContain(`"${input.start}"`);
      expect(adds[0]!.call).toContain(`months: ${step} `);
    });
  });
});
