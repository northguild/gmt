import { loadJavaneseLib, type JavaneseLib } from "./javanese-lib";
import { javaneseDateText, wetonText } from "./javanese-reader";
import {
  dayOf,
  matchPreset,
  monthOf,
  readArgs,
  spansOf,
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

  it("says why each count has no date, in the order of the counts", () => {
    expect(read("2026-06-17").reasons).toEqual(["", ""]);
    expect(read("2052-08-26").reasons).toEqual([
      "Runs 24 March 1936 to 25 August 2052.",
      "",
    ]);
    expect(read("1819-10-19").reasons).toEqual([
      "Runs 24 March 1936 to 25 August 2052.",
      "Begins 20 October 1819.",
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

describe("monthOf", () => {
  const spans = (iso: string, count: number) =>
    spansOf(monthOf(lib, iso)!, count).map(({ from, date }) => [
      from,
      date ? date.monthCode : null,
    ]);

  it("reads every day of the civil month in both counts", () => {
    const month = monthOf(lib, "2028-02-10")!;
    expect(month.title).toBe("February 2028");
    expect(month.days.size).toBe(29);
    const day = month.days.get("2028-02-10")!;
    expect(wetonText(day.weton)).toBe(wetonText(read("2028-02-10").weton));
    expect(texts(day.dates)).toEqual(texts(read("2028-02-10").dates));
  });

  it("gives the day each count's month begins, Aboge's one after Asapon's", () => {
    expect(spans("2026-12-27", 0)).toEqual([
      ["2026-12-01", "M06"],
      ["2026-12-11", "M07"],
    ]);
    expect(spans("2026-12-27", 1)).toEqual([
      ["2026-12-01", "M06"],
      ["2026-12-12", "M07"],
    ]);
  });

  it("marks where a count has no date", () => {
    expect(spans("1936-03-01", 0)).toEqual([
      ["1936-03-01", null],
      ["1936-03-24", "M01"],
    ]);
    expect(spans("2052-08-01", 0)).toEqual([
      ["2052-08-01", "M12"],
      ["2052-08-26", null],
    ]);
  });

  it("is null for text that is no date", () => {
    expect(monthOf(lib, "2026-02-30")).toBeNull();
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
});
