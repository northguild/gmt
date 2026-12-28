/**
 * What Javanese Month Starts writes on screen beside its picture: the three plates and the page of
 * dates of the month shown, the lines under the date field and the line a screen reader hears.
 *
 * Every date and count is the library's, read by `javanese-month-starts.ts`. Text the library
 * refused is NO SIGNAL; a month with no date is a correct answer in muted words, never amber.
 */
import { MONTHS } from "~/data/javanese-names";
import { hold, html, type SafeHtml } from "~/widgets/builders";
import type { CheckedError } from "~/widgets/families/calendrical/checked-field";
import {
  mutedCell,
  signalCell,
  startTable,
} from "~/widgets/families/crescent/start-table";
import {
  SIGNAL_TEXT,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import {
  COUNT_IDENTITY,
  countSwatch,
  type JavaneseCount,
} from "~/widgets/families/javanese/count-identity";
import { countPlate } from "~/widgets/families/javanese/kurup-plates";
import styles from "~/widgets/tools/javanese-month-starts.module.css";
import { NO_DATE } from "./calendrical-text";
import { dateError, DATE_ERRORS } from "./crescent-announced-start";
import type { CrescentState } from "./crescent-fields";
import {
  MONTH_CODES,
  type JavaneseStartsFacts,
  type StartReading,
} from "./javanese-month-starts";
import {
  isMoved,
  isTyped,
  SOURCE_COUNTS,
} from "./javanese-month-starts-picture";
import type { FilledState } from "./javanese-month-starts-state";
import { ruleLabel } from "./javanese-month-starts-text";
import { wetonText } from "./javanese-reader";

const TYPED_NAME = "announced start, typed by you";
const MOVED_NAME = "computed, from the start you typed";

const sourceNames = (criterion: CrescentState): readonly string[] => [
  COUNT_IDENTITY.asapon.name,
  COUNT_IDENTITY.aboge.name,
  ruleLabel(criterion),
];

// ---------------------------------------------------------------------------
// Plates
// ---------------------------------------------------------------------------

const BLANK = "–";
const DATE_SAMPLE = "0000-00-00";
const WETON_SAMPLE = "Wednesday Kliwon, 30 days";
const TYPED_LINE = "Typed by you. ";
const MOVED_LINE = "From your start. ";
const LINE_SAMPLES = [
  `${MOVED_LINE}${WETON_SAMPLE}`,
  "outside the crescent functions' years",
  "no Javanese month to read",
];

const startLine = (start: StartReading): string =>
  [
    start.weton === null ? "" : wetonText(start.weton),
    start.daysInMonth === null ? "" : `${start.daysInMonth} days`,
  ]
    .filter(Boolean)
    .join(", ");

/** The month shown: its first day by each count, or why there is none. */
export function platesOf(
  code: string,
  facts: JavaneseStartsFacts | null,
): SignalPlate[] {
  const month = facts?.months.find((m) => m.code === code);
  return SOURCE_COUNTS.map((count, i) => {
    const plate = (value: string | null, line = "", muted = false) =>
      countPlate(count, {
        value,
        line,
        muted,
        samples: [DATE_SAMPLE, NO_DATE],
        lineSamples: LINE_SAMPLES,
      });
    const start = month?.sources[i];
    if (start === undefined || start.status === "pending") {
      return plate(BLANK, "", true);
    }
    if (start.status === "refused") return plate(null);
    if (start.status === "no-date") return plate(NO_DATE, start.reason, true);
    let lead = "";
    if (count === "islamic") {
      if (isTyped(facts!, code)) lead = TYPED_LINE;
      else if (isMoved(facts!, code)) lead = MOVED_LINE;
    }
    return plate(start.start, `${lead}${startLine(start)}`);
  });
}

/** What the plates are about: `Rejeb 1960 begins`. */
export const shownText = (state: FilledState): string =>
  `${MONTHS.nameOf(state.month)} ${state.year} begins`;

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

function firstCell(start: StartReading): SafeHtml | string {
  if (start.status === "refused") return signalCell(SIGNAL_TEXT);
  if (start.status === "pending") return mutedCell("reading");
  if (start.status === "no-date") {
    return mutedCell(start.reason ? `no date: ${start.reason}` : "no date");
  }
  return html`${start.start}<span class="${styles.weton}">${start.weton === null ? "" : wetonText(start.weton)}</span>`;
}

/** A row's name: the count's swatch and name, and what the row is where a name is not enough. */
const rowName = (count: JavaneseCount, detail = ""): SafeHtml =>
  html`<span class="${styles.name}">${countSwatch(count)}${COUNT_IDENTITY[count].name}</span>${detail === "" ? "" : html`<span class="${styles.weton}">${detail}</span>`}`;

const table = (
  caption: string,
  rows: Parameters<typeof startTable>[0]["rows"],
): SafeHtml => startTable({ caption, rowsAre: "Count", daysUnder: true, rows });

const computedLine = (text: string): SafeHtml =>
  html`<p class="${styles.note}">${text}</p>`;

/** The longest a row of the page can read, so a year, a rule or a typed date moves nothing. */
function tallest(caption: string, rule: string): SafeHtml[] {
  const rows = (first: SafeHtml) =>
    SOURCE_COUNTS.map((count) => ({
      name: rowName(
        count,
        count !== "islamic"
          ? ""
          : rule.length > MOVED_NAME.length
            ? rule
            : MOVED_NAME,
      ),
      first,
      days: "30",
    }));
  const line = computedLine("Computed start: 0000-00-00");
  return [
    mutedCell("no date: outside the crescent functions' years"),
    html`0000-00-00<span class="${styles.weton}">Wednesday Kliwon</span>`,
    signalCell(SIGNAL_TEXT),
  ].map((first) => html`${table(caption, rows(first))}${line}`);
}

function monthPage(
  code: string,
  state: FilledState,
  facts: JavaneseStartsFacts | null,
): { row: string; label: string; body: SafeHtml } {
  const month = facts?.months.find((m) => m.code === code);
  const label = MONTHS.nameOf(code);
  const caption = `${label}, year ${state.year}`;
  const rule = ruleLabel(state.criterion);
  const detail = (count: JavaneseCount): string => {
    if (count !== "islamic") return "";
    if (facts === null) return rule;
    if (isTyped(facts, code)) return TYPED_NAME;
    return isMoved(facts, code) ? MOVED_NAME : rule;
  };
  const rows = SOURCE_COUNTS.map((count, i) => {
    const start = month?.sources[i];
    return {
      name: rowName(count, detail(count)),
      first: start === undefined ? "" : firstCell(start),
      days: start?.daysInMonth == null ? "" : String(start.daysInMonth),
    };
  });
  const third = month?.sources[2]?.start ?? "";
  const moved =
    month !== undefined && month.computed !== "" && month.computed !== third
      ? `Computed start: ${month.computed}`
      : "";
  return {
    row: code,
    label,
    body: hold(
      html`${table(caption, rows)}${computedLine(moved)}`,
      /* A year of four digits, so a blank or short year in the field wraps no caption less. */
      tallest(`${label}, year 0000`, rule),
    ),
  };
}

/** The twelve pages, for `facts` or for none before the library has read. */
export const startPages = (
  state: FilledState,
  facts: JavaneseStartsFacts | null,
) => MONTH_CODES.map((code) => monthPage(code, state, facts));

// ---------------------------------------------------------------------------
// Sentences and the date field
// ---------------------------------------------------------------------------

const ACCEPTED: CheckedError = { code: "no-date", text: "Accepted." };
const SAME: CheckedError = {
  code: "no-date",
  text: "The same as the computed start.",
};
const UNREAD: CheckedError = { code: "no-date", text: "Not read." };

const refusal = (reason: string): string => `Not accepted. ${reason}`;

/** Every line the date field can answer with. */
export const FIELD_ERRORS: readonly CheckedError[] = [
  ACCEPTED,
  SAME,
  UNREAD,
  ...DATE_ERRORS.map((error) =>
    error.code === "refused" ? error : { ...error, text: refusal(error.text) },
  ),
];

/** The library's answer to the date in the field, `null` where the field holds none. */
export function fieldAnswer(
  state: FilledState,
  facts: JavaneseStartsFacts | null,
): CheckedError | null {
  const typed = facts?.typed;
  if (!typed || typed.month !== state.month) return null;
  const { verdict } = typed;
  if (verdict.status === "accepted") return ACCEPTED;
  if (verdict.status === "computed") return SAME;
  if (verdict.status === "unread") return UNREAD;
  const error = dateError(verdict);
  return verdict.status === "refused" && error !== null
    ? { ...error, text: refusal(error.text) }
    : error;
}

const javaneseMonth = (code: string, year: string): string =>
  `${MONTHS.nameOf(code)} ${year}`;

/** Which month the date field speaks for, or which month holds the typed date. */
export function fieldMonthText(
  state: FilledState,
  facts: JavaneseStartsFacts | null,
): string {
  if (state.announced !== "" && state.announcedMonth !== state.month) {
    return `${javaneseMonth(state.announcedMonth, state.year)} holds your date ${state.announced}. A date typed here replaces it.`;
  }
  const name = javaneseMonth(state.month, state.year);
  const hijri = facts?.months.find((m) => m.code === state.month)?.hijri;
  if (facts === null) return `For ${name}.`;
  return hijri
    ? `For ${name}, Islamic month ${Number(hijri.code.slice(1))} of ${hijri.year}.`
    : `For ${name}, which has no Islamic month to read.`;
}

export const FIELD_MONTH_SIZERS = [
  "Dulkangidah 0000 holds your date 0000-00-00. A date typed here replaces it.",
  "For Dulkangidah 0000, which has no Islamic month to read.",
];

const startText = (start: StartReading): string => {
  if (start.status === "date") return start.start;
  return start.status === "refused" ? "no signal" : "no date";
};

/** The chart and the field in words: the month shown, its three starts and the answer. */
export function sentenceOf(
  state: FilledState,
  facts: JavaneseStartsFacts,
): string {
  if (facts.year === null) {
    return state.year === ""
      ? "No signal. There is no year to read."
      : `No signal. ${state.year} is not a year the tool can read.`;
  }
  const month = facts.months.find((m) => m.code === state.month)!;
  const names = [...sourceNames(state.criterion)];
  if (isTyped(facts, month.code)) names[2] = TYPED_NAME;
  const starts = month.sources
    .map((start, i) => `${names[i]} ${startText(start)}`)
    .join("; ");
  const answer = fieldAnswer(state, facts);
  return `${MONTHS.nameOf(month.code)}, year ${state.year}: ${starts}.${answer === null ? "" : ` ${answer.text}`}`;
}
