import { readFileSync } from "node:fs";
import { renderLocaleMatrixChart } from "../../scripts/render-charts";
import { gmtStats } from "../data/gmt-stats";
import {
  familyCounts,
  formatFamilyCounts,
  LOCALE_FAMILIES,
  localeMatrixRows,
  localeNameLines,
} from "./locale-families";

describe("locale-families", () => {
  it("has a family entry for every published locale", () => {
    for (const locale of gmtStats.localeList) {
      expect(
        LOCALE_FAMILIES[locale],
        `missing family for ${locale}`,
      ).toBeDefined();
    }
  });

  it("lists no locale that isn't published", () => {
    const published = new Set(gmtStats.localeList);
    for (const locale of Object.keys(LOCALE_FAMILIES)) {
      expect(
        published.has(locale),
        `${locale} is not in gmtStats.localeList`,
      ).toBe(true);
    }
  });

  it("builds one matrix row per published locale, indexed within its family", () => {
    const rows = localeMatrixRows(gmtStats.localeList);
    expect(rows).toHaveLength(gmtStats.localeList.length);

    const seen = new Map<string, number>();
    for (const row of rows) {
      const expectedRow = seen.get(row.family) ?? 0;
      expect(row.row).toBe(expectedRow);
      seen.set(row.family, expectedRow + 1);
    }
  });

  it("says every locale's name in words, a line a family", () => {
    const lines = localeNameLines(gmtStats.localeList);
    expect(lines).toHaveLength(familyCounts(gmtStats.localeList).length);
    expect(lines.find((line) => line.startsWith("CJK:"))).toContain(
      "zh-CN Chinese (Simplified)",
    );
    for (const locale of gmtStats.localeList) {
      expect(lines.join(" ")).toContain(`${locale} `);
    }
  });

  it("totals family counts to the published locale count", () => {
    const counts = familyCounts(gmtStats.localeList);
    const total = counts.reduce((sum, c) => sum + c.count, 0);
    expect(total).toBe(gmtStats.locales);
  });

  it("formats family counts as natural English", () => {
    const counts = [
      { family: "Latin", count: 9 },
      { family: "CJK", count: 4 },
    ];
    expect(formatFamilyCounts(counts)).toBe("Latin (9), CJK (4)");
  });

  it("draws a tile for every published locale in a color the stylesheet defines", () => {
    const svg = renderLocaleMatrixChart();
    const css = readFileSync(
      // oxlint-disable-next-line dox-test/no-house-class -- a stylesheet's file name, not a class
      new URL("../styles/gmt-charts.css", import.meta.url),
      "utf8",
    );
    // Each tile and its tag print the code alone, and carry the English name as a title.
    for (const { locale, name } of localeMatrixRows(gmtStats.localeList)) {
      expect(svg).toContain(`</title>${locale}</text>`);
      expect(svg.split(`<title>${locale}: ${name}</title>`)).toHaveLength(3);
    }
    for (const { family } of familyCounts(gmtStats.localeList)) {
      expect(svg).toMatch(new RegExp(`<text[^>]*>${family}</text>`));
    }
    const colors = new Set(svg.match(/--[a-z]+-family-[a-z-]+/g));
    expect(colors.size).toBe(familyCounts(gmtStats.localeList).length);
    for (const color of colors) expect(css).toContain(`${color}:`);
  });
});
