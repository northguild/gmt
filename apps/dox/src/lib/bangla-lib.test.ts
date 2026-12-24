import { loadBanglaLib } from "./bangla-lib";
import { GMT_MODULES } from "./gmt-modules";
import { isoDayWindow } from "./iso-day-window";
import { WidgetLoadError } from "./widget-mount";

describe("loadBanglaLib", () => {
  it("picks the five functions of the module, the calendar functions and the days", async () => {
    const lib = await loadBanglaLib();
    expect(Object.keys(lib.bangla)).toEqual([
      "addDateInBanglaCalendar",
      "diffDateAsDurationInBanglaCalendar",
      "subtractDateInBanglaCalendar",
      "buildDateFromBanglaCalendarYear",
      "convertDateToBanglaCalendar",
    ]);
    expect(
      lib.bangla.buildDateFromBanglaCalendarYear(1434, "M01", 1, "2019"),
    ).toBe("2027-04-14");
    expect(lib.calendar.isValidDate("2027-04-14")).toBe(true);
    expect(lib.parseDayFromDate("2027-04-14")).toBe("14");
    expect(isoDayWindow(lib.days, "2027-03-31", "2027-04-02")).toEqual({
      dates: ["2027-03-31", "2027-04-01", "2027-04-02"],
      monthStarts: ["2027-04-01"],
    });
  });

  it("is a WidgetLoadError when the module lacks a name", async () => {
    const spy = vi
      .spyOn(GMT_MODULES, "calendrical/bangla")
      .mockResolvedValue({});
    await expect(loadBanglaLib()).rejects.toBeInstanceOf(WidgetLoadError);
    spy.mockRestore();
  });
});
