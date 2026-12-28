/**
 * What When Each Solar Month Begins shows, from its facts: the five plates, the status sentence and
 * a page per calendar beside the chosen month's lanes. Kit builders only; no library call.
 */
import {
  BIKRAM_SAMBAT_RANGE,
  HINDU_SOLAR_RANGES,
} from "~/data/calendar-ranges";
import { outsideRangeLine } from "./calendar-range";
import { html, type SafeHtml } from "~/widgets/builders";
import {
  type LanesPagerContent,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  blankRows,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import {
  NO_CALENDAR_DATE,
  SIGNAL_TEXT,
  rangeSentence,
} from "./calendrical-text";
import {
  SOLAR_CALENDARS,
  type MonthStart,
  type SolarCalendar,
  type SolarLane,
  type SolarMonths,
  type SolarStarts,
} from "./when-each-solar-month-begins";
import {
  monthAxis,
  monthLaneOf,
  monthText,
  PREDICTION,
} from "./when-each-solar-month-begins-lanes";
import { WIDEST_DATE } from "./widest-date";

const BLANK = "–";

/** Said of a predicted date, under the plates and on the Nepal page. */
export const NO_OFFICIAL =
  "No official calendar for this date is in the library.";

const COMPARED =
  "Month starts of April 1984 to March 1985, April 1992 to March 1993 and April 2017 to March 2027 were compared with a printed almanac.";

const COUNT_WORDS = ["no", "one", "two", "three", "four", "five"] as const;
const capital = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

/** How many different day numbers the calendars give. */
function dayNumbersLine(lanes: readonly SolarLane[]): string {
  const days = lanes.flatMap((lane) => lane.reading?.day ?? []);
  if (days.length === 0) return "No calendar here has a date for this day.";
  if (days.length === 1) return "One calendar here has a date for this day.";
  const count = new Set(days).size;
  const which =
    days.length === lanes.length
      ? `the ${COUNT_WORDS[days.length]} calendars`
      : `the ${COUNT_WORDS[days.length]} calendars that have a date`;
  return `${capital(COUNT_WORDS[count]!)} different day number${count === 1 ? "" : "s"} across ${which}.`;
}

const predictedLine = (line: string, lanes: readonly SolarLane[]): string => {
  const predicted = lanes.find((lane) => lane.prediction);
  return predicted === undefined
    ? line
    : `${line} ${predicted.calendar.label}: ${NO_OFFICIAL}`;
};

const rangeOf = (calendar: SolarCalendar) =>
  calendar.rule === null
    ? BIKRAM_SAMBAT_RANGE
    : HINDU_SOLAR_RANGES[calendar.rule];

/** Which days the calendar of a lane has, when `iso` is not one of them. */
const rangeLineOf = (calendar: SolarCalendar, iso: string): string =>
  outsideRangeLine(rangeOf(calendar), iso);

export const solarPlates = variantPlates({
  labels: SOLAR_CALENDARS.map((calendar) => calendar.label),
  topGhosts: [
    ...SOLAR_CALENDARS.flatMap((c) =>
      c.months.samples.map((month) => `0000 ${month}`),
    ),
    NO_CALENDAR_DATE,
    SIGNAL_TEXT,
  ],
  bottomGhosts: [
    `day 32, ${PREDICTION}`,
    NO_CALENDAR_DATE,
    SIGNAL_TEXT,
    ...SOLAR_CALENDARS.map((c) =>
      rangeSentence(rangeOf(c).first, rangeOf(c).last),
    ),
  ],
  lineSamples: [
    `Three different day numbers across the four calendars that have a date. Bikram Sambat (Nepal): ${NO_OFFICIAL}`,
  ],
});

/** The plates for a day; `null` before the library has read anything. */
export function platesOf(
  facts: SolarStarts | null,
): Parameters<typeof solarPlates.frame>[0] {
  if (facts === null) return solarPlates.uniform(BLANK, "muted");
  if (facts.kind === "refused") {
    return solarPlates.uniform(SIGNAL_TEXT, "signal");
  }
  const days = facts.lanes.flatMap((lane) => lane.reading?.day ?? []);
  return {
    plates: facts.lanes.map(({ calendar, reading, prediction }) =>
      reading === null
        ? {
            top: NO_CALENDAR_DATE,
            bottom: rangeLineOf(calendar, facts.date) || NO_CALENDAR_DATE,
            state: "muted" as const,
          }
        : {
            top: `${reading.year} ${monthText(calendar, reading.monthCode)}`,
            bottom: `day ${reading.day}${prediction ? `, ${PREDICTION}` : ""}`,
            state: "live" as const,
          },
    ),
    // The line counts day numbers, so only they are marked.
    ...(new Set(days).size > 1 ? { differs: "bottom" as const } : {}),
    line: predictedLine(dayNumbersLine(facts.lanes), facts.lanes),
  };
}

/** The one sentence a screen reader hears after a redraw. */
export function summaryOf(facts: SolarStarts): string {
  if (facts.kind === "refused") return "The text is not a date.";
  const each = facts.lanes
    .map(({ calendar, reading, prediction }) =>
      reading === null
        ? `${calendar.label}: ${NO_CALENDAR_DATE}`
        : `${calendar.label}: day ${reading.day} of ${monthText(calendar, reading.monthCode)} ${reading.year}${prediction ? `, ${PREDICTION}` : ""}`,
    )
    .join(". ");
  return `${facts.date}. ${each}.`;
}

// ---------------------------------------------------------------------------
// The pages
// ---------------------------------------------------------------------------

/** The rows of a year's table: an ISO year holds twelve starts of each calendar. */
const ROWS = 12;

/** The widest text the start column can hold, such as `May 28`. */
const SHORT_DATE_SAMPLES = ["May 00"];

/** How the lanes and tables write a day: its day of the month, and its month and day. */
interface DayWriters {
  readonly dayOf: (iso: string) => string;
  /** `Apr 14`; the table's caption names the year. */
  readonly dateOf: (iso: string) => string;
}

function startsTable(
  calendar: SolarCalendar,
  year: string,
  lane: SolarLane | null,
  dateOf: DayWriters["dateOf"],
): SafeHtml {
  const starts: (MonthStart | null)[] = [...(lane?.starts ?? [])];
  starts.push(
    ...blankRows<MonthStart | null>(Math.max(0, ROWS - starts.length), null),
  );
  const months = calendar.months.months.map((month) => month.name);
  const current = lane?.start ? lane.starts.indexOf(lane.start) : -1;
  return yearTable<"iso" | "month" | "length">({
    caption: `Month starts in ${year}: ${calendar.label}`,
    columns: [
      { key: "iso", header: "ISO day", align: "start", numeric: true },
      { key: "month", header: "Month", align: "start", numeric: false },
      { key: "length", header: "Days", align: "end", numeric: true },
    ],
    rows: starts.map((start) => ({
      iso: heldWord(
        start === null ? BLANK : dateOf(start.iso),
        SHORT_DATE_SAMPLES,
      ),
      month: heldWord(
        start === null ? BLANK : calendar.months.nameOf(start.monthCode),
        months,
      ),
      length: heldWord(start === null ? BLANK : String(start.length), ["32"]),
    })),
    rowHeader: "iso",
    widths: ["35%", null, "26%"],
    ...(current < 0 ? {} : { currentRow: current }),
  });
}

const predictedFrom = (iso: string): string =>
  `Starts from ${iso} are predictions. ${NO_OFFICIAL}`;

/** What a page says about where its dates stand; a calendar of published years says nothing. */
function standing(
  calendar: SolarCalendar,
  lane: SolarLane | null,
): { text: string; samples: readonly string[] } {
  if (calendar.rule !== null) return { text: COMPARED, samples: [COMPARED] };
  const first = lane?.starts.find((s) => s.prediction);
  return {
    text:
      first !== undefined
        ? predictedFrom(first.iso)
        : lane?.prediction
          ? NO_OFFICIAL
          : "",
    samples: [predictedFrom(WIDEST_DATE)],
  };
}

function pageOf(
  calendar: SolarCalendar,
  year: string,
  lane: SolarLane | null,
  dateOf: DayWriters["dateOf"],
): PageSpec {
  const { text, samples } = standing(calendar, lane);
  return {
    row: calendar.id,
    label: calendar.label,
    body: html`<p>Years are counted in ${calendar.yearName}.</p
      >${startsTable(calendar, year, lane, dateOf)}<p>${reservedText({
        text,
        samples,
        wrap: true,
        state: text === "" ? "off" : "live",
      })}</p>`,
  };
}

/**
 * The lanes and pages of the chosen month. `marked` is false for a date the library refused, so
 * the last month stays with no day marked.
 */
export function monthContent(
  facts: SolarMonths | null,
  marked: boolean,
  write: DayWriters,
): LanesPagerContent {
  const year = facts?.isoYear ?? BLANK;
  return {
    axis: facts === null ? html`` : monthAxis(facts, write.dayOf),
    lanes: SOLAR_CALENDARS.map((calendar, i) =>
      facts === null
        ? {
            row: calendar.id,
            label: calendar.label,
            marks: [],
            values: [],
            under: true,
          }
        : monthLaneOf(facts, facts.lanes[i]!, marked),
    ),
    pages: SOLAR_CALENDARS.map((calendar, i) =>
      pageOf(calendar, year, facts?.lanes[i] ?? null, write.dateOf),
    ),
  };
}
