/**
 * dayGrid: a year drawn as one row per month and one cell per day. Every row draws `columns`
 * cells; a row with fewer days leaves the rest blank, so a row that grows by a day changes the
 * attributes of a cell and nothing else. The cells carry no number: a header of day numbers is
 * thinned by `thinDayNumbers`, and every row keeps its label.
 *
 * A grid whose columns are not numbers, such as the days of a week, passes `columnLabels`: the
 * header shows them, never thinned, the list uses them, and a cell keeps one height.
 *
 * A mark can carry a `shape`, drawn inside its cell, for a tool that keys its days by shape; a
 * row can carry a `row` name, which a pager that drives the grid reads.
 *
 * The grid is `role="img"` with a label, and a list of every mark follows it (row, day and word)
 * because the image hides the cells from a screen reader. A mark is a pattern and a word, never a
 * colour alone: solid for the chosen day, a ring for the first day of the year, hatch for a
 * marked day, a diagonal half fill for a partial one, which reads in the smallest cell. The legend lists the patterns the tool passes, so it never changes a box.
 *
 * `paintDayGrid` repaints the same elements, so a drag costs no layout beyond the panel.
 */
import { html, setHtml, type SafeHtml } from "../../builders/html";
import { thinTickLabels } from "~/lib/label-fit";
import styles from "./day-grid.module.css";

/**
 * Which pattern a mark takes. `absent` dashes a cell that is no day of its row but keeps its
 * room; `shape` adds no pattern and is read by the mark's `shape`.
 */
type DayGridKey =
  | "chosen"
  | "first"
  | "marked"
  | "partial"
  | "absent"
  | "shape";

interface DayGridMark {
  /** The day in its row, counted from 1. */
  readonly day: number;
  readonly key: DayGridKey;
  /** What the mark is, in words, for the list a screen reader steps through. */
  readonly word: string;
  /** A drawing inside the cell, hidden with it from assistive technology. */
  readonly shape?: SafeHtml;
  /** `false` keeps the mark off the screen-reader list, for a day whose other mark already names it. */
  readonly listed?: false;
}

export interface DayGridRow {
  readonly label: string;
  /** The `data-row` value a pager lights the row by; none where no pager does. */
  readonly row?: string;
  /** How many of the row's cells are days; the rest are blank. */
  readonly days: number;
  /** The first cell that is a day, counted from 1: the cells before it are blank. */
  readonly from?: number;
  /** The number a cell is called in the list is its column plus this, so a row of years names its years. */
  readonly base?: number;
  /** The first row on the far side of an edge the tool names: it draws a thin divider above it. */
  readonly since?: boolean;
  /** Text after the row's last cell, such as how many days it has. */
  readonly end?: string;
  readonly marks: readonly DayGridMark[];
}

export interface DayGridOptions {
  /** The element's id, from the tool's `idScope`. */
  readonly part: string;
  readonly label: string;
  /** The cells in every row: the longest row's days. */
  readonly columns: number;
  readonly rows: readonly DayGridRow[];
  /** The patterns this tool uses, one to four, each with its word; a tool with its own key omits it. */
  readonly legend?: readonly (readonly [DayGridKey, string])[];
  /** What a cell is, for the screen-reader list: "day" or "year". */
  readonly unit: string;
  /** The only day numbers to show once they cannot all fit, such as 1, 10, 20 and 30. Without
   *  them the numbers are thinned to as many as fit. */
  readonly anchors?: readonly number[];
  /** One name per column, shown in the header in place of the numbers, and never thinned. The
   *  list names a mark's column by it, and `anchors` is ignored. */
  readonly columnLabels?: readonly string[];
  /** In a narrow box each row's cells go on a line of their own, under its label and `end`. */
  readonly stack?: boolean;
  /** In a narrow box each row label shows its first three letters; the list keeps it whole. */
  readonly shortLabels?: boolean;
}

const marksOf = (row: DayGridRow, day: number): string =>
  row.marks
    .filter((m) => m.day === day)
    .map((m) => m.key)
    .join(" ");

