/**
 * The registry names every `calendrical/<module>` subpath the library exports, and only those.
 * Counts are derived from the package's exports map, never typed.
 */

import { CALENDAR_FACTS } from "~/data/calendar-facts";
import { BURMESE_RANGE, BIKRAM_SAMBAT_RANGE } from "~/data/calendar-ranges";
import { gmtSubpaths as subpaths } from "~/test/gmt-package-exports";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_IDS,
  CALENDRICAL_OUTSIDE_REGISTRY,
  FIXED_KIND_CALENDARS,
  GREGORY_MONTH_CALENDARS,
  calendarNames,
  fixedKindsAreComplete,
} from "./calendrical-calendars";
import { CALENDRICAL_KINDS } from "./calendrical-kinds";

describe("CALENDRICAL_CALENDARS", () => {
  it("has a row for every calendrical module subpath, bar the named exclusions, and no other", () => {
    const exported = subpaths
      .filter((sub) => /^\.\/calendrical\/[^/]+$/.test(sub))
      .map((sub) => sub.slice(2))
      .sort();
    const registered = [
      ...CALENDRICAL_CALENDARS.map((row) => row.module),
      ...Object.keys(CALENDRICAL_OUTSIDE_REGISTRY).map(
        (id) => `calendrical/${id}`,
      ),
    ].sort();
    expect(registered).toEqual(exported);
  });

  it("derives the id list from the rows, each id once", () => {
    expect(CALENDRICAL_IDS).toEqual(CALENDRICAL_CALENDARS.map((r) => r.id));
    expect(new Set(CALENDRICAL_IDS).size).toBe(CALENDRICAL_IDS.length);
  });

  it("gives every row a kind the registry describes", () => {
    for (const row of CALENDRICAL_CALENDARS) {
      expect(Object.keys(CALENDRICAL_KINDS)).toContain(row.kind);
    }
  });

  it("gives the Burmese row its own kind and its range's ends as samples", () => {
    const row = CALENDRICAL_CALENDARS.find((r) => r.id === "burmese")!;
    expect(row.kind).toBe("lunisolarFortnight");
    expect(row.samples).toEqual(
      expect.arrayContaining([BURMESE_RANGE.first, BURMESE_RANGE.last]),
    );
    expect(calendarNames()).toMatch(
      /^Armenian, Baháʼí, Bikram Sambat, Burmese, Julian, Khmer lunar, Lao lunar, Mongolian, Nanakshahi, Revised Julian, Thai lunar, Tibetan and Vietnamese$/,
    );
  });

  it("lists exactly the gregoryMonth rows as Gregorian-month calendars", () => {
    expect([...GREGORY_MONTH_CALENDARS]).toEqual(
      CALENDRICAL_CALENDARS.filter((r) => r.kind === "gregoryMonth").map(
        (r) => r.id,
      ),
    );
  });

  it("lists exactly the rows with a holiday kind, each kind once", () => {
    expect(FIXED_KIND_CALENDARS.map((r) => r.id)).toEqual(
      CALENDRICAL_CALENDARS.filter((r) => r.fixedKind !== null).map(
        (r) => r.id,
      ),
    );
    const kinds = FIXED_KIND_CALENDARS.map((r) => r.fixedKind);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(fixedKindsAreComplete).toBe(true);
  });

  it("gives a published limit to the Baháʼí and Bikram Sambat rows", () => {
    expect(
      CALENDRICAL_CALENDARS.filter(
        (r) => CALENDAR_FACTS[r.id].published !== null,
      ).map((r) => r.id),
    ).toEqual(["bahai", "bikram-sambat"]);
  });

  it("gives the Bikram Sambat row its own kind and its range's ends as samples", () => {
    const row = CALENDRICAL_CALENDARS.find((r) => r.id === "bikram-sambat")!;
    expect(row.kind).toBe("solarMonth");
    expect(row.samples).toEqual([
      BIKRAM_SAMBAT_RANGE.first,
      BIKRAM_SAMBAT_RANGE.last,
    ]);
  });

  it("names every label once, in row order", () => {
    const names = calendarNames();
    const labels = CALENDRICAL_CALENDARS.map((r) => r.label);
    expect(names.split(/, | and /)).toEqual(labels);
  });
});
