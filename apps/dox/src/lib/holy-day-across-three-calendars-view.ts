/**
 * What Holy Day Across Three Calendars writes on screen, as markup: the three plates, the line of
 * days apart, one lane per calendar on the axis of ISO months and each country's page of calls.
 * Built from the kit; `holy-day-across-three-calendars-mount.ts` places it. Every date, weekday,
 * month code and count is the library's, read by `holy-day-across-three-calendars.ts`.
 */
import {
  calendarRangeLineOfYear,
  calendarRangeSentence,
} from "./calendar-range";
import {
  HOLY_CALENDARS,
  OTHER_DAY,
  HOLY_DAYS,
  type HolyCalendar,
  type HolyDayChoice,
} from "~/data/holy-day-across-three-calendars-presets";
import { codeFrame, html, type SafeHtml } from "~/widgets/builders";
import { link } from "~/widgets/builders/link";
import { chartKey } from "~/widgets/builders/chart-key";
import type { LaneValue } from "~/widgets/builders/timeline";
import { isoMonthAxis } from "~/widgets/families/calendrical/iso-month-axis";
import type {
  LanesPagerContent,
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  along,
  monthLane,
  type LaneRun,
} from "~/widgets/families/calendrical/month-lane";
import { SCANNING_TEXT } from "~/widgets/families/calendrical/scan-lanes";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { type SignalPlate } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/holy-day-across-three-calendars.module.css";
import {
  NO_CALENDAR_DATE,
  printCalls,
  SIGNAL_TEXT,
  refusedSentence,
} from "./calendrical-text";
import {
  SEARCH_YEARS,
  sentenceOf,
  type CountryDay,
  type HolyFacts,
  type YearStrip,
} from "./holy-day-across-three-calendars";
import type { KeyedRun } from "./sample-runs";

export const NO_DIFFERING_YEAR = `No different year in the ${SEARCH_YEARS} years read`;

const WIDEST_DATE = "+275760-09-13";
const CALL_LINES = 4;

type ReadCountry = CountryDay | undefined;

/** A plate's date: `null` for refused text, blank before the library has read. */
function plateValue(facts: HolyFacts | null, day: ReadCountry): string | null {
  if (facts?.kind === "refused") return null;
  return day === undefined ? "" : day.iso || NO_CALENDAR_DATE;
}

/** Under the date: its weekday, or the calendar's range where the year is outside it. */
function plateLine(
  facts: HolyFacts | null,
  calendar: (typeof HOLY_CALENDARS)[number]["id"],
  day: ReadCountry,
): string {
  return facts?.kind === "ready" && day?.iso === ""
    ? calendarRangeLineOfYear(calendar, facts.year)
    : (day?.weekday ?? "");
}

/** The three plates; `null` facts before the library has read, blank and the same size. */
export function datePlates(facts: HolyFacts | null): SignalPlate[] {
  return HOLY_CALENDARS.map((c, i): SignalPlate => {
    const day = facts?.kind === "ready" ? facts.countries[i] : undefined;
    return {
      caption: c.country,
      value: plateValue(facts, day),
      line: plateLine(facts, c.id, day),
      lineSamples: ["Wednesday", calendarRangeSentence(c.id)],
      series: 1,
      samples: [WIDEST_DATE, NO_CALENDAR_DATE],
    };
  });
}

/** The line under the plates: the NO SIGNAL text where the typed text was refused. */
const lineOf = (facts: HolyFacts): string =>
  facts.kind === "refused" ? SIGNAL_TEXT : sentenceOf(facts);

/** The word for the largest difference: empty when there is nothing to compare. */
const stateWord = (spread: number | null): string =>
  spread === null ? "" : spread === 0 ? "the same day" : "a different day";

const SENTENCE_SAMPLES = [
  "Cambodia and Thailand on the same day; Laos 999 days earlier",
  "Cambodia; Laos 999 days later; Thailand 999 days later",
  SCANNING_TEXT,
  NO_DIFFERING_YEAR,
];

/** The "Days apart" line. `note` is the search's own text, which takes the sentence's place. */
export function apartLine(
  facts: HolyFacts | null,
  note: string | null,
): SafeHtml {
  const spread = facts?.kind === "ready" ? facts.spread : null;
  const shown = note === null && spread !== null;
  const slot = (
    text: string,
    samples: readonly string[],
    wrap = false,
  ): SafeHtml =>
    reservedText({
      text,
      state: text === "" ? "off" : "live",
      samples,
      wrap,
    });
  return html`<p class="${styles.apart}"><span class="${styles.apartLabel}">Days apart</span> <span class="${styles.apartCount}">${slot(shown ? String(spread) : "", ["999"])}</span> ${slot(shown ? stateWord(spread) : "", ["a different day"])}</p><p class="${styles.sentence}">${slot(
    note ?? (facts === null ? "" : lineOf(facts)),
    SENTENCE_SAMPLES,
    true,
  )}</p>`;
}

