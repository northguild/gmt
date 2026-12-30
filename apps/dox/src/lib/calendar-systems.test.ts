import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  byLabel,
  CALENDAR_SYSTEMS,
  calendarLabel,
  calendarListIsComplete,
  TEMPORAL_CALENDARS,
} from "./calendar-systems";
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";

/** The ids the library's `CalendarSystem` type names, read from its source. */
function libraryIds(): string[] {
  const source = readFileSync(
    join(
      import.meta.dirname,
      "../../../../packages/gmt/src/types/calendar-system.ts",
    ),
    "utf8",
  );
  const union = source.slice(source.indexOf("export type CalendarSystem"));
  return [...union.slice(0, union.indexOf(";")).matchAll(/"([^"]+)"/g)].map(
    (m) => m[1]!,
  );
}

describe("CALENDAR_SYSTEMS", () => {
  it("lists every id the library's CalendarSystem names, once each", () => {
    const ids = libraryIds();
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(CALENDAR_SYSTEMS).size).toBe(CALENDAR_SYSTEMS.length);
    expect([...CALENDAR_SYSTEMS].sort()).toEqual([...ids].sort());
    expect(calendarListIsComplete).toBe(true);
  });
});

describe("calendar names", () => {
  it("gives every id one name", () => {
    const ids = TEMPORAL_CALENDARS.map((c) => c.id);
    expect(ids.map(calendarLabel)).toEqual(
      TEMPORAL_CALENDARS.map((c) => c.label),
    );
  });

  it("gives no two calendars the same name, built in or computed", () => {
    const labels = [...TEMPORAL_CALENDARS, ...CALENDRICAL_CALENDARS].map(
      (c) => c.label,
    );
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("orders rows by their names", () => {
    const labels = byLabel(
      ["Ethiopic", "Dangi (Korean)", "Coptic"].map((label) => ({ label })),
    ).map((row) => row.label);
    expect(labels).toEqual(["Coptic", "Dangi (Korean)", "Ethiopic"]);
  });
});
