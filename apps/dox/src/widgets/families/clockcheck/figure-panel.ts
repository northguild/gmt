/**
 * figurePanels: a bordered panel for each figure of a dated clock-change checker: its title, the
 * takeaway in words, the visual, the details, the sources and one caption line.
 *
 * Each panel is its own container with two columns: the picture (bars, lanes, plates, tables) on
 * the left, and the words (calls, pages, details, sources) in the last column of the cards above
 * it, to the pixel (`figure-panel.module.css`). A figure with no picture gives the words the full
 * width, and one with nothing to say beside its picture (no details, no calls) gives the picture
 * the full width, its sources under it. Where the cards are one column, the two stack. A wide
 * visual (a pair of maps) comes first: across both columns where the cards are two, in the
 * picture's column where they are three, as there it holds both maps side by side.
 *
 * `layout: "stack"` puts the panels one under the other; `"pager"` shows one at a time, on tabs
 * named by each figure's heading. With a `heading` the panels sit in a section under an h2; with
 * none they are bare, for a caller that places them inside its own section.
 */
import type { ImplicationFigure } from "~/data/clock-change-figure";
import type { KeyPart } from "~/data/clock-change-text";
import { gateAttr } from "../../builders/gate";
import { html, type SafeHtml } from "../../builders/html";
import { figureBlock, figureVisual, run } from "./figure-visuals";
import styles from "./figure-panel.module.css";
import { pager } from "../../builders/pager";

interface FigurePanelsOptions {
  /** The h2 over the panels. Left out, the panels are bare. */
  heading?: string;
  /** The line that ends the panels: how the figures were made. */
  note?: readonly KeyPart[];
  layout: "stack" | "pager";
  /** The pager's name (its live region and its buttons). */
  label?: string;
}

const WORDS: ReadonlySet<string> = new Set(["calls", "pages"]);
const WIDE: ReadonlySet<string> = new Set(["split-map"]);

const panel = (figure: ImplicationFigure): SafeHtml => {
  const wide = figure.visuals.filter((visual) => WIDE.has(visual.kind));
  const picture = figure.visuals.filter(
    (visual) => !WORDS.has(visual.kind) && !WIDE.has(visual.kind),
  );
  const words = figure.visuals.filter((visual) => WORDS.has(visual.kind));
  // A pager reads as one unit (title, numbers, list, dots), so the figure's general text comes
  // above it and never reads as part of the shown page. Code frames keep their text below.
  const paged = words.some((visual) => visual.kind === "pages");
  const details = figure.details.map(figureBlock);
  const beside = words.length > 0 || figure.details.length > 0;
  return html`<article class="${styles.panel}" ${gateAttr("figure")} id="${figure.id}" aria-labelledby="${figure.id}-title">
    <h3 class="${styles.heading}" id="${figure.id}-title">${figure.heading}</h3>
    <p class="${styles.takeaway}">${run(figure.takeaway)}</p>
    <div class="${styles.body}" data-picture="${picture.length > 0 ? "yes" : "no"}" data-words="${beside ? "yes" : "no"}" data-wide="${wide.length > 0 ? "yes" : "no"}">
      ${wide.length > 0 ? html`<div class="${styles.wide}">${wide.map(figureVisual)}</div>` : ""}
      ${
        picture.length > 0
          ? html`<div class="${styles.picture}">${picture.map(
              (visual) =>
                html`<div class="${styles.visual}">${figureVisual(visual)}</div>`,
            )}</div>`
          : ""
      }
      <div class="${styles.words}">${paged ? details : ""}${words.map(figureVisual)}${paged ? "" : details}<p class="${styles.sources}">${run(figure.sources)}</p></div>
    </div>
    <p class="${styles.caption}">${run(figure.caption)}</p>
  </article>`;
};

export function figurePanels(
  idPrefix: string,
  figures: readonly ImplicationFigure[],
  o: FigurePanelsOptions,
): SafeHtml {
  const titleId = `${idPrefix}-heading`;
  const panels =
    o.layout === "pager"
      ? pager(
          o.label ?? "Figures",
          figures.map((figure) => ({
            label: figure.heading,
            body: panel(figure),
          })),
          { named: true },
        )
      : html`<div class="${styles.grid}">${figures.map(panel)}</div>`;
  const note =
    (o.note?.length ?? 0) > 0
      ? html`<p class="${styles.note}">${run(o.note ?? [])}</p>`
      : "";
  return o.heading === undefined
    ? html`<div class="${styles.section}" ${gateAttr("figures")}>${panels}${note}</div>`
    : html`<section class="${styles.section}" ${gateAttr("figures")} aria-labelledby="${titleId}">
        <h2 class="${styles.title}" id="${titleId}">${o.heading}</h2>
        ${panels}${note}
      </section>`;
}
