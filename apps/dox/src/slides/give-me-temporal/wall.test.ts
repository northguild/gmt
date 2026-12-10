import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { Temporal } from "@northguild/gmt";
import { libraryTotals } from "~/data/zone-probe";
import { WALL_IMAGE, WALL_PAGES } from "./wall";

const publicDir = resolve(import.meta.dirname, "../../../public");

describe("the wall's captures", () => {
  it("are the five Date-based libraries, each one the zone probe measured", () => {
    expect(WALL_PAGES.map((p) => p.id)).toEqual([
      "moment",
      "luxon",
      "date-fns",
      "dayjs",
      "spacetime",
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
    ]);
  });

  it("are not stand-ins", () => {
    expect(WALL_PAGES.filter((p) => p.placeholder)).toEqual([]);
  });
});

describe("the wall's clock marks", () => {
  it("lie inside their image", () => {
    for (const { mark } of WALL_PAGES) {
      if (mark === null) continue;
      expect(mark.x).toBeGreaterThanOrEqual(0);
      expect(mark.y).toBeGreaterThanOrEqual(0);
      expect(mark.x + mark.width).toBeLessThanOrEqual(WALL_IMAGE.width);
      expect(mark.y + mark.height).toBeLessThanOrEqual(WALL_IMAGE.height);
    }
  });

  it("are at least 160 capture pixels on the short side", () => {
    for (const { mark } of WALL_PAGES)
      if (mark !== null)
        expect(Math.min(mark.width, mark.height)).toBeGreaterThanOrEqual(160);
  });

  it("exist exactly where the page shows a clock", () => {
    for (const page of WALL_PAGES)
      expect(page.mark === null, page.id).toBe(!page.clock);
  });
});
