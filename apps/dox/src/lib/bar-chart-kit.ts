/**
 * The parts every bar-chart registry shares: the hues, the page-level gradients and hatches
 * `ChartContainer` declares, the tooltip wrapper and the `BarChart` shape. `why-gmt-charts.ts` and
 * `bundle-size-charts.ts` each build a registry from these, and `bar-charts.ts` joins the two, so
 * neither page's charts import the other's module.
 *
 * Kept free of the stats and the report: a chart module in the client graph imports this file.
 */
import type {
  ChartDefinition,
  ChartMark,
  ChartPoint,
  SceneNode,
} from "@tanstack/charts";
import {
  createChartRuntime,
  defineChart,
  renderChartSvg,
} from "@tanstack/charts";
import type {
  ChartTooltipContent,
  ChartTooltipExtension,
} from "@tanstack/charts/tooltip";
import { scaleBand } from "@tanstack/charts/scales/band";
import { scaleLinear } from "@tanstack/charts/scales/linear";
import { chartTooltipMotion } from "./chart-motion";

type TooltipOption = Parameters<typeof defineChart>[0]["tooltip"];

// ---------------------------------------------------------------------------
// Gradients
// ---------------------------------------------------------------------------

/** A series hue: the name after `--gmt-` of the token that paints it. */
export type BarHue =
  | "spring"
  | "signal"
  | "cyan"
  | "polyfill-shipped"
  | "polyfill-previous";

export interface BarGradient {
  id: string;
  hue: BarHue;
  top: number;
  bottom: number;
}

// Same recipe as the locale matrix tiles: the bottom stop sits 0.09 under the top.
const BAR_OPACITY = { top: 0.32, bottom: 0.23 };

export function barGradientId(hue: BarHue): string {
  return `gmt-bar-${hue}`;
}

export function barGradient(hue: BarHue): BarGradient {
  return { id: barGradientId(hue), hue, ...BAR_OPACITY };
}

/**
 * A hatch: a tint of the hue with diagonal lines over it, declared once as a page-level SVG
 * pattern (`ChartContainer.astro`). The tint and the lines are both the hue's token at reduced
 * strength, so the difference from a solid bar never rests on colour alone.
 */
export interface BarPattern {
  id: string;
  hue: BarHue;
  /** The fill strength of the tint under the lines. */
  tint: number;
  /** The strength of the lines. */
  line: number;
  /** The side of the repeating tile, in user units. */
  size: number;
  lineWidth: number;
}

export function barHatchId(hue: BarHue): string {
  return `gmt-bar-${hue}-hatch`;
}

export function barHatch(
  hue: BarHue,
  overrides: Partial<Pick<BarPattern, "tint" | "line" | "lineWidth">> = {},
): BarPattern {
  return {
    id: barHatchId(hue),
    hue,
    tint: 0.12,
    line: 0.6,
    size: 7,
    lineWidth: 2,
    ...overrides,
  };
}

/** The axes of a horizontal bar chart: a linear count with a grid, one band per library. */
export const horizontalBarScales = {
  x: { scale: scaleLinear, nice: true, grid: true },
  y: { scale: scaleBand, padding: 0.2 },
};

export function withTooltip(
  extension: ChartTooltipExtension | undefined,
  content: (datum: unknown) => ChartTooltipContent,
): { tooltip?: TooltipOption } {
  if (!extension) return {};
  return {
    tooltip: {
      use: extension,
      ...chartTooltipMotion(),
      content: (points: readonly ChartPoint<unknown>[]) =>
        content(points[0]?.datum),
    } as TooltipOption,
  };
}

// ---------------------------------------------------------------------------
// The shape of a registered chart
// ---------------------------------------------------------------------------

export interface BarChart {
  ariaLabel: string;
  idPrefix: string;
  width: number;
  height: number;
  gradients: readonly BarGradient[];
  /** Hatches the chart's shaded marks refer to, declared as page-level patterns. */
  patterns: readonly BarPattern[];
  /** Widened to the runtime's untyped definition so every chart shares a caller. */
  definition: (tooltip?: ChartTooltipExtension) => ChartDefinition;
}

/**
 * The chart drawn once to SVG with no tooltip: the build's no-JS fallback, and what the tests read.
 * A narrower `width` keeps the chart's proportions, as the page's container does.
 */
export function renderBarChartSvg(
  chart: BarChart,
  width = chart.width,
): string {
  const runtime = createChartRuntime();
  try {
    const scene = runtime.render(chart.definition(), {
      width,
      height: Math.round((width * chart.height) / chart.width),
    });
    return renderChartSvg(scene, {
      ariaLabel: chart.ariaLabel,
      idPrefix: chart.idPrefix,
    });
  } finally {
    runtime.destroy();
  }
}

// ---------------------------------------------------------------------------
// Marks that paint but are never a focus target
// ---------------------------------------------------------------------------

type AnyMark = ChartMark<any, any, any, any, any, any, any>;

/**
 * A mark that paints but is never a focus target. A built-in `text` mark
 * always emits an interaction point at its offset label origin, and the
 * chart's focus draws a ring on every point sharing the hovered x — so each
 * label under a station (time, city, date, badges) grew a ring of its own.
 * Labels describe a station or leg; the dot, link or bar beside them is the
 * target and carries the tooltip. Per the library's custom-marks guide,
 * decorative geometry emits no points, so this drops them along with each
 * node's hit-test link.
 */
export function decorative<TMark extends AnyMark>(mark: TMark): TMark {
  return {
    ...mark,
    initialize: (context) => {
      const init = mark.initialize(context);
      const render = init.render;
      if (!render) return init;
      return {
        ...init,
        render: (renderContext) => {
          const scene = render(renderContext);
          return {
            ...scene,
            points: [],
            nodes: scene.nodes.map((node) =>
              "interaction" in node && node.interaction
                ? ({ ...node, interaction: undefined } as SceneNode)
                : node,
            ),
          };
        },
      };
    },
  };
}
