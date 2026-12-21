/**
 * figureVisual: draws each kind of `FigureVisual` (`data/clock-change-figure.ts`) from the kit.
 * A visual is data; here it becomes bars (a static TanStack chart, its values written on the
 * bars), lanes (`timeline`), a code frame of real calls, plates, a table, or a pair of maps
 * (`split-map.ts`). Adding a kind is a
 * row here, a union member there, and a branch of `visualMarkdown`.
 *
 * Also the one home of `run`: text parts as HTML, a path on this site going under the site's base.
 */
import type { FigureVisual } from "~/data/clock-change-figure";
import {
  partsHtml,
  type KeyBlock,
  type KeyPart,
} from "~/data/clock-change-text";
import { formatValue } from "~/lib/punctuality-widgets";
import { withBase } from "~/lib/site";
import { chartKey } from "../../builders/chart-key";
import { codeFrame } from "../../builders/code-frame";
import { html, raw, type SafeHtml } from "../../builders/html";
import { plates } from "../../builders/plates";
import { swatch } from "../../builders/swatch";
import { table } from "../../builders/table";
import { axis, lane, mark, tick, valueLabel } from "../../builders/timeline";
import { callLines } from "../gnss/call-lines";
import { pager, pageTitle } from "../../builders/pager";
import { splitMap } from "./split-map";

/** A path on this site goes under the site's base; an absolute address is left as written. */
const resolve = (value: string): string =>
  value.startsWith("/") ? withBase(value) : value;

/** Text parts as HTML: code as chips, links as anchors. */
export const run = (parts: readonly KeyPart[]): SafeHtml =>
  raw(partsHtml([...parts], resolve));

type Kind<K extends FigureVisual["kind"]> = Extract<FigureVisual, { kind: K }>;

/** The share of a lane the longest bar fills; the rest holds its value. */
const BAR_FILL = 0.9;

/** One lane for each row, a bar as long as its value and the value after it: HTML, so its text
 * is the kit's chart text at every width, and a row is a lane's height. */
function bars(visual: Kind<"bars">): SafeHtml {
  const max = Math.max(1, ...visual.rows.map((row) => row.value));
  return html`${visual.rows.map((row) => {
    const at = (row.value / max) * BAR_FILL;
    return lane(
      { label: row.label },
      html`${mark({ label: `${row.label}: ${row.value} ${visual.unit}`, at: 0, span: at })}${valueLabel({ text: String(row.value), at, from: true })}`,
    );
  })}`;
}

/** The key under a visual that draws more than one colour or fill; none when it has no key. */
const keyOf = (key: Kind<"lanes">["key"]): SafeHtml | "" =>
  key && key.length > 0 ? chartKey(key) : "";

function lanes(visual: Kind<"lanes">): SafeHtml {
  const drawn = html`${visual.rows.map((row) =>
    lane(
      { label: row.label, ...(row.row === undefined ? {} : { row: row.row }) },
      row.marks.map((m) => mark(m)),
    ),
  )}${axis(visual.ticks.map((t) => tick({ ...t, end: t.at >= 1 })))}`;
  const chart = visual.id
    ? html`<div id="${visual.id}" data-rows>${drawn}</div>`
    : drawn;
  return html`${chart}${keyOf(visual.key)}`;
}

/** Each call with its result as a comment, in one frame. */
function calls(visual: Kind<"calls">): SafeHtml {
  const lines = visual.calls.map((call) => {
    const result = formatValue(call.result);
    const { code, plain } = callLines([call]);
    return { html: html`${code} // ${result}`, plain: `${plain} // ${result}` };
  });
  return codeFrame({
    label: visual.label,
    copyText: lines.map((line) => line.plain).join("\n"),
    code: html`${lines.map((line) => html`${line.html}\n`)}`,
  });
}

function tableOf(visual: Kind<"table">): SafeHtml {
  const key = (i: number): string => `c${i}`;
  return table({
    caption: visual.caption,
    stack: true,
    columns: visual.columns.map((column, i) => ({
      key: key(i),
      header: column.header,
      align: column.align ?? "start",
      numeric: column.numeric ?? false,
    })),
    rows: visual.rows.map((cells) =>
      Object.fromEntries(cells.map((parts, i) => [key(i), run(parts)])),
    ),
  });
}

/**
 * A table with one Position column: the position a source takes, named beside a marker in that
 * position's series colour (series 1 to 4, in the order of `stances`), so the finding keeps the
 * width. The plates that count the positions use the same colours.
 */
const STANCE_SERIES = [1, 2, 3, 4] as const;

function stances(visual: Kind<"stances">): SafeHtml {
  return table({
    caption: visual.caption,
    stack: true,
    rowHeader: "name",
    columns: [
      { key: "name", header: "Source", align: "start", numeric: false },
      { key: "what", header: "What it is", align: "start", numeric: false },
      { key: "finding", header: "Finding", align: "start", numeric: false },
      { key: "position", header: "Position", align: "start", numeric: false },
    ],
    rows: visual.rows.map((row) => ({
      name: run([row.name]),
      what: row.what,
      finding: run(row.finding),
      position: html`${swatch({ series: STANCE_SERIES[row.stance] })} ${visual.stances[row.stance]}`,
    })),
  });
}

/** A pager with a page for each part; the first shows. */
function pages(visual: Kind<"pages">): SafeHtml {
  return pager(
    visual.label,
    visual.pages.map((page) => ({
      label: page.label,
      ...(page.row === undefined ? {} : { row: page.row }),
      body: html`${pageTitle(page.label)}${page.visuals.map(figureVisual)}${(page.blocks ?? []).map(figureBlock)}`,
    })),
    visual.drives === undefined ? {} : { drives: visual.drives },
  );
}

const DRAW: { [K in FigureVisual["kind"]]: (visual: Kind<K>) => SafeHtml } = {
  bars,
  lanes,
  calls,
  plates: (visual) => html`${plates(visual.plates)}${keyOf(visual.key)}`,
  table: tableOf,
  stances,
  pages,
  "split-map": splitMap,
};

export function figureVisual(visual: FigureVisual): SafeHtml {
  return (DRAW[visual.kind] as (visual: FigureVisual) => SafeHtml)(visual);
}

/** One block of a card or figure: a paragraph, a list, or a visual. */
export function figureBlock(block: KeyBlock): SafeHtml {
  if (block.kind === "p") return html`<p>${run(block.parts)}</p>`;
  if (block.kind === "visual") return figureVisual(block.visual);
  return html`<ol>${block.items.map((item) => html`<li>${run(item)}</li>`)}</ol>`;
}
