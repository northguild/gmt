/**
 * What Deck 0's slides share beyond the filing reports (`reports.ts`): the cited sources, the
 * visuals and the gmt calls (the route itself is read from the slides' places by the stage).
 */

import { addDate, diffDateTime } from "@northguild/gmt/plain/calculate";
import { formatDate } from "@northguild/gmt/plain/format";
import {
  convertUtcToUnix,
  convertUtcToZoned,
} from "@northguild/gmt/utc/convert";
import { convertUnixToUtc } from "@northguild/gmt/unix/convert";
import type { Run } from "~/components/slides/types";
import type { Fault } from "~/data/date-faults";
import { zoneProbe } from "~/data/zone-probe";
import { fixedBefore } from "~/lib/slides/filing";
import chineseMonth from "./chinese-month.json";
import newMoon from "./new-moon.json";
import { REPORTS } from "./reports";

/**
 * Cited primary sources. A figure on a slide comes from its filing or from a record here;
 * `content.test.ts` holds each cited value to the filing's text or to the record's field.
 */
export const SOURCES = {
  /** What the U.S. Naval Observatory's API returned for the 2027 phases of the Moon. */
  newMoon2027: newMoon,
  /** The Hong Kong Observatory on how a Chinese calendar month starts, and on which clock. */
  chineseMonth,
} as const;

/** A library as the probe names it with the version it ran: `temporal-polyfill 1.0.9`. */
export function probeLibrary(id: string): string {
  const lib = zoneProbe.libraries.find((l) => l.id === id);
  if (!lib) throw new Error(`The zone probe has no library "${id}"`);
  return `${lib.name} ${lib.version}`;
}

/**
 * The code a report's reproduction runs: a shell command (`node -e "…"`, `node -p "…"`) runs its
 * quoted script, any other reproduction is code already.
 */
export function reproScript(code: string): string {
  return /^node\s+-[ep]\s+"([\s\S]*)"$/.exec(code)?.[1] ?? code;
}

/** A recorded run of a report's reproduction: its code, what it printed and the value expected. */
function reproRun(
  runtime: string,
  repro: { code: string; output: readonly string[]; want: string },
): Run {
  return {
    runtime,
    prompt: ">",
    steps: [
      {
        code: repro.code,
        out: repro.output,
        outcome: "wrong",
        want: repro.want,
      },
    ],
  };
}

