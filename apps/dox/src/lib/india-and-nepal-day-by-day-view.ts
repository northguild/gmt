/**
 * What India and Nepal, Day by Day shows, from its facts: the two plates, the year line, the
 * status sentence and the drawing of the month. Kit builders only; no library call.
 */
import { NEPAL_SAMBAT_RANGE } from "~/data/calendar-ranges";
import { HINDU_LUNAR_MONTHS } from "~/data/hindu-calendars";
import { NEPAL_SAMBAT_MONTHS } from "~/data/nepal-calendars";
import type { SafeHtml } from "~/widgets/builders";
import { dayThreads } from "~/widgets/families/calendrical/day-threads";
import { moonMark } from "~/widgets/families/calendrical/moon-marks";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { rangeSentence } from "./calendar-range";
import { NO_CALENDAR_DATE, SIGNAL_TEXT } from "./calendrical-text";
import {
  NO_YEAR_LENGTH,
  type DayFacts,
  type MonthFacts,
  type Overview,
} from "./india-and-nepal-day-by-day";
import { almanacLeapLine } from "./lunar-reader";
import type { LunarDay, RailNode } from "./lunar-day-rail";

const BLANK = "–";

/** The word said of a predicted day. */
export const PREDICTION = "prediction";

export const OUTSIDE_LINE = rangeSentence(
  NEPAL_SAMBAT_RANGE.first,
  NEPAL_SAMBAT_RANGE.last,
);

const indiaMonth = (day: LunarDay): string =>
  `${day.year} ${HINDU_LUNAR_MONTHS.textOf(day.monthCode)}`;
const nepalMonth = (day: Pick<LunarDay, "year" | "monthCode">): string =>
  `${day.year} ${NEPAL_SAMBAT_MONTHS.textOf(day.monthCode)}`;

const halfAndDay = (day: LunarDay, prediction: boolean): string =>
  `${day.half} ${day.day}${day.repeated === null ? "" : `, ${day.repeated}`}${prediction ? `, ${PREDICTION}` : ""}`;

const verdict = (differs: boolean): string =>
  differs ? "Different lunar days" : "Same lunar day";

/** The verdict, with the almanac's number where India's month is a leap month. */
const dayLine = (differs: boolean, indiaCode: string): string => {
  const leap = almanacLeapLine(indiaCode);
  return leap === "" ? verdict(differs) : `${verdict(differs)}.${leap}`;
};

export const indiaNepalPlates = variantPlates({
  labels: ["India", "Nepal"],
  topGhosts: [
    ...HINDU_LUNAR_MONTHS.samples.map((month) => `0000 ${month}`),
    ...NEPAL_SAMBAT_MONTHS.samples.map((month) => `0000 ${month}`),
    NO_CALENDAR_DATE,
    SIGNAL_TEXT,
  ],
  bottomGhosts: [
    `bright 15, second, ${PREDICTION}`,
    NO_CALENDAR_DATE,
    SIGNAL_TEXT,
  ],
  lineSamples: [dayLine(true, "M11L"), OUTSIDE_LINE],
});

const emptyPlate = {
  top: NO_CALENDAR_DATE,
  bottom: NO_CALENDAR_DATE,
  state: "muted",
} as const;

const plateOf = (
  day: LunarDay | null,
  month: (day: LunarDay) => string,
  prediction: boolean,
) =>
  day === null
    ? emptyPlate
    : {
        top: month(day),
        bottom: halfAndDay(day, prediction),
        state: "live" as const,
      };

/** The plates for a day; `null` before the library has read anything. */
export function platesOf(
  facts: DayFacts | null,
): Parameters<typeof indiaNepalPlates.frame>[0] {
  if (facts === null) return indiaNepalPlates.uniform(BLANK, "muted");
  if (facts.kind === "refused") {
    return indiaNepalPlates.uniform(SIGNAL_TEXT, "signal");
  }
  if (facts.kind === "outside") {
    return {
      plates: [plateOf(facts.india, indiaMonth, false), emptyPlate],
      line: OUTSIDE_LINE,
    };
  }
  return {
    plates: [
      plateOf(facts.india, indiaMonth, false),
      plateOf(facts.nepal, nepalMonth, facts.prediction),
    ],
    // The months are counted from two new years; only the half and the day are compared.
    ...(facts.differs ? { differs: "bottom" as const } : {}),
    line: dayLine(facts.differs, facts.india.monthCode),
  };
}

const yearText = (
  year: number,
  dayOfYear: number,
  daysInYear: number | null,
): string =>
  daysInYear === null
    ? `Nepal Sambat ${year}: day ${dayOfYear}. ${NO_YEAR_LENGTH}`
    : `Nepal Sambat ${year}: day ${dayOfYear} of ${daysInYear}`;

/** Where the day stands in Nepal Sambat's year. */
export function yearLine(facts: DayFacts | null): string {
  return facts?.kind === "ok"
    ? yearText(facts.nepal.year, facts.nepal.dayOfYear, facts.nepal.daysInYear)
    : "";
}

export const YEAR_SAMPLES = [
  yearText(0, 385, null),
  yearText(0, 385, 385),
] as const;

