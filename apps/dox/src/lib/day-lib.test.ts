import { loadDayLib } from "./day-lib";
import { GMT_MODULES } from "./gmt-modules";
import { isoDayWindow } from "./iso-day-window";
import { WidgetLoadError } from "./widget-mount";

describe("loadDayLib", () => {
  it("adds the shared day functions to what the tool loads", async () => {
    const lib = await loadDayLib(async () => ({ own: 1 }));
    expect(lib.own).toBe(1);
    expect(lib.isAfterDate("2027-04-14", "2027-04-13")).toBe(true);
    expect(lib.isBeforeDate("2027-04-14", "2027-04-13")).toBe(false);
    expect(lib.parseDayFromDate("2027-04-14")).toBe("14");
    expect(lib.calendar.isValidDate("2027-04-14")).toBe(true);
    expect(isoDayWindow(lib.days, "2027-03-31", "2027-04-01").dates).toEqual([
      "2027-03-31",
      "2027-04-01",
    ]);
  });

  it("is a WidgetLoadError when the tool's own load fails", async () => {
    await expect(
      loadDayLib(() => Promise.reject(new Error("chunk"))),
    ).rejects.toBeInstanceOf(WidgetLoadError);
  });

  it("is a WidgetLoadError when a shared module lacks a name", async () => {
    const spy = vi.spyOn(GMT_MODULES, "plain/compare").mockResolvedValue({});
    await expect(loadDayLib(async () => ({}))).rejects.toBeInstanceOf(
      WidgetLoadError,
    );
    spy.mockRestore();
  });
});
