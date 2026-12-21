/**
 * `loadCalendarLib` against the real gmt modules.
 */
import { loadCalendarLib } from "./calendar-lib";
import { GMT_MODULES } from "./gmt-modules";
import { WidgetLoadError } from "./widget-mount";

const NAMES = [
  // ui-standards-ok: the test pins the loader's list independently, so a drift fails it
  "parseYearFromCalendarDate",
  "parseMonthCodeFromCalendarDate",
  "parseDayFromCalendarDate",
  "parseEraFromCalendarDate",
  "parseEraYearFromCalendarDate",
  "parseDayOfWeekFromDate",
  "buildCalendarDateFromYear",
  "buildCalendarDateFromEra",
  "convertDateToCalendar",
  "addDate",
  "diffDate",
  "getDaysInMonth",
  "isValidCalendarDate",
  "isValidDate",
  "formatDate",
  "formatDateToParts",
];

describe("loadCalendarLib", () => {
  it("hands back every function the tools call, and nothing else", async () => {
    const lib = await loadCalendarLib();
    expect(Object.keys(lib).sort()).toEqual([...NAMES].sort());
    for (const name of NAMES) {
      expect(typeof (lib as unknown as Record<string, unknown>)[name]).toBe(
        "function",
      );
    }
  });

  it("answers a real call", async () => {
    const lib = await loadCalendarLib();
    expect(lib.buildCalendarDateFromYear(2023, "M01", 1, "chinese")).toBe(
      "2023-01-22[u-ca=chinese]",
    );
  });

  it("turns a rejected import into a WidgetLoadError", async () => {
    const original = GMT_MODULES["plain/convert"];
    GMT_MODULES["plain/convert"] = () => Promise.reject(new Error("offline"));
    try {
      await expect(loadCalendarLib()).rejects.toBeInstanceOf(WidgetLoadError);
    } finally {
      GMT_MODULES["plain/convert"] = original;
    }
  });

  it("turns a module that lacks a name into a WidgetLoadError", async () => {
    const original = GMT_MODULES["plain/format"];
    GMT_MODULES["plain/format"] = () => Promise.resolve({});
    try {
      await expect(loadCalendarLib()).rejects.toBeInstanceOf(WidgetLoadError);
    } finally {
      GMT_MODULES["plain/format"] = original;
    }
  });
});
