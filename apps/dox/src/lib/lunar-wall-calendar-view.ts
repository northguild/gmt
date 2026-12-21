/**
 * What the Lunar Wall Calendar writes on screen, as markup and sentences: a month page whose
 * every day shows its lunar date, the plates for the chosen day, the key to the marks and the
 * words a screen reader hears. Built from the kit (`monthPage`, `signalPlates`, `chartKey`);
 * `lunar-wall-calendar-mount.ts` places it.
 *
 * Every date is the library's, read by `lunar-wall-calendar.ts`. A day with no reading draws a
 * dash and says "no reading"; NO SIGNAL is only a date the library refused. Before the library
 * loads (the server's page) the grid is blank and states no fact about any month.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { monthPage } from "~/widgets/builders/month-page";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/lunar-wall-calendar.module.css";
import { lunarRow, type LunarPair } from "./lunar-calendars";
import type { LunarFields, WallDay, WallMonth } from "./lunar-wall-calendar";
import { WIDEST_DATE, WIDEST_MONTH_CODE } from "./widest-date";

/** What the grid is called before it holds a month. */
const BLANK_TITLE = "Month";
const NO_READING = "no reading";
const DASH = "–";

/** The widest a plate's lunar year can read, so its line holds still. */
const WIDEST_YEAR = `lunar year ${WIDEST_DATE.split("-")[0]}`;
const WIDEST_READING = `${WIDEST_MONTH_CODE} day 30`;

const KEY_WORDS = {
  first: "Lunar day 1, the day of the new moon",
  middle: "Lunar day 15, close to the full moon",
  differs: "The two calendars read the day differently",
} as const;

const labelOf = (pair: LunarPair, i: number): string =>
  lunarRow(pair[i]!).label;

const readingText = (f: LunarFields | null): string =>
  f === null ? NO_READING : `${f.monthCode} day ${f.day}`;

/** A day's name in the grid, as a screen reader says it: the solar day, then each reading. */
export function dayName(
  month: WallMonth,
  day: WallDay,
  pair: LunarPair,
  compare: boolean,
): string {
  const shown = compare ? pair : pair.slice(0, 1);
  const parts = shown.map(
    (_, i) => `${labelOf(pair, i)} ${readingText(day.lunar[i] ?? null)}`,
  );
  if (compare && day.differs) parts.push("the calendars differ");
  return `${day.solar} ${month.title}: ${parts.join("; ")}`;
}

/** The month codes a calendar passes through, in order, once each. */
function codesOf(month: WallMonth, i: number): string[] {
  const codes = month.days.flatMap((d) => d.lunar[i]?.monthCode ?? []);
  return [...new Set(codes)];
}

/** What the month says, once: the lunar months it crosses and how many days differ. The note is drawn as text of its own. */
export function monthSentence(
  month: WallMonth,
  pair: LunarPair,
  compare: boolean,
): string {
  const shown = compare ? pair : pair.slice(0, 1);
  const months = shown.map(
    (_, i) => `${labelOf(pair, i)} months: ${codesOf(month, i).join(", ")}.`,
  );
  const verdict = !compare
    ? []
    : [
        month.differing === 0
          ? "The two calendars agree on every day."
          : `The two calendars differ on ${month.differing} ${month.differing === 1 ? "day" : "days"}.`,
      ];
  return [...months, ...verdict].join(" ");
}

/** What the status says when the library gives no month for the typed date. */
export const refusedSentence = (date: string): string =>
  date === ""
    ? "Choose a date to see its month."
    : `The library gives no month for ${date}.`;

// ---------------------------------------------------------------------------
// The page
// ---------------------------------------------------------------------------

/**
 * A lunar date in a cell: its day, with the month code on a line above where the month begins.
 * The code has a line of its own so a cell's height never depends on whether it wraps.
 */
function lunarText(f: LunarFields | null, withCode: boolean): SafeHtml {
  if (f === null) return html`<span>${DASH}</span>`;
  return html`${
    withCode ? html`<span class="${styles.code}">${f.monthCode}</span>` : ""
  }<span>${f.day.toString()}</span>`;
}

/** What is drawn inside a day: its number, its lunar day, and the second calendar's day. */
function faceOf(
  day: WallDay,
  isPageStart: boolean,
  compare: boolean,
): SafeHtml {
  const [a = null, b = null] = day.lunar;
  const code = (f: LunarFields | null) => isPageStart || f?.day === 1;
  return html`<span
    class="${styles.face}"
    ${day.first ? html`data-first` : ""}
    ${day.middle ? html`data-middle` : ""}
    ${compare && day.differs ? html`data-differs` : ""}
    ><span class="${styles.solar}">${day.solar}</span
    ><span class="${styles.lunar}">${lunarText(a, code(a))}</span
    ><span class="${styles.lunar}" ${compare ? "" : html`data-off`}>${lunarText(b, code(b))}</span></span
  >`;
}

/** The six-row page of `month`, or a blank one with no tab stop before there is a month. */
export function pageOf(
  month: WallMonth | null,
  pair: LunarPair,
  compare: boolean,
): SafeHtml {
  if (month === null) {
    const blank = Array.from({ length: 6 }, () =>
      Array<string | null>(7).fill(null),
    );
    return monthPage({
      title: BLANK_TITLE,
      weeks: blank,
      cell: () => html``,
      select: { selected: null, name: () => "" },
      gate: "grid",
    });
  }
  const byIso = new Map(month.days.map((d) => [d.iso, d]));
  const start = month.days[0]?.iso;
  return monthPage({
    title: month.title,
    weeks: month.weeks,
    cell: (iso) => faceOf(byIso.get(iso)!, iso === start, compare),
    select: {
      selected: month.selected.iso,
      name: (iso) => dayName(month, byIso.get(iso)!, pair, compare),
    },
    gate: "grid",
  });
}

export const wallKey = (): SafeHtml =>
  chartKey([
    { series: 1, pattern: "solid", words: KEY_WORDS.first },
    { series: 2, pattern: "outline", words: KEY_WORDS.middle },
    { series: 3, pattern: "hatch", words: KEY_WORDS.differs },
  ]);

// ---------------------------------------------------------------------------
// The plates
// ---------------------------------------------------------------------------

/** One plate per calendar and one for whether they agree, for the chosen day. */
export function wallPlates(
  month: WallMonth | null,
  pair: LunarPair,
): SignalPlate[] {
  const day = month?.selected ?? null;
  const reading = (i: number): SignalPlate => {
    const f = day?.lunar[i] ?? null;
    return {
      caption: labelOf(pair, i),
      value: f === null ? null : readingText(f),
      line: f === null ? "" : `lunar year ${f.year}`,
      lineSamples: [WIDEST_YEAR],
      series: i === 0 ? 1 : 2,
      samples: [WIDEST_READING],
    };
  };
  const both =
    day?.lunar.length === pair.length && day.lunar.every((f) => f !== null);
  return [
    ...pair.map((_, i) => reading(i)),
    {
      caption: "Calendars",
      value: day === null || !both ? null : day.differs ? "differ" : "agree",
      line: day?.iso ?? "",
      lineSamples: [WIDEST_DATE],
      series: 3,
      samples: ["differ", "agree"],
    },
  ];
}
