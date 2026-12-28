/**
 * What Weton Wheel writes on screen: its three plates, the returns, the ring with its names, the
 * month of the picked day and the words a screen reader hears. `weton-wheel-mount.ts` places it.
 *
 * A day of the chosen weekday, a day of the chosen pasaran and a day of both take three fills,
 * so they read apart without colour, and each day's name says its pair.
 */
import type { JavaneseWeton } from "@northguild/gmt";
import { PASARAN } from "~/data/javanese-names";
import { html, type SafeHtml } from "~/widgets/builders";
import { cycleRing, type RingHub } from "~/widgets/builders/cycle-ring";
import { swatch } from "~/widgets/builders/swatch";
import { blankMonthPage, pickMonthPage } from "~/widgets/builders/month-page";
import {
  SIGNAL_TEXT,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/weton-wheel.module.css";
import { NO_DATE } from "./calendrical-text";
import { WEEKDAY_LONG } from "./holiday-widgets";
import { dayOfMonth, type IsoMonth } from "./iso-month";
import type { JavaneseLib } from "./javanese-lib";
import { longDate, wetonText } from "./javanese-reader";
import {
  RETURN_COUNT,
  placeIn,
  type Side,
  type WetonFacts,
  type WetonKind,
  type WetonRound,
  type WetonWheelState,
} from "./weton-wheel";

const DATE_SAMPLES = ["0000-00-00", NO_DATE];
const WETON_SAMPLES = ["Wednesday Kliwon", NO_DATE];
const AFTER_SUNSET = ", the day after the birth date";
const ASK_BIRTH = "Enter a date of birth";
const ASK_FROM = "Enter a date to search from";
const SAME = "The search date has this pair";
const NONE_SINCE_BIRTH = "No date with this pair since the birth";

/** A held line's space when it has no words. */
const BLANK = "\u00a0";

/** Every plate holds the reader's weton, or a date that has it: the colour of "both" in the key. */
const MINE = { series: 3, pattern: "solid" } as const;

const refused = (facts: WetonFacts): boolean =>
  facts.status === "refused" || facts.fromStatus === "refused";

function wetonPlate(
  facts: WetonFacts | null,
  state: WetonWheelState,
): SignalPlate {
  const plate = (value: string | null, line: string): SignalPlate => ({
    caption: "The weton",
    value,
    line,
    ...MINE,
    samples: WETON_SAMPLES,
    lineSamples: [`Read from 0000-00-00${AFTER_SUNSET}`, ASK_BIRTH],
  });
  if (facts === null) return plate(NO_DATE, "");
  if (facts.status === "refused") return plate(null, "");
  if (facts.weton === null) {
    return plate(NO_DATE, facts.status === "blank" ? ASK_BIRTH : "");
  }
  const { start } = state;
  return plate(
    wetonText(facts.weton),
    start.kind === "pair"
      ? "As chosen"
      : `Read from ${facts.dateRead}${start.afterSunset ? AFTER_SUNSET : ""}`,
  );
}

function sidePlate(
  facts: WetonFacts | null,
  side: "before" | "after",
  kind: WetonKind,
): SignalPlate {
  const plate = (value: string | null, line = ""): SignalPlate => ({
    caption: side === "before" ? "On or before" : "On or after",
    value,
    line,
    ...MINE,
    samples: DATE_SAMPLES,
    lineSamples: [SAME, ASK_FROM, NONE_SINCE_BIRTH],
  });
  if (facts === null) return plate(NO_DATE);
  const found: Side = facts[side];
  if (found.kind === "unread") {
    if (refused(facts)) return plate(null);
    return plate(NO_DATE, facts.fromStatus === "blank" ? ASK_FROM : "");
  }
  if (found.kind === "none") {
    return plate(
      NO_DATE,
      side === "before" && kind === "birth" ? NONE_SINCE_BIRTH : "",
    );
  }
  return plate(found.date, found.date === facts.from ? SAME : "");
}

export const platesOf = (
  facts: WetonFacts | null,
  state: WetonWheelState,
): SignalPlate[] => [
  wetonPlate(facts, state),
  sidePlate(facts, "before", state.start.kind),
  sidePlate(facts, "after", state.start.kind),
];

const days = (n: number): string => `${n} ${n === 1 ? "day" : "days"}`;

/** How far off the first return is, said from today or from the search date. */
function waitText(wait: number, fromToday: boolean): string {
  if (wait === 0) return fromToday ? "today" : "on the search date";
  return fromToday ? `in ${days(wait)}` : `${days(wait)} after the search date`;
}

/** The returns, one row each whether or not it holds a date, so the list keeps its height. */
export function returnList(
  facts: WetonFacts | null,
  fromToday = true,
): SafeHtml {
  const rows = Array.from({ length: RETURN_COUNT }, (_, i) => {
    const found = facts?.returns[i];
    if (found === undefined) {
      const lost = facts !== null && refused(facts);
      return { date: lost ? SIGNAL_TEXT : BLANK, note: BLANK, lost };
    }
    let note = BLANK;
    if (i === 0) {
      if (facts!.wait !== null) note = waitText(facts!.wait, fromToday);
    } else if (found.since !== null) note = `${days(found.since)} later`;
    return { date: found.date || NO_DATE, note, lost: false };
  });
  return html`<ol class="${styles.returns}" aria-label="The next returns">${rows.map(
    (row) =>
      html`<li class="${styles.return}" ${row.lost ? html`data-signal` : ""}><span class="${styles.returnDate}">${row.date}</span> <span class="${styles.note}">${row.note}</span></li>`,
  )}</ol>`;
}

const RING_TRACKS = [
  { label: "Weekday", series: 1, positions: WEEKDAY_LONG.length },
  { label: "Pasaran", series: 2, positions: PASARAN.entries.length },
] as const;

export const ringMarkup = (): SafeHtml =>
  cycleRing({
    tracks: RING_TRACKS.map((t) => ({ ...t, at: null, labelEvery: null })),
    hub: hubOf(null, ""),
    state: "idle",
  });

/** The day of the round, counted from 1; the next date with the pair is day 1 again. */
function dayIn(round: WetonRound, date: string): number {
  return (placeIn(round, date) % round.days.length) + 1;
}

export function hubOf(round: WetonRound | null, date: string): RingHub {
  return round === null
    ? { cap: "Day", value: "–", sub: "no round" }
    : {
        cap: "Day",
        value: String(dayIn(round, date)),
        sub: `of ${round.days.length}`,
      };
}

/** Each track's turn: the weekday's and the pasaran's place under the index. */
export const turnsOf = (weton: JavaneseWeton): [number, number] => [
  (weton.dayOfWeek - 1) / RING_TRACKS[0].positions,
  (weton.pasaran - 1) / RING_TRACKS[1].positions,
];

/** The slider's words for stop `n`: the stop after the last day is day 1 come round again. */
export const stopText = (n: number, length: number): string =>
  n === length ? "Day 1 again" : `Day ${(n % length) + 1}`;

/** `Day 14 of 35, Monday Pon, 7 December 2026`. */
export const sliderText = (
  lib: JavaneseLib,
  round: WetonRound,
  date: string,
  weton: JavaneseWeton,
): string =>
  `${
    placeIn(round, date) === round.days.length
      ? stopText(round.days.length, round.days.length)
      : `Day ${dayIn(round, date)} of ${round.days.length}`
  }, ${wetonText(weton)}, ${longDate(lib, date)}`;

/** Which of the pair a day shares. */
type Mark = "weekday" | "pasaran" | "return" | undefined;

const markOf = (day: JavaneseWeton, pair: JavaneseWeton): Mark => {
  const weekday = day.dayOfWeek === pair.dayOfWeek;
  const pasaran = day.pasaran === pair.pasaran;
  if (weekday && pasaran) return "return";
  if (weekday) return "weekday";
  return pasaran ? "pasaran" : undefined;
};

/** `Tuesday Kliwon, return`. */
export const pairWords = (day: JavaneseWeton, pair: JavaneseWeton): string =>
  `${wetonText(day)}${markOf(day, pair) === "return" ? ", return" : ""}`;

const PATTERNS = {
  weekday: "hatch",
  pasaran: "dotted",
  return: "solid",
} as const;

export const KEY_ITEMS = [
  { series: 1, pattern: "hatch", words: "Your weekday" },
  { series: 2, pattern: "dotted", words: "Your pasaran" },
  { series: 3, pattern: "solid", words: "Both: your weton returns" },
] as const;

/**
 * What the ring's two colours mark, outer ring first, then the shown day's own two names. Without a
 * day the last line says so and holds its room.
 */
export function underRing(day: JavaneseWeton | null): SafeHtml {
  const rows = [
    { ...KEY_ITEMS[0], words: "Outer ring: your weekday" },
    { ...KEY_ITEMS[1], words: "Inner ring: your pasaran" },
  ];
  return html`<ul class="${styles.under}">${rows.map(
    (row) => html`<li>${swatch(row)}<span>${row.words}</span></li>`,
  )}<li><span>This day: <b>${day ? wetonText(day) : NO_DATE}</b></span></li></ul>`;
}

/** The month of the picked day; six blank weeks without one or without a pair. */
export function pageOf(
  lib: JavaneseLib,
  month: IsoMonth | null,
  pair: JavaneseWeton | null,
  picked: string,
): SafeHtml {
  if (month === null || pair === null) return blankMonthPage("grid");
  const days = new Map(
    month.dates.map((d) => [
      d.iso,
      lib.javanese.convertDateToJavaneseWeton(d.iso)!,
    ]),
  );
  return pickMonthPage(month, {
    cell: (iso) => {
      const day = days.get(iso)!;
      const mark = markOf(day, pair);
      return html`<span
        class="${styles.face}"
        ${mark ? html`data-mark="${mark}" data-pattern="${PATTERNS[mark]}"` : ""}
        ><span class="${styles.number}">${dayOfMonth(iso)}</span
        ><span class="${styles.pasaran}">${PASARAN.nameOf(day.pasaran)}</span></span
      >`;
    },
    select: {
      selected: picked,
      name: (iso) =>
        `${longDate(lib, iso)}, ${pairWords(days.get(iso)!, pair)}`,
    },
  });
}

/** The sentence a screen reader hears after a control changes what is read. */
export function sentenceOf(facts: WetonFacts, state: WetonWheelState): string {
  if (facts.status === "refused") {
    const what =
      state.start.kind === "birth" ? "birth date" : "weekday and pasaran";
    return `NO SIGNAL, the library did not accept the ${what}.`;
  }
  if (facts.status === "blank") return `${ASK_BIRTH}.`;
  if (facts.weton === null) {
    return `${NO_DATE}: the day after the birth date is outside the range.`;
  }
  const weton = wetonText(facts.weton);
  if (facts.fromStatus === "blank") return `${weton}. ${ASK_FROM}.`;
  if (facts.fromStatus === "refused") {
    return `${weton}. NO SIGNAL, the library did not accept the date to search from.`;
  }
  const side = (found: Side): string =>
    found.kind === "date" ? found.date : NO_DATE;
  const next = facts.returns.map((r) => r.date || NO_DATE).join(", ");
  return `${weton}. On or before ${side(facts.before)}, on or after ${side(facts.after)}. Next returns: ${next}.`;
}
