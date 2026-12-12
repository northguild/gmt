/**
 * The shape of a figure and of a visual, and the Markdown twin of both. A figure reads: the
 * takeaway in words, then the visual, then the details, then its sources and one caption line.
 * A visual is data only (no HTML), so the twin can print it: a table, or fenced code for calls.
 *
 * `widgets/families/clockcheck/figure-visuals.ts` draws each visual kind; adding a kind is one
 * union member here, one row there and one branch of `visualMarkdown`. Nothing here names a page
 * or a place.
 */
import type { EdiCall } from "~/lib/edi-widgets";
import { callArgsPlain, formatValue } from "~/lib/punctuality-widgets";
import type { Plate } from "~/widgets/builders/plates";
import type {
  TimelinePattern,
  TimelineSeries,
} from "~/widgets/builders/timeline";
import {
  partsMarkdown,
  type KeyBlock,
  type KeyCard,
  type KeyPart,
} from "./clock-change-text";

export interface BarRow {
  label: string;
  value: number;
}

export interface LaneMark {
  /** Position on the lane, 0 to 1. */
  at: number;
  /** Width, 0 to 1; omitted for a point. */
  span?: number;
  series: TimelineSeries;
  pattern?: TimelinePattern;
  /** What a screen reader hears. */
  label: string;
}

export interface LaneRow {
  /** The lane's drawn name. */
  label: string;
  /** What a pager's page points at, so the lane stands out while that page shows. */
  row?: string;
  marks: LaneMark[];
}

/** One entry of a visual's key: a series, its pattern and what they mean, in plain words. */
interface KeyEntry {
  series: TimelineSeries;
  pattern?: TimelinePattern;
  words: string;
}

/** A drawn area of a map: its key and its outline as SVG path data, in the drawing's units. */
export interface MapArea {
  key: string;
  d: string;
}

/** A region of a split map: its name, the zones that cover it, and where its count is written. */
export interface MapRegion extends MapArea {
  name: string;
  /** Keys of the map's `zones`, sorted. */
  zones: readonly string[];
  at: readonly [x: number, y: number];
}

/** The regions two or more zones cover, most zones first, then by name. */
export const splitRegions = (map: {
  regions: readonly MapRegion[];
}): MapRegion[] =>
  map.regions
    .filter((region) => region.zones.length > 1)
    .sort(
      (a, b) => b.zones.length - a.zones.length || a.name.localeCompare(b.name),
    );

interface TableColumn {
  header: string;
  align?: "start" | "end";
  numeric?: boolean;
}

interface TableVisual {
  kind: "table";
  caption: string;
  columns: TableColumn[];
  rows: KeyPart[][][];
}

export type FigureVisual =
  /** One bar for each row; `unit` is the word after a value ("zones"). */
  | { kind: "bars"; label: string; unit: string; rows: BarRow[] }
  /** Lanes on one shared scale, with labelled ticks. */
  | {
      kind: "lanes";
      label: string;
      /** The id a pager's `drives` names. */
      id?: string;
      rows: LaneRow[];
      ticks: { at: number; label: string }[];
      key?: KeyEntry[];
    }
  /** Real calls, each with its result. */
  | { kind: "calls"; label: string; calls: EdiCall[] }
  | { kind: "plates"; label: string; plates: Plate[]; key?: KeyEntry[] }
  | TableVisual
  /**
   * Two maps of one drawing: the zones as they are (`today`), and each region cut along the zones
   * that cover it (`alone`), every piece a zone of its own. A split region's count is written at
   * its `at`, and the line under the maps names each one, so colour never carries the split alone.
   */
  | {
      kind: "split-map";
      /** Unique on the page: the shapes are defined once under it and drawn in both maps. */
      id: string;
      label: string;
      width: number;
      height: number;
      /** The inset frames, `[[x0, y0], [x1, y1]]`. */
      frames: (readonly [
        readonly [number, number],
        readonly [number, number],
      ])[];
      zones: MapArea[];
      regions: MapRegion[];
      /** Each map's title, its count in words. */
      today: string;
      alone: string;
      /** What a region is called in the count line's head and the twin's column ("State"). */
      regionWord: string;
    }
  /**
   * One row for each source and the named position it takes (`stance` indexes `stances`). There
   * are four positions, one for each series colour. The Markdown twin prints the position's name
   * in a Position column.
   */
  | {
      kind: "stances";
      caption: string;
      stances: readonly [string, string, string, string];
      rows: {
        name: KeyPart;
        what: string;
        finding: KeyPart[];
        stance: 0 | 1 | 2 | 3;
      }[];
    }
  /**
   * One place with a page for each of several parts, one shown at a time. `twin` is the table the
   * Markdown twin prints in place of the pager. `drives` is the id of the visual whose lane
   * (`row`) stands out for the page that shows.
   */
  | {
      kind: "pages";
      label: string;
      drives?: string;
      pages: {
        label: string;
        row?: string;
        visuals: FigureVisual[];
        blocks?: KeyBlock[];
      }[];
      twin: TableVisual;
    };

