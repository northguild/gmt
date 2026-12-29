/**
 * What One Day, Three Readings shows, from its facts: the three plates, the half-month ribbon,
 * a lane and a page per reckoning and the status sentence. Kit builders only; no library call.
 */
import { HINDU_LUNISOLAR_RANGE } from "~/data/calendar-ranges";
import {
  HINDU_LUNAR_MONTHS,
  HINDU_RECKONING_LABELS,
} from "~/data/hindu-calendars";
import { html, tick, type SafeHtml } from "~/widgets/builders";
import { isoMonthAxis } from "~/widgets/families/calendrical/iso-month-axis";
import {
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { monthLane } from "~/widgets/families/calendrical/month-lane";
import { moonMark } from "~/widgets/families/calendrical/moon-marks";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { yearTable } from "~/widgets/families/yearly/year-rows";
import styles from "~/widgets/tools/one-day-three-month-names.module.css";
import {
  RECKONINGS,
  type Names,
  type NamesWindow,
  type Reading,
  type ReadingBuilds,
} from "./one-day-three-month-names";
import { almanacLeapLine } from "./lunar-reader";
import { keyedRuns, type KeyedRun } from "./sample-runs";
import { WIDEST_DATE } from "./widest-date";
import { rangeSentence } from "./calendar-range";
import {
  SIGNAL_TEXT,
  NO_CALENDAR_DATE,
  NO_CALENDAR_DATE_LABEL,
} from "./calendrical-text";

const NO_SUCH_DAY = "no such day";
const BLANK = "–";

const COUNT_WORDS = ["no", "one", "two", "three"] as const;
const countWords = (n: number, noun: string): string =>
  `${COUNT_WORDS[n]} ${noun}${n === 1 ? "" : "s"}`;
const capital = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** The almanac's number of each leap month among the readings, said once. */
const leapWords = (readings: readonly Reading[]): string =>
  [...new Set(readings.map((r) => r.monthCode))].map(almanacLeapLine).join("");

/** What differs between the three readings of one day. */
function differsLine(readings: readonly Reading[]): string {
  const months = new Set(readings.map((r) => r.monthCode)).size;
  const years = new Set(readings.map((r) => r.year)).size;
  return `Same day, same half. ${capital(countWords(months, "month name"))}, ${countWords(years, "year number")}.${leapWords(readings)}`;
}

const halfAndDay = (r: Pick<Reading, "half" | "day" | "repeated">): string =>
  `${r.half} half, day ${r.day}${r.repeated === null ? "" : `, ${r.repeated}`}`;

const yearAndMonth = (r: Reading): string => `${r.year} ${r.month}`;

const OUTSIDE_LINE = rangeSentence(
  HINDU_LUNISOLAR_RANGE.first,
  HINDU_LUNISOLAR_RANGE.last,
);

export const namesPlates = variantPlates({
  labels: RECKONINGS.map((reckoning) => HINDU_RECKONING_LABELS[reckoning]),
  topGhosts: [
    ...HINDU_LUNAR_MONTHS.samples.map((month) => `0000 ${month}`),
    NO_CALENDAR_DATE,
    SIGNAL_TEXT,
  ],
  bottomGhosts: ["bright half, day 15, second", NO_CALENDAR_DATE, SIGNAL_TEXT],
  lineSamples: [
    `Same day, same half. Two month names, three year numbers.${almanacLeapLine("M11L")}`,
    OUTSIDE_LINE,
  ],
});

/** The plates for a reading; `null` before the library has read anything. */
export function platesOf(
  names: Names | null,
): Parameters<typeof namesPlates.frame>[0] {
  if (names === null) return namesPlates.uniform(BLANK, "muted");
  if (names.kind === "refused") {
    return namesPlates.uniform(SIGNAL_TEXT, "signal");
  }
  if (names.kind === "outside") {
    return namesPlates.uniform(NO_CALENDAR_DATE, "muted", OUTSIDE_LINE);
  }
  return {
    plates: names.readings.map((r) => ({
      top: yearAndMonth(r),
      bottom: halfAndDay(r),
      state: "live" as const,
    })),
    // Only the year and month can differ: the half and the day are one lunar day's.
    ...(new Set(names.readings.map((r) => r.monthCode)).size > 1
      ? { differs: "top" as const }
      : {}),
    line: differsLine(names.readings),
  };
}

/** The one sentence a screen reader hears after a redraw. */
export function summaryOf(date: string, names: Names): string {
  if (names.kind === "refused") return "The text is not a date.";
  if (names.kind === "outside")
    return `${date}: ${NO_CALENDAR_DATE}. ${OUTSIDE_LINE}`;
  const each = names.readings
    .map(
      (r) =>
        `${HINDU_RECKONING_LABELS[r.reckoning]}: ${yearAndMonth(r)}, ${halfAndDay(r)}`,
    )
    .join(". ");
  return `${date}. ${each}.${leapWords(names.readings)}`;
}

// ---------------------------------------------------------------------------
// The ribbon and the lanes
// ---------------------------------------------------------------------------

const offsetOf = (
  window: NamesWindow | null,
  shown: string | null,
): number | null => {
  const at = shown === null ? -1 : (window?.dates.indexOf(shown) ?? -1);
  return at < 0 ? null : at;
};

const halfRuns = (window: NamesWindow): KeyedRun[] =>
  keyedRuns(
    window.dates,
    (iso) => window.readings.get(iso)?.[0]?.half ?? "",
    (_, half) => half,
  );

function windowLane(
  window: NamesWindow | null,
  shown: string | null,
  lane: {
    row: string;
    label: string;
    runs: KeyedRun[];
    markOf: Parameters<typeof monthLane<KeyedRun>>[0]["markOf"];
  },
): LaneSpec {
  const dates = window?.dates ?? [];
  return monthLane<KeyedRun>({
    ...lane,
    days: dates.length,
    at: offsetOf(window, shown),
    atLabel: `The day shown, ${shown}`,
    dayName: (offset) => dates[offset]!,
    under: true,
  });
}

/** The bright half is solid, the dark half hatched; the calendar's own words name each. */
const HALF_MARKS = {
  bright: { series: 1, pattern: "solid" },
  dark: { series: 3, pattern: "hatch" },
} as const;

/** A full moon closes each bright half and a new moon each dark one. */
function moonsAxis(window: NamesWindow | null): SafeHtml {
  if (window === null) return html``;
  const runs = halfRuns(window);
  return html`${runs.slice(1).map((run, i) => {
    const before = runs[i]!;
    if (run.empty || before.empty) return "";
    return tick({
      at: run.from / window.dates.length,
      label: html`<span class="${styles.moon}">${moonMark(before.key === "bright" ? "full" : "new")}</span>`,
    });
  })}`;
}

/** The half-month ribbon: one lane, and a moon at each boundary under it. */
export function ribbonContent(
  window: NamesWindow | null,
  shown: string | null,
): { lanes: readonly LaneSpec[]; axis: SafeHtml } {
  const lane = windowLane(window, shown, {
    row: "half",
    label: "Moon's half",
    runs: window === null ? [] : halfRuns(window),
    markOf: (run, _, name) => ({
      label: run.empty ? name : `${run.key} half, ${name}`,
      ...(HALF_MARKS[run.key as keyof typeof HALF_MARKS] ?? HALF_MARKS.bright),
    }),
  });
  return { lanes: [lane], axis: moonsAxis(window) };
}

/** A leap month is crossed; the others alternate by their number, so a slide never swaps them. */
const monthPattern = (monthCode: string) =>
  monthCode.endsWith("L")
    ? ({ series: 2, pattern: "cross" } as const)
    : Number(monthCode.slice(1)) % 2 === 1
      ? ({ series: 2, pattern: "solid" } as const)
      : ({ series: 4, pattern: "outline" } as const);

function monthsLane(
  window: NamesWindow | null,
  shown: string | null,
  index: number,
): LaneSpec {
  const reckoning = RECKONINGS[index]!;
  const readingOf = (iso: string) => window!.readings.get(iso)?.[index] ?? null;
  return windowLane(window, shown, {
    row: reckoning,
    label: HINDU_RECKONING_LABELS[reckoning],
    runs:
      window === null
        ? []
        : keyedRuns(
            window.dates,
            (iso) => {
              const r = readingOf(iso);
              return r === null ? "" : `${r.year} ${r.monthCode}`;
            },
            (_, key) =>
              key === "" ? "" : HINDU_LUNAR_MONTHS.nameOf(key.split(" ")[1]!),
          ),
    markOf: (run, _, name) => ({
      label: run.empty ? name : `${run.key}, ${name}`,
      ...monthPattern(run.key.split(" ")[1] ?? "M01"),
    }),
  });
}

// ---------------------------------------------------------------------------
// The pages
// ---------------------------------------------------------------------------

/** The longest values a row can hold, so a cell never changes size. */
const DATE_SAMPLES = [WIDEST_DATE, NO_SUCH_DAY];
const WORD_SAMPLES = ["the only one", "not known"];

const samplesOf = (field: string, otherRow: string | undefined) => {
  if (field === "Month") return HINDU_LUNAR_MONTHS.samples;
  return field === "Written back" || field === otherRow
    ? DATE_SAMPLES
    : WORD_SAMPLES;
};

const yesNo = (value: boolean | null): string =>
  value === null ? "not known" : value ? "yes" : "no";

/** The row for the date the same words give in the other Vikram reckoning. */
const OTHER_ROWS: Partial<Record<(typeof RECKONINGS)[number], string>> = {
  "vikram-kartikadi": "Read as full moon",
  "vikram-purnimanta": "Read from Kartika",
};

/** Every field of a reading and the builds from it, in the order a page lists them. */
function fieldsOf(
  reading: Reading | null,
  builds: ReadingBuilds | null,
  otherRow: string | undefined,
): readonly (readonly [field: string, value: string])[] {
  const show = (value: (r: Reading) => string | number): string =>
    reading === null ? BLANK : String(value(reading));
  const built = (date: string | undefined): string =>
    date === undefined ? BLANK : date === "" ? NO_SUCH_DAY : date;
  return [
    ["Year", show((r) => r.year)],
    ["Month", show((r) => r.month)],
    ["Half", show((r) => r.half)],
    ["Day", show((r) => r.day)],
    ["Which of two", show((r) => r.repeated ?? "the only one")],
    ["Day of year", show((r) => r.dayOfYear)],
    ["Days in year", show((r) => r.daysInYear ?? "not known")],
    ["Months in year", show((r) => r.monthsInYear ?? "not known")],
    ["Leap year", show((r) => yesNo(r.inLeapYear))],
    ["Written back", built(builds?.written.date)],
    ...(otherRow === undefined
      ? []
      : ([[otherRow, built(builds?.other?.date)]] as const)),
  ];
}

function pageOf(names: Names | null, index: number): PageSpec {
  const reckoning = RECKONINGS[index]!;
  const label = HINDU_RECKONING_LABELS[reckoning];
  const read = names?.kind === "ok" ? names : null;
  const fields = fieldsOf(
    read?.readings[index] ?? null,
    read?.builds[index] ?? null,
    OTHER_ROWS[reckoning],
  );
  return {
    row: reckoning,
    label,
    body: yearTable<"field" | "value">({
      caption: `What the library returned: ${label}`,
      columns: [
        { key: "field", header: "Field", align: "start", numeric: false },
        { key: "value", header: "Value", align: "start", numeric: false },
      ],
      rows: fields.map(([field, value]) => ({
        field,
        value: reservedText({
          text: value,
          samples: samplesOf(field, OTHER_ROWS[reckoning]),
          wrap: true,
        }),
      })),
      rowHeader: "field",
      widths: ["35%", null],
    }),
  };
}

/**
 * The lanes and pages of a window of days, with the shown day marked. `labelOf` writes a month
 * start on the scale.
 */
export function lanesContent(
  window: NamesWindow | null,
  shown: string | null,
  names: Names | null,
  labelOf: (iso: string) => string,
): LanesPagerContent {
  return {
    axis: window === null ? html`` : isoMonthAxis(window, labelOf),
    lanes: RECKONINGS.map((_, i) => monthsLane(window, shown, i)),
    pages: RECKONINGS.map((_, i) => pageOf(names, i)),
  };
}

/** The key under the ribbon: the halves, the moons and the chosen day. */
export const RIBBON_KEY = [
  { ...HALF_MARKS.bright, words: "Bright half: the Moon grows" },
  { ...HALF_MARKS.dark, words: "Dark half: the Moon shrinks" },
  { mark: moonMark("full"), words: "Full moon" },
  { mark: moonMark("new"), words: "New moon" },
  { series: 1, ringed: true, words: "The day shown" },
] as const;

/** The key under the lanes. */
export const LANES_KEY = [
  { ...monthPattern("M01"), words: "Months take turns: filled," },
  { ...monthPattern("M02"), words: "then open" },
  { ...monthPattern("M01L"), words: "Leap month, crossed" },
  { series: 2, pattern: "dotted", words: NO_CALENDAR_DATE_LABEL },
] as const;
