import {
  WINTER_ANCHORS,
  WINTER_PRESETS,
} from "~/data/winter-2033-split-presets";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import { RESOLUTIONS } from "./japanese-reader";
import {
  codesOf,
  isSeeded,
  markedDates,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  winterCalls,
  winterFacts,
  winterWindow,
  type LunarState,
} from "./winter-2033-split";

let lib: JapaneseLib;
beforeAll(async () => {
  lib = await loadJapaneseLib();
});

const read = (iso: string) => {
  const facts = winterFacts(lib, { mode: "date", date: iso });
  if (facts.mode !== "date" || facts.reading.kind !== "read") {
    throw new Error(`${iso} was not read`);
  }
  return facts.reading;
};

const lunar = (year: string, monthCode: string, day: string): LunarState => ({
  mode: "lunar",
  year,
  monthCode,
  day,
});

/** The month starts of the split under leap month 11, 7 and 1, then the rokuyō of those days. */
const STARTS = [
  ["2033-08-25", "2033 M08", "2033 M07L", "2033 M08"],
  ["2033-09-23", "2033 M09", "2033 M08", "2033 M09"],
  ["2033-10-23", "2033 M10", "2033 M09", "2033 M10"],
  ["2033-11-22", "2033 M11", "2033 M10", "2033 M11"],
  ["2033-12-22", "2033 M11L", "2033 M11", "2033 M12"],
  ["2034-01-20", "2033 M12", "2033 M12", "2034 M01"],
  ["2034-02-19", "2034 M01", "2034 M01", "2034 M01L"],
];
const ROKUYO = [
  ["tomobiki", "sensho", "tomobiki"],
  ["senbu", "tomobiki", "senbu"],
  ["butsumetsu", "senbu", "butsumetsu"],
  ["taian", "butsumetsu", "taian"],
  ["taian", "taian", "shakko"],
  ["shakko", "shakko", "sensho"],
  ["sensho", "sensho", "sensho"],
];

describe("the figure", () => {
  it("opens and closes on a month that all three resolutions start the same way", () => {
    for (const anchor of [WINTER_ANCHORS.before, WINTER_ANCHORS.after]) {
      const months = read(anchor).rows.map(
        (r) => `${r.date!.year} ${r.date!.monthCode} ${r.date!.day}`,
      );
      expect(new Set(months).size).toBe(1);
      expect(months[0]).toMatch(/ 1$/);
    }
  });

  it("runs from the first anchor to the end of the second anchor's month", () => {
    const { days } = winterWindow(lib);
    expect(days[0]).toBe("2033-07-26");
    expect(days.at(-1)).toBe("2034-04-18");
    expect(days.length).toBeLessThan(280);
  });

  it("starts the seven months of the split on the same days under all three", () => {
    const { days, splitStarts } = winterWindow(lib);
    splitStarts.forEach((runs, lane) => {
      expect(
        runs.map((run) => [days[run.from], `${run.year} ${run.monthCode}`]),
      ).toEqual(STARTS.map((row) => [row[0], row[lane + 1]]));
    });
  });

  it("gives the rokuyō of each of those days", () => {
    expect(
      STARTS.map((row) => read(row[0]!).rows.map((r) => r.rokuyo)),
    ).toEqual(ROKUYO);
  });

  it("disagrees on months for 207 days, and on rokuyō for the first 178 of them", () => {
    const { days, lanes } = winterWindow(lib);
    const split = new Set<number>();
    for (const run of lanes.flat()) {
      if (!run.differs) continue;
      for (let i = run.from; i <= run.to; i += 1) split.add(i);
    }
    const isos = [...split]
      .sort((a, b) => a - b)
      .map((i) => days[i]!)
      .filter((iso) => {
        const rows = read(iso).rows;
        return (
          new Set(rows.map((r) => `${r.date!.year} ${r.date!.monthCode}`))
            .size > 1
        );
      });
    expect([isos.length, isos[0], isos.at(-1)]).toEqual([
      207,
      "2033-08-25",
      "2034-03-19",
    ]);
    expect(
      isos.map((iso) => new Set(read(iso).rows.map((r) => r.rokuyo)).size > 1),
    ).toEqual(isos.map((_, i) => i < 178));
  });
});

describe("a lunar date", () => {
  const iso = (year: string, code: string, day: string) =>
    markedDates(winterFacts(lib, lunar(year, code, day)));

  it.each([
    ["2033", "M08", "15", ["2033-09-08", "2033-10-07", "2033-09-08"]],
    ["2033", "M11", "1", ["2033-11-22", "2033-12-22", "2033-11-22"]],
    ["2033", "M12", "1", ["2034-01-20", "2034-01-20", "2033-12-22"]],
    ["2034", "M01", "1", ["2034-02-19", "2034-02-19", "2034-01-20"]],
    ["2033", "M11L", "1", ["2033-12-22", "", ""]],
    ["2033", "M07L", "1", ["", "2033-08-25", ""]],
    ["2034", "M01L", "1", ["", "", "2034-02-19"]],
  ])("reads %s %s %s under all three", (year, code, day, expected) => {
    expect(iso(year, code, day)).toEqual(expected);
  });

  it("is refused where a field is not a number or a month code", () => {
    for (const state of [
      lunar("", "M08", "15"),
      lunar("2033", "M13", "1"),
      lunar("2033", "M08", "1.5"),
    ]) {
      const facts = winterFacts(lib, state);
      expect(facts.reading.kind).toBe("refused");
      expect(winterCalls(facts)).toEqual([]);
      expect(markedDates(facts)).toEqual(["", "", ""]);
    }
  });

  it("offers the codes any resolution has in the year", () => {
    expect(codesOf(lib, "2033")).toEqual(
      expect.arrayContaining(["M07L", "M11L"]),
    );
    expect(codesOf(lib, "2034")).toContain("M01L");
    expect(codesOf(lib, "soon")).toEqual([]);
  });
});

describe("the calls", () => {
  it("prints a call for every answer shown", () => {
    expect(
      winterCalls(winterFacts(lib, { mode: "date", date: "2033-12-22" })),
    ).toHaveLength(RESOLUTIONS.length * 2);
    expect(winterCalls(winterFacts(lib, presetState("autumn-moon")))[0]).toBe(
      'buildDateFromJapaneseLunisolarCalendarYear(2033, "M08", 15, "leap-month-11"); // "2033-09-08"',
    );
  });
});

describe("the arguments", () => {
  it("opens each preset from its id, and writes the id back", () => {
    for (const p of WINTER_PRESETS) {
      expect(readArgs({ preset: p.id })).toEqual(p.state);
      expect(permalinkOf(p.state)).toEqual({ preset: p.id });
    }
  });

  it("round trips a date and a lunar date through the permalink", () => {
    for (const state of [
      { mode: "date" as const, date: "2033-10-01" },
      { mode: "date" as const, date: "" },
      lunar("2033", "M09", "2"),
      lunar("", "M09", ""),
    ]) {
      expect(matchPreset(state)).toBe("custom");
      expect(readArgs(permalinkOf(state))).toEqual(state);
    }
  });

  it("counts an empty date as given, and no arguments as not", () => {
    expect(isSeeded({ date: "" })).toBe(true);
    expect(isSeeded({ preset: "nope" })).toBe(false);
  });
});
