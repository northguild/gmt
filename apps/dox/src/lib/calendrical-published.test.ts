/** The year a calendar's published note reads, against the real library. */
import { BIKRAM_SAMBAT_PUBLISHED } from "~/data/nepal-evidence";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { noteYearIn, publishedStatus } from "./calendrical-published";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("noteYearIn", () => {
  const year = (from: string, to: string) =>
    noteYearIn(
      lib.adapters["bikram-sambat"],
      [from, to],
      BIKRAM_SAMBAT_PUBLISHED,
    );

  it("is the later year where both are published", () => {
    expect(year("2024-05-01", "2026-05-01")).toBe(2083);
  });

  it("is the year outside the published ones, on either side", () => {
    expect(year("2026-05-01", "2027-04-14")).toBe(2084);
    expect(year("2022-05-01", "2026-05-01")).toBe(2079);
  });

  it("is null where a date has no year in the calendar", () => {
    expect(year("1943-04-13", "2026-05-01")).toBeNull();
  });
});

describe("publishedStatus", () => {
  it("says which side of the Bikram Sambat limit a year falls", () => {
    expect(publishedStatus("bikram-sambat", 2083)).toEqual({
      status: "published",
    });
    for (const year of [2079, 2084]) {
      expect(publishedStatus("bikram-sambat", year)).toEqual({
        status: "computed",
        source: BIKRAM_SAMBAT_PUBLISHED.rule.href,
      });
    }
  });
});
