/** The month strip against the real library. */
import { CALENDRICAL_CALENDARS } from "./calendrical-calendars";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { emptyStrip, ISO_ROW, monthStrip } from "./calendrical-converter-strip";

let lib: CalendricalLib;
beforeAll(async () => {
  lib = await loadCalendricalLib();
});

describe("monthStrip", () => {
  it("has one lane for the ISO calendar and one per registry row", () => {
    const strip = monthStrip(lib, "2024-01-07", "en")!;
    expect(strip.lanes.map((l) => l.row)).toEqual([
      ISO_ROW,
      ...CALENDRICAL_CALENDARS.map((c) => c.id),
    ]);
    expect(emptyStrip()).toHaveLength(strip.lanes.length);
  });

  it("counts the days of a leap year and of a common year with the library", () => {
    expect(monthStrip(lib, "2024-03-14", "en")!.days).toBe(366);
    expect(monthStrip(lib, "2023-03-14", "en")!.days).toBe(365);
  });

  it("places the date on its day of the year", () => {
    expect(monthStrip(lib, "2024-01-01", "en")!.at).toBe(0);
    expect(monthStrip(lib, "2024-12-31", "en")!.at).toBe(365);
  });

  it("cuts the ISO lane into twelve runs, each as long as the days it covers", () => {
    const iso = monthStrip(lib, "2024-03-14", "en")!.lanes[0]!;
    expect(iso.runs).toHaveLength(12);
    const covered = iso.runs.reduce((n, r) => n + r.to - r.from + 1, 0);
    expect(covered).toBe(366);
    expect(iso.runs.every((r) => !r.empty && r.text !== "")).toBe(true);
  });

  it("cuts a calendar's lane where the library's month code changes", () => {
    const strip = monthStrip(lib, "2024-03-14", "en")!;
    for (const lane of strip.lanes.slice(1)) {
      const adapter = lib.adapters[lane.row as "julian"];
      for (const run of lane.runs) {
        const reading = adapter.read(
          lib.plain.addDate("2024-01-01", { days: run.from }),
        );
        expect(reading.kind).toBe("read");
        if (reading.kind === "read") {
          expect(reading.fields.find((f) => f.key === "monthCode")?.value).toBe(
            run.key,
          );
        }
      }
      expect(lane.runs.reduce((n, r) => n + r.to - r.from + 1, 0)).toBe(366);
    }
  });

  it("labels the Armenian lane with month codes and keeps the five days of M13 as one run", () => {
    const lane = monthStrip(lib, "2026-07-16", "en")!.lanes.find(
      (l) => l.row === "armenian",
    )!;
    const m13 = lane.runs.filter((r) => r.key === "M13");
    expect(m13).toHaveLength(1);
    expect(m13[0]!.to - m13[0]!.from + 1).toBe(5);
    expect(m13[0]!.text).toBe("M13");
    expect(lane.runs.every((r) => r.text === r.key)).toBe(true);
    const codes = new Set(lane.runs.map((r) => r.key));
    expect(codes.size).toBe(13);
  });

  it("cuts the Vietnamese lane at its leap month: 1985 has an M02L run of 30 days", () => {
    const lane = monthStrip(lib, "1985-03-21", "en")!.lanes.find(
      (l) => l.row === "vietnamese",
    )!;
    const leap = lane.runs.filter((r) => r.key === "M02L");
    expect(leap).toHaveLength(1);
    expect(leap[0]!.to - leap[0]!.from + 1).toBe(30);
    expect(leap[0]!.text).toBe("M02L");
    expect(lane.runs.every((r) => r.text === r.key)).toBe(true);
    expect(lane.runs.length).toBeGreaterThanOrEqual(13);
    expect(lane.runs.length).toBeLessThanOrEqual(14);
  });

  it("is null for a date the library does not take and for a year past its range", () => {
    expect(monthStrip(lib, "2024-02-30", "en")).toBeNull();
    expect(monthStrip(lib, "", "en")).toBeNull();
    expect(monthStrip(lib, "+275760-09-13", "en")).toBeNull();
  });
});
