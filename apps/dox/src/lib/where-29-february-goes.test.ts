import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import {
  isSeeded,
  leapFacts,
  leapReport,
  matchPreset,
  permalinkOf,
  readArgs,
} from "./where-29-february-goes";
import {
  lanesOf,
  loadLeapLib,
  type LeapLib,
} from "./where-29-february-goes-lib";

let lib: LeapLib;

beforeAll(async () => {
  lib = await loadLeapLib();
});

const facts = (year: string) => leapFacts(lib, { year });

const report = (year: string) =>
  new Map(
    leapReport(lib.lanes, facts(year))!.calendars.map((c) => [c.calendar, c]),
  );

describe("readArgs", () => {
  it("takes the year given, then the preset's, then the opening year", () => {
    expect(readArgs({ year: 2028, preset: "year-2000" }, "2024").year).toBe(
      "2028",
    );
    expect(readArgs({ preset: "year-2000" }, "2024").year).toBe("2000");
    expect(readArgs({}, "2024").year).toBe("2024");
  });

  it("is seeded by either argument", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: "14x" })).toBe(true);
  });

  it("names the preset a year belongs to, and the year in a link", () => {
    expect(matchPreset("2024")).toBe("year-2024");
    expect(matchPreset("2032")).toBe("custom");
    expect(permalinkOf({ year: "2032" })).toEqual({ year: "2032" });
  });
});

describe("leapFacts for 2024", () => {
  it.each([
    ["Julian", "2024 M02 16", 13, "2024-03-14"],
    ["Armenian", "1473 M08 13", 51, null],
    ["Baháʼí", "180 M18L 4", 51, null],
    ["Nanakshahi", "555 M12 18", 13, "2024-03-14"],
  ])("reads %s as measured", (calendar, date, different, agrees) => {
    expect(report("2024").get(calendar)).toEqual({
      calendar,
      date29February: date,
      differentDays: different,
      agreesAgainFrom: agrees,
    });
  });

  it("finds no day of the Revised Julian calendar that differs", () => {
    expect(report("2024").get("Revised Julian")).toMatchObject({
      date29February: "2024 M02 29",
      differentDays: 0,
    });
  });

  it("keeps a lane for each of the three Bangla rules", () => {
    const bangla = lib.lanes.filter((l) => l.label.startsWith("Bangla, "));
    expect(bangla).toHaveLength(3);
  });

  it("reads 28 February of the year before under a 29 February", () => {
    const nanakshahi =
      facts("2024").calendars[
        lib.lanes.findIndex((l) => l.label === "Nanakshahi")
      ]!;
    expect(nanakshahi.rows.map((r) => [r.now?.text, r.before?.text])).toEqual([
      ["555 M12 17", "554 M12 17"],
      ["555 M12 18", undefined],
      ["555 M12 19", "554 M12 18"],
    ]);
    expect(nanakshahi.calls).toContain(
      'convertDateToNanakshahiCalendar("2024-02-29")',
    );
  });
});

describe("leapFacts for other years", () => {
  it("reads the last leap year's window for a common year", () => {
    const common = facts("2100");
    expect(common).toMatchObject({ asked: 2100, leap: false });
    expect(common.reading!.year).toBe(2096);
    expect(common.calendars).toEqual(facts("2096").calendars);
    expect(leapReport(lib.lanes, common)).toEqual({
      year: 2100,
      has29February: false,
      calendars: [],
    });
  });

  it.each(["2000", "2800"])("reads %s as a leap year", (year) => {
    expect(facts(year)).toMatchObject({ leap: true, asked: Number(year) });
  });

  it("shows the Revised Julian calendar differing in 2800", () => {
    expect(report("2800").get("Revised Julian")!.differentDays).toBeGreaterThan(
      0,
    );
  });

  it.each([
    ["Baháʼí", "1844"],
    ["Baháʼí", "2400"],
    ["Bikram Sambat", "1896"],
    ["Bikram Sambat", "2400"],
  ])("has no date in %s in %s", (calendar, year) => {
    expect(report(year).get(calendar)).toMatchObject({
      date29February: null,
      differentDays: null,
    });
  });

  it("refuses text that is no year and keeps the reading drawn", () => {
    const drawn = facts("2024").reading;
    const refused = leapFacts(lib, { year: "14x" }, drawn);
    expect(refused).toMatchObject({ asked: null, calendars: [] });
    expect(refused.reading).toBe(drawn);
    expect(leapReport(lib.lanes, refused)).toBeNull();
  });
});

describe("lanesOf", () => {
  it("makes a lane of a further solar calendar in the registry", () => {
    const row = CALENDRICAL_CALENDARS.find((r) => r.id === "julian")!;
    const more = lanesOf([
      ...CALENDRICAL_CALENDARS,
      { ...row, id: "another", label: "Another", kind: "solarMonth" },
    ]);
    expect(more).toHaveLength(lib.lanes.length + 1);
    expect(more.map((l) => l.label)).toContain("Another");
  });
});
