import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { calendarSystems } from "../../../../packages/gmt/src/internal/calendarSystemIds";
import {
  GMT_CALENDARS,
  calendarCoversLine,
  calendarFigures,
  libraryCalendars,
  onlyGmtCalendars,
  type LibraryCalendars,
} from "./calendar-coverage";

const gmtPackage = JSON.parse(
  readFileSync(
    resolve(import.meta.dirname, "../../../../packages/gmt/package.json"),
    "utf8",
  ),
) as { exports: Record<string, unknown> };

/** Every `@northguild/gmt/calendrical/<name>` subpath the package exports. */
const calendricalSubpaths = Object.keys(gmtPackage.exports)
  .filter((key) => key.startsWith("./calendrical/"))
  .map((key) => key.slice("./calendrical/".length))
  .sort();

describe("calendar coverage", () => {
  it("lists every calendrical subpath the package exports, so a new calendar cannot be missed", () => {
    expect(
      GMT_CALENDARS.filter((c) => c.computed)
        .map((c) => c.id)
        .sort(),
    ).toEqual(calendricalSubpaths);
  });

  it("lists every CalendarSystem id except ISO 8601 and Gregorian", () => {
    expect(
      GMT_CALENDARS.filter((c) => !c.computed)
        .map((c) => c.id)
        .sort(),
    ).toEqual(
      calendarSystems
        .filter((id) => id !== "iso8601" && id !== "gregory")
        .sort(),
    );
  });

  it("names every calendar once", () => {
    const names = GMT_CALENDARS.map((c) => c.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain("Baháʼí");
  });

  it("derives the calendars only GMT converts to from the measurements", () => {
    const only = onlyGmtCalendars().map((c) => c.id);
    const covered = new Set(
      libraryCalendars.flatMap((l) => l.convertAndArithmetic),
    );
    expect(only).toEqual(
      GMT_CALENDARS.map((c) => c.id).filter((id) => !covered.has(id)),
    );
    expect(only).toContain("maya");
  });

  it("updates the only-GMT list and the figures when a calendar is added, with no prose edit", () => {
    const extra = [
      ...GMT_CALENDARS,
      { id: "future", name: "Future", computed: true },
    ];
    expect(onlyGmtCalendars(extra).map((c) => c.id)).toContain("future");
    expect(calendarFigures(extra).total).toBe(String(GMT_CALENDARS.length + 1));
    expect(calendarFigures(extra).onlyNames).toContain("Future");
  });

  it("does not count a library's format-only calendars as ones it works in", () => {
    const writer: LibraryCalendars = {
      id: "w",
      name: "W",
      version: "1",
      convertAndArithmetic: [],
      formatOnly: ["maya"],
      measuredOn: "2026-12-22",
    };
    expect(
      onlyGmtCalendars(GMT_CALENDARS, [writer]).map((c) => c.id),
    ).toContain("maya");
    expect(calendarCoversLine([writer])).toBe("W 1 (writes dates only)");
  });
});

describe("what a calendar count does not say", () => {
  it("counts date arithmetic as every calendar whose module adds, and Temporal's", () => {
    const adds = calendricalSubpaths.filter((id) =>
      existsSync(
        resolve(
          import.meta.dirname,
          `../../../../packages/gmt/src/calendrical/${id}/calculate`,
        ),
      ),
    );
    const temporal = GMT_CALENDARS.filter((c) => !c.computed).length;
    expect(calendarFigures().withArithmetic).toBe(
      String(adds.length + temporal),
    );
  });

  it("names who converts only, the two shortest ranges and who needs a rule", () => {
    const { limits } = calendarFigures();
    expect(limits).toContain("Balinese Pawukon and Maya convert only.");
    expect(limits).toContain(
      "Nepal Sambat answers from 2025-04-14 to 2028-10-18 and Hindu lunisolar from 1983-04-14 to 2123-03-27.",
    );
    expect(limits).toContain(
      "Islamic (crescent visibility) needs a visibility rule from you.",
    );
  });
});
