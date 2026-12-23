import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { isoDayWindow } from "./iso-day-window";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("isoDayWindow", () => {
  it("holds every day of a leap year and its twelve month starts", () => {
    const w = isoDayWindow(lib.plain, "2024-01-01", "2024-12-31");
    expect(w.dates).toHaveLength(366);
    expect(w.dates[0]).toBe("2024-01-01");
    expect(w.dates.at(-1)).toBe("2024-12-31");
    expect(w.monthStarts).toHaveLength(12);
    expect(w.monthStarts.at(-1)).toBe("2024-12-01");
  });

  it("is empty when the library cannot measure it", () => {
    expect(isoDayWindow(lib.plain, "2024-02-30", "2024-03-01").dates).toEqual(
      [],
    );
    expect(isoDayWindow(lib.plain, "2024-03-02", "2024-03-01").dates).toEqual(
      [],
    );
  });
});
