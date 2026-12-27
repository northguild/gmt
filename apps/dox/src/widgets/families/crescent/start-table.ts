/**
 * startTable: the first days of one month, a row for each source or sequence, with the length of
 * the month. Three columns fit the narrowest phone, so the dates read down one column. The
 * helpers beside it write what stands in a cell. The caller gives every name and date.
 */
import { table } from "../../builders";
import { html, type SafeHtml } from "../../builders/html";
import styles from "./start-table.module.css";

/** A row's name: its letter in the chart, then what the letter stands for. */
export const lettered = (o: { letter: string; label: string }): SafeHtml =>
  html`<b class="${styles.letter}">${o.letter}</b> ${o.label}`;

/** Words that are an answer and not a date, such as `no date`: never amber. */
export const mutedCell = (text: string): SafeHtml =>
  html`<span class="${styles.muted}">${text}</span>`;

/** Words for text the library refused. */
export const signalCell = (text: string): SafeHtml =>
  html`<span class="${styles.signal}">${text}</span>`;

export function startTable(o: {
  caption: string;
  /** The first column's header: what a row is. */
  rowsAre: string;
  /** In a narrow box, write each row's length under its first day and drop the Days column. */
  daysUnder?: boolean;
  rows: readonly {
    name: SafeHtml;
    first: SafeHtml | string;
    days: SafeHtml | string;
  }[];
}): SafeHtml {
  const under = o.daysUnder === true;
  const rows = under
    ? o.rows.map((row) => ({
        ...row,
        first:
          row.days === ""
            ? row.first
            : html`${row.first}<span class="${styles.days}">${row.days} days</span>`,
      }))
    : o.rows;
  return html`<div class="${under ? `${styles.root} ${styles.under}` : styles.root}">${table(
    {
      caption: o.caption,
      layout: "fixed",
      widths: ["44%", "34%", "22%"],
      rowHeader: "name",
      columns: [
        { key: "name", header: o.rowsAre, align: "start", numeric: false },
        { key: "first", header: "First day", align: "start", numeric: true },
        { key: "days", header: "Days", align: "end", numeric: true },
      ],
      rows,
    },
  )}</div>`;
}
