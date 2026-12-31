import { CALENDRICAL_CALENDARS } from "../calendrical-calendars";
import { CALENDAR_FACTS } from "~/data/calendar-facts";
import { GMT_MODULES } from "../gmt-modules";
import { functionCalendar } from "./calendar-calls";
import { describeTool } from "./page-tool";
import { def as bench } from "./tools/calendrical-arithmetic-bench";
import { def as converter } from "./tools/calendrical-converter";

/** The function templates a description names, such as `convertDateToXCalendar`. */
const templates = (text: string): string[] => [
  ...new Set(text.match(/\b[a-z][A-Za-z]*X[A-Z][A-Za-z]*\b/g) ?? []),
];

/** The templates only the calendars with Gregorian months have. */
const MONTHS_AS_ISO = new Set([
  "formatDateInXCalendar",
  "buildDateFromXCalendarEra",
]);

describe.each([converter, bench])("$page names its calendars", (def) => {
  const text = describeTool(def);

  it.each(CALENDRICAL_CALENDARS.map((row) => [row.label, row] as const))(
    "%s, by functions its module exports",
    async (_label, row) => {
      const name = functionCalendar(row.module);
      expect(text).toContain(name);
      const module = await GMT_MODULES[row.module]();
      const wanted = templates(text)
        .filter((t) => row.kind === "gregoryMonth" || !MONTHS_AS_ISO.has(t))
        .map((t) => t.replace("X", name));
      expect(wanted.length).toBeGreaterThan(1);
      expect(wanted.filter((fn) => !(fn in module))).toEqual([]);
    },
  );

  it("says which calendars add a status", () => {
    const published = CALENDRICAL_CALENDARS.filter(
      (r) => CALENDAR_FACTS[r.id].published !== null,
    );
    for (const row of published) {
      expect(text).toMatch(new RegExp(`${row.label}[^;.]* add status`));
    }
  });
});
