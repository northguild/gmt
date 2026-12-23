import {
  cell,
  createChartRuntime,
  defineChart,
  renderChartSvg,
  text,
} from "@tanstack/charts";
import { scaleBand } from "@tanstack/charts/scales/band";
import { gmtStats } from "../src/data/gmt-stats";
import { localeMatrixRows } from "../src/lib/locale-families";
import { renderBarChartSvg } from "../src/lib/bar-chart-kit";
import { BAR_CHARTS, type BarChartId } from "../src/lib/bar-charts";
import {
  BUNDLE_SIZE_CHARTS,
  polyfillLegendHtml,
  polyfillSummaryHtml,
  type BundleSizeChartId,
} from "../src/lib/bundle-size-charts";
import {
  calendarCoverageLegend,
  calendarCoverageSummary,
} from "../src/lib/calendar-coverage-charts";
import { industryLegend, industrySummary } from "../src/lib/why-gmt-charts";

// The static SVG is the no-JS fallback; ChartContainer.astro mounts the same
// definition live on top of it to add the hover tooltip.
function renderBarChart(id: BarChartId): string {
  return renderBarChartSvg(BAR_CHARTS[id]);
}

/** Every /bundle-size chart as build-time SVG, keyed by chart id. */
function renderBundleSizeCharts(): Record<BundleSizeChartId, string> {
  const ids = Object.keys(BUNDLE_SIZE_CHARTS) as BundleSizeChartId[];
  return Object.fromEntries(
    ids.map((id) => [id, renderBarChart(id)]),
  ) as Record<BundleSizeChartId, string>;
}

export function renderTestExecutionChart(): string {
  return renderBarChart("ci-executions");
}

/** One run of each suite, without CI matrix re-runs — the /why-gmt toggle's other view. */
export function renderSuiteTestChart(): string {
  return renderBarChart("ci-suite");
}

/** Calendar systems each library works in, for the /why-gmt calendar section. */
function renderCalendarCoverageChart(): string {
  return renderBarChart("calendar-coverage");
}

export function renderNamespaceChart(): string {
  return renderBarChart("namespaces");
}

/**
 * The industry layers, stacked: each industry's own functions solid, the modules it draws on
 * hatched above them — the API-surface toggle's other view. The server SVG draws the same marks
 * the live chart does, because both come from the one definition.
 */
export function renderIndustryChart(): string {
  return renderBarChart("industries");
}

// Family key + base tile opacity. TanStack's static renderer doesn't evaluate
// mark `states`, so every cell rect comes out with the same flat fill. We give
// the matrix its heatmap read by post-processing the SVG: each tile gets its own
// diagonal gradient in its family hue, dimming slightly down each column so the
// grid looks tiled rather than a single wash of color.
const localeFamilyStyle: Record<string, { key: string; base: number }> = {
  Latin: { key: "latin", base: 0.2 },
  CJK: { key: "cjk", base: 0.2 },
  "Arabic/Hebrew": { key: "arabic-hebrew", base: 0.32 },
  Cyrillic: { key: "cyrillic", base: 0.16 },
  Turkic: { key: "turkic", base: 0.18 },
  Thai: { key: "thai", base: 0.2 },
  Armenian: { key: "armenian", base: 0.2 },
  Burmese: { key: "burmese", base: 0.2 },
  Tibetan: { key: "tibetan", base: 0.2 },
};

function familyStyle(family: string): { key: string; base: number } {
  const style = localeFamilyStyle[family];
  if (!style) {
    throw new Error(
      `render-charts: locale family ${family} has no entry in localeFamilyStyle`,
    );
  }
  return style;
}

