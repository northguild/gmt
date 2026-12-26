import { readArgs, yearsFacts } from "./nanakshahi-dates-across-years";
import {
  weekColumns,
  weekRows,
  yearsLine,
} from "./nanakshahi-dates-across-years-view";
import { loadNanakshahiLib, type NanakshahiLib } from "./nanakshahi-lib";

let lib: NanakshahiLib;
beforeAll(async () => {
  lib = await loadNanakshahiLib();
});

function week(year: string, monthCode: string, day: string) {
  const facts = yearsFacts(lib, readArgs({ year, monthCode, day }))!;
  return {
    facts,
    rows: weekRows(lib, facts),
    line: yearsLine(lib, facts),
  };
}

const columns = (rows: ReturnType<typeof week>["rows"]) =>
  rows.map((row) => row.marks[0]?.day);

describe("the eight years on the seven days of a week", () => {
  it("heads the columns Monday to Sunday", () => {
    expect(weekColumns(lib)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
  });

  it("moves the mark one column a year, and two across a 29 February", () => {
    const { facts, rows, line } = week("558", "M01", "1");
    const isos = facts.isos[0]!;
    expect(columns(rows)).toEqual(
      isos.map((iso) => lib.calendar.parseDayOfWeekFromDate(iso)),
    );
    const steps = columns(rows)
      .slice(1)
      .map((day, i) => (day! - columns(rows)[i]! + 7) % 7);
    const across = isos.slice(1).map((iso, i) => {
      const days = lib.calendar.diffDate(isos[i]!, iso, "days");
      return Number(days) % 7;
    });
    expect(steps).toEqual(across);
    expect(new Set(steps)).toEqual(new Set([1, 2]));
    expect(line).toBe(
      "The same ISO month and day in all eight years. Only the weekday moves.",
    );
    expect(rows.map((row) => row.end)).toEqual(isos);
  });

  it.each([
    ["18", "6 of the eight years give another ISO month and day."],
    ["29", "6 of the eight years give another ISO month and day."],
    ["31", "2 of the eight years have this day."],
  ])("gives mixed rows for %s Phagun", (day, line) => {
    expect(week("555", "M12", day).line).toBe(line);
  });

  it("hatches the years whose date moved", () => {
    const { rows } = week("555", "M12", "29");
    expect(rows.map((row) => row.marks[0]!.key)).toEqual([
      "chosen",
      "marked",
      "marked",
      "marked",
      "chosen",
      "marked",
      "marked",
      "marked",
    ]);
  });

  it("leaves a year without the day unmarked", () => {
    const { rows } = week("555", "M12", "31");
    expect(rows[1]).toMatchObject({ end: "no date", marks: [] });
  });

  it("has no day 31 in M08", () => {
    expect(week("558", "M08", "31").line).toBe("No year here has this day.");
  });

  it.each(["0", "-500"])("reads year %s", (year) => {
    const { facts, rows } = week(year, "M01", "1");
    expect(facts.years[0]).toBe(Number(year));
    expect(rows.every((row) => row.marks.length === 1)).toBe(true);
  });
});