const shapeOf = (row: DayGridRow, day: number): SafeHtml | undefined =>
  row.marks.find((m) => m.day === day && m.shape !== undefined)?.shape;

/** A mark's pattern as a swatch, for a tool that writes its own key. */
export const daySwatch = (key: DayGridKey): SafeHtml =>
  html`<span class="${styles.swatch}" data-marks="${key}" aria-hidden="true"></span>`;

/** Whether the cell is no day of its row: before `from` or past `days`. */
const isBlank = (row: DayGridRow, day: number): boolean =>
  day > row.days || day < (row.from ?? 1);

const cell = (row: DayGridRow, day: number): SafeHtml => {
  const marks = marksOf(row, day);
  return html`<span class="${styles.cell}"
    ><span
      class="${styles.face}"
      data-face
      ${isBlank(row, day) ? html`data-blank` : ""}
      ${marks === "" ? "" : html`data-marks="${marks}"`}
      >${shapeOf(row, day) ?? ""}</span
    ></span
  >`;
};

const listText = (
  row: DayGridRow,
  mark: DayGridMark,
  { unit, columnLabels }: Pick<DayGridOptions, "unit" | "columnLabels">,
): string => {
  const column =
    columnLabels?.[mark.day - 1] ?? `${unit} ${mark.day + (row.base ?? 0)}`;
  return `${row.label}, ${column}: ${mark.word}`;
};

/** The marks the list names: a mark that says `listed: false` leaves the list. */
const listedMarks = (row: DayGridRow): DayGridMark[] =>
  row.marks.filter((mark) => mark.listed !== false);

const markedList = (o: DayGridOptions): SafeHtml =>
  html`${o.rows.flatMap((row) =>
    listedMarks(row).map((mark) => html`<li>${listText(row, mark, o)}</li>`),
  )}`;

/** A column's header: its own name, or its number, which `thinDayNumbers` may hide. */
const headCell = (o: DayGridOptions, n: number): SafeHtml => {
  const name = o.columnLabels?.[n - 1];
  return html`<span class="${styles.cell}"
    >${
      name === undefined
        ? html`<span
          class="${styles.number}"
          data-number
          ${n === 1 ? html`data-keep` : ""}
          ${o.anchors?.includes(n) === true ? html`data-anchor` : ""}
          >${String(n)}</span
        >`
        : html`<span class="${styles.number}" data-column>${name}</span>`
    }</span
  >`;
};

const endText = (text: string): SafeHtml =>
  html`<span class="${styles.end}" data-end>${text}</span>`;

