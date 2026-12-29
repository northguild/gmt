/**
 * What Lunar Anniversary Dates writes on screen, as markup and words: the plates for the first
 * year, a sentence, a lane of marks for each of eight years, the table under them and the two
 * reserved lines (a rare month's next year, and a year before a calendar's rule starts). Built
 * from the kit (`signalPlates`, `lane`, `mark`, `chartKey`, `yearTable`, `reservedText`);
 * `lunar-anniversary-dates-mount.ts` places it.
 *
 * Every date is the library's, read by `lunar-anniversary-dates.ts`. A year that lacks the day
 * reads "no date": an answer, drawn dotted. NO SIGNAL is only a first year that is no whole number
 * and the server render, which has no library.
 */
import {
  axis,
  chartKey,
  html,
  lane,
  mark,
  tick,
  type SafeHtml,
  type TimelineSeries,
} from "~/widgets/builders";
import { valueLabel } from "~/widgets/builders/timeline";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { lunarRow, type LunarPair, lunarYearNote } from "./lunar-calendars";
import {
  type AnniversaryModel,
  type AnniversaryRow,
  type AnniversaryState,
} from "./lunar-anniversary-dates";
import { WIDEST_DATE, WIDEST_MONTH_CODE } from "./widest-date";
import { ROW_COUNT } from "./year-rows";
import { NO_DATE, refusedSentence } from "./calendrical-text";

/** A widest year, as a sample only. */
const WIDEST_YEAR = "+275760";
const SERIES: readonly TimelineSeries[] = [1, 2];
/** The share of the window kept free on the right for a lane's words. */
const LABEL_ROOM = 0.3;
/** Spare days either side of the window, so a mark never sits on the panel's edge. */
const MARGIN = 1;

/** The calendar's label, as the plates and the chart say it. */
export const labelOf = (pair: LunarPair, i: number): string =>
  lunarRow(pair[i]!).label;

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** How far apart two dates are, in words. */
export function apartText(days: number): string {
  return days === 0 ? "same day" : `${daysText(days)} apart`;
}

const daysText = (days: number): string =>
  days === 1 ? "1 day" : `${days} days`;

/** The longest an apart text reads, so a cell holds its width. */
export const APART_SAMPLES: readonly string[] = [
  apartText(0),
  apartText(1),
  apartText(99),
  NO_DATE,
];

interface SentenceParts {
  day: string;
  code: string;
  year: string;
  dates: readonly (string | null)[];
  apart: number | null;
}

/** The sentence for the first year. `pair` names the calendars. */
function sentenceText(pair: LunarPair, p: SentenceParts): string {
  const [a, b] = p.dates;
  const where = `day ${p.day} of ${p.code}`;
  if (a == null && b == null) {
    return `Neither calendar has ${where} in ${p.year}.`;
  }
  if (a != null && b != null && p.apart === 0) {
    return `Day ${p.day} of ${p.code} falls on ${a} in ${p.year}, the same day in both calendars.`;
  }
  if (a != null && b != null) {
    return `Day ${p.day} of ${p.code} in ${p.year} falls on ${a} in the ${labelOf(pair, 0)} calendar and ${b} in the ${labelOf(pair, 1)}, ${apartText(p.apart ?? 0)}.`;
  }
  const [date, has, lacks] = a == null ? [b, 1, 0] : [a, 0, 1];
  return `Day ${p.day} of ${p.code} in ${p.year} falls on ${date} in the ${labelOf(pair, has)} calendar; the ${labelOf(pair, lacks)} calendar has no such day that year.`;
}

/** What a reader hears for the first year: the sentence, or NO SIGNAL for a year the library refuses. */
export function statusOf(
  model: AnniversaryModel | null,
  state: AnniversaryState,
  pair: LunarPair,
): string {
  if (model === null) {
    return refusedSentence("year");
  }
  const first = model.rows[0]!;
  return sentenceText(pair, {
    day: state.day,
    code: state.monthCode,
    year: String(first.year),
    dates: first.dates,
    apart: first.apart,
  });
}

const when = (year: number | null): string =>
  year === null ? "in none of the years read" : `in ${year}`;

