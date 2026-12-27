/**
 * What Javanese Month Starts writes on screen: the lane and the page of each month, the key, the
 * two sentences, the lines under the date field, the calls and the line a screen reader hears.
 *
 * Every date and count is the library's, read by `javanese-month-starts.ts`. Text the library
 * refused is NO SIGNAL; a month with no date is a correct answer in muted words, never amber.
 */
import { KURUP_NAMES, MONTHS } from "~/data/javanese-names";
import { hold, html, type SafeHtml } from "~/widgets/builders";
import type { CheckedError } from "~/widgets/families/calendrical/checked-field";
import type {
  LanesPagerContent,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  monthRow,
  monthRows,
  monthRowsKey,
} from "~/widgets/families/calendrical/month-rows";
import {
  lettered,
  mutedCell,
  signalCell,
  startTable,
} from "~/widgets/families/crescent/start-table";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/javanese-month-starts.module.css";
import { dateError, DATE_ERRORS } from "./crescent-announced-start";
import type { CrescentState } from "./crescent-fields";
import {
  MONTH_CODES,
  type JavaneseStartsFacts,
  type MonthReading,
  type SourceLetter,
  type StartReading,
} from "./javanese-month-starts";
import type { FilledState } from "./javanese-month-starts-state";
import { ruleLabel } from "./javanese-month-starts-text";
import { wetonText } from "./javanese-reader";

/** The columns of a lane: the earliest start and four days after, the widest a month can be. */
const DAYS = 5;

const TYPED_NAME = "announced start, typed by you";
const MOVED_NAME = "computed, from the start you typed";

/** `Pasa M09`. */
export const monthName = (code: string): string =>
  `${MONTHS.nameOf(code)} ${code}`;

const sourceNames = (
  criterion: CrescentState,
): Readonly<Record<SourceLetter, string>> => ({
  A: KURUP_NAMES.asapon,
  B: KURUP_NAMES.aboge,
  C: ruleLabel(criterion),
});

export const startKey = (criterion: CrescentState): SafeHtml => {
  const names = sourceNames(criterion);
  return monthRowsKey(
    (["A", "B", "C"] as const).map((letter) => ({
      letter,
      label: names[letter],
    })),
  );
};

/** Whether the month's third row starts on the date the reader typed. */
const isTyped = (facts: JavaneseStartsFacts, code: string): boolean =>
  facts.typed?.month === code && facts.typed.verdict.status === "accepted";

/** Whether the typed start changes this month's first day or length. */
const isMoved = (facts: JavaneseStartsFacts, code: string): boolean =>
  facts.moves.some((m) => m.code === code && m.year === facts.year);

// ---------------------------------------------------------------------------
// Lanes and pages
// ---------------------------------------------------------------------------

function laneNote(
  facts: JavaneseStartsFacts,
  month: MonthReading,
): string | undefined {
  if (month.sources.some((s) => s.status === "pending")) return "reading";
  if (isTyped(facts, month.code)) return "C typed by you";
  return isMoved(facts, month.code) ? "C computed from your start" : undefined;
}

function firstCell(start: StartReading): SafeHtml | string {
  if (start.status === "refused") return signalCell(SIGNAL_TEXT);
  if (start.status === "pending") return mutedCell("reading");
  if (start.status === "no-date") {
    return mutedCell(start.reason ? `no date: ${start.reason}` : "no date");
  }
  return html`${start.start}<span class="${styles.weton}">${start.weton === null ? "" : wetonText(start.weton)}</span>`;
}

const table = (
  caption: string,
  rows: Parameters<typeof startTable>[0]["rows"],
): SafeHtml =>
  startTable({ caption, rowsAre: "Source", daysUnder: true, rows });

const computedLine = (text: string): SafeHtml =>
  html`<p class="${styles.note}">${text}</p>`;

/** The longest a row of the page can read, so a year, a rule or a typed date moves nothing. */
function tallest(caption: string): SafeHtml[] {
  const rows = (first: SafeHtml) =>
    (
      [
        ["A", KURUP_NAMES.asapon],
        ["B", KURUP_NAMES.aboge],
        ["C", MOVED_NAME],
      ] as const
    ).map(([letter, label]) => ({
      name: lettered({ letter, label }),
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
): PageSpec {
  const month = facts?.months.find((m) => m.code === code);
  const caption = `${monthName(code)}, year ${state.year}`;
  const names = sourceNames(state.criterion);
  const rows = (["A", "B", "C"] as const).map((letter, i) => {
    const start = month?.sources[i];
    const own =
      letter !== "C" || facts === null
        ? names[letter]
        : isTyped(facts, code)
          ? TYPED_NAME
          : isMoved(facts, code)
            ? MOVED_NAME
            : names.C;
    return {
      name: lettered({ letter, label: own }),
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
    label: monthName(code),
    body: hold(
      html`${table(caption, rows)}${computedLine(moved)}`,
      /* A year of four digits, so a blank or short year in the field wraps no caption less. */
      tallest(`${monthName(code)}, year 0000`),
    ),
  };
}

/** The twelve lanes and pages, for `facts` or for none before the library has read. */
export function startLanes(
  state: FilledState,
  facts: JavaneseStartsFacts | null,
): LanesPagerContent {
  const { axis, lanes } = monthRows({
    days: DAYS,
    rows: MONTH_CODES.map((code) => {
      const month = facts?.months.find((m) => m.code === code);
      return monthRow(
        code,
        monthName(code),
        month,
        facts === null || month === undefined
          ? undefined
          : laneNote(facts, month),
      );
    }),
  });
  return {
    axis,
    lanes,
    pages: MONTH_CODES.map((code) => monthPage(code, state, facts)),
  };
}

// ---------------------------------------------------------------------------
// Sentences, the date field and the calls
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
    ? `For ${name}, Islamic month ${hijri.code} ${hijri.year}.`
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
  const names = sourceNames(state.criterion);
  if (isTyped(facts, month.code)) {
    Object.assign(names, { C: TYPED_NAME });
  }
  const starts = month.sources
    .map((s) => `${names[s.letter]} ${startText(s)}`)
    .join("; ");
  const answer = fieldAnswer(state, facts);
  return `${monthName(month.code)}, year ${state.year}: ${starts}.${answer === null ? "" : ` ${answer.text}`}`;
}