function styleLocaleMatrixCells(
  svg: string,
  cells: readonly { family: string; row: number }[],
): string {
  const clamp = (n: number) => Math.max(0.03, Math.round(n * 1000) / 1000);
  const defs: string[] = [];
  let index = 0;

  const styled = svg.replace(
    /<rect data-ts-key="rect-0:[^"]*"[^>]*\/>/g,
    (rect) => {
      const cell = cells[index];
      if (!cell) return rect;
      const id = `locale-matrix-cell-${index}`;
      const { key, base } = familyStyle(cell.family);
      const top = clamp(base - cell.row * 0.014);
      const bottom = clamp(top - 0.09);
      defs.push(
        `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">` +
          `<stop offset="0" stop-color="var(--gmt-family-${key})" stop-opacity="${top}"/>` +
          `<stop offset="1" stop-color="var(--gmt-family-${key})" stop-opacity="${bottom}"/>` +
          `</linearGradient>`,
      );
      index += 1;
      return rect
        .replace(/ fill="[^"]*"/, ` fill="url(#${id})"`)
        .replace(/ fill-opacity="[^"]*"/, "");
    },
  );

  if (!defs.length) return styled;
  return styled.replace(
    '<g data-ts-key="marks" class="ts-chart__marks">',
    `<g data-ts-key="marks" class="ts-chart__marks"><defs>${defs.join("")}</defs>`,
  );
}

export function renderLocaleMatrixChart(): string {
  // Built from the published locale matrix (gmtStats.localeList), not a typed
  // literal — locale-families.ts only supplies the family/name presentation.
  const data = localeMatrixRows(gmtStats.localeList).map((row) => ({
    ...row,
    fill: `var(--gmt-family-${familyStyle(row.family).key})`,
  }));

  const definition = defineChart({
    marks: [
      cell(data, {
        x: "family",
        y: "row",
        fill: "var(--gmt-cyan)",
        fillOpacity: 0.05,
        stroke: "var(--gmt-border-strong)",
        strokeWidth: 1,
        radius: 0,
        states: [
          {
            when: () => true,
            style: {
              fill: (context) => context.datum.fill,
            },
          },
        ],
      }),
      text(data, {
        x: "family",
        y: "row",
        text: (d) => `${d.locale}  ${d.name}`,
        fill: "var(--gmt-ice)",
        fontSize: 12,
        anchor: "middle",
      }),
    ],
    scales: {
      x: { scale: scaleBand, padding: 0.3 },
      y: { scale: scaleBand, padding: 0.3 },
    },
  });

  const runtime = createChartRuntime();
  const scene = runtime.render(definition, { width: 1200, height: 420 });
  const svg = renderChartSvg(scene, {
    ariaLabel: "Locale matrix grouped by script family",
    idPrefix: "locale-matrix",
  });
  runtime.destroy();
  return styleLocaleMatrixCells(svg, data);
}

export const testExecutionSvg = renderTestExecutionChart();
export const suiteTestSvg = renderSuiteTestChart();
export const namespaceDistributionSvg = renderNamespaceChart();
export const industryDistributionSvg = renderIndustryChart();
/** The key under the stacked chart, and its counts in words for a reader who cannot see the bars. */
export const industryLegendHtml = industryLegend();
export const industrySummaryHtml = industrySummary();
/** The calendar chart, its key and its counts in words. */
export const calendarCoverageSvg = renderCalendarCoverageChart();
export const calendarCoverageLegendHtml = calendarCoverageLegend();
export const calendarCoverageSummaryHtml = calendarCoverageSummary();
export const localeMatrixSvg = renderLocaleMatrixChart();
/** The /bundle-size charts, their keys and their counts in words. */
export const bundleSizeSvgs = renderBundleSizeCharts();
export const polyfillLegends = {
  floor: polyfillLegendHtml("floor"),
  split: polyfillLegendHtml("split"),
};
export const polyfillSummaries = {
  "floor-gzipped": polyfillSummaryHtml("floor", "gzipped"),
  "floor-minified": polyfillSummaryHtml("floor", "minified"),
  "split-gzipped": polyfillSummaryHtml("split", "gzipped"),
  "split-minified": polyfillSummaryHtml("split", "minified"),
};
