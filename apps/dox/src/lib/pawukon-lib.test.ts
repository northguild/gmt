import { GMT_MODULES } from "./gmt-modules";
import { loadPawukonLib } from "./pawukon-lib";
import { WidgetLoadError } from "./widget-mount";

describe("loadPawukonLib", () => {
  it("picks the functions the tools call, beside the days", async () => {
    const lib = await loadPawukonLib();
    expect(Object.keys(lib.pawukon)).toEqual([
      "convertDateToBalinesePawukon",
      "buildDateFromBalinesePawukonOnOrAfter",
      "buildDateFromBalinesePawukonOnOrBefore",
      "subtractDate",
      "startOfDate",
      "parseMonthDayFromDate",
      "monthDayToDate",
    ]);
    expect(
      lib.pawukon.buildDateFromBalinesePawukonOnOrAfter(
        { wuku: 11, dayOfWeek: 3 },
        "2026-06-18",
      ),
    ).toBe("2027-01-13");
    expect(lib.calendar.isValidDate("2027-01-13")).toBe(true);
    expect(
      lib.pawukon.monthDayToDate(
        lib.pawukon.parseMonthDayFromDate("2000-02-29"),
        2027,
      ),
    ).toBe("2027-02-28");
  });

  it("is a WidgetLoadError when the module lacks a name", async () => {
    const spy = vi
      .spyOn(GMT_MODULES, "calendrical/balinese-pawukon")
      .mockResolvedValue({});
    await expect(loadPawukonLib()).rejects.toBeInstanceOf(WidgetLoadError);
    spy.mockRestore();
  });
});