/** The one sentence a screen reader hears after a redraw. */
export function summaryOf(facts: DayFacts): string {
  if (facts.kind === "refused") return "The text is not a date.";
  if (facts.kind === "outside")
    return `${facts.iso}: ${NO_CALENDAR_DATE}. ${OUTSIDE_LINE}`;
  const { iso, india, nepal, prediction, differs } = facts;
  return `${iso}. India: ${indiaMonth(india)}, ${halfAndDay(india, false)}. Nepal: ${nepalMonth(nepal)}, ${halfAndDay(nepal, prediction)}. ${dayLine(differs, india.monthCode).replace(/\.$/, "")}. ${yearLine(facts)}`;
}

// ---------------------------------------------------------------------------
// The month
// ---------------------------------------------------------------------------

const differingDays = (month: MonthFacts): number =>
  month.days.filter((day) => day.differs).length;

/** The line above the drawing. */
export const monthLine = (month: MonthFacts | null): string =>
  month === null
    ? ""
    : `${nepalMonth(month)}: ${differingDays(month)} of ${month.days.length} days differ.`;

export const MONTH_SAMPLES = NEPAL_SAMBAT_MONTHS.samples.map(
  (name) => `0000 ${name}: 00 of 00 days differ.`,
);

/** What a calendar skips and repeats in the month, for the drawing's label. */
function railWords(side: string, rail: readonly RailNode[]): string {
  const named = (nodes: readonly RailNode[]): string =>
    nodes.map((n) => `${n.half} ${n.day}`).join(", ");
  const skipped = rail.filter((n) => n.feet.length === 0);
  const repeated = rail.filter((n) => n.feet.length > 1);
  return `${side} skips ${skipped.length === 0 ? "no number" : named(skipped)} and repeats ${repeated.length === 0 ? "no number" : named(repeated)}.`;
}

const RAIL_NAMES =
  "Hindu lunisolar lunar days, civil days, Nepal Sambat lunar days";
const NAMES = {
  across: `Top to bottom: ${RAIL_NAMES}`,
  down: `Left to right: ${RAIL_NAMES}`,
};

/** A half opens with its first day: a new moon before the bright one, a full moon before the dark. */
const OPENING_MOONS = { bright: "new", dark: "full" } as const;

function numbersOf(prefix: string, rail: readonly RailNode[]) {
  return {
    tops: rail.map((node, i) => ({
      id: `${prefix}${i}`,
      text: String(node.day),
      state:
        node.feet.length === 0
          ? ("empty" as const)
          : node.feet.length > 1
            ? ("forked" as const)
            : ("plain" as const),
      ...(node.day === 1 ? { mark: moonMark(OPENING_MOONS[node.half]) } : {}),
      ...(node.prediction ? { predicted: true as const } : {}),
    })),
    threads: rail.flatMap((node, i) =>
      node.feet.map((foot) => ({ top: `${prefix}${i}`, foot })),
    ),
  };
}

/** The places a rail holds before the library has read a month. */
const BLANK_PLACES = 30;

/** The two calendars' lunar days over the month's civil days. `null` draws it blank. */
export function drawingOf(
  month: MonthFacts | null,
  chosen: string | null,
): SafeHtml {
  if (month === null) {
    const blank = (prefix: string) =>
      Array.from({ length: BLANK_PLACES }, (_, i) => ({
        id: `${prefix}${i}`,
        text: BLANK,
        state: "plain" as const,
      }));
    return dayThreads({
      label: "The month's lunar days in India and in Nepal, not yet read",
      names: NAMES,
      tops: blank("i"),
      feet: blank("f"),
      threads: [],
      chosen: null,
      below: { tops: blank("n"), threads: [] },
    });
  }
  const india = numbersOf("i", month.rails.india);
  const nepal = numbersOf("n", month.rails.nepal);
  return dayThreads({
    label: `${monthLine(month)} ${month.days[0]!.iso} to ${month.days.at(-1)!.iso}. ${railWords("India", month.rails.india)} ${railWords("Nepal", month.rails.nepal)}`,
    names: NAMES,
    tops: india.tops,
    feet: month.days.map((day) => ({
      id: day.iso,
      text: day.isoDay,
      ...(day.differs ? { marked: true as const } : {}),
    })),
    threads: india.threads,
    chosen,
    below: nepal,
  });
}

/** What the scan line says once every day of the range is read. */
export const scannedLine = (read: Overview): string =>
  `Read every day from ${NEPAL_SAMBAT_RANGE.first} to ${NEPAL_SAMBAT_RANGE.last}. ${read.differing} of ${read.days} days differ.`;

/** The key under the drawing. */
export const DRAWING_KEY = [
  { words: "A civil day is hatched where the two differ" },
  { words: "Dashed and hatched number: skipped, no day carries it" },
  { words: "Double ring: repeated, two days carry it" },
  { words: "Dotted edge: Nepal's number is a prediction" },
  { mark: moonMark("new"), words: "New moon: the bright half begins" },
  { mark: moonMark("full"), words: "Full moon: the dark half begins" },
  { series: 1, ringed: true, words: "The chosen day" },
] as const;
