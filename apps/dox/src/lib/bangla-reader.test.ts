import { loadBanglaLib, type BanglaLib } from "./bangla-lib";
import {
  banglaDateText,
  buildDay,
  isoLine,
  readDay,
  RULE_LINES,
  ruleLine,
  RULES,
  standingsOf,
} from "./bangla-reader";

let lib: BanglaLib;
beforeAll(async () => {
  lib = await loadBanglaLib();
});

const read = (iso: string) => {
  const reading = readDay(lib, iso);
  return reading.kind === "read"
    ? {
        dates: reading.rows.map((row) => banglaDateText(row.date)),
        standing: reading.standing,
        answers: reading.answers,
      }
    : reading.kind;
};

describe("readDay", () => {
  it.each([
    [
      "2026-12-23",
      ["1433 M09 8", "1433 M09 9", "1433 M09 8"],
      ["agree", "alone", "agree"],
      2,
    ],
    [
      "1990-04-14",
      ["1396 M12 31", "1397 M01 1", "1397 M01 1"],
      ["alone", "agree", "agree"],
      2,
    ],
    [
      "2019-10-16",
      ["1426 M06 30", "1426 M07 1", "1426 M06 31"],
      ["three", "three", "three"],
      3,
    ],
    [
      "2026-03-15",
      ["1432 M12 1", "1432 M12 1", "1432 M12 1"],
      ["agree", "agree", "agree"],
      1,
    ],
  ])("reads %s under all three rules", (iso, dates, standing, answers) => {
    expect(read(iso)).toEqual({ dates, standing, answers });
  });

  it.each(["2024-02-30", "", "2024-02-29T00:00"])("refuses %j", (iso) => {
    expect(read(iso)).toBe("refused");
    expect(readDay(lib, iso).calls.map((c) => c.result)).toEqual([
      null,
      null,
      null,
    ]);
  });

  it("prints the calls it made", () => {
    expect(readDay(lib, "2026-12-23").calls.map((c) => c.call)).toEqual(
      RULES.map(
        (rule) => `convertDateToBanglaCalendar("2026-12-23", "${rule}")`,
      ),
    );
  });
});

describe("buildDay", () => {
  it.each([
    [1429, "M06", 31, ["", "", "2022-10-16"]],
    [1434, "M01", 1, ["2027-04-15", "2027-04-14", "2027-04-14"]],
    [1429, "M13", 1, ["", "", ""]],
  ])("builds %i %s %i", (year, monthCode, day, isoDates) => {
    const rows = buildDay(lib, { year, monthCode, day });
    expect(rows.map((row) => row.iso)).toEqual(isoDates);
    expect(rows.map((row) => row.call.result)).toEqual(isoDates);
  });

  it("prints the call it made", () => {
    const [first] = buildDay(lib, { year: 1434, monthCode: "M01", day: 1 });
    expect(first!.call.call).toBe(
      `buildDateFromBanglaCalendarYear(1434, "M01", 1, "${first!.rule}")`,
    );
  });
});

describe("standingsOf", () => {
  it.each([
    [
      ["a", "b", "a"],
      ["agree", "alone", "agree"],
    ],
    [
      ["a", "b", "c"],
      ["three", "three", "three"],
    ],
    [
      ["", "", "2022-10-16"],
      ["agree", "agree", "alone"],
    ],
  ])("compares %j", (values, standing) => {
    expect(standingsOf(values)).toEqual(standing);
  });
});

describe("ruleLine", () => {
  it.each([
    [["a", "a", "a"], "All three rules give this Bangla date."],
    [["a", "b", "a"], "The 1994 rule gives another Bangla date."],
    [["a", "b", "c"], "The three rules give three Bangla dates."],
  ])("says how %j compares", (values, line) => {
    expect(ruleLine(standingsOf(values), "Bangla date")).toBe(line);
    expect(RULE_LINES("Bangla date")).toContain(line);
  });

  it("names the other kind of date", () => {
    expect(ruleLine(standingsOf(["a", "b", "c"]), "ISO date")).toBe(
      "The three rules give three ISO dates.",
    );
  });
});

describe("isoLine", () => {
  it.each([
    [["", "", ""], "No rule has this Bangla date."],
    [["a", "a", "a"], "All three rules give this ISO date."],
    [["a", "", ""], "The 1988 rule gives another ISO date."],
  ])("reads %o as %s", (isos, line) => {
    expect(isoLine(isos)).toBe(line);
    expect(RULE_LINES("ISO date")).toContain(line);
  });
});
