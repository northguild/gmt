/**
 * plates: a row of captioned results.
 *
 * A `<dl>`: each plate is a `<div>` holding a term (the caption) and its
 * definitions (the value, then the sub lines), so every number is read with its
 * name. The old row was `aria-hidden` with a hidden sentence beside it; this one
 * is the sentence.
 *
 * Two states, and they differ on purpose (invariant 7). `value: null` is the
 * library returning nothing for this plate: it keeps its box and reads
 * "no result" in the muted ink, with its lines blank. That is a plain empty
 * answer, not a signal-lost one, so it is never amber.
 *
 * A plate holds still: the caption and value reserve the widest text they can show
 * (`captions`, `samples`) in one grid cell, hidden, and the lines keep their height
 * when blank (invariant 14).
 */
import { gateAttr, type GateOption } from "./gate";
import { html, type SafeHtml } from "./html";
import styles from "./plates.module.css";

/** What a plate reads when the library returned nothing for it. */
export const NO_RESULT = "no result";

export interface Plate {
  /** The term. Required. */
  caption: string;
  /** The answer in words, or `null` for no result. */
  value: string | null;
  /** Sub lines, one definition each. They stay (blank) when the plate is empty. */
  lines: readonly string[];
  /**
   * The colour bar along the plate's bottom edge, never the text. `none` is a hairline, for a
   * plate whose colour would mean nothing.
   */
  series?: 1 | 2 | 3 | 4 | "none";
  /** A secondary result, at the smaller value size. */
  quiet?: boolean;
  /** A value and its unit are one unit: the value never wraps (words still do). */
  unbroken?: boolean;
  /** Every caption this plate can show, when the caption follows a choice. */
  captions?: readonly string[];
  /** The widest values it can show, to reserve their width. */
  samples?: readonly string[];
  /**
   * Values that are words and not a number (`inside an inserted second`). A word value is set
   * at the quiet size, and so is its reserved room, so a phrase the plate may never show does
   * not hold the height of a large number's wrap.
   */
  words?: readonly string[];
  /**
   * For each line, the longest texts it can show, to reserve their wrap. A line whose words
   * change with the reading (`read from GAL` against `as typed`) would otherwise wrap in a
   * narrow plate for one reading and not for the next. A line with nothing listed is not held.
   */
  lineSamples?: readonly (readonly string[] | undefined)[];
}

function ghosts(
  list: readonly string[],
  cls: string,
  words: readonly string[] = [],
): SafeHtml[] {
  return [...new Set(list)].map(
    (text) =>
      html`<span class="${words.includes(text) ? `${cls} ${styles.words}` : cls}" aria-hidden="true">${text}</span>`,
  );
}

function plate(p: Plate): SafeHtml {
  const empty = p.value === null;
  const words = p.words ?? [];
  return html`<div
    class="${styles.plate}"
    data-state="${empty ? "empty" : "live"}"
    data-series="${p.series ?? 1}"
    data-quiet="${String(p.quiet === true)}"
    style="--gmt-plate-rows: ${2 + p.lines.length}"
    ><dt class="${styles.caption}"
      ><span class="${styles.shown}">${p.caption}</span
      >${ghosts(p.captions ?? [], styles.ghost!)}</dt
    ><dd class="${styles.value}" ${p.unbroken === true ? html`data-unbroken="true"` : ""}
      ><span class="${p.value !== null && words.includes(p.value) ? `${styles.shown} ${styles.words}` : styles.shown}">${empty ? NO_RESULT : p.value}</span
      >${ghosts(p.samples ?? [], styles.ghost!, words)}</dd
    >${p.lines.map(
      (text, i) =>
        html`<dd class="${styles.line}"><span class="${styles.shown}">${empty ? "" : text}</span
          >${ghosts(p.lineSamples?.[i] ?? [], styles.ghost!)}</dd>`,
    )}</div
  >`;
}

export function plates(list: readonly Plate[], o: GateOption = {}): SafeHtml {
  return html`<dl class="${styles.root}" ${gateAttr(o.gate)}>${list.map(plate)}</dl>`;
}

/**
 * Writes new values and lines into the plates `plates` already put on the page, in place. Each
 * plate's state, value and lines change and no node is replaced, so a live readout never steals
 * focus or scroll. The shown span is the first child of each `dd`, as `plate()` writes it. The
 * caption is not written: it never follows the clock. `root` holds the `<dl>`; a plate with no
 * match in the list, or a list longer than the row, is left alone.
 */
export function paintPlates(root: ParentNode, list: readonly Plate[]): void {
  const row = root.querySelectorAll("dl > div");
  list.forEach((p, i) => {
    const el = row[i];
    if (el === undefined) return;
    const empty = p.value === null;
    el.setAttribute("data-state", empty ? "empty" : "live");
    const [, value, ...lines] = Array.from(el.children);
    const shown = value?.firstElementChild;
    if (shown) {
      const text = empty ? NO_RESULT : p.value!;
      if (shown.textContent !== text) shown.textContent = text;
      shown.classList.toggle(
        styles.words!,
        !empty && (p.words ?? []).includes(p.value!),
      );
    }
    p.lines.forEach((text, j) => {
      const line = lines[j]?.firstElementChild;
      const next = empty ? "" : text;
      if (line && line.textContent !== next) line.textContent = next;
    });
  });
}