export function dayGrid(o: DayGridOptions): SafeHtml {
  const ends = o.rows.some((row) => row.end !== undefined);
  const days = Array.from({ length: o.columns }, (_, i) => i + 1);
  return html`<div class="${styles.grid}" id="${o.part}" data-day-grid${o.stack === true ? html` data-stack` : ""}${o.shortLabels === true ? html` data-short-labels` : ""}${o.columnLabels === undefined ? "" : html` data-labelled`}>
    <div class="${styles.picture}" role="img" aria-label="${o.label}">
      <div class="${styles.row}" aria-hidden="true" data-numbers>
        <span class="${styles.name}"></span
        ><span class="${styles.cells}"
          >${days.map((n) => headCell(o, n))}</span
        >${ends ? endText("") : ""}
      </div>
      ${o.rows.map(
        (row) =>
          html`<div class="${styles.row}" data-row${row.row === undefined ? "" : html`="${row.row}"`}${row.since === true ? html` data-since` : ""}>
            <span class="${styles.name}">${row.label}</span
            ><span class="${styles.cells}"
              >${days.map((n) => cell(row, n))}</span
            >${ends ? endText(row.end ?? "") : ""}
          </div>`,
      )}
      ${
        o.legend === undefined
          ? ""
          : html`<ul class="${styles.legend}" aria-hidden="true">
            ${o.legend.map(
              ([key, word]) =>
                html`<li class="${styles.item}">${daySwatch(key)}${word}</li>`,
            )}
          </ul>`
      }
    </div>
    <ul class="${styles.marked}" aria-label="Marked days" data-marked>
      ${markedList(o)}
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
  o: Pick<DayGridOptions, "label" | "rows" | "unit" | "columnLabels">,
): void {
  const grid = gridOf(root);
  if (grid === null) return;
  grid.querySelector("[role=img]")!.setAttribute("aria-label", o.label);
  grid.querySelectorAll("[data-column]").forEach((head, i) => {
    head.textContent = o.columnLabels?.[i] ?? "";
  });
  const rowEls = grid.querySelectorAll<HTMLElement>("[data-row]");
  o.rows.forEach((row, i) => {
    const el = rowEls[i];
    if (el === undefined) return;
    const name = el.firstElementChild!;
    if (name.textContent !== row.label) name.textContent = row.label;
    el.setAttribute("data-row", row.row ?? "");
    const end = el.querySelector("[data-end]");
    if (end !== null && end.textContent !== (row.end ?? "")) {
      end.textContent = row.end ?? "";
    }
    el.toggleAttribute("data-since", row.since === true);
    el.querySelectorAll("[data-face]").forEach((face, d) => {
      face.toggleAttribute("data-blank", isBlank(row, d + 1));
      const marks = marksOf(row, d + 1);
      if (marks === "") face.removeAttribute("data-marks");
      else face.setAttribute("data-marks", marks);
      const shape = shapeOf(row, d + 1) ?? html``;
      if (face.innerHTML !== shape.value) setHtml(face as HTMLElement, shape);
    });
  });
  const list = grid.querySelector("[data-marked]")!;
  list.replaceChildren(
    ...o.rows.flatMap((row) =>
      listedMarks(row).map((mark) => {
        const item = document.createElement("li");
        item.textContent = listText(row, mark, o);
        return item;
      }),
    ),
  );
}

/**
 * Hide the day numbers that would collide, keeping day 1. A grid with `anchors` shows exactly
 * those once any number would collide. Call it after a paint and when the grid's width changes.
 * Returns which numbers stayed, or `null` when the grid has no layout.
 */
export function thinDayNumbers(root: Element): boolean[] | null {
  const header =
    gridOf(root)?.querySelector<HTMLElement>("[data-numbers]") ?? null;
  if (header === null) return null;
  const fitted = thinTickLabels(header, "[data-number]");
  const numbers = [...header.querySelectorAll<HTMLElement>("[data-number]")];
  if (
    fitted === null ||
    fitted.every(Boolean) ||
    !numbers.some((n) => n.hasAttribute("data-anchor"))
  ) {
    return fitted;
  }
  return numbers.map((n) => {
    n.hidden = !n.hasAttribute("data-anchor");
    return !n.hidden;
  });
}

/**
 * Make a grid `dayGrid` drew pressable: a press on a day calls `onCell` with the cell's row and
 * column (from 0), a blank cell calls nothing, and the day numbers are thinned now and whenever the
 * grid's width changes. Every listener ends with `signal`. Returns the thinning, to call after a
 * paint.
 */
export function wireDayGrid(
  grid: HTMLElement,
  signal: AbortSignal,
  onCell: (row: number, column: number) => void,
): () => void {
  grid.setAttribute("data-pressable", "");
  const thin = (): void => void thinDayNumbers(grid);
  const resizing = new ResizeObserver(thin);
  resizing.observe(grid);
  signal.addEventListener("abort", () => resizing.disconnect(), { once: true });
  grid.addEventListener(
    "click",
    (e) => {
      if (!(e.target instanceof Element)) return;
      const face = e.target.closest<HTMLElement>("[data-face]");
      const rowEl = e.target.closest<HTMLElement>("[data-row]");
      if (face === null || rowEl === null || face.hasAttribute("data-blank")) {
        return;
      }
      onCell(
        [...grid.querySelectorAll("[data-row]")].indexOf(rowEl),
        [...rowEl.querySelectorAll("[data-face]")].indexOf(face),
      );
    },
    { signal },
  );
  return thin;
}
