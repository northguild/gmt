/**
 * What the Bikram Sambat Date Check shows, from its facts: the two plates, the evidence lines, the
 * year grid and the years to a second date (`-chart.ts` draws the evidence bands). Kit builders
 * only; no library call.
 */
import { BIKRAM_SAMBAT_RANGE } from "~/data/calendar-ranges";
import { BIKRAM_SAMBAT_MONTHS } from "~/data/nepal-calendars";
import { html, type SafeHtml } from "~/widgets/builders";
import { swatch } from "~/widgets/builders/swatch";
import type { DayGridOptions } from "~/widgets/families/calendrical/day-grid";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import styles from "~/widgets/tools/bikram-sambat-date-check.module.css";
import { YEAR_BOUNDS, type BikramFacts } from "./bikram-sambat-date-check";
import {
  BAND_LINE_SAMPLES,
  bandLine,
  bandOfYear,
  PUBLISHED_LINE_SAMPLES,
  publishedLine,
  PUBLISHED_STARTS_LINE,
  publishedStartOf,
  type BikramBand,
} from "./bikram-sambat-date-check-evidence";
import { PATTERNS } from "./bikram-sambat-date-check-chart";
import { rangeSentence } from "./calendar-range";
import {
  NO_DATE,
  SIGNAL_TEXT,
  NO_CALENDAR_DATE,
  NO_CALENDAR_DATE_LABEL,
} from "./calendrical-text";
import { SIGNAL_LOST } from "./clock-change-common";

const PREDICTION = "prediction";
const PREDICTION_WORDS = ", a prediction";

const isPredicted = (band: BikramBand | null | undefined): boolean =>
  band?.evidence === PREDICTION;

const nameOf = (month: string): string => BIKRAM_SAMBAT_MONTHS.nameOf(month);

/** `2083 M09 Poush 9`. */
const bsDateText = (date: {
  year: number;
  monthCode: string;
  day: number;
}): string =>
  `${date.year} ${BIKRAM_SAMBAT_MONTHS.textOf(date.monthCode)} ${date.day}`;

const WIDEST_BS = BIKRAM_SAMBAT_MONTHS.samples.map(
  (month) => `${YEAR_BOUNDS.max} ${month} 32`,
);
const NO_SUCH_DAY = "no such day";

export const bikramPlates = variantPlates({
  labels: ["Bikram Sambat", "ISO date"],
  topGhosts: [...WIDEST_BS, SIGNAL_TEXT, NO_DATE],
  bottomGhosts: [
    `day 366 of 366 · ${PREDICTION}`,
    `Wednesday · ${PREDICTION}`,
    SIGNAL_TEXT,
  ],
  lineSamples: [],
});

/** The plates for a reading; `null` before the library has read anything. */
export function platesOf(
  facts: BikramFacts | null,
): Parameters<typeof bikramPlates.frame>[0] {
  const none = { line: "", lineSamples: [] };
  // Each plate says it once.
  const both = (top: string, state: "muted" | "signal") => ({
    ...none,
    plates: [0, 1].map(() => ({ top, bottom: "", state })),
  });
  if (facts === null) return both("–", "muted");
  switch (facts.answer.kind) {
    case "refused":
      return both(SIGNAL_TEXT, "signal");
    case "outside":
      return both(NO_DATE, "muted");
    case "no-such-day":
      return both(NO_SUCH_DAY, "muted");
    case "ok": {
      const date = facts.date!;
      const tail = isPredicted(facts.band) ? ` · ${PREDICTION}` : "";
      return {
        ...none,
        plates: [
          {
            top: bsDateText(date),
            bottom: `day ${date.dayOfYear} of ${date.daysInYear}${tail}`,
            state: "live" as const,
          },
          {
            top: facts.iso,
            bottom: `${facts.weekday}${tail}`,
            state: "live" as const,
          },
        ],
      };
    }
  }
}

/** What the plates cannot say: why there is no date. `""` where there is one. */
export function answerText(facts: BikramFacts | null): string {
  if (facts === null) return "";
  const { answer } = facts;
  switch (answer.kind) {
    case "ok":
      return "";
    case "refused":
      return SIGNAL_LOST;
    case "outside":
      return OUTSIDE_ANSWER;
    case "no-such-day":
      return `${nameOf(answer.month)} ${answer.year} has ${answer.days} days.`;
  }
}

const OUTSIDE_ANSWER = `${NO_CALENDAR_DATE_LABEL}. ${rangeSentence(BIKRAM_SAMBAT_RANGE.first, BIKRAM_SAMBAT_RANGE.last)}`;

const ANSWER_SAMPLES = [SIGNAL_LOST, OUTSIDE_ANSWER];

