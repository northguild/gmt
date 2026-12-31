/**
 * What Lent Window Across Years writes on screen, as markup: the plates that sum the eight years,
 * the lanes on one axis with a page for each year, the trap line, the key and the links. Built from
 * the kit (`signalPlates`, `lanesPager`, `reservedText`, `chartKey`, `toolLinks`);
 * `lent-window-mount.ts` places it.
 *
 * Every date, length and month code is the library's, read by `lent-window.ts`. Text the library
 * refused is NO SIGNAL; a year with no such date is a correct answer, drawn dotted and written
 * "no date", never amber.
 */
import { BURMESE_RANGE } from "~/data/calendar-ranges";
import { html, toolLinks, type SafeHtml } from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import {
  tickedAxis,
  type LaneMark,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import styles from "~/widgets/tools/lent-window.module.css";
import { rangeSentence } from "./calendar-range";
import {
  NO_CALENDAR_DATE,
  SIGNAL_TEXT,
  NO_DATE,
  refusedSentence,
} from "./calendrical-text";
import {
  YEAR_COUNT,
  type LentFacts,
  type LentInput,
  type LentYear,
} from "./lent-window";
import { encodeWidgetPermalink } from "./widget-permalink";

type Ready = Extract<LentFacts, { kind: "ready" }>;

const ready = (facts: LentFacts | null): Ready | null =>
  facts?.kind === "ready" ? facts : null;

const rowOf = (year: number): string => `y${year}`;
const blankRow = (index: number): string => `blank${index}`;

/** The widest ISO date the library writes, for the plates' reserved room. */
const WIDEST_DATE = "+275760-09-13";
const WIDEST_LINE = "M03L day 30";

// ---------------------------------------------------------------------------
// Plates over the eight years
// ---------------------------------------------------------------------------

/** The days of the years that have them, as the library counted. */
const dayCounts = (facts: Ready): number[] =>
  facts.years.flatMap((y) => (y.days === null ? [] : [y.days]));

const dayText = (n: number | undefined): string =>
  n === undefined ? NO_DATE : String(n);

/**
 * The sum of the eight years. A refused reading (`null` facts after a read) is NO SIGNAL; while the
 * years are being read (`reading`) the plates are blank and keep their size.
 */
export function windowPlates(
  facts: LentFacts | null,
  reading: boolean,
): SignalPlate[] {
  const read = ready(facts);
  const counts = read === null ? [] : dayCounts(read);
  const value = (text: string): string | null =>
    reading ? "" : read === null ? null : text;
  const samples = [String(YEAR_COUNT), "999", NO_DATE];
  return [
    {
      caption: "Years with the extra month",
      value: value(
        String(read?.years.filter((y) => y.leap !== null).length ?? 0),
      ),
      line: read === null ? "" : `of ${YEAR_COUNT} years`,
      lineSamples: [`of ${YEAR_COUNT} years`],
      series: 2,
      samples,
    },
    {
      caption: "Fewest days",
      value: value(
        dayText(counts.length === 0 ? undefined : Math.min(...counts)),
      ),
      line: read === null ? "" : "shortest window",
      lineSamples: ["shortest window"],
      series: 1,
      samples,
    },
    {
      caption: "Most days",
      value: value(
        dayText(counts.length === 0 ? undefined : Math.max(...counts)),
      ),
      line: read === null ? "" : "longest window",
      lineSamples: ["longest window"],
      series: 1,
      samples,
    },
  ];
}

// ---------------------------------------------------------------------------
// The lanes
// ---------------------------------------------------------------------------

/** The marks of one year's lane. */
function marksOf(year: LentYear): { marks: LaneMark[]; text: string[] } {
  const marks: LaneMark[] = [];
  if (year.bar === null) {
    marks.push({
      label: year.inRange ? "the window" : NO_CALENDAR_DATE,
      at: 0,
      span: 1,
      series: 1,
      empty: true,
    });
    return { marks, text: [] };
  }
  marks.push({
    label: `${year.from} to ${year.to}, ${year.days === null ? "length unread" : `${year.days} days`}`,
    at: year.bar.at,
    span: year.bar.span,
    series: 1,
  });
  if (year.leap?.bar) {
    marks.push({
      label: `${year.leap.monthCode}, extra month, from ${year.leap.from}`,
      at: year.leap.bar.at,
      span: year.leap.bar.span,
      series: 2,
      pattern: "hatch",
    });
  }
  return {
    marks,
    text: year.days === null ? [] : [`${year.days} days`],
  };
}

/** One lane for each year; blank lanes keep the panel's height before the library has read. */
export function lentLanes(
  facts: LentFacts | null,
  first: number,
): {
  lanes: LaneSpec[];
  axis: SafeHtml;
} {
  const read = ready(facts);
  if (read === null) {
    return {
      lanes: Array.from({ length: YEAR_COUNT }, (_, i) => ({
        row: blankRow(i),
        label: Number.isInteger(first) ? `Year ${first + i}` : "Year",
        marks: [],
        values: [],
      })),
      axis: html``,
    };
  }
  const lanes = read.years.map((year): LaneSpec => {
    const { marks, text } = marksOf(year);
    return {
      row: rowOf(year.year),
      label: `Year ${year.year}`,
      marks,
      values:
        year.bar === null
          ? []
          : text.map((t) => ({
              text: t,
              at: year.bar!.at + year.bar!.span / 2,
              keep: true as const,
            })),
    };
  });
  return { lanes, axis: tickedAxis(read.ticks) };
}

export const lentKey = (): SafeHtml =>
  chartKey([
    { series: 1, words: "Window" },
    { series: 2, pattern: "hatch", words: "Extra month M03L" },
    { series: 1, pattern: "dotted", words: "No date" },
  ]);

// ---------------------------------------------------------------------------
// One year's page
// ---------------------------------------------------------------------------

const DATE_SAMPLES = [WIDEST_DATE, NO_CALENDAR_DATE, NO_DATE, SIGNAL_TEXT];
const dateText = (year: LentYear, iso: string): string =>
  iso !== "" ? iso : year.inRange ? NO_DATE : NO_CALENDAR_DATE;
const countText = (year: LentYear, n: number | null): string =>
  n !== null ? String(n) : year.inRange ? NO_DATE : NO_CALENDAR_DATE;

const landsText = (year: LentYear): string =>
  year.addLands === null ? NO_DATE : year.addLands ? "yes" : "no";

const typed = (d: { monthCode: string; day: string }): string =>
  `${d.monthCode.trim()} day ${d.day.trim()}`;

/** The plates of one year; every plate is NO SIGNAL when the reading was refused. */
function yearPlates(year: LentYear | null, input: LentInput): SafeHtml {
  const value = (text: string): string | null => (year === null ? null : text);
  const pair: SignalPlate[] = [
    {
      caption: "Start",
      value: value(year === null ? "" : dateText(year, year.from)),
      line: year === null ? "" : typed(input.start),
      lineSamples: [WIDEST_LINE],
      series: 1,
      samples: DATE_SAMPLES,
    },
    {
      caption: "End",
      value: value(year === null ? "" : dateText(year, year.to)),
      line: year === null ? "" : typed(input.end),
      lineSamples: [WIDEST_LINE],
      series: 1,
      samples: DATE_SAMPLES,
    },
  ];
  const sizes: SignalPlate[] = [
    {
      caption: "Days",
      value: value(year === null ? "" : countText(year, year.days)),
      line: "",
      series: 3,
      samples: ["999", NO_CALENDAR_DATE],
    },
    {
      caption: "Months",
      value: value(year === null ? "" : countText(year, year.months)),
      line: "",
      series: 3,
      samples: ["99", NO_CALENDAR_DATE],
    },
    {
      caption: "Adding months lands on the end",
      value: value(year === null ? "" : landsText(year)),
      line: "",
      series: 3,
      samples: ["yes", "no", NO_DATE],
    },
  ];
  return html`${signalPlates(pair)}${signalPlates(sizes)}`;
}

/** The two lines of the trap: where the start sits in the year and under which code. */
const PLACE_SAMPLE = "Place in year (month): 13. Month code: M03L.";
const LEAP_SAMPLE = "Month 13 this year is M03L, not M04.";

function trapLines(year: LentYear | null): SafeHtml {
  const place =
    year === null || year.month === ""
      ? ""
      : `Place in year (month): ${year.month}. Month code: ${year.monthCode}.`;
  const leap = year?.leap ?? null;
  const sentence =
    leap === null || leap.month === ""
      ? ""
      : `Month ${leap.month} this year is ${leap.monthCode}, not ${leap.nextCode}.`;
  return html`<div class="${styles.trap}"><p>${reservedText({
    text: place,
    state: place === "" ? "off" : "live",
    samples: [PLACE_SAMPLE],
    wrap: true,
  })}</p><p>${reservedText({
    text: sentence,
    state: sentence === "" ? "off" : "live",
    samples: [LEAP_SAMPLE],
    wrap: true,
  })}</p></div>`;
}

/** One page for each year. */
export function lentPages(
  facts: LentFacts | null,
  first: number,
  input: LentInput,
): PageSpec[] {
  const read = ready(facts);
  if (read === null) {
    return Array.from({ length: YEAR_COUNT }, (_, i) => ({
      row: blankRow(i),
      label: Number.isInteger(first) ? `Year ${first + i}` : "Year",
      body: html`${yearPlates(null, input)}${trapLines(null)}`,
    }));
  }
  return read.years.map((year) => ({
    row: rowOf(year.year),
    label: `Year ${year.year}`,
    body: html`${yearPlates(year, input)}${trapLines(year)}`,
  }));
}

/** The row a year's lane and page share, so the mount can open the page of the chosen year. */
export const rowOfYear = rowOf;

// ---------------------------------------------------------------------------
// Words and links
// ---------------------------------------------------------------------------

/** The sentence a screen reader hears for the eight years and the chosen one. */
export function sentenceOf(facts: LentFacts | null, chosen: number): string {
  const read = ready(facts);
  if (read === null) return refusedSentence("year");
  const counts = dayCounts(read);
  const years = read.years;
  const head = `Years ${years[0]!.year} to ${years[years.length - 1]!.year}: ${years.filter((y) => y.leap !== null).length} with the extra month, ${
    counts.length === 0
      ? "no window has a date"
      : `windows of ${Math.min(...counts)} to ${Math.max(...counts)} days`
  }.`;
  const year = years.find((y) => y.year === chosen);
  if (year === undefined) return head;
  if (!year.inRange) {
    const range = rangeSentence(BURMESE_RANGE.first, BURMESE_RANGE.last);
    return `${head} Year ${year.year} has ${NO_CALENDAR_DATE}. ${range}`;
  }
  if (year.from === "" || year.to === "") {
    return `${head} Year ${year.year} has no date for this window.`;
  }
  return `${head} Year ${year.year}: ${year.from} to ${year.to}${year.days === null ? "" : `, ${year.days} days`}.`;
}

/** Links to the tools that read the same dates. */
export function linksOf(): SafeHtml {
  return toolLinks({
    label: "Open another tool",
    links: [
      {
        text: "Follow one lunar day across years in Lunar Anniversary Dates",
        href: encodeWidgetPermalink("lunar-anniversary-dates", {}),
      },
      {
        text: "Build a rule list on the ISO calendar in Holiday Rule Builder",
        href: encodeWidgetPermalink("holidays", {}),
      },
      {
        text: "See which years have the extra month in Watat Year Map",
        href: encodeWidgetPermalink("watat-year-map", {}),
      },
      {
        text: "Read a day by its fortnight in Waxing and Waning Dates",
        href: encodeWidgetPermalink("waxing-and-waning-dates", {}),
      },
    ],
  });
}
