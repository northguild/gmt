/**
 * What Galungan Across the Years writes on screen: the two plates, the calendar of the eight
 * years, the month of the picked date and the sentence a screen reader hears.
 * `galungan-across-the-years-mount.ts` places it.
 *
 * Every date and count is the library's, read by `galungan-across-the-years.ts`. A year with no
 * date and a year outside the range are correct answers in words; only a first year that is no
 * integer is NO SIGNAL.
 */
import { html, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { monthCell, monthPage } from "~/widgets/builders/month-page";
import { pickedLines } from "~/widgets/families/calendrical/picked-panel";
import {
  SIGNAL_TEXT,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/galungan-across-the-years.module.css";
import { NO_DATE } from "./calendrical-text";
import {
  twoDateYears,
  type HolyDayFacts,
  type HolyDayState,
  type HolyYear,
} from "./galungan-across-the-years";
import { dayOfMonth, type IsoMonth } from "./iso-month";
import { GREGORIAN_SHORT_MONTHS } from "./month-names";
import { dayText } from "./pawukon-reader";
import { ROW_COUNT } from "./year-rows";

export const CALENDAR_LABEL = "Eight years";

const OUTSIDE = "outside the range";

const DATE_SAMPLES = ["+275760-09-13", NO_DATE];

/** The month, 1 to 12, an ISO date is written with. */
const monthOf = (date: string): number => Number(date.slice(-5, -3));

/** The two plates; blank before the library has read. */
export function holyDayPlates(facts: HolyDayFacts | null): SignalPlate[] {
  const value = (text: (f: HolyDayFacts) => string): string | null =>
    facts === null ? "" : facts.firstYear === null ? null : text(facts);
  return [
    {
      caption: "Next date",
      value: value((f) => f.next || NO_DATE),
      series: 1,
      samples: DATE_SAMPLES,
    },
    {
      caption: "Years with two dates",
      value: value(twoDateYears),
      series: 3,
      samples: [`${ROW_COUNT} of ${ROW_COUNT}`],
    },
  ];
}

/** A date with its weekday's name. */
interface NamedDate {
  readonly date: string;
  readonly weekday: string;
  readonly since: number | null;
}

type NamedYear = Omit<HolyYear, "dates"> & {
  readonly dates: readonly NamedDate[];
};

/** The library's facts with each date's weekday, which `weekdayOf` asks the library for. */
export const namedFacts = (
  facts: HolyDayFacts,
  weekdayOf: (date: string) => string,
) => ({
  ...facts,
  years: facts.years.map((year) => ({
    ...year,
    dates: year.dates.map((d) => ({ ...d, weekday: weekdayOf(d.date) })),
  })),
});

export type NamedFacts = ReturnType<typeof namedFacts>;

export const datesShown = (facts: NamedFacts): NamedDate[] =>
  facts.years.flatMap((y) => y.dates);

/** The date picked at first: the next one where the calendar holds it, else its first. */
export function firstPick(facts: NamedFacts): string {
  const dates = datesShown(facts);
  return (dates.find((d) => d.date === facts.next) ?? dates[0])?.date ?? "";
}

/** The year that holds `date`, else the first. */
export const yearOfDate = (facts: NamedFacts, date: string): NamedYear =>
  facts.years.find((y) => y.dates.some((d) => d.date === date)) ??
  facts.years[0]!;

/** The words a year with no date reads along its row. */
function wordsOf(year: NamedYear): SafeHtml {
  if (year.status === "refused") {
    return html`<span class="${styles.words}" data-signal>${SIGNAL_TEXT}</span>`;
  }
  return html`<span class="${styles.words}"
    >${year.status === "outside" ? OUTSIDE : NO_DATE}</span
  >`;
}

/** Twelve months of one year: a button where the month holds a date, an empty box elsewhere. */
function monthsOf(year: NamedYear | undefined, next: string): SafeHtml {
  if (year !== undefined && year.status !== "dates") return wordsOf(year);
  return html`${GREGORIAN_SHORT_MONTHS.map((_, i) => {
    const found = year?.dates.find((d) => monthOf(d.date) === i + 1);
    if (found === undefined) {
      return html`<span class="${styles.empty}" aria-hidden="true"></span>`;
    }
    const isNext = found.date === next;
    return html`<button
      type="button"
      class="${styles.date}"
      data-date="${found.date}"
      ${isNext ? html`data-next` : ""}
      aria-pressed="false"
      aria-label="${found.weekday}, ${found.date}${isNext ? ", the next one from today" : ""}"
    >${dayOfMonth(found.date)}</button>`;
  })}`;
}

/** The eight years, for `facts` or for none before the library has read. */
export function yearCalendar(facts: NamedFacts | null): SafeHtml {
  const header = html`<div class="${styles.row}" data-header aria-hidden="true">
    <span class="${styles.year}"></span>${GREGORIAN_SHORT_MONTHS.map(
      (name) =>
        html`<span class="${styles.month}"
          ><span class="${styles.long}">${name}</span
          ><span class="${styles.short}">${name.slice(0, 1)}</span></span
        >`,
    )}
  </div>`;
  const rows = Array.from({ length: ROW_COUNT }, (_, i) => {
    const year = facts?.years[i];
    const label =
      year === undefined || Number.isNaN(year.year) ? "" : String(year.year);
    return html`<div
      class="${styles.row}"
      role="group"
      aria-label="${label || `Year ${i + 1}`}"
    >
      <span class="${styles.year}">${label}</span>${monthsOf(year, facts?.next ?? "")}
    </div>`;
  });
  return html`${header}${rows}`;
}

const countOf = (since: number | null): string =>
  since === null
    ? "No date before it in range"
    : `${since} days since the one before`;

/** The two lines that name the picked date; blank lines hold their height without one. */
export const namedLines = (found: NamedDate | undefined): SafeHtml =>
  found === undefined
    ? pickedLines(NO_DATE, "")
    : pickedLines(`${found.weekday}, ${found.date}`, countOf(found.since));

/** The month of the picked date with that day marked; six blank weeks without one. */
export function pickedMonth(month: IsoMonth | null, date: string): SafeHtml {
  const days = new Map(month?.dates.map((d) => [d.iso, d.solar]));
  return monthPage({
    title: month?.title ?? "Month",
    weeks:
      month?.weeks ??
      Array.from({ length: 6 }, () => Array<null>(7).fill(null)),
    cell: (iso) =>
      html`<div class="${monthCell} ${styles.day}" ${iso === date ? html`data-marked` : ""}>${days.get(iso)!}</div>`,
    label:
      month === null
        ? "No month to show"
        : `${month.title}, with day ${dayOfMonth(date)} marked`,
    list: html``,
    gate: "grid",
  });
}

export const holyDayKey = (): SafeHtml => {
  const mark = (state: string): SafeHtml =>
    html`<span class="${styles.date}" data-key="${state}"></span>`;
  return chartKey([
    { mark: mark("day"), words: "The day" },
    { mark: mark("picked"), words: "The date picked" },
    { mark: mark("next"), words: "The next one from today" },
  ]);
};

/** The sentence a screen reader hears for the day, the eight years and the picked date. */
export function sentenceOf(
  facts: NamedFacts,
  state: HolyDayState,
  date: string,
): string {
  if (facts.firstYear === null) {
    return "NO SIGNAL, the library read no such years.";
  }
  const [next, two] = holyDayPlates(facts);
  const year = yearOfDate(facts, date);
  const found = year.dates.find((d) => d.date === date);
  const shown =
    year.status === "outside"
      ? OUTSIDE
      : year.dates.map((d) => d.date).join(" and ") || NO_DATE;
  const picked =
    found === undefined
      ? ""
      : ` Picked ${found.weekday}, ${found.date}. ${countOf(found.since)}.`;
  return `${dayText(state)}. Next date ${next!.value}. Years with two dates ${two!.value}. Year ${year.year}: ${shown}.${picked}`;
}
