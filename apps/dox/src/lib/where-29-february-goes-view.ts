/**
 * What Where 29 February Goes shows, from its facts: the answer line, the caption and the lanes of
 * the window, each calendar's page, the links and the status sentence. Kit builders only; no
 * library call.
 *
 * The lanes and the pages are one calendar each, so no calendar is named here: a lane's name and
 * published limit come from `where-29-february-goes-lib`.
 */
import { html, toolLinks, type SafeHtml } from "~/widgets/builders";
import { isoMonthAxis } from "~/widgets/families/calendrical/iso-month-axis";
import type {
  LanesPagerContent,
  LaneSpec,
  PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  monthLane,
  type LaneRun,
} from "~/widgets/families/calendrical/month-lane";
import { publishedNote } from "~/widgets/families/calendrical/published-note";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import { heldWord, yearTable } from "~/widgets/families/yearly/year-rows";
import styles from "~/widgets/tools/where-29-february-goes.module.css";
import { NO_DATE } from "./calendrical-text";
import { sampleRuns } from "./sample-runs";
import {
  TABLE_DAYS,
  type CalendarFacts,
  type DayState,
  type LaneReading,
  type LeapFacts,
  type YearReading,
} from "./where-29-february-goes";
import type { LeapLane } from "./where-29-february-goes-lib";
import { encodeWidgetPermalink } from "./widget-permalink";
import { isoDateOfYear } from "./year-input";

/** Writes an ISO day as a day and a month, such as `14 March`. */
export type DayText = (iso: string) => string;

const UNREAD = "–";

const MARKS = {
  same: { series: 1, pattern: "outline" },
  different: { series: 2, pattern: "hatch" },
  none: { series: 1, pattern: "dotted" },
  leap: { series: 4, pattern: "solid" },
} as const;

const RUN_WORDS: Record<DayState, string> = {
  same: "same as the year before",
  different: "different from the year before",
  none: "no date to compare",
  leap: "29 February",
};

export const KEY_ITEMS = [
  { ...MARKS.same, words: "Same as the year before" },
  { ...MARKS.different, words: "Different from the year before" },
  { ...MARKS.none, words: "No date" },
  { series: MARKS.leap.series, ringed: true, words: "29 February" },
] as const;

interface StateRun extends LaneRun {
  state: DayState;
}

/** A lane's runs: one month and one state each. A month code is written where the month is read. */
function runsOf({ states, months }: LaneReading): StateRun[] {
  return sampleRuns(
    states.map((state, at) => ({
      at,
      key: `${state} ${months[at]}`,
      text: state === "same" || state === "different" ? months[at]! : "",
    })),
  ).map((run) => {
    const state = states[run.from]!;
    return {
      from: run.from,
      to: run.to,
      text: run.text,
      state,
      empty: state === "none",
    };
  });
}

function laneOf(
  { id, label }: LeapLane,
  reading: YearReading | null,
  index: number,
): LaneSpec {
  const lane = reading?.lanes[index];
  const dates = reading?.dates ?? [];
  return monthLane<StateRun>({
    row: id,
    label,
    runs: lane === undefined ? [] : runsOf(lane),
    days: dates.length,
    at: reading === null ? null : reading.leapIndex,
    atLabel: `29 February ${reading?.year}`,
    markOf: (run, _, name) => ({
      label: `${RUN_WORDS[run.state]}, ${name}`,
      ...MARKS[run.state],
    }),
    dayName: (offset) => dates[offset]!,
    under: true,
  });
}

const EVERY_OTHER = "Every other day here reads as it did the year before.";
const NO_DATE_HERE = "This calendar has no date here.";
const fromLine = (day: string): string =>
  `From ${day} every day here reads as it did the year before.`;
const stillLine = (day: string): string =>
  `Dates here still read differently on ${day}.`;
const unmeasuredLine = (day: string): string =>
  `Some days here have no date to compare, up to ${day}.`;

const LONGEST_DAY = "30 September";
const SENTENCES = [
  EVERY_OTHER,
  NO_DATE_HERE,
  fromLine(LONGEST_DAY),
  stillLine(LONGEST_DAY),
  unmeasuredLine(LONGEST_DAY),
];

/** The one sentence of a calendar's page, true for any pattern of days. */
export function sentenceOf(
  lane: LaneReading,
  dates: readonly string[],
  dayText: DayText,
): string {
  if (lane.different === null) return NO_DATE_HERE;
  if (lane.different === 0 && !lane.states.includes("none")) {
    return EVERY_OTHER;
  }
  if (lane.agreesFrom !== null) return fromLine(dayText(lane.agreesFrom));
  const last = dayText(dates.at(-1)!);
  return lane.states.at(-1) === "different"
    ? stillLine(last)
    : unmeasuredLine(last);
}

const lengthsLine = (month: number, year: number): string =>
  `29 February falls in a month of ${month} days and a year of ${year} days.`;
const NO_LENGTHS = `29 February: ${NO_DATE}.`;

const DATE_SAMPLES = ["0000 M12 30", NO_DATE];

