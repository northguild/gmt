/**
 * What Skipped and Repeated Days writes on screen, as markup: the plates for the chosen day, the
 * line that names the month's left out and doubled numbers, the drawing of numbers against days
 * and the month as a table. Built from the kit; `skipped-and-repeated-days-mount.ts` places it.
 *
 * Text the library refused is NO SIGNAL. A year the calendar does not reach is a correct answer in
 * words, never amber.
 */
import { html, table, type SafeHtml } from "~/widgets/builders";
import { dayThreads } from "~/widgets/families/calendrical/day-threads";
import {
  SIGNAL_TEXT,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { repeatedDayText } from "./calendrical-field-text";
import { NO_CALENDAR_DATE } from "./calendrical-text";
import { LAST_NUMBER, civilDaysOf, type PrintedMonth } from "./printed-days";
import type { DayFacts } from "./skipped-and-repeated-days";
import { WIDEST_DATE, WIDEST_MONTH_CODE } from "./widest-date";

type Reading = Extract<DayFacts, { kind: "ok" }>;

/** `once` is the word the adapters' `repeatedDay` reads as a day printed once. */
const placeText = (place: Reading["place"]): string =>
  repeatedDayText(place === "once" ? "null" : place);

/** The plates for facts; `null` (no library yet) and refused text are NO SIGNAL. */
export function dayPlates(facts: DayFacts | null): SignalPlate[] {
  const ok = facts?.kind === "ok" ? facts : null;
  const value = (text: string | undefined): string | null =>
    ok ? (text ?? null) : facts?.kind === "outside" ? NO_CALENDAR_DATE : null;
  return [
    {
      caption: "Printed number",
      value: value(ok ? String(ok.number) : undefined),
      line: "",
      series: 1,
      samples: [String(LAST_NUMBER), NO_CALENDAR_DATE],
    },
    {
      caption: "ISO date",
      value: value(ok?.date),
      line: "",
      series: 2,
      samples: [WIDEST_DATE, NO_CALENDAR_DATE],
    },
    {
      caption: "Which of two",
      value: value(ok ? placeText(ok.place) : undefined),
      line: "",
      series: 3,
      samples: [placeText("second"), placeText("once"), NO_CALENDAR_DATE],
    },
    {
      caption: "Day of the month by count",
      value: value(ok ? String(ok.count) : undefined),
      line: ok ? `of ${ok.month.days} days` : "",
      lineSamples: [`of ${LAST_NUMBER} days`],
      series: 1,
      samples: [String(LAST_NUMBER), NO_CALENDAR_DATE],
    },
  ];
}

/** What the slider says for a civil day. */
export const valueTextOf = (facts: Reading): string =>
  facts.place === "once"
    ? `${facts.date}, day ${facts.number}`
    : `${facts.date}, day ${facts.number}, ${placeText(facts.place)}`;

const numbersOf = (month: PrintedMonth, kind: "skipped" | "twice"): string =>
  month.numbers
    .filter((n) => n.kind === kind)
    .map((n) => n.number)
    .join(", ");

/** Which numbers the month leaves out or prints twice. */
export function monthSentence(month: PrintedMonth): string {
  const skipped = numbersOf(month, "skipped");
  const twice = numbersOf(month, "twice");
  if (skipped === "" && twice === "") return "Every number is printed once.";
  return `${skipped === "" ? "No number is skipped." : `Skipped: ${skipped}.`} ${
    twice === "" ? "No number is printed twice." : `Printed twice: ${twice}.`
  }`;
}

const substituted = (asked: string, shown: string): string =>
  `This year has no ${asked}, so ${shown} is shown. `;

const OUTSIDE_SENTENCE = `${NO_CALENDAR_DATE} for that year.`;
const REFUSED_SENTENCE = SIGNAL_TEXT;

/** Every length the summary line can take, so it holds its room. */
export const SENTENCE_SIZERS: readonly string[] = [
  `${substituted(WIDEST_MONTH_CODE, WIDEST_MONTH_CODE)}Skipped: 30, 30. Printed twice: 30, 30.`,
  OUTSIDE_SENTENCE,
  REFUSED_SENTENCE,
];

/** The summary line. `asked` is the month code the reader had chosen. */
export function summaryOf(
  facts: DayFacts,
  asked: string,
): { text: string; state: "ok" | "note" | "sentinel" } {
  switch (facts.kind) {
    case "refused":
      return { text: REFUSED_SENTENCE, state: "sentinel" };
    case "outside":
      return { text: OUTSIDE_SENTENCE, state: "note" };
    case "ok": {
      const note =
        asked === facts.month.code ? "" : substituted(asked, facts.month.code);
      return { text: `${note}${monthSentence(facts.month)}`, state: "ok" };
    }
  }
}

/** The sentence a screen reader hears. */
export function sentenceOf(facts: DayFacts, asked: string): string {
  const line = summaryOf(facts, asked).text;
  return facts.kind === "ok"
    ? `${valueTextOf(facts)}, of ${facts.month.code} ${facts.month.year}, civil day ${facts.count} of ${facts.month.days}. ${line}`
    : line;
}

const NUMBERS = Array.from({ length: LAST_NUMBER }, (_, i) => i + 1);

/** The numbers 1 to 30 over the month's civil days, a thread for each date. */
export function monthDrawing(
  month: PrintedMonth | null,
  count: number,
): SafeHtml {
  const days = month === null ? [] : civilDaysOf(month);
  const stateOf = (number: number): "plain" | "empty" | "forked" => {
    const kind = month?.numbers[number - 1]?.kind;
    return kind === "skipped" ? "empty" : kind === "twice" ? "forked" : "plain";
  };
  return dayThreads({
    label:
      month === null
        ? "Numbers against days, no reading"
        : `Month ${month.code} of ${month.year}: numbers 1 to ${LAST_NUMBER} against ${month.days} civil days. ${monthSentence(month)}`,
    tops: NUMBERS.map((number) => ({
      id: String(number),
      text: String(number),
      state: stateOf(number),
    })),
    feet: (month === null ? NUMBERS : days.map((_, i) => i + 1)).map((n) => ({
      id: String(n),
      text: month === null ? "" : String(n),
    })),
    threads: days.map((day, i) => ({
      top: String(day.number),
      foot: String(i + 1),
    })),
    chosen: month === null ? null : String(count),
  });
}

/** The month as rows, a number and its date or dates. */
export function monthTable(month: PrintedMonth | null): SafeHtml {
  return table({
    caption: "The month, number by number",
    columns: [
      { key: "number", header: "Number", align: "end", numeric: true },
      { key: "dates", header: "Dates", align: "start", numeric: true },
    ],
    rows: (month?.numbers ?? []).map((n) => ({
      number: String(n.number),
      dates:
        n.kind === "once"
          ? n.date
          : n.kind === "twice"
            ? html`${n.first} and ${n.second}`
            : "left out, no date",
    })),
    rowHeader: "number",
  });
}
