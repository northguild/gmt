/**
 * What Buddhist Year Check writes on screen, as markup: the four plates, the sentences under them,
 * one lane per calendar over the ISO year and each country's page of calls. Built from the kit;
 * `buddhist-year-check-mount.ts` places it. Every date and year number is the library's, read by
 * `buddhist-year-check.ts`.
 */
import { calendarRangeLine, calendarRangeSentence } from "./calendar-range";
import { HOLY_CALENDARS } from "~/data/holy-day-across-three-calendars-presets";
import { codeFrame, html, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { unbrokenDates } from "~/widgets/builders/nobreak";
import { isoMonthAxis } from "~/widgets/families/calendrical/iso-month-axis";
import type {
  LanesPagerContent,
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { along, monthLane } from "~/widgets/families/calendrical/month-lane";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/buddhist-year-check.module.css";
import {
  buddhistYearFacts,
  changeLine,
  differenceWords,
  sentenceOf,
  yearNumbersLine,
  type BuddhistFacts,
  type BuddhistYearRuns,
  type CalendarYear,
  type YearChange,
} from "./buddhist-year-check";
import { WIDEST_LUNAR_READ } from "./calendrical-calls";
import {
  NO_CALENDAR_DATE,
  printCalls,
  SIGNAL_TEXT,
  refusedSentence,
} from "./calendrical-text";
import type { KeyedRun } from "./sample-runs";

/** The widest year number the calendars write, at the end of the library's range. */
const WIDEST_YEAR = "276303";
const CALL_LINES = 4;
const SOFTWARE_CAPTION = "Software calendar buddhist";

/** The four plates; `null` facts before the library has read, blank and the same size. */
export function yearPlates(facts: BuddhistFacts | null): SignalPlate[] {
  const ready = facts?.kind === "ready" ? facts : undefined;
  const value = (n: number | null | undefined): string | null =>
    facts?.kind === "refused"
      ? null
      : n === undefined
        ? ""
        : n === null
          ? NO_CALENDAR_DATE
          : String(n);
  const plate = (
    caption: string,
    n: number | null | undefined,
    line: string,
    series: 1 | 2,
  ): SignalPlate => ({
    caption,
    value: value(n),
    line,
    lineSamples: [
      "same as buddhist",
      ...HOLY_CALENDARS.map((c) => calendarRangeSentence(c.id)),
    ],
    series,
    samples: [WIDEST_YEAR, NO_CALENDAR_DATE],
  });
  return [
    ...HOLY_CALENDARS.map((c, i) => {
      const n = ready?.calendars[i]!.buddhistYear;
      const software = ready?.software;
      return plate(
        c.country,
        n,
        n === null
          ? calendarRangeLine(c.id, ready!.date)
          : typeof n === "number" && typeof software === "number"
            ? differenceWords(n, software)
            : "",
        1,
      );
    }),
    plate(SOFTWARE_CAPTION, ready?.software, "", 2),
  ];
}

const slot = (text: string, samples: readonly string[]): SafeHtml =>
  reservedText({
    text,
    state: text === "" ? "off" : "live",
    samples,
    wrap: true,
    format: unbrokenDates,
  });

const SENTENCE_SAMPLES = [
  "Khmer lunar is 12 more than the software calendar on this day; Lao lunar is 12 less; Thai lunar is the same.",
  `Khmer lunar is one more than the software calendar on this day. Lao lunar and Thai lunar: ${NO_CALENDAR_DATE}.`,
  `Khmer lunar is one less than the software calendar on this day; Thai lunar is one more. Lao lunar: ${NO_CALENDAR_DATE}.`,
];
const CHANGE_SAMPLES = [
  "Next change: +275760-09-13, Khmer lunar, Lao lunar, Thai lunar and the software calendar.",
];

/** The line under the plates and the next change after the chosen day. */
export function changeLines(
  facts: BuddhistFacts | null,
  next: YearChange | null,
): SafeHtml {
  const text =
    facts === null
      ? ""
      : facts.kind === "refused"
        ? SIGNAL_TEXT
        : sentenceOf(facts);
  return html`<p class="${styles.line}">${slot(text, SENTENCE_SAMPLES)}</p><p class="${styles.line}">${slot(
    next === null || facts?.kind !== "ready" ? "" : changeLine(next),
    CHANGE_SAMPLES,
  )}</p>`;
}

/** What a screen reader hears for the reading. */
export function summaryOf(
  facts: BuddhistFacts,
  next: YearChange | null,
): string {
  if (facts.kind === "refused") {
    return refusedSentence("date");
  }
  const numbers = facts.calendars
    .map((c) => `${c.country} ${c.buddhistYear ?? NO_CALENDAR_DATE}`)
    .join(". ");
  const change = next === null ? "" : ` ${changeLine(next)}`;
  return `${facts.date}. ${numbers}. Software calendar ${facts.software}. ${sentenceOf(facts)}${change}`;
}

function laneOf(
  lib: Parameters<typeof buddhistYearFacts>[0] | null,
  calendar: (typeof HOLY_CALENDARS)[number],
  read: BuddhistYearRuns | null,
  date: string,
): LaneSpec {
  const dates = read?.window.dates ?? [];
  const runs: readonly KeyedRun[] = read?.runs.get(calendar.id) ?? [];
  const at = lib === null ? -1 : dates.indexOf(date);
  const same = (run: KeyedRun): boolean => Number(run.key) === read?.software;
  const lane = monthLane<KeyedRun>({
    row: calendar.id,
    label: calendar.label,
    runs,
    days: dates.length || 1,
    at: at < 0 ? null : at,
    atLabel: `Chosen day, ${date}`,
    markOf: (run) => ({
      label: `${run.empty ? NO_CALENDAR_DATE : `${run.text}, ${same(run) ? "same as" : "differs from"} buddhist`}, ${dates[run.from]} to ${dates[run.to]}`,
      series: run.empty || same(run) ? 1 : 2,
      pattern: run.empty ? "dotted" : same(run) ? "solid" : "hatch",
    }),
  });
  const absent = runs
    .filter((run) => run.empty)
    .map((run) => ({
      text: NO_CALENDAR_DATE,
      at: along((run.from + run.to + 1) / 2, dates.length),
    }));
  return { ...lane, values: [...lane.values, ...absent] };
}

function pageOf(
  calendar: (typeof HOLY_CALENDARS)[number],
  reading: CalendarYear | undefined,
): PageSpec {
  const text = printCalls(reading?.calls ?? []);
  return {
    row: calendar.id,
    label: calendar.country,
    body: html`<p class="${styles.numbers}">${slot(
      reading === undefined ? "" : yearNumbersLine(reading),
      [`Lunar year ${WIDEST_YEAR}, Buddhist year ${WIDEST_YEAR}`],
    )}</p>${codeFrame({
      label: `Calls made for ${calendar.country}`,
      copyLabel: `Copy the calls for ${calendar.country}`,
      copyText: text,
      code: html`${text}`,
      gate: "codeframe",
      minLines: CALL_LINES,
      sizer: WIDEST_LUNAR_READ,
    })}`,
  };
}

/**
 * The lanes, their axis and the pages: one row per calendar, before and after the year is read.
 * `lib` is `null` in the server's markup, which marks no chosen day.
 */
export function lanesContent(
  lib: Parameters<typeof buddhistYearFacts>[0] | null,
  facts: BuddhistFacts | null,
  read: BuddhistYearRuns | null,
): LanesPagerContent {
  const ready = facts?.kind === "ready" ? facts : undefined;
  return {
    axis:
      read === null
        ? html``
        : isoMonthAxis(read.window, (iso) => read.labels.get(iso) ?? ""),
    lanes: HOLY_CALENDARS.map((c) => laneOf(lib, c, read, ready?.date ?? "")),
    pages: HOLY_CALENDARS.map((c, i) => pageOf(c, ready?.calendars[i])),
  };
}

export const yearKey = (): SafeHtml =>
  chartKey([
    { series: 1, words: "Same number as buddhist" },
    { series: 2, pattern: "hatch", words: "A different number" },
    { series: 1, pattern: "dotted", words: NO_CALENDAR_DATE },
    { series: 1, ringed: true, words: "Chosen day" },
  ]);
