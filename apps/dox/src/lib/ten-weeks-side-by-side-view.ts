/**
 * What Ten Weeks Side by Side writes on screen: the grid of two weeks, the picked date's ten
 * values and the sentence a screen reader hears. `ten-weeks-side-by-side-mount.ts` places it.
 *
 * Every number is the library's, read by `ten-weeks-side-by-side.ts`; the names are the Pawukon's.
 * A day with no day in the 1-day week is a correct answer in words; only a refused date is NO
 * SIGNAL.
 */
import type { BalinesePawukonDate } from "@northguild/gmt";
import { weekNames, WEEKS, WUKU } from "~/data/pawukon-names";
import { html, srOnly, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { unbrokenDates } from "~/widgets/builders/nobreak";
import { pickedLines } from "~/widgets/families/calendrical/picked-panel";
import styles from "~/widgets/tools/ten-weeks-side-by-side.module.css";
import { dayOfMonth } from "./iso-month";
import { dayText } from "./pawukon-reader";
import {
  WINDOW_DAYS,
  heldLineOf,
  runsOf,
  type DayFacts,
  type TwoWeeks,
  type WindowDay,
} from "./ten-weeks-side-by-side";
import { refusedSentence } from "./calendrical-text";

export const GRID_LABEL = "Two weeks of the Pawukon";

export const NO_DAY = "no day in this week";
const BLANK = "–";

/** A weekday's names in English, which the tool asks the library for. */
export interface WeekdayText {
  readonly long: (date: string) => string;
  readonly narrow: (date: string) => string;
}

type Week = (typeof WEEKS)[number];

const valueText = (week: Week, value: number | null): string =>
  value === null ? NO_DAY : week.days.textOf(value);

/** The two headings: each wuku over its days. */
function wukuHeadings(days: readonly WindowDay[]): SafeHtml[] {
  const groups: { wuku: number; from: number; span: number }[] = [];
  days.forEach(({ day }, i) => {
    const last = groups.at(-1);
    if (last?.wuku === day.wuku) last.span += 1;
    else groups.push({ wuku: day.wuku, from: i, span: 1 });
  });
  return groups.map(
    ({ wuku, from, span }) =>
      html`<span class="${styles.wuku}" style="--from: ${from}; --span: ${span}">${WUKU.textOf(wuku)}</span>`,
  );
}

/** One week's cells: a run of one number is one cell across its days. */
function cellsOf(
  days: readonly WindowDay[],
  week: Week,
  row: number,
): SafeHtml[] {
  return runsOf(days, week.field).map((run) => {
    const first = days[run.from]!.date;
    const last = days[run.from + run.span - 1]!.date;
    const when = run.span > 1 ? `${first} to ${last}` : first;
    const spoken = `${valueText(week, run.value)}, ${when}`;
    return html`<span
      class="${styles.cell}"
      ${run.value === null ? html`data-empty` : run.span > 1 ? html`data-held` : ""}
      style="--from: ${run.from}; --span: ${run.span}; --row: ${row}"
    >${
      run.value === null
        ? ""
        : html`<span class="${styles.number}" aria-hidden="true">${run.value}</span>`
    }${srOnly(spoken)}</span>`;
  });
}

/** The grid of a window, or its labels alone before there is one. */
export function weeksGrid(
  window: TwoWeeks | null,
  weekday: WeekdayText | null,
): SafeHtml {
  const days = window?.days ?? [];
  const rows = WEEKS.map((week, row) => {
    const [plain, balinese] = weekNames(week.label);
    return html`<div class="${styles.week}" role="group" aria-label="${week.label}">
      <span class="${styles.label}" style="--row: ${row}"
        ><span>${plain}</span> <span class="${styles.balinese}">${balinese}</span></span
      >${days.length === 0 ? "" : cellsOf(days, week, row)}
    </div>`;
  });
  const picks = days.map(
    ({ date }, i) =>
      html`<button
        type="button"
        class="${styles.column}"
        data-date="${date}"
        aria-pressed="false"
        aria-label="${weekday!.long(date)}, ${date}"
        style="--from: ${i}; --span: 1"
      ><span class="${styles.head}" aria-hidden="true"
          ><span>${weekday!.narrow(date)}</span
          ><span class="${styles.date}">${dayOfMonth(date)}</span></span
        ></button>`,
  );
  return html`<div
    class="${styles.sheet}"
    style="--days: ${days.length || WINDOW_DAYS}"
  >${wukuHeadings(days)}${rows}${picks}</div>`;
}

/** The two lines that name the picked date. */
export const namedLines = (
  facts: DayFacts | null,
  weekday: WeekdayText | null,
): SafeHtml =>
  facts?.day
    ? pickedLines(
        `${weekday!.long(facts.date)}, ${facts.date}`,
        dayText(facts.day),
      )
    : pickedLines(BLANK, "");

/** All ten values of the picked date, each with its held line. */
export function tenValues(
  day: BalinesePawukonDate | null,
  window: TwoWeeks | null,
  date: string,
): SafeHtml {
  const at = window?.days.findIndex((d) => d.date === date) ?? -1;
  return html`<ul class="${styles.values}" aria-label="The ten weeks on the picked date">${WEEKS.map(
    (week) => {
      const [plain] = weekNames(week.label);
      const value =
        day === null ? BLANK : valueText(week, day[week.field] ?? null);
      const held =
        day === null || at < 0 ? "" : heldLineOf(window!.days, week.field, at);
      return html`<li>
        <span>${plain}</span>
        <strong>${value}</strong>
        <span class="${styles.held}">${unbrokenDates(held || "\u00a0")}</span>
      </li>`;
    },
  )}</ul>`;
}

export const weeksKey = (): SafeHtml => {
  const mark = (state: string): SafeHtml =>
    html`<span class="${styles.swatch}" data-key="${state}"></span>`;
  return chartKey([
    { mark: mark("held"), words: "One number, two or more days in a row" },
    { mark: mark("empty"), words: "No day in this week" },
    { mark: mark("picked"), words: "The day shown" },
  ]);
};

/** The sentence a screen reader hears: the day and its ten values. */
export function sentenceOf(facts: DayFacts, weekday: WeekdayText): string {
  const { day, date } = facts;
  if (day === null) return refusedSentence("date");
  const values = WEEKS.map(
    (week) =>
      `${weekNames(week.label)[0]}: ${valueText(week, day[week.field] ?? null)}`,
  ).join("; ");
  return `${weekday.long(date)}, ${date}, ${dayText(day)}. ${values}.`;
}