/** What a screen reader hears for the reading. */
export function summaryOf(facts: HolyFacts, note: string | null): string {
  if (note !== null) return note;
  if (facts.kind === "refused") return refusedSentence("year");
  const dates = facts.countries
    .map(
      (c) =>
        `${c.country} ${c.iso ? `${c.iso}, ${c.weekday}` : NO_CALENDAR_DATE}`,
    )
    .join(". ");
  return `${dates}. ${sentenceOf(facts)}.`;
}

export const dayName = (day: HolyDayChoice): string =>
  day === OTHER_DAY
    ? "The chosen day"
    : HOLY_DAYS.find((d) => d.id === day)!.label;

/** Past this point of the lane the chosen day's date is written before its mark, not after. */
const LATE_IN_LANE = 0.6;

const isExtraMonth = (run: LaneRun): boolean => run.text.endsWith("L");

function laneOf(
  c: HolyCalendar,
  strip: YearStrip | null,
  day: CountryDay | undefined,
  name: string,
): LaneSpec {
  const dates = strip?.window.dates ?? [];
  const runs: readonly KeyedRun[] = strip?.runs.get(c.id) ?? [];
  const at = day?.iso ? dates.indexOf(day.iso) : -1;
  const lane = monthLane<KeyedRun>({
    row: c.id,
    label: c.label,
    runs,
    days: dates.length || 1,
    at: at < 0 ? null : at,
    atLabel: `${name}, ${day?.iso ?? ""}`,
    under: true,
    markOf: (run, index) => ({
      label: `${run.empty ? "" : `${run.text}, `}${dates[run.from]} to ${dates[run.to]}`,
      series: isExtraMonth(run) ? 2 : index % 2 === 0 ? 1 : 3,
      pattern: isExtraMonth(run) ? "hatch" : "solid",
    }),
  });
  // The chosen day and what is said about it have the lane's second row, clear of the months.
  const note = (text: string, place: number): LaneValue => ({
    text,
    at: place,
    keep: true,
  });
  const marked = at < 0 ? null : along(at + 0.5, dates.length);
  const extra: LaneValue[] =
    marked !== null
      ? [
          {
            ...note(day!.iso, marked),
            under: true,
            ...(marked > LATE_IN_LANE ? { to: true } : { from: true }),
          },
        ]
      : runs.length > 0 && runs.every((r) => r.empty)
        ? [note(NO_CALENDAR_DATE, 0.5)]
        : day?.iso && dates.length > 0
          ? [{ ...note("outside this year", 0.5), under: true }]
          : [];
  return { ...lane, values: [...lane.values, ...extra] };
}

function pageOf(
  c: HolyCalendar,
  day: CountryDay | undefined,
  choice: HolyDayChoice,
): PageSpec {
  const text = printCalls(day?.calls ?? []);
  const source = choice === OTHER_DAY ? undefined : c.sources[choice];
  return {
    row: c.id,
    label: c.country,
    body: html`${codeFrame({
      label: `Calls made for ${c.country}`,
      copyLabel: `Copy the calls for ${c.country}`,
      copyText: text,
      code: html`${text}`,
      gate: "codeframe",
      minLines: CALL_LINES,
    })}<p class="${styles.source}">${
      source === undefined
        ? "Another day names no observance."
        : source === null
          ? "Where the rule comes from: no source found"
          : html`Where the rule comes from: ${link({ href: source.href, body: source.text })}`
    }</p>`,
  };
}

/** The lanes, their axis and the pages: one row per calendar, before and after the library. */
export function lanesContent(
  facts: HolyFacts | null,
  strip: YearStrip | null,
  choice: HolyDayChoice,
): LanesPagerContent {
  const days = facts?.kind === "ready" ? facts.countries : [];
  return {
    axis:
      strip === null
        ? html``
        : isoMonthAxis(strip.window, (iso) => strip.labels.get(iso) ?? ""),
    lanes: HOLY_CALENDARS.map((c, i) =>
      laneOf(c, strip, days[i], dayName(choice)),
    ),
    pages: HOLY_CALENDARS.map((c, i) => pageOf(c, days[i], choice)),
  };
}

export const holyKey = (): SafeHtml =>
  chartKey([
    { series: 1, words: "Month" },
    { series: 2, pattern: "hatch", words: "Extra month M07L" },
    { series: 1, ringed: true, words: "Holy day" },
  ]);
