import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import { javaneseDateText, wetonText } from "./javanese-reader";
import {
  civilMonthOf,
  dayOf,
  matchPreset,
  placeOf,
  readArgs,
  windowOf,
  type KurupDates,
} from "./one-day-two-kurup";

let lib: JavaneseLib;
beforeAll(async () => {
  lib = await loadJavaneseLib();
});

const texts = (dates: KurupDates) =>
  dates.map((date) => (date ? javaneseDateText(date) : null));

const read = (iso: string) => {
  const facts = dayOf(lib, iso);
  if (facts.kind !== "ok") throw new Error(`refused ${iso}`);
  return facts;
};

describe("dayOf", () => {
  it.each([
    ["1819-10-20", "Wednesday Wage", null, "1 Sura 1747"],
    ["1936-03-23", "Monday Pahing", null, "29 Besar 1866"],
    ["1936-03-24", "Tuesday Pon", "1 Sura 1867", "30 Besar 1866"],
    ["1945-08-17", "Friday Legi", "9 Pasa 1876", "8 Pasa 1876"],
    ["2026-06-17", "Wednesday Kliwon", "1 Sura 1960", "30 Besar 1959"],
    ["2026-06-18", "Thursday Legi", "2 Sura 1960", "1 Sura 1960"],
    ["2052-08-25", "Sunday Legi", "29 Besar 1986", "28 Besar 1986"],
    ["2052-08-26", "Monday Pahing", null, "29 Besar 1986"],
    ["2052-08-28", "Wednesday Wage", null, "1 Sura 1987"],
  ])("reads %s in both counts", (iso, weton, asapon, aboge) => {
    const facts = read(iso);
    expect(wetonText(facts.weton)).toBe(weton);
    expect(texts(facts.dates)).toEqual([asapon, aboge]);
  });

  it("says why a count has no date, Asapon first", () => {
    expect(read("2026-06-17").reasons).toEqual([]);
    expect(read("2052-08-26").reasons).toEqual([
      "Asapon runs from 24 March 1936 to 25 August 2052.",
    ]);
    expect(read("1819-10-19").reasons).toEqual([
      "Asapon runs from 24 March 1936 to 25 August 2052.",
      "Aboge begins on 20 October 1819.",
    ]);
    expect(texts(read("1819-10-19").dates)).toEqual([null, null]);
  });

  it("reads to the last day of the ISO range and refuses the next", () => {
    expect(read("+275760-09-13").dates[1]).not.toBeNull();
    expect(dayOf(lib, "+275760-09-14").kind).toBe("refused");
  });

  it.each(["", "2026-02-30", "tomorrow", " 2026-06-17"])(
    "refuses %j as it was given",
    (text) => {
      expect(dayOf(lib, text).kind).toBe("refused");
    },
  );

  it("prints the two conversions and the weton", () => {
    const { calls } = dayOf(lib, "2026-06-17");
    expect(calls.split("\n").map((line) => line.split("(")[0])).toEqual([
      "convertDateToJavaneseCalendar",
      "convertDateToJavaneseCalendar",
      "convertDateToJavaneseWeton",
    ]);
    expect(calls).toContain('"2026-06-17", "asapon"');
  });
});

describe("windowOf", () => {
  it.each([
    "1936-03-24",
    "1936-03-27",
    "1945-08-17",
    "2026-06-17",
    "2052-08-22",
    "2052-08-25",
    "2052-08-28",
  ])("has every Asapon date round %s among the shared names", (iso) => {
    const { days, names } = windowOf(lib, iso);
    expect(days).toHaveLength(7);
    expect(names).toHaveLength(8);
    for (const { dates } of days) {
      for (const date of dates) {
        if (date) expect(placeOf(names, date)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("the state", () => {
  it("opens on the given day, a preset's or today", () => {
    expect(readArgs({ date: "" }, "2026-12-25")).toEqual({ date: "" });
    expect(readArgs({ preset: "asapon-ends" }, "2026-12-25")).toEqual({
      date: "2052-08-25",
    });
    expect(readArgs({}, "2026-12-25")).toEqual({ date: "2026-12-25" });
    expect(matchPreset("2026-06-17", "2026-12-25")).toBe("new-year-2026");
  });

  it("gives the slider the civil month of the date", () => {
    expect(civilMonthOf(lib, "2028-02-10")).toEqual({
      first: "2028-02-01",
      days: 29,
      place: 9,
    });
    expect(civilMonthOf(lib, "2026-02-30")).toBeNull();
  });
});
