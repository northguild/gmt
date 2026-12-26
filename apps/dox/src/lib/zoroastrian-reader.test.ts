import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";
import {
  buildDay,
  datesInIsoYear,
  line,
  lines,
  readDay,
  VARIANTS,
  zoroastrianDateText,
} from "./zoroastrian-reader";

let lib: ZoroastrianLib;
beforeAll(async () => {
  lib = await loadZoroastrianLib();
});

const dates = (iso: string) => {
  const reading = readDay(lib, iso);
  return reading.kind === "read"
    ? reading.rows.map((row) => zoroastrianDateText(row.date))
    : reading.kind;
};

describe("readDay", () => {
  it.each([
    ["2026-08-15", ["1396 M01 1", "1396 M02 1", "1396 M05 28"]],
    ["2026-08-14", ["1395 M13 5", "1396 M01 30", "1396 M05 27"]],
    ["2026-07-16", ["1395 M12 6", "1396 M01 1", "1396 M04 28"]],
    ["2026-03-21", ["1395 M08 9", "1395 M09 9", "1396 M01 1"]],
    ["2024-03-20", ["1393 M08 8", "1393 M09 8", "1393 M13 6"]],
    ["1980-07-16", ["1349 M11 25", "1349 M12 25", "1350 M04 28"]],
  ])("reads %s in the three calendars", (iso, expected) => {
    expect(dates(iso)).toEqual(expected);
  });

  it.each(["2024-02-30", ""])("refuses %j", (iso) => {
    expect(dates(iso)).toBe("refused");
  });

  it("prints the calls it made", () => {
    expect(readDay(lib, "2026-08-15").calls.map((c) => c.call)).toEqual(
      VARIANTS.map(
        (variant) =>
          `convertDateToZoroastrianCalendar("2026-08-15", "${variant}")`,
      ),
    );
  });
});

describe("buildDay", () => {
  it("gives no date to the calendars that lack the Fasli leap day", () => {
    const rows = buildDay(lib, { year: 1393, monthCode: "M13", day: 6 });
    expect(rows.map((row) => row.iso)).toEqual(["", "", "2024-03-20"]);
    expect(rows[2]!.call.call).toBe(
      'buildDateFromZoroastrianCalendarYear(1393, "M13", 6, "fasli")',
    );
  });
});

describe("line", () => {
  it("names the calendar that stands alone", () => {
    expect(line(["agree", "alone", "agree"], "date")).toBe(
      "The Kadmi calendar gives another date.",
    );
    expect(lines("date")).toContain("The three calendars give three dates.");
  });
});

describe("datesInIsoYear", () => {
  it.each([
    [2026, "M01", 1, [["2026-08-15"], ["2026-07-16"], ["2026-03-21"]]],
    [
      2136,
      "M07",
      16,
      [["2136-01-31"], ["2136-01-01", "2136-12-31"], ["2136-10-02"]],
    ],
    [
      1876,
      "M04",
      13,
      [["1876-01-01", "1876-12-31"], ["1876-12-01"], ["1876-07-01"]],
    ],
    [2024, "M13", 6, [[], [], ["2024-03-20"]]],
    [2026, "M13", 6, [[], [], []]],
    [2100, "M13", 6, [[], [], []]],
    [300000, "M01", 1, [[], [], []]],
  ])("finds %i %s %i", (year, monthCode, day, expected) => {
    const answers = datesInIsoYear(lib, { year, monthCode, day });
    expect(answers.map((answer) => answer.dates)).toEqual(expected);
  });
});
