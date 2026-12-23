/**
 * The registry names every `calendrical/<module>` subpath the library exports, and only those.
 * Counts are derived from the package's exports map, never typed.
 */

import { BURMESE_RANGE } from "~/data/burmese-calendar";
import { gmtSubpaths as subpaths } from "~/test/gmt-package-exports";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_IDS,
  CALENDRICAL_OUTSIDE_REGISTRY,
  CALENDRICAL_KINDS,
  FIXED_KIND_CALENDARS,
  GREGORY_MONTH_CALENDARS,
  calendarNames,
  fixedKindsAreComplete,
} from "./calendrical-calendars";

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
      /Vietnamese, Burmese, Khmer lunar, Lao lunar, Thai lunar, Tibetan and Mongolian$/,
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

  it("gives a published limit to the Baháʼí row alone", () => {
    expect(
      CALENDRICAL_CALENDARS.filter((r) => r.published !== null).map(
        (r) => r.id,
      ),
    ).toEqual(["bahai"]);
  });

  it("names every label once, in row order", () => {
    const names = calendarNames();
    const labels = CALENDRICAL_CALENDARS.map((r) => r.label);
    expect(names.split(/, | and /)).toEqual(labels);
  });
});