/** The line for a month the first year lacks, or `""` when both calendars have it. */
export function nextText(
  model: AnniversaryModel | null,
  state: AnniversaryState,
  pair: LunarPair,
): string {
  if (model === null) return "";
  const lacking = model.rows[0]!.dates.flatMap((d, i) =>
    d === null ? [i] : [],
  );
  if (lacking.length === 0) return "";
  const years = lacking.map((i) => model.next[i] ?? null);
  const lead = `${state.monthCode} next comes`;
  if (lacking.length === pair.length && new Set(years).size === 1) {
    return `${lead} ${when(years[0]!)}.`;
  }
  const parts = lacking.map(
    (i, n) => `${when(years[n]!)} (${labelOf(pair, i)})`,
  );
  return `${lead} ${parts.join(" and ")}.`;
}

/** Every text the reserved lines can say, so each holds the room of its longest. */
export function lineSamples(pair: LunarPair): {
  sentence: string[];
  next: string[];
  note: string[];
} {
  const base = {
    day: "30",
    code: WIDEST_MONTH_CODE,
    year: WIDEST_YEAR,
  };
  const dates = [WIDEST_DATE, WIDEST_DATE];
  const sentence = [
    sentenceText(pair, { ...base, dates, apart: 0 }),
    sentenceText(pair, { ...base, dates, apart: 99 }),
    sentenceText(pair, { ...base, dates: [WIDEST_DATE, null], apart: null }),
    sentenceText(pair, { ...base, dates: [null, null], apart: null }),
  ];
  const none = { next: [null, null] };
  const split = { next: [2000, null] };
  const row: AnniversaryRow = {
    year: 0,
    dates: [null, null],
    offsets: [null, null],
    apart: null,
  };
  const model = (next: readonly (number | null)[]): AnniversaryModel => ({
    rows: [row],
    window: { from: 0, to: 0 },
    ticks: [],
    weekdays: [],
    next,
    note: null,
    calls: [],
  });
  const state = { monthCode: WIDEST_MONTH_CODE, day: "30", year: WIDEST_YEAR };
  const next = [none, split, { next: [2000, 2000] }].map((m) =>
    nextText(model(m.next), state, pair),
  );
  const notes = pair.flatMap(
    (id) => lunarYearNote([id], -Infinity, Infinity) ?? [],
  );
  return { sentence, next, note: [...notes, notes.join(" ")] };
}

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

/** The weekday samples a plate's line holds, until the library has been asked. */
export const FALLBACK_WEEKDAYS: readonly string[] = ["Wednesday"];

/** The three plates for the first year; every plate reads NO SIGNAL where `model` is `null`. */
export function platesOf(
  model: AnniversaryModel | null,
  pair: LunarPair,
  weekdays: readonly string[],
): SafeHtml {
  const first = model?.rows[0] ?? null;
  const dateSamples = [WIDEST_DATE, NO_DATE];
  const plates: SignalPlate[] = pair.map((_, i) => ({
    caption:
      first === null ? labelOf(pair, i) : `${labelOf(pair, i)}, ${first.year}`,
    value: first === null ? null : (first.dates[i] ?? NO_DATE),
    line: model?.weekdays[i] ?? "",
    lineSamples: weekdays,
    series: (i + 1) as 1 | 2,
    samples: dateSamples,
  }));
  plates.push({
    caption: "Days apart",
    value:
      first === null
        ? null
        : first.apart === null
          ? NO_DATE
          : String(first.apart),
    line:
      first?.apart == null ? "" : first.apart === 0 ? "same day" : "days apart",
    lineSamples: ["same day", "days apart"],
    series: 3,
    samples: ["99", NO_DATE],
  });
  return signalPlates(plates);
}

// ---------------------------------------------------------------------------
// The chart
// ---------------------------------------------------------------------------

/**
 * The window the chart draws: the model's, with a spare day each side and, on the right, room for
 * the words written after the last mark ("same day", "29 days"), so none is cut at the edge.
 */
