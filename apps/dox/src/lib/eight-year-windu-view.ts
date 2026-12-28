/**
 * What the Eight-Year Windu shows of its year, from its facts: the two plates and the line under
 * them, the grid of the 35 weton and the status sentence (`eight-year-windu-lengths.ts` draws the
 * months). Kit builders only; no library call of its own.
 */
import type { JavaneseKurup, JavaneseWeton } from "@northguild/gmt";
import {
  KURUP_NAMES,
  KURUP_RANGE,
  PASARAN,
  WINDU,
} from "~/data/javanese-names";
import { html, type SafeHtml } from "~/widgets/builders";
import { hold } from "~/widgets/builders/hold";
import type {
  DayGridOptions,
  DayGridRow,
} from "~/widgets/families/calendrical/day-grid";
import type { SignalPlate } from "~/widgets/families/holiday/signal-plates";
import { countPlate } from "~/widgets/families/javanese/kurup-plates";
import plateStyles from "~/widgets/families/javanese/kurup-plates.module.css";
import styles from "~/widgets/tools/eight-year-windu.module.css";
import { NO_DATE } from "./calendrical-text";
import { WINDU_LENGTH, type WinduFacts } from "./eight-year-windu";
import { weekdayLong } from "./holiday-widgets";
import { KURUPS, wetonText } from "./javanese-reader";
import { WIDEST_DATE } from "./widest-date";

/** The weekdays as the library numbers them, Monday first. */
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const COLUMNS = PASARAN.entries.map((entry) => entry.name);

/** The pattern a count's years are drawn with in the grid. */
const MARK_OF = { asapon: "chosen", aboge: "marked" } as const;

/** A year's place and name, as the lanes, pages and line write it. */
const nameOf = (place: number): string => WINDU.nameOf(place);

export function gridOptions(
  facts: WinduFacts | null,
  part = "",
): DayGridOptions {
  const years = facts?.years ?? [];
  const rows: DayGridRow[] = WEEKDAYS.map((weekday) => ({
    label: weekdayLong(weekday),
    days: COLUMNS.length,
    marks: years.flatMap(({ year, counts }, i) =>
      counts.flatMap(({ kurup, weton }) => {
        if (weton?.dayOfWeek !== weekday) return [];
        const place = i + 1;
        const mark = {
          day: weton.pasaran,
          key: MARK_OF[kurup],
          word: `${KURUP_NAMES[kurup]}, year ${place} ${nameOf(place)}`,
          shape: html`<span class="${styles.place}">${place}</span>`,
        };
        return year === facts!.year
          ? [
              mark,
              {
                day: weton.pasaran,
                key: "first" as const,
                word: mark.word,
                listed: false as const,
              },
            ]
          : [mark];
      }),
    ),
  }));
  return {
    part,
    label: "The weton each year of the windu begins on",
    columns: COLUMNS.length,
    columnLabels: COLUMNS,
    rows,
    unit: "day",
    legend: [
      [MARK_OF.asapon, KURUP_NAMES.asapon],
      [MARK_OF.aboge, KURUP_NAMES.aboge],
      ["first", "The year shown"],
    ],
    shortLabels: true,
  };
}

/** Every weton the library's codes can write, so a plate keeps the widest. */
const PLATE_WETON = WEEKDAYS.flatMap((dayOfWeek) =>
  PASARAN.entries.map(({ code }) =>
    wetonText({ dayOfWeek, pasaran: code as JavaneseWeton["pasaran"] }),
  ),
);

/** What a plate says where its count has no date: the years it has dates for. */
const RANGE_LINE: Readonly<Record<JavaneseKurup, string>> = {
  asapon: `Dates for the years ${KURUP_RANGE.asapon.firstYear} to ${KURUP_RANGE.asapon.lastYear}.`,
  aboge: `Dates from the year ${KURUP_RANGE.aboge.firstYear}.`,
};

const newYearLine = (iso: string): string => `1 Sura is ${iso}`;

