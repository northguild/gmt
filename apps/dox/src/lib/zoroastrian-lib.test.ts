import { GMT_MODULES } from "./gmt-modules";
import { WidgetLoadError } from "./widget-mount";
import { loadZoroastrianLib } from "./zoroastrian-lib";

describe("loadZoroastrianLib", () => {
  it("picks the five functions of the module beside the days", async () => {
    const lib = await loadZoroastrianLib();
    expect(Object.keys(lib.zoroastrian)).toEqual([
      "addDateInZoroastrianCalendar",
      "diffDateAsDurationInZoroastrianCalendar",
      "subtractDateInZoroastrianCalendar",
      "buildDateFromZoroastrianCalendarYear",
      "convertDateToZoroastrianCalendar",
    ]);
    expect(
      lib.zoroastrian.buildDateFromZoroastrianCalendarYear(
        1396,
        "M01",
        1,
        "shahenshahi",
      ),
    ).toBe("2026-08-15");
    expect(lib.calendar.isValidDate("2026-08-15")).toBe(true);
  });

  it("is a WidgetLoadError when the module lacks a name", async () => {
    const spy = vi
      .spyOn(GMT_MODULES, "calendrical/zoroastrian")
      .mockResolvedValue({});
    await expect(loadZoroastrianLib()).rejects.toBeInstanceOf(WidgetLoadError);
    spy.mockRestore();
  });
});
