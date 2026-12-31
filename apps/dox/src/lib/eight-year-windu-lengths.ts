/**
 * The Eight-Year Windu's month lengths, once for each count: the key, the sentence that reads the
 * picture, the eight years by twelve months with each month's length written in its cell, and the
 * shown year's months with their first days. A length is told by its number and its fill, never by colour alone.
 */
import { KURUP_RANGE } from "~/data/calendar-ranges";
import type { JavaneseKurup } from "@northguild/gmt";
import { KURUP_NAMES, MONTHS, WINDU } from "~/data/javanese-names";
import { button, html, srOnly, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { hold } from "~/widgets/builders/hold";
import { table, type Column } from "~/widgets/builders/table";
import { COUNT_IDENTITY } from "~/widgets/families/javanese/count-identity";
import styles from "~/widgets/tools/eight-year-windu.module.css";
import { NO_DATE } from "./calendrical-text";
import { KURUPS } from "./javanese-reader";
import type { WinduFacts } from "./eight-year-windu";

const NONE = "–";

/** The id, within the widget, of the button that shows the year at a place. */
export const yearButtonId = (kurup: JavaneseKurup, place: number): string =>
  `${kurup}-year-${place}`;

const RULE =
  "Months take turns at 30 and 29 days. A long year gives its last month, Besar, a 30th day.";
const DROPPED = `${KURUP_RANGE.asapon.lastYear}, the last Asapon year, drops that day.`;
const MISSING = "A dash is a month the count has no date for.";

/** The sentence over the picture: the rule, and what this windu adds to it. */
function captionOf(facts: WinduFacts | null, kurup: JavaneseKurup): string {
  const years = facts?.years ?? [];
  const dropped =
    kurup === "asapon" &&
    years.some(({ year }) => year === KURUP_RANGE.asapon.lastYear);
  const missing = years.some(
    ({ counts }) => counts.find((c) => c.kurup === kurup)!.date === null,
  );
  return [
    RULE,
    ...(dropped ? [DROPPED] : []),
    ...(missing ? [MISSING] : []),
  ].join(" ");
}

/** A month's length on its fill: filled at 30 days, outlined at 29. */
const lengthMark = (days: number | null): SafeHtml =>
  days === null
    ? html`<span class="${styles.length}" data-none
        ><span aria-hidden="true">${NONE}</span>${srOnly(NO_DATE)}</span
      >`
    : html`<span class="${styles.length}" ${days === 30 ? html`data-full` : ""}
        >${days}</span
      >`;

/** The key's swatch for a length: the cell's fill, without the number. */
const lengthSwatch = (full: boolean): SafeHtml =>
  html`<span class="${styles.length}" ${full ? html`data-full` : ""}></span>`;

const keyOf = (): SafeHtml =>
  chartKey([
    { mark: lengthSwatch(true), words: "30 days" },
    { mark: lengthSwatch(false), words: "29 days" },
    {
      mark: html`<span class="${styles.shownMark}"></span>`,
      words: "The year shown",
    },
  ]);

type MonthKey = `m${number}`;
type LengthKey = "year" | "total" | MonthKey;

const LENGTH_COLUMNS: readonly Column<LengthKey>[] = [
  { key: "year", header: "Year", align: "start", numeric: false },
  ...MONTHS.months.map(({ name }, i): Column<LengthKey> => ({
    key: `m${i}`,
    header: html`<span class="${styles.month}">${name}</span>`,
    align: "end",
    numeric: true,
  })),
  {
    key: "total",
    header: html`<span class="${styles.month}">Days</span>`,
    align: "end",
    numeric: true,
  },
];

function lengthsTable(
  facts: WinduFacts | null,
  kurup: JavaneseKurup,
  id: (name: string) => string,
): SafeHtml {
  const years = facts?.years ?? [];
  let currentRow: number | undefined;
  const rows = WINDU.entries.map(({ code: place, name }, i) => {
    const reading = years[i];
    const count = reading?.counts.find((c) => c.kurup === kurup);
    const shown = reading !== undefined && reading.year === facts!.year;
    if (shown) currentRow = i;
    const row = {
      year:
        reading === undefined
          ? html`<span class="${styles.year}"
              ><span>${NONE}</span> <span>${name}</span></span
            >`
          : button({
              id: id(yearButtonId(kurup, place)),
              label: `${reading.year} ${name}`,
              pressed: shown,
            }),
      total: count?.date?.daysInYear ?? NONE,
    } as Record<LengthKey, SafeHtml | number | string>;
    MONTHS.months.forEach((_, m) => {
      row[`m${m}`] = lengthMark(count?.months[m]?.days ?? null);
    });
    return row;
  });
  return table<LengthKey>({
    caption: `Days in each month, ${KURUP_NAMES[kurup]}`,
    columns: LENGTH_COLUMNS,
    rows,
    rowHeader: "year",
    layout: "fixed",
    widths: ["18%", ...MONTHS.months.map(() => null), "10%"],
    ...(currentRow === undefined ? {} : { currentRow }),
  });
}

/** The picture for a reading, one count after the other; before the library answers, dashes. */
export function lengthsOf(
  facts: WinduFacts | null,
  id: (name: string) => string,
): SafeHtml {
  return html`${KURUPS.map(
    (kurup) =>
      html`<div class="${styles.lengths}" data-series="${COUNT_IDENTITY[kurup].series}"
        >${keyOf()}${hold(captionOf(facts, kurup), [`${RULE} ${DROPPED}`, `${RULE} ${MISSING}`])}${lengthsTable(facts, kurup, id)}</div
      >`,
  )}`;
}

/** The shown year's twelve months in each count, each with its first day and length. */
export function monthsOf(facts: WinduFacts | null): SafeHtml {
  return html`${KURUPS.map((kurup) => countMonths(facts, kurup))}`;
}

function countMonths(facts: WinduFacts | null, kurup: JavaneseKurup): SafeHtml {
  const count = facts?.shown.counts.find((c) => c.kurup === kurup);
  const place = facts?.place ?? null;
  const of = place === null ? "" : ` of ${facts!.year} ${WINDU.nameOf(place)}`;
  const empty = facts?.year === null || facts === null ? NONE : NO_DATE;
  const months = table({
    caption: `Months${of}, ${KURUP_NAMES[kurup]}`,
    columns: [
      { key: "month", header: "Month", align: "start", numeric: false },
      { key: "first", header: "First day", align: "start", numeric: true },
      { key: "days", header: "Days", align: "end", numeric: true },
    ],
    rows: MONTHS.months.map(({ name }, i) => ({
      month: name,
      first: count?.months[i]?.first ?? empty,
      days: count?.months[i]?.days ?? NONE,
    })),
    rowHeader: "month",
    layout: "fixed",
    widths: ["44%", "36%", "20%"],
  });
  return html`<div class="${styles.months}">${months}</div>`;
}
