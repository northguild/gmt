/**
 * Javanese Month Starts' one picture: a row for each month, a column for each day counted from
 * the earliest start, and a mark for each first day in its count's identity with its name. Each
 * count keeps its own line of a row, so two that begin the same day stand one over the other.
 */
import { MONTHS } from "~/data/javanese-names";
import { html, patchHtml, type SafeHtml } from "~/widgets/builders/html";
import {
  COUNT_IDENTITY,
  countMark,
  type JavaneseCount,
} from "~/widgets/families/javanese/count-identity";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/javanese-month-starts.module.css";
import {
  MONTH_CODES,
  type JavaneseStartsFacts,
  type MonthReading,
  type StartReading,
} from "./javanese-month-starts-read";

/** The columns of a row: the earliest start and four days after, the widest a month can be. */
const DAYS = 5;

/** The counts in the order of a month's sources. */
export const SOURCE_COUNTS: readonly JavaneseCount[] = [
  "asapon",
  "aboge",
  "islamic",
];

/** Words a mark leaves out where its row is narrow. */
const long = (text: string): SafeHtml =>
  html`<span class="${styles.long}">${text}</span>`;

/** Whether the month's third start is the one the reader typed. */
export const isTyped = (facts: JavaneseStartsFacts, code: string): boolean =>
  facts.typed?.month === code && facts.typed.verdict.status === "accepted";

/** Whether the typed start changes this month's first day or length. */
export const isMoved = (facts: JavaneseStartsFacts, code: string): boolean =>
  facts.moves.some((m) => m.code === code && m.year === facts.year);

function markWords(
  count: JavaneseCount,
  month: MonthReading,
  facts: JavaneseStartsFacts,
): { shown: SafeHtml | string; said: string } {
  const { name } = COUNT_IDENTITY[count];
  if (count !== "islamic") return { shown: name, said: name };
  if (isTyped(facts, month.code)) {
    return {
      shown: html`${long("Rule, ")}typed`,
      said: `${name}, typed by you`,
    };
  }
  const start = month.sources[2]!.start;
  return month.computed !== "" && month.computed !== start
    ? {
        shown: html`${long("Rule, ")}moved`,
        said: `${name}, moved by your start`,
      }
    : { shown: html`${long("Islamic ")}rule`, said: name };
}

/** What stands on a count's line where it has no first day to mark. */
function lineWords(start: StartReading, name: string): SafeHtml {
  if (start.status === "refused") {
    return html`<span class="${styles.signal}">${name}: ${SIGNAL_TEXT}</span>`;
  }
  const why = start.status === "pending" ? "reading" : "no date";
  return html`<span class="${styles.muted}">${name}: ${why}${start.reason ? html`${long(`, ${start.reason}`)}` : ""}</span>`;
}

function marks(facts: JavaneseStartsFacts, month: MonthReading): SafeHtml[] {
  return month.sources.map((start, i) => {
    const count = SOURCE_COUNTS[i]!;
    const day = month.groups.find((g) => g.iso === start.start)?.at;
    if (day === undefined) {
      return html`<span class="${styles.words}" style="grid-row: ${i + 1}">${lineWords(start, COUNT_IDENTITY[count].name)}</span>`;
    }
    const { shown, said } = markWords(count, month, facts);
    return html`<span class="${styles.at}" role="img" aria-label="${said} ${start.start}" style="grid-row: ${i + 1}; grid-column: ${Math.min(day, DAYS - 1) + 1}">${countMark(count, shown, { begins: true })}</span>`;
  });
}

/** How far apart a month's first days are, `""` with fewer than two to compare. */
export function apartText(month: MonthReading): string {
  if (month.sources.filter((s) => s.start !== "").length < 2) return "";
  const apart = month.groups.at(-1)!.at;
  if (apart === 0) return "same day";
  return `${apart} ${apart === 1 ? "day" : "days"} apart`;
}

const rowName = (code: string, month: MonthReading | undefined): string => {
  const apart = month === undefined ? "" : apartText(month);
  return `${MONTHS.nameOf(code)}${apart === "" ? "" : `, ${apart}`}`;
};

const monthIn = (
  facts: JavaneseStartsFacts | null,
  code: string,
): MonthReading | undefined => facts?.months.find((m) => m.code === code);

/** A column's head; its word for days goes where the columns are narrow. */
const column = (i: number): SafeHtml | string =>
  i === 0 ? "first" : html`+${i}${long(i === 1 ? " day" : " days")}`;

/** The picture, for `facts` or for none before the library has read. */
export function startRows(
  id: string,
  facts: JavaneseStartsFacts | null,
): SafeHtml {
  return html`<div id="${id}" class="${styles.rows}" data-gate="grid"><div class="${styles.head}" aria-hidden="true"><span class="${styles.month}">Month</span><div class="${styles.days}">${Array.from(
    { length: DAYS },
    (_, i) => html`<span>${column(i)}</span>`,
  )}</div></div>${MONTH_CODES.map((code) => {
    const month = monthIn(facts, code);
    return html`<div class="${styles.row}" role="group" aria-label="${rowName(code, month)}" data-row="${code}"><span class="${styles.month}" aria-hidden="true">${MONTHS.nameOf(code)}</span><div class="${styles.track}">${month === undefined ? "" : marks(facts!, month)}</div><span class="${styles.apart}" aria-hidden="true">${month === undefined ? "" : apartText(month)}</span></div>`;
  })}</div>`;
}

/** Redraws the rows in place, so the lit row and the pager's wiring stay. */
export function paintStartRows(
  scope: ParentNode,
  facts: JavaneseStartsFacts,
): void {
  for (const row of scope.querySelectorAll<HTMLElement>("[data-row]")) {
    const code = row.dataset.row!;
    const month = monthIn(facts, code)!;
    row.setAttribute("aria-label", rowName(code, month));
    const [, track, apart] = Array.from(row.children) as HTMLElement[];
    patchHtml(track!, marks(facts, month));
    apart!.textContent = apartText(month);
  }
}