/**
 * One slot for how sure the answer is: the evidence of the year, with its pattern, or why there is
 * no date. Its height is the longest of those texts needs, so no second reserved line stands empty.
 */
export function evidenceLine(facts: BikramFacts | null): SafeHtml {
  const why = answerText(facts);
  const band = why === "" ? (facts?.band ?? null) : null;
  const year = facts?.date?.year ?? facts?.year;
  const text =
    why || (band === null || year === undefined ? "" : bandLine(year));
  const state =
    facts?.answer.kind === "refused" ? "signal" : text === "" ? "off" : "live";
  return html`<span class="${styles.evidence}"
    ><span class="${band === null ? styles.unmarked : ""}"
      >${swatch({ series: 1, pattern: PATTERNS[band?.evidence ?? "rule"] })}</span
    >${reservedText({
      text,
      state,
      samples: [...BAND_LINE_SAMPLES, ...ANSWER_SAMPLES],
      wrap: true,
    })}</span
  >`;
}

export function publishedSlot(facts: BikramFacts | null): SafeHtml {
  const start = facts?.published ?? null;
  return reservedText({
    text: start === null ? PUBLISHED_STARTS_LINE : publishedLine(start),
    samples: PUBLISHED_LINE_SAMPLES,
    wrap: true,
  });
}

const UNTIL_LABEL = "Years up to the second date: ";
const UNTIL_WIDEST = `${UNTIL_LABEL}179 years, 11 months, and 30 days earlier in this calendar${PREDICTION_WORDS}`;

function untilText(facts: BikramFacts | null): string {
  const until = facts?.until;
  switch (until?.kind) {
    case undefined:
    case "none":
      return "";
    case "refused":
      return `${UNTIL_LABEL}${SIGNAL_TEXT}`;
    case "outside":
      return `${UNTIL_LABEL}${NO_CALENDAR_DATE}`;
    case "years":
      return `${UNTIL_LABEL}${until.text}${until.prediction || isPredicted(facts!.band) ? PREDICTION_WORDS : ""}`;
  }
}

export function untilSlot(facts: BikramFacts | null): SafeHtml {
  const text = untilText(facts);
  return reservedText({
    text,
    state:
      text === "" ? "off" : facts?.until.kind === "refused" ? "signal" : "live",
    samples: [UNTIL_WIDEST],
    wrap: true,
  });
}

/** `2083 BS, 365 days`, and that it is a prediction where it is one. */
function yearCaption(facts: BikramFacts | null): string {
  if (facts === null) return "";
  const predicted = isPredicted(bandOfYear(facts.year));
  return `${facts.year} BS, ${facts.daysInYear} days${predicted ? PREDICTION_WORDS : ""}`;
}

export function captionLine(facts: BikramFacts | null): SafeHtml {
  return reservedText({
    text: yearCaption(facts),
    state: facts === null ? "off" : "live",
    samples: [`${YEAR_BOUNDS.max} BS, 366 days${PREDICTION_WORDS}`],
    wrap: true,
  });
}

const COLUMNS = 32;
const ANCHORS = [1, 10, 20, 30] as const;
const PUBLISHED_WORD = " · published";
const CHOSEN_MARK = "the chosen day";
const PUBLISHED_MARK = "starts on its published date";

/** The year as twelve rows of days; with no facts, the rows without a day. */
export function gridOptions(
  facts: BikramFacts | null,
): Omit<DayGridOptions, "part"> {
  const rows = BIKRAM_SAMBAT_MONTHS.months.map(({ code }, i) => {
    const days = facts?.months[i] ?? 0;
    const published =
      facts !== null && publishedStartOf(facts.year, code) !== undefined;
    return {
      label: `${BIKRAM_SAMBAT_MONTHS.textOf(code)}${published ? PUBLISHED_WORD : ""}`,
      days,
      end: facts === null ? "" : String(days),
      marks: [
        ...(facts?.chosen?.month === code
          ? [
              {
                day: facts.chosen.day,
                key: "chosen" as const,
                word: CHOSEN_MARK,
              },
            ]
          : []),
        ...(published
          ? [{ day: 1, key: "first" as const, word: PUBLISHED_MARK }]
          : []),
      ],
    };
  });
  const lengths = BIKRAM_SAMBAT_MONTHS.months
    .map(({ name }, i) => `${name} ${facts?.months[i] ?? 0}`)
    .join(", ");
  return {
    label:
      facts === null
        ? "The year by month and day"
        : `${yearCaption(facts)}. Days in each month: ${lengths}.`,
    columns: COLUMNS,
    rows,
    unit: "day",
    anchors: ANCHORS,
    stack: true,
    legend: [
      ["chosen", "The chosen day"],
      ["first", "Start follows a published date"],
    ],
  };
}
