import { madeUpAnniversary } from "~/test/made-up-anniversary";
import { loadMadeUpLib } from "~/test/made-up-calendar";
import type { DayLib } from "./day-lib";

const { laterFacts, matchPreset, readArgs, yearsFacts } = madeUpAnniversary;

let lib: DayLib;
beforeAll(async () => {
  lib = await loadMadeUpLib();
});

describe("anniversaryDates", () => {
  it("builds eight years, and none for a year that is no number", () => {
    const facts = yearsFacts(lib, readArgs({}))!;
    expect(facts.years).toHaveLength(8);
    expect(facts.isos[0]![7]).toBe("2008-02-03");
    expect(yearsFacts(lib, readArgs({ year: "20x" }))).toBeNull();
  });

  it("lands a later date and measures the way to it", () => {
    const [row] = laterFacts(lib, readArgs({ monthCode: "M01" }));
    expect(row).toMatchObject({
      start: "2001-01-03",
      end: "2002-01-03",
      duration: "2001-01-03/2002-01-03",
      landing: { year: 2002, monthCode: "M01", day: 3 },
    });
    expect(row!.calls).toHaveLength(2);
  });

  it("keeps an add that returned nothing, and measures nothing", () => {
    const [row] = laterFacts(lib, readArgs({}));
    expect(row).toMatchObject({ end: "", duration: "", landing: null });
    expect(row!.calls).toHaveLength(1);
  });

  it("matches a preset by its values, else the custom entry", () => {
    expect(matchPreset(readArgs({}))).toBe("first");
    expect(matchPreset(readArgs({ later: 2 }))).toBe("custom");
  });
});