function frameOf(model: AnniversaryModel | null): {
  from: number;
  days: number;
} {
  const w = model?.window ?? { from: 0, to: 0 };
  const span = w.to - w.from + 1;
  return {
    from: w.from - MARGIN,
    days: span + 2 * MARGIN + Math.ceil(span * LABEL_ROOM),
  };
}

/** One row's lane: a mark where each calendar has the day, the days between and what it says. */
function laneOf(
  row: AnniversaryRow,
  pair: LunarPair,
  at: (offset: number) => number,
  day: number,
): SafeHtml {
  const [a, b] = row.offsets;
  const name = (i: number) => labelOf(pair, i);
  const parts: SafeHtml[] = [];
  if (a == null && b == null) {
    parts.push(
      mark({
        label: `${row.year}: no date in either calendar`,
        at: 0,
        span: 1,
        pattern: "dotted",
      }),
    );
    return lane(
      { label: String(row.year) },
      html`${parts}${valueLabel({ text: NO_DATE, at: 0, from: true })}`,
    );
  }
  if (a != null && b != null && row.apart === 0) {
    const centre = at(a + 0.5);
    return lane(
      { label: String(row.year) },
      html`${mark({ label: `${row.year}: both calendars on one day`, at: centre, emphasis: true })}${valueLabel({ text: apartText(0), at: centre, from: true })}`,
    );
  }
  const lo = Math.min(a ?? Infinity, b ?? Infinity);
  const hi = Math.max(a ?? -Infinity, b ?? -Infinity);
  if (a != null && b != null && hi - lo >= 2) {
    parts.push(
      mark({
        label: `${row.year}: the days between the two dates`,
        at: at(lo + 1),
        span: day * (hi - lo - 1),
        series: 3,
        pattern: "hatch",
      }),
    );
  }
  row.offsets.forEach((offset, i) => {
    if (offset === null) return;
    parts.push(
      mark({
        label: `${row.year}: ${name(i)} date`,
        at: at(offset),
        span: day,
        series: SERIES[i]!,
        pattern: i === 0 ? "solid" : "outline",
      }),
    );
  });
  // Short, so it fits beside a late mark on a phone: the hatch and the key say what is counted.
  const text = row.apart === null ? NO_DATE : daysText(row.apart);
  return lane(
    { label: String(row.year) },
    html`${parts}${valueLabel({ text, at: at(hi + 1), from: true })}`,
  );
}

/** The key under the chart: each mark and the word that names it. */
function keyOf(pair: LunarPair): SafeHtml {
  return chartKey([
    { series: 1, pattern: "solid", words: `${labelOf(pair, 0)} date` },
    { series: 2, pattern: "outline", words: `${labelOf(pair, 1)} date` },
    { series: 3, pattern: "hatch", words: "The days between" },
    { series: 1, pattern: "dotted", words: "No date that year" },
  ]);
}

/**
 * The chart: a lane for each of the eight years on the model's window, the axis of dates under
 * them, and the key. With no model the lanes are empty, so the panel has its final height.
 */
export function chartOf(
  model: AnniversaryModel | null,
  pair: LunarPair,
): SafeHtml {
  const frame = frameOf(model);
  const at = (offset: number): number => (offset - frame.from) / frame.days;
  const day = 1 / frame.days;
  const rows = model?.rows ?? [];
  const lanes = Array.from({ length: ROW_COUNT }, (_, i) => {
    const row = rows[i];
    return row === undefined
      ? lane({ label: "-" }, html``)
      : laneOf(row, pair, at, day);
  });
  const ticks = (model?.ticks ?? []).map((t) =>
    tick({ at: at(t.offset), label: t.label }),
  );
  return html`<div data-gate="grid">${lanes}${axis(ticks)}</div>${keyOf(pair)}`;
}

// ---------------------------------------------------------------------------
// The reserved lines
// ---------------------------------------------------------------------------

/** One line that holds the room of its longest text and shows nothing when `text` is empty. */
export function lineOf(text: string, samples: readonly string[]): SafeHtml {
  return reservedText({
    text,
    state: text === "" ? "off" : "live",
    samples,
    // A sentence wraps; only a short word is held on one line.
    format: (line) => html`${line}`,
  });
}
