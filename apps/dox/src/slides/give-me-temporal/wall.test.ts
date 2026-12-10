import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { Temporal } from "@northguild/gmt";
import { libraryTotals } from "~/data/zone-probe";
import { WALL_PAGES, wallScores } from "./wall";

const publicDir = resolve(import.meta.dirname, "../../../public");

describe("the wall's captures", () => {
  it("are the six libraries that are not Temporal, each one the zone probe measured", () => {
    expect(WALL_PAGES.map((p) => p.id)).toEqual([
      "moment",
      "luxon",
      "date-fns",
      "dayjs",
      "spacetime",
      "internationalized-date",
    ]);
    const measured = libraryTotals().map((t) => t.id);
    for (const page of WALL_PAGES) expect(measured).toContain(page.id);
  });

  it("each has an https address, an instant and an image under budget", () => {
    for (const page of WALL_PAGES) {
      expect(page.url).toMatch(/^https:\/\//);
      expect(() => Temporal.Instant.from(page.capturedAt)).not.toThrow();
      const file = resolve(publicDir, page.image);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThanOrEqual(90 * 1024);
    }
  });

  it("each has a distinct id, address and image", () => {
    for (const key of ["id", "url", "image"] as const)
      expect(new Set(WALL_PAGES.map((p) => p[key])).size).toBe(
        WALL_PAGES.length,
      );
  });

  it("each names its library", () => {
    expect(WALL_PAGES.map((p) => p.name)).toEqual([
      "Moment.js",
      "Luxon",
      "date-fns",
      "Day.js",
      "Spacetime",
      "@internationalized/date",
    ]);
  });

  it("are not stand-ins", () => {
    expect(WALL_PAGES.filter((p) => p.placeholder)).toEqual([]);
  });
});

describe("wallScores", () => {
  it("adds the zone rows up to the library's total", () => {
    for (const page of WALL_PAGES) {
      const { wrong, rows } = wallScores(page.id);
      const zone = rows.filter((r) => r.label !== "Calendars");
      expect(zone.map((r) => r.label)).toEqual([
        "Forward",
        "Back",
        "Laptop",
        "Odd zones",
      ]);
      expect(
        zone.reduce((sum, r) => sum + Number(r.value.replace(/,/g, "")), 0),
      ).toBe(wrong);
    }
  });

  it("names the calendars a library gets wrong, and none where it has no support", () => {
    expect(wallScores("internationalized-date").rows.at(-1)).toEqual({
      label: "Calendars",
      value: "Persian and Japanese",
      wrong: true,
    });
    expect(wallScores("moment").rows.at(-1)).toEqual({
      label: "Calendars",
      value: "none",
      wrong: false,
    });
  });

  it("fails on a library the zone probe does not know", () => {
    expect(() => wallScores("nope")).toThrow(/zone probe has no library/);
  });
});
