/**
 * dayGrid: a year drawn as one row per month and one cell per day. Every row draws `columns`
 * cells; a row with fewer days leaves the rest blank, so a row that grows by a day changes the
 * attributes of a cell and nothing else. The cells carry no number: a header of day numbers is
 * thinned by `thinDayNumbers`, and every row keeps its label.
 *
 * The grid is `role="img"` with a label, and a list of every mark follows it (row, day and word)
 * because the image hides the cells from a screen reader. A mark is a pattern and a word, never a
 * colour alone: solid for the chosen day, a ring for the first day of the year, hatch for a
 * marked day. The legend always lists all three, so it never changes a box.
 *
 * `paintDayGrid` repaints the same elements, so a drag costs no layout beyond the panel.
 */
import { html, type SafeHtml } from "../../builders/html";
import { thinTickLabels } from "~/lib/label-fit";
import styles from "./day-grid.module.css";

/** Which pattern a mark takes. */
type DayGridKey = "chosen" | "first" | "marked";

interface DayGridMark {
  /** The day in its row, counted from 1. */
  readonly day: number;
  readonly key: DayGridKey;
  /** What the mark is, in words, for the list a screen reader steps through. */
  readonly word: string;
}

export interface DayGridRow {
  readonly label: string;
  /** How many of the row's cells are days; the rest are blank. */
  readonly days: number;
  readonly marks: readonly DayGridMark[];
}

export interface DayGridOptions {
  /** The element's id, from the tool's `idScope`. */
  readonly part: string;
  readonly label: string;
  /** The cells in every row: the longest row's days. */
  readonly columns: number;
  readonly rows: readonly DayGridRow[];
}

const LEGEND: ReadonlyArray<readonly [DayGridKey, string]> = [
  ["chosen", "Chosen day"],
  ["first", "First day of the year"],
  ["marked", "Marked day"],
];

const marksOf = (row: DayGridRow, day: number): string =>
  row.marks
    .filter((m) => m.day === day)
    .map((m) => m.key)
    .join(" ");

const cell = (row: DayGridRow, day: number): SafeHtml => {
  const marks = marksOf(row, day);
  return html`<span class="${styles.cell}"
    ><span
      class="${styles.face}"
      data-face
      ${day > row.days ? html`data-blank` : ""}
      ${marks === "" ? "" : html`data-marks="${marks}"`}
    ></span
  ></span>`;
};

const listText = (row: DayGridRow, mark: DayGridMark): string =>
  `${row.label}, day ${mark.day}: ${mark.word}`;

const markedList = (rows: readonly DayGridRow[]): SafeHtml =>
  html`${rows.flatMap((row) =>
    row.marks.map((mark) => html`<li>${listText(row, mark)}</li>`),
  )}`;

export function dayGrid(o: DayGridOptions): SafeHtml {
  const days = Array.from({ length: o.columns }, (_, i) => i + 1);
  return html`<div class="${styles.grid}" id="${o.part}" data-day-grid>
    <div class="${styles.picture}" role="img" aria-label="${o.label}">
      <div class="${styles.row}" aria-hidden="true" data-numbers>
        <span class="${styles.name}"></span
        ><span class="${styles.cells}"
          >${days.map(
            (n) =>
              html`<span class="${styles.cell}"
                ><span
                  class="${styles.number}"
                  data-number
                  ${n === 1 ? html`data-keep` : ""}
                  >${String(n)}</span
                ></span
              >`,
          )}</span
        >
      </div>
      ${o.rows.map(
        (row) =>
          html`<div class="${styles.row}" data-row>
            <span class="${styles.name}">${row.label}</span
            ><span class="${styles.cells}"
              >${days.map((n) => cell(row, n))}</span
            >
          </div>`,
      )}
      <ul class="${styles.legend}" aria-hidden="true">
        ${LEGEND.map(
          ([key, word]) =>
            html`<li class="${styles.item}">
              <span class="${styles.swatch}" data-marks="${key}"></span>${word}
            </li>`,
        )}
      </ul>
    </div>
    <ul class="${styles.marked}" aria-label="Marked days" data-marked>
      ${markedList(o.rows)}
    </ul>
  </div>`;
}

/** The grid inside `el`, or the one `el` is inside. */
const gridOf = (el: Element): HTMLElement | null =>
  el.closest<HTMLElement>("[data-day-grid]") ??
  el.querySelector<HTMLElement>("[data-day-grid]");

/**
 * Repaint a grid `dayGrid` drew, given the grid or any element around or inside it: the same
 * elements take new labels, blanks and marks, and no node is added or removed in the picture.
 * The row count and `columns` must be the ones it was drawn with; rows past the drawn ones are
 * ignored.
 */
export function paintDayGrid(
  root: Element,
  o: Pick<DayGridOptions, "label" | "rows">,
): void {
  const grid = gridOf(root);
  if (grid === null) return;
  grid.querySelector("[role=img]")!.setAttribute("aria-label", o.label);
  const rowEls = grid.querySelectorAll<HTMLElement>("[data-row]");
  o.rows.forEach((row, i) => {
    const el = rowEls[i];
    if (el === undefined) return;
    const name = el.firstElementChild!;
    if (name.textContent !== row.label) name.textContent = row.label;
    el.querySelectorAll("[data-face]").forEach((face, d) => {
      face.toggleAttribute("data-blank", d + 1 > row.days);
      const marks = marksOf(row, d + 1);
      if (marks === "") face.removeAttribute("data-marks");
      else face.setAttribute("data-marks", marks);
    });
  });
  const list = grid.querySelector("[data-marked]")!;
  list.replaceChildren(
    ...o.rows.flatMap((row) =>
      row.marks.map((mark) => {
        const item = document.createElement("li");
        item.textContent = listText(row, mark);
        return item;
      }),
    ),
  );
}

/**
 * Hide the day numbers that would collide, keeping day 1. Call it after a paint and when the
 * grid's width changes. Returns what `thinTickLabels` returns.
 */
export function thinDayNumbers(root: Element): boolean[] | null {
  const header =
    gridOf(root)?.querySelector<HTMLElement>("[data-numbers]") ?? null;
  return header === null ? null : thinTickLabels(header, "[data-number]");
}
