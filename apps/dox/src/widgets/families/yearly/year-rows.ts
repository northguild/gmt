/**
 * The table of a year tool's result rows (Leap-Day Birthday, Lunar Birthday): the captioned
 * table, and the held date, word and verdict cells that sit in it. Every cell reserves the widest
 * text it can say, so the table never changes size while the reader drags the year.
 *
 * The shared layer holds no content: the caption, the headers, the words and the sample strings
 * are the tool's.
 */
import {
  html,
  table,
  type Column,
  type HtmlValue,
  type SafeHtml,
} from "../../builders";
import { reservedText } from "../holiday/reserved-text";
import { SIGNAL_TEXT } from "../holiday/signal-plates";
import styles from "./year-rows.module.css";
import verdictStyles from "./year-verdict.module.css";

/** A date cell: the library's date, or NO SIGNAL (amber, bracketed) when `value` is `null`. */
export function heldDate(
  value: string | null,
  samples: readonly string[],
): SafeHtml {
  return html`<span class="${verdictStyles.date}"
    >${reservedText({
      text: value ?? SIGNAL_TEXT,
      state: value === null ? "signal" : "live",
      samples: [...samples, SIGNAL_TEXT],
    })}</span
  >`;
}

/** A word in a slot sized by the longest of `words`, hidden when `word` is `null`. */
export function heldWord(
  word: string | null,
  words: readonly string[],
): SafeHtml {
  return html`<span class="${styles.word}"
    >${reservedText({
      text: word ?? "",
      state: word === null ? "off" : "live",
      samples: words,
    })}</span
  >`;
}

/** A verdict: its word in a box with a bottom edge that paints (hatch, word) when `moved`. */
export function verdictCell(
  word: string | null,
  words: readonly string[],
  moved: boolean,
): SafeHtml {
  return html`<span
    class="${moved ? `${verdictStyles.verdict} ${verdictStyles.moved}` : verdictStyles.verdict}"
    >${heldWord(word, words)}</span
  >`;
}

/** A held date over a held word. */
export function heldPair(date: SafeHtml, word: SafeHtml): SafeHtml {
  return html`<span class="${styles.pair}">${date}${word}</span>`;
}

interface YearTableOptions<K extends string> {
  caption: string;
  columns: readonly Column<K>[];
  rows: readonly Record<K, HtmlValue>[];
  /** The column that holds the year, the row header. */
  rowHeader: K;
  /** One width for each column; the others share what is left. */
  widths: readonly (string | null)[];
  /** The row marked `aria-current`, for a table whose first reading stands out. */
  currentRow?: number;
  /** The header row stays in view in a scrolling box (`table`'s `pinHead`). */
  pinHead?: boolean;
}

/**
 * The year table: fixed columns, so a cell's text never moves a column edge. Its dates and words
 * do not wrap, so a narrow box gives them the tightest padding.
 */
export function yearTable<K extends string>(o: YearTableOptions<K>): SafeHtml {
  return table<K>({
    ...o,
    layout: "fixed",
    tight: true,
    gate: "grid",
  });
}

/** `count` rows with no result, so a table is laid out before the library loads. */
export function blankRows<Row>(count: number, blank: Row): Row[] {
  return Array.from({ length: count }, () => blank);
}