/** What the new-moon panel says, worked out by gmt from the source records. */
export function newMoonFacts() {
  const record = SOURCES.newMoon2027;
  const zone = "Asia/Shanghai";
  const zoned = convertUtcToZoned(record.utc, zone);
  const local = zoned.slice(0, 16);
  const date = local.slice(0, 10);
  const midnight = `${addDate(date, { days: 1 })}T00:00:00`;
  const minutes = diffDateTime(`${local}:00`, midnight, "minutes");
  const { year, month, day, time } = record.phase;
  const utcDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return {
    zone,
    utcDay: formatDate(utcDate, "en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    utcTime: time,
    localTime: local.slice(11),
    localDay: formatDate(date, "en-GB", { day: "numeric", month: "long" }),
    minutesToMidnight: minutes,
    source: record.source,
    url: record.url,
    timeScale: record.timeScale,
    /** Shanghai's UTC offset at the new moon, as gmt gives it. */
    zoneOffset: zoned.slice(19, 25),
    /** The calendar's clock, as the Observatory states it ("UTC plus eight hours"). */
    calendarClock: `UTC+${Number(SOURCES.chineseMonth.offset.slice(1, 3))}`,
    calendarSource: SOURCES.chineseMonth.source,
    calendarUrl: SOURCES.chineseMonth.url,
  };
}

/**
 * What each bug slide draws, written from its report's own observed and expected lines and from
 * nothing else: `content.test.ts` holds every value here to the text it came from, so a figure that
 * drifts from its report fails a test. A slide never runs the code it shows.
 */

export const VISUALS = {
  /** Recorded runs (`CodeRun`): each filing's reproduction, its result, and the value expected. */
  runs: {
    /** `nodejs/node#67076`: the command, and the process stopping. */
    crash: {
      runtime: "Node",
      prompt: "$",
      steps: [
        {
          code: REPORTS.abort[0].repro.code,
          out: REPORTS.abort[0].repro.output,
          outcome: "wrong",
          want: REPORTS.abort[0].expected,
        },
      ],
    },
    /** `CLDR-19873`: 30 December 2024 in Scottish Gaelic, printed in the next year. */
    weekYear: {
      runtime: "Node",
      prompt: "$",
      steps: [
        {
          code: REPORTS.abort[1].repro.code,
          out: REPORTS.abort[1].repro.output,
          outcome: "wrong",
          want: REPORTS.abort[1].repro.want,
        },
      ],
    },
    /** `nodejs/node#67457`: a whole year, rounded to months, gains one. */
    engines: {
      runtime: "Node 26",
      prompt: ">",
      steps: [
        {
          code: REPORTS.engines[0].repro.code,
          out: REPORTS.engines[0].repro.output,
          outcome: "wrong",
          want: REPORTS.engines[0].repro.want,
        },
      ],
    },
    /** `ICU-23627`: the first day of an Indian-calendar month, one day late (beside MonthShift). */
    kolkata: reproRun("ICU4C 78.3", REPORTS.dayOff[0].repro),
    /** `fullcalendar/temporal-polyfill#128`: Chinese New Year 2027 (beside MonthPage). */
    shanghai: reproRun(
      probeLibrary("temporal-polyfill"),
      REPORTS.dayOff[1].repro,
    ),
    /** `tc39/proposal-temporal#3330`: the day Manila skipped (beside JumpPages). */
    manila: reproRun(probeLibrary("js-temporal"), REPORTS.manila[0].repro),
  },
  /** A split-flap board per build, its rows landing on the expected and the observed value. */
  counters: {
    /** `fullcalendar/temporal-polyfill#127`, the Persian date. */
    tehran: {
      runtime: "fullcalendar temporal-polyfill",
      input: REPORTS.years[1].repro.code,
      expected: { label: "native Temporal", value: "2124-03-20" },
      observed: {
        label: fixedBefore("fullcalendar/temporal-polyfill#127"),
        value: "2124-03-21",
      },
    },
    /** `js-temporal/temporal-polyfill#368`, the Japanese era. */
    tokyo: {
      runtime: probeLibrary("js-temporal"),
      input: REPORTS.years[3].repro.code,
      expected: { label: "Era ce, year", value: "1870" },
      observed: { label: "Era meiji, year", value: "3" },
    },
  },
  /** Calendar figures a day apart: a week shifted one day late, and a month page with two marks. */
  calendars: {
    /** `ICU-23627`: a month that starts one day late (MonthShift). */
    kolkata: {
      heading: "First day of an Indian-calendar month",
      expected: { day: 1 },
      observed: { day: 2 },
      caption: "one day late",
    },
    /** `fullcalendar/temporal-polyfill#128`: Chinese New Year 2027 (MonthPage). */
    shanghai: {
      month: "2027-02",
      expected: { day: 6 },
      observed: { day: 7 },
      caption: "Chinese New Year",
    },
  },
} as const;

/**
 * The first row of the `date` slide: the agents' own question (03:30 in Helsinki on 28 March 2027)
 * asked of the built-in tool, which knows only the machine's clock. The home page's rows follow it.
 */
export const AGENTS_FAULT: Fault = {
  input: 'new Date("2027-03-28T03:30")', // date-ban: the agents' question, quoted as text; never run
  output: "04:30 on a Helsinki machine — no error",
  why: "Date cannot be told Helsinki: it reads the time on the machine's clock. That 03:30 never happens in Helsinki, so a machine set there quietly moves it to 04:30, and any other machine gives another answer.",
};

/** The instant the `date` slide's later rows are about: midnight UTC on the 27th, a day before the clocks change in Helsinki. */
const DATE_ROW_INSTANT = "2027-03-27T00:00:00Z";

/** The two zones the getter row names: the day of `DATE_ROW_INSTANT` there. */
const DAY_ZONES = {
  east: "Europe/Helsinki",
  west: "America/Sao_Paulo",
} as const;
const dayIn = (zone: string) =>
  convertUtcToZoned(DATE_ROW_INSTANT, zone).slice(8, 10).replace(/^0/, "");

/**
 * The `date` slide's rows after the agents' question, quoted as text and never run. Every number
 * and date is worked out by gmt: the day in each zone, the Unix time in seconds, and the date those
 * seconds name when `Date` reads them as milliseconds.
 */
const seconds = convertUtcToUnix(DATE_ROW_INSTANT, { epochUnit: "seconds" });
if (seconds === null)
  throw new Error(`gmt cannot read ${DATE_ROW_INSTANT} as a Unix time`);
const misread = formatDate(convertUnixToUtc(seconds).slice(0, 10), "en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
});
export const DATE_ROWS: Fault[] = [
  {
    input: "new Date()", // date-ban: quoted as text; never run
    output: "This machine's now, in this machine's zone",
    why: "No argument reads the machine's clock and zone: two servers print two local times for one instant, and a test gets a new answer each run.",
  },
  {
    input: 'new Date("2027-03-27T00:00Z").getDate()', // date-ban: quoted as text; never run
    output: `${dayIn(DAY_ZONES.east)} in Helsinki, ${dayIn(DAY_ZONES.west)} in São Paulo`,
    why: "The string is UTC, but every getter reads the machine's zone.",
  },
  {
    input: `new Date(${seconds})`, // date-ban: quoted as text; never run
    output: misread,
    why: "Date counts milliseconds: a Unix time in seconds lands in January 1970, with no error.",
  },
];

/**
 * What the experiment slides say beyond the probe's record (`data/zone-probe.json` and
 * `calendars.ts`'s calendar record): the clock change experiments 1 and 2 are about, one plain
 * line under the question, and the two notes on an example. A place named in a `plain` line is one
 * of the experiment's cases (`content.test.ts`). `machine` adds the host zones the answer was wrong
 * in, from the record; `crosses` adds what the step crosses, only while the record's example is
 * that input.
 */
interface ExperimentLabel {
  season?: "spring" | "fall";
  plain?: string;
  machine?: true;
  crosses?: { input: string; text: string };
}

export const EXPERIMENT_LABELS: Record<
  "gaps" | "overlaps" | "host" | "odd" | "calendars",
  ExperimentLabel
> = {
  gaps: { season: "spring" },
  overlaps: { season: "fall" },
  host: {
    plain:
      "The input names no zone. Run the same call on machines set to different zones: the answer must not change.",
    machine: true,
  },
  odd: {
    plain:
      "Places whose clock rules are unusual: Apia skipped 30 December 2011, Lord Howe moves its clocks by 30 minutes, Kathmandu is UTC+05:45, Chatham UTC+12:45.",
    crosses: {
      input: "Pacific/Apia 2010-09-25 12:00 + 1 day",
      text: "The step crosses Apia's first summer time, 26 September 2010.",
    },
  },
  calendars: {},
};