/** The two plates for a reading; `null` before the library has read anything. */
export function platesOf(facts: WinduFacts | null): SignalPlate[] {
  return KURUPS.map((kurup, i) => {
    const count = facts?.shown.counts[i];
    const refused = facts !== null && facts.year === null;
    const weton = count?.weton ?? null;
    let value: string | null = "–";
    let line = "";
    if (refused) value = null;
    else if (facts !== null) {
      value = weton === null ? NO_DATE : wetonText(weton);
      line = weton === null ? RANGE_LINE[kurup] : newYearLine(count!.iso);
    }
    return countPlate(kurup, {
      value,
      muted: facts === null || (!refused && weton === null),
      line,
      samples: [...PLATE_WETON, NO_DATE],
      lineSamples: [RANGE_LINE[kurup], newYearLine(WIDEST_DATE)],
    });
  });
}

const daysText = (days: number | null): string => `${days} days`;

/**
 * The line under the plates: the year's place and name, and how long it is in each count. The
 * last Asapon year says why its two lengths differ.
 */
export function lineOf(facts: WinduFacts): string {
  const { year, place, shown } = facts;
  if (year === null) return "";
  if (place === null) {
    return `Neither count has a date for the year ${year}.`;
  }
  const [asapon, aboge] = shown.counts.map((count) => count.date);
  const head = `Year ${place} of ${WINDU_LENGTH}, ${nameOf(place)}.`;
  if (asapon && aboge && asapon.daysInYear === aboge.daysInYear) {
    return `${head} ${daysText(asapon.daysInYear)} in both counts.`;
  }
  const lengths = shown.counts.map(({ kurup, date }) => {
    if (date === null) {
      return `${KURUP_NAMES[kurup]} has no date for this year.`;
    }
    const dropped =
      kurup === "asapon" && year === KURUP_RANGE.asapon.lastYear
        ? ", which drops its last day"
        : "";
    return `${daysText(date.daysInYear)} in ${KURUP_NAMES[kurup]}${dropped}.`;
  });
  return `${head} ${lengths.join(" ")}`;
}

const WIDEST_PLACE = `Year ${WINDU_LENGTH} of ${WINDU_LENGTH}, ${nameOf(WINDU_LENGTH)}.`;

/** The line under the plates, holding the room of the longest it can write. */
export const factsLine = (facts: WinduFacts | null): SafeHtml =>
  html`<div class="${plateStyles.line}">${hold(
    facts === null ? "" : lineOf(facts),
    [
      `${WIDEST_PLACE} 000 days in Asapon, which drops its last day. 000 days in Aboge.`,
      `${WIDEST_PLACE} 000 days in Aboge. Asapon has no date for this year.`,
      `Neither count has a date for the year -000000.`,
    ],
  )}</div>`;

/** The status sentence: the year, its place and name, and both first days. */
export function summaryOf(facts: WinduFacts): string {
  if (facts.year === null) {
    return facts.text === ""
      ? "No signal. There is no year to read."
      : `No signal. ${facts.text} is not a year the tool can read.`;
  }
  if (facts.place === null) return lineOf(facts);
  const firsts = facts.shown.counts.map(({ kurup, iso }) =>
    iso === ""
      ? `${KURUP_NAMES[kurup]} has no date.`
      : `1 Sura is ${iso} in ${KURUP_NAMES[kurup]}.`,
  );
  return `${facts.year}, year ${facts.place} of ${WINDU_LENGTH}, ${nameOf(facts.place)}. ${firsts.join(" ")}`;
}

/** The names of the two step buttons: each says the windu it goes to, where there is one. */
export function stepNames({ year, place }: WinduFacts): {
  previous: string;
  next: string;
} {
  const first = year === null || place === null ? null : year - place + 1;
  const name = (word: string, at: number | null): string =>
    at === null
      ? `${word} windu`
      : `${word} windu, ${at} to ${at + WINDU_LENGTH - 1}`;
  return {
    previous: name("Previous", first === null ? null : first - WINDU_LENGTH),
    next: name("Next", first === null ? null : first + WINDU_LENGTH),
  };
}