function pageOf(
  { id, label, published }: LeapLane,
  facts: LeapFacts | null,
  index: number,
  dayText: DayText,
): PageSpec {
  const calendar: CalendarFacts | undefined = facts?.calendars[index];
  const reading = facts?.reading ?? null;
  const lane = reading?.lanes[index];
  /** The year the dates are of; none under a year the library refuses. */
  const year = calendar === undefined ? null : reading!.year;
  const word = (date: { text: string } | null | undefined) =>
    heldWord(
      date === undefined ? UNREAD : (date?.text ?? NO_DATE),
      DATE_SAMPLES,
    );
  const rows = TABLE_DAYS.map((d, i) => ({
    day: d.label,
    now: word(calendar?.rows[i]!.now),
    before: word(calendar?.rows[i]!.before),
  }));
  const leapDate = calendar?.leapDate;
  const lengths =
    leapDate === undefined
      ? ""
      : leapDate === null
        ? NO_LENGTHS
        : lengthsLine(leapDate.daysInMonth, leapDate.daysInYear);
  const sentence =
    lane === undefined ? "" : sentenceOf(lane, reading!.dates, dayText);
  const body: SafeHtml = html`<div class="${styles.page}">${yearTable<
    "day" | "now" | "before"
  >({
    caption: `29 February, ${label}`,
    columns: [
      { key: "day", header: "Day", align: "start", numeric: false },
      {
        key: "now",
        header: year === null ? "Year" : String(year),
        align: "start",
        numeric: true,
      },
      {
        key: "before",
        header: year === null ? "Before" : String(year - 1),
        align: "start",
        numeric: true,
      },
    ],
    rows,
    rowHeader: "day",
    widths: ["26%", "37%", null],
  })}<p>${reservedText({
    text: lengths,
    samples: [lengthsLine(31, 366), NO_LENGTHS],
    wrap: true,
  })}</p><p>${reservedText({
    text: sentence,
    samples: SENTENCES,
    wrap: true,
  })}</p>${publishedNote({
    limit: published,
    year: leapDate?.year ?? null,
  })}</div>`;
  return { row: id, label, body };
}

/** The lanes and pages of the facts; `null` before the library has read anything. */
export function lanesContent(
  lanes: readonly LeapLane[],
  facts: LeapFacts | null,
  dayText: DayText,
): LanesPagerContent {
  const reading = facts?.reading ?? null;
  return {
    axis: isoMonthAxis(reading ?? { dates: [], monthStarts: [] }, (iso) => iso),
    lanes: lanes.map((lane, i) => laneOf(lane, reading, i)),
    pages: lanes.map((lane, i) => pageOf(lane, facts, i, dayText)),
  };
}

const hasLine = (year: string | number): string => `${year} has a 29 February.`;
const lacksLine = (year: string | number): string =>
  `${year} has no 29 February.`;

/** The plain answer above the lanes. A common year is an answer; text that is no year is not. */
export function answerOf(facts: LeapFacts | null): SafeHtml {
  const samples = [lacksLine("275760"), SIGNAL_TEXT];
  if (facts === null) {
    return reservedText({ text: UNREAD, samples, wrap: true });
  }
  if (facts.asked === null) {
    return reservedText({
      text: SIGNAL_TEXT,
      state: "signal",
      samples,
      wrap: true,
    });
  }
  return reservedText({
    text: (facts.leap ? hasLine : lacksLine)(facts.asked),
    samples,
    wrap: true,
  });
}

const windowLine = (first: string, last: string): string =>
  `The days from ${first} to ${last}.`;
const keptLine = (first: string, last: string): string =>
  `The days from ${first} to ${last}, in the last leap year read.`;

/** Which days the lanes draw, so a year kept under another answer says it is one. */
export function captionOf(facts: LeapFacts | null): SafeHtml {
  const reading = facts?.reading ?? null;
  const samples = [keptLine("+000000-02-20", "+000000-04-20")];
  if (reading === null) {
    return reservedText({ text: UNREAD, samples, wrap: true });
  }
  const line = facts!.leap ? windowLine : keptLine;
  return reservedText({
    text: line(reading.dates[0]!, reading.dates.at(-1)!),
    samples,
    wrap: true,
  });
}

/** The links on to the tools that start from 29 February of the year drawn. */
export function linksOf(facts: LeapFacts | null): SafeHtml {
  const year = facts?.reading?.year;
  const date = year === undefined ? undefined : isoDateOfYear(year, "02-29");
  return toolLinks({
    label: "Open 29 February in another tool",
    links: [
      {
        text: "29 February in the Calendrical Converter",
        href: encodeWidgetPermalink(
          "calendrical-converter",
          date === undefined ? {} : { date },
        ),
      },
      {
        text: "Add a year in the Arithmetic Bench",
        href: encodeWidgetPermalink(
          "calendrical-bench",
          date === undefined ? {} : { start: date, op: "add", years: "1" },
        ),
      },
      {
        text: "Leap-Day Birthday",
        href: encodeWidgetPermalink(
          "leapday",
          date === undefined ? {} : { value: date },
        ),
      },
      {
        text: "Bangla Rule Split",
        href: encodeWidgetPermalink(
          "bangla-rule-split",
          date === undefined ? {} : { date },
        ),
      },
    ],
  });
}

/** The status sentence: the answer, then each calendar's 29 February and days that differ. */
export function summaryOf(
  lanes: readonly LeapLane[],
  facts: LeapFacts,
): string {
  if (facts.asked === null) {
    return facts.year === ""
      ? "No signal. There is no year to read."
      : `No signal. ${facts.year} is not a year the library reads.`;
  }
  if (!facts.leap) {
    return `${lacksLine(facts.asked)} The lanes show ${facts.reading!.year}.`;
  }
  const each = lanes.map((lane, i) => {
    const date = facts.calendars[i]!.leapDate?.text ?? NO_DATE;
    const count = facts.reading!.lanes[i]!.different;
    if (count === null) return `${lane.label}: ${date}, no day to compare.`;
    return `${lane.label}: ${date}, ${count} different ${count === 1 ? "day" : "days"}.`;
  });
  return `${hasLine(facts.asked)} ${each.join(" ")}`;
}