export interface ImplicationFigure {
  id: string;
  heading: string;
  /** The headline number, in words. */
  takeaway: KeyPart[];
  /** One visual, or two (a row of plates and a code frame). */
  visuals: readonly FigureVisual[];
  /** Lines of 70 characters or fewer. */
  details: KeyBlock[];
  sources: KeyPart[];
  /** The data version and the functions: "tz 2026e · ICU 78.3 · `hasDaylightSaving`". */
  caption: KeyPart[];
}

const cell = (text: string): string => text.replace(/\|/g, "\\|");

const mdTable = (head: string[], rows: string[][]): string[] => [
  `| ${head.map(cell).join(" | ")} |`,
  `| ${head.map(() => "---").join(" | ")} |`,
  ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`),
  "",
];

/** "Key: solid, a; hatched, b." for a visual that has one. */
const keyLine = (key: readonly KeyEntry[] | undefined): string[] =>
  key === undefined || key.length === 0
    ? []
    : [
        `Key: ${key.map((e) => `${PATTERN_WORD[e.pattern ?? "solid"]}, ${e.words}`).join("; ")}.`,
        "",
      ];

const PATTERN_WORD: Record<TimelinePattern, string> = {
  solid: "solid",
  hatch: "hatched",
  cross: "crossed",
  outline: "outlined",
  dotted: "dotted",
};

/** The twin of one visual: a table, or fenced code for calls. */
export function visualMarkdown(visual: FigureVisual): string[] {
  switch (visual.kind) {
    case "bars":
      return mdTable(
        [visual.label, visual.unit],
        visual.rows.map((row) => [row.label, String(row.value)]),
      );
    case "lanes":
      return [
        ...keyLine(visual.key),
        ...mdTable(
          [visual.label, "Marks"],
          visual.rows.map((row) => [
            row.label,
            row.marks.map((mark) => mark.label).join("; ") || "none",
          ]),
        ),
      ];
    case "plates":
      return [
        ...keyLine(visual.key),
        ...mdTable(
          [visual.label, "Value", "Detail"],
          visual.plates.map((plate) => [
            plate.caption,
            plate.value ?? "no result",
            plate.lines.join("; "),
          ]),
        ),
      ];
    case "pages":
      return visualMarkdown(visual.twin);
    case "split-map":
      return [
        `${visual.today}. ${visual.alone}.`,
        "",
        ...mdTable(
          [visual.regionWord, "Zones"],
          splitRegions(visual).map((region) => [
            region.name,
            String(region.zones.length),
          ]),
        ),
      ];
    case "stances":
      return mdTable(
        ["Source", "What it is", "Finding", "Position"],
        visual.rows.map((row) => [
          partsMarkdown([row.name]),
          row.what,
          partsMarkdown(row.finding),
          visual.stances[row.stance],
        ]),
      );
    case "table":
      return mdTable(
        visual.columns.map((column) => column.header),
        visual.rows.map((row) => row.map((parts) => partsMarkdown(parts))),
      );
    case "calls":
      return [
        "```js",
        ...visual.calls.map(
          (call) =>
            `${call.fn}(${callArgsPlain(call.args)}) // ${formatValue(call.result)}`,
        ),
        "```",
        "",
      ];
  }
}

const blockMarkdown = (block: KeyBlock): string[] => {
  if (block.kind === "p") return [partsMarkdown(block.parts), ""];
  if (block.kind === "visual") return visualMarkdown(block.visual);
  return [
    ...block.items.map((item, i) => `${i + 1}. ${partsMarkdown(item)}`),
    "",
  ];
};

/** The cards of a section as Markdown, for the `.md` twin and the llms files. */
export function keyPointsMarkdown(
  cards: readonly KeyCard[],
  heading: string,
): string {
  return [
    "",
    `## ${heading}`,
    "",
    ...cards.flatMap((card) => [
      `### ${card.heading}`,
      "",
      ...card.blocks.flatMap(blockMarkdown),
    ]),
  ].join("\n");
}

/** The figures of a section as Markdown: one `###` each, every visual as a table or code. */
export function figuresMarkdown(
  figures: readonly ImplicationFigure[],
  heading?: string,
  note: readonly KeyPart[] = [],
): string {
  return [
    "",
    ...(heading === undefined ? [] : [`## ${heading}`, ""]),
    ...figures.flatMap((figure) => [
      `### ${figure.heading}`,
      "",
      partsMarkdown(figure.takeaway),
      "",
      ...figure.visuals.flatMap(visualMarkdown),
      ...figure.details.flatMap(blockMarkdown),
      partsMarkdown(figure.sources),
      "",
      partsMarkdown(figure.caption),
      "",
    ]),
    ...(note.length > 0 ? [partsMarkdown(note), ""] : []),
  ].join("\n");
}
