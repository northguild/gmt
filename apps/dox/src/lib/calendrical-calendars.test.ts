/**
 * The registry names every `calendrical/<module>` subpath the library exports, and only those.
 * Counts are derived from the package's exports map, never typed.
 */

import { gmtSubpaths as subpaths } from "~/test/gmt-package-exports";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_IDS,
  GREGORY_MONTH_CALENDARS,
  fixedKindsAreComplete,
} from "./calendrical-calendars";

describe("CALENDRICAL_CALENDARS", () => {
  it("has a row for every calendrical module subpath, and no other", () => {
    const exported = subpaths
      .filter((sub) => /^\.\/calendrical\/[^/]+$/.test(sub))
      .map((sub) => sub.slice(2))
      .sort();
    expect(CALENDRICAL_CALENDARS.map((row) => row.module).sort()).toEqual(
      exported,
    );
  });

  it("derives the id list from the rows, each id once", () => {
    expect(CALENDRICAL_IDS).toEqual(CALENDRICAL_CALENDARS.map((r) => r.id));
    expect(new Set(CALENDRICAL_IDS).size).toBe(CALENDRICAL_IDS.length);
  });

  it("names one fixed kind per row, each once", () => {
    const kinds = CALENDRICAL_CALENDARS.map((r) => r.fixedKind);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(fixedKindsAreComplete).toBe(true);
  });

  it("lists only registered calendars as Gregorian-month calendars", () => {
    expect(
      GREGORY_MONTH_CALENDARS.filter((id) => !CALENDRICAL_IDS.includes(id)),
    ).toEqual([]);
  });
});
