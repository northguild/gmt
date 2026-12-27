/**
 * What One Day, Two Kurup shows, from its facts: the two plates, the shared weton, the month with
 * both counts in each day, the months each count runs through and the status sentence. Kit
 * builders only.
 */
import { MONTHS, WINDU } from "~/data/javanese-names";
import { html, type SafeHtml } from "~/widgets/builders";
import { hold } from "~/widgets/builders/hold";
import { pickMonthPage } from "~/widgets/builders/month-page";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import {
  COUNT_IDENTITY,
  countMark,
  countSwatch,
} from "~/widgets/families/javanese/count-identity";
import { countPlate } from "~/widgets/families/javanese/kurup-plates";
import plateStyles from "~/widgets/families/javanese/kurup-plates.module.css";
import styles from "~/widgets/tools/one-day-two-kurup.module.css";
import { NO_DATE } from "./calendrical-text";
import { dayOfMonth } from "./iso-month";
import type { JavaneseLib } from "./javanese-lib";
import {
  javaneseDateText,
  KURUPS,
  longDate,
  wetonText,
} from "./javanese-reader";
import {
  spansOf,
  type DayFacts,
  type KurupMonth,
  type MonthSpan,
} from "./one-day-two-kurup";

const BLANK = "–";
/** A held line's space when it has no words. */
const EMPTY = "\u00a0";

const windu = (yearOfWindu: number): string =>
  `Year ${yearOfWindu} of the windu, ${WINDU.nameOf(yearOfWindu)}`;

const DATE_SAMPLES = MONTHS.months.map(({ name }) => `00 ${name} 0000`);
const REASON_SAMPLES = [
  "Runs 00 September 0000 to 00 September 0000.",
  "Begins 00 September 0000.",
];
const LINE_SAMPLES = [
  ...WINDU.entries.map(({ code }) => windu(code)),
  ...REASON_SAMPLES,
];

/** The two plates; `null` before the library has read anything. */
export const platesOf = (facts: DayFacts | null): SignalPlate[] =>
  KURUPS.map((kurup, k) => {
    const plate = (value: string | null, line = "", muted = false) =>
      countPlate(kurup, {
        value,
        line,
        muted,
        samples: [...DATE_SAMPLES, NO_DATE],
        lineSamples: LINE_SAMPLES,
      });
    if (facts === null) return plate(BLANK, "", true);
    if (facts.kind === "refused") return plate(null);
    const date = facts.dates[k];
    return date
      ? plate(javaneseDateText(date), windu(date.yearOfWindu))
      : plate(NO_DATE, facts.reasons[k], true);
  });

const WETON_SAMPLE = "Wednesday Kliwon in both counts";
const REFUSED = "Choose a day above.";

/** The weton both counts share, or what to do where there is no day. */
export function sharedOf(facts: DayFacts | null): SafeHtml {
  let words = EMPTY;
  if (facts?.kind === "ok") words = `${wetonText(facts.weton)} in both counts`;
  if (facts?.kind === "refused") words = REFUSED;
  return html`<div class="${plateStyles.line}">${hold(words, [
    WETON_SAMPLE,
    REFUSED,
  ])}</div>`;
}

const inBoth = (facts: DayFacts & { kind: "ok" }): string =>
  KURUPS.map((kurup, k) => {
    const date = facts.dates[k];
    return `${COUNT_IDENTITY[kurup].name}: ${date ? javaneseDateText(date) : NO_DATE}`;
  }).join(". ");

/** The one sentence a screen reader hears after a change. */
export const summaryOf = (facts: DayFacts): string =>
  facts.kind === "refused"
    ? "The text is not a date."
    : `${facts.iso}, ${wetonText(facts.weton)}. ${inBoth(facts)}.`;

const shortDate = (lib: JavaneseLib, iso: string): string =>
  lib.calendar.formatDate(iso, "en-GB", { day: "numeric", month: "long" }) ||
  iso;

/**
 * `Jumadilakhir, then Rejeb from 11 December`. A year is written where a count enters it, so a
 * new year inside the month is seen.
 */
export function spanText(
  lib: JavaneseLib,
  spans: readonly MonthSpan[],
): string {
  return spans
    .map(({ date, from }, i) => {
      const before = spans[i - 1]?.date;
      const month = date ? MONTHS.nameOf(date.monthCode) : NO_DATE;
      const year =
        date && i > 0 && date.year !== before?.year ? ` ${date.year}` : "";
      return i === 0
        ? month
        : `then ${month}${year} from ${shortDate(lib, from)}`;
    })
    .join(", ");
}

const SPAN_SAMPLE =
  "Jumadilawal, then Jumadilakhir from 00 September, then Rejeb 0000 from 00 September";

const spanLines = (words: (k: number) => string): SafeHtml =>
  html`<div class="${styles.spans}">${KURUPS.map(
    (kurup, k) =>
      html`<div class="${styles.span}">${countSwatch(kurup)}<span
          >${COUNT_IDENTITY[kurup].name}: ${words(k)}</span
        ></div
      >`,
  )}</div>`;

/** One line for each count naming the Javanese months the civil month runs through. */
export const monthsOf = (
  lib: JavaneseLib | null,
  month: KurupMonth | null,
): SafeHtml =>
  // The two lines hold one box, so a short line leaves no gap between them.
  hold(
    spanLines((k) => (lib && month ? spanText(lib, spansOf(month, k)) : BLANK)),
    [spanLines(() => SPAN_SAMPLE)],
  );

/** The civil month, each day with its number in both counts; blank without one. */
export function calendarOf(
  lib: JavaneseLib,
  month: KurupMonth | null,
  picked: string,
): SafeHtml {
  return pickMonthPage(month, {
    titled: false,
    cell: (iso) =>
      html`<span class="${styles.face}"
        ><span class="${styles.civil}">${dayOfMonth(iso)}</span>${KURUPS.map(
          (kurup, k) => {
            const date = month!.days.get(iso)!.dates[k];
            return countMark(kurup, date ? date.day : BLANK, {
              begins: date?.day === 1,
            });
          },
        )}</span
      >`,
    select: {
      selected: picked,
      name: (iso) => {
        const { weton, dates } = month!.days.get(iso)!;
        const counts = KURUPS.map((kurup, k) => {
          const date = dates[k];
          return `${COUNT_IDENTITY[kurup].name} ${date ? javaneseDateText(date) : NO_DATE}`;
        }).join(". ");
        return `${longDate(lib, iso)}, ${wetonText(weton)}. ${counts}`;
      },
    },
  });
}
