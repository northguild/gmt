import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CALENDAR_SYSTEMS, calendarListIsComplete } from "./calendar-systems";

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
