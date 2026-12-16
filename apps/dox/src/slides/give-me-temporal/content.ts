/**
 * What Deck 0's slides share beyond the filing reports (`reports.ts`): the cited sources, the
 * visuals and the gmt calls (the route itself is read from the slides' places by the stage).
 */

import { resolveLocal } from "@northguild/gmt/instant/convert";
import { addDate, diffDateTime } from "@northguild/gmt/plain/calculate";
import { formatDate } from "@northguild/gmt/plain/format";
import { convertUtcToZoned } from "@northguild/gmt/utc/convert";
import { formatZonedDateTime } from "@northguild/gmt/zoned/format";
import type { Run } from "~/components/slides/types";
import { zoneProbe } from "~/data/zone-probe";
import { cityOf } from "~/lib/clock-change-common";
import { fixedBefore } from "~/lib/slides/filing";
import { zoneCells } from "~/lib/slides/live-zones";
import { clockJump } from "~/lib/slides/zone-jump";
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
 * `what-temporal`: what Temporal is, one time asked of `Date` and of Temporal, and where Temporal
 * is built in, read from the zone probe's record (`answeredBy`: the Node whose built-in Temporal
 * answered), never typed. The time is one that exists in the zone, so both answers are the time
 * asked; the skipped hour is `date-hour`'s and the experiments' to show.
 */
const WHAT_ASKED = {
  local: "2027-03-28T15:30:00",
  zone: "Europe/Helsinki",
} as const;
/** The Node whose built-in Temporal gave the probe's reference answers, as the probe lists it. */
const NATIVE_NODE = (() => {
  const node = zoneProbe.nodes.find(
    (n) => n.version === zoneProbe.answeredBy.native,
  );
  if (!node)
    throw new Error(
      `The zone probe lists no Node ${zoneProbe.answeredBy.native}`,
    );
  return node;
})();
export const WHAT_TEMPORAL = {
  asked: WHAT_ASKED,
  lead: "Temporal is JavaScript's new built-in date and time API, made to replace Date.",
  date: {
    name: "Date",
    place: "the place is whichever computer runs the code",
    code: `new Date("${WHAT_ASKED.local}")\n// ${WHAT_ASKED.local.slice(11, 16)} on this computer's clock`, // date-ban: quoted as text; never run
  },
  temporal: {
    name: "Temporal",
    place: "the place is part of the value",
    code: `Temporal.ZonedDateTime.from("${WHAT_ASKED.local.slice(0, 16)}[${WHAT_ASKED.zone}]")\n// ${WHAT_ASKED.local.slice(11, 16)} in ${cityOf(WHAT_ASKED.zone)}, on any computer`,
  },
  runs: `Built into Node ${NATIVE_NODE.major} (${NATIVE_NODE.version} in our tests).`,
} as const;

/** What the letters of GMT stand for in this talk: the name of the library, one word per letter. */
export const GMT_WORDS = ["Give", "Me", "Temporal"] as const;

/**
 * How JavaScript prints GMT, for `what-gmt`: the two lines recorded on Node 26.12.1 with the
 * machine set to Helsinki, for the instant below. The `Date` line is quoted as text and never run;
 * the `Intl` line is gmt's own formatting of the same instant, so a test holds it.
 */
const USAGE = {
  instant: "2026-12-16T12:00:00Z",
  zone: "Europe/Helsinki",
} as const;
export const GMT_JS = {
  runtime: `Node 26, set to ${cityOf(USAGE.zone)}`,
  date: {
    code: `String(new Date("${USAGE.instant}"))`, // date-ban: quoted as text; never run
    result:
      "Wed Dec 16 2026 14:00:00 GMT+0200 (Eastern European Standard Time)",
  },
  intl: {
    code: `new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZoneName: "shortOffset" })`,
    result: formatZonedDateTime(
      `${convertUtcToZoned(USAGE.instant, USAGE.zone)}`,
      "en-GB",
      {
        hour: "2-digit",
        minute: "2-digit",
        timeZoneName: "shortOffset",
      },
    ),
  },
} as const;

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
  if (typeof minutes !== "number")
    throw new Error(`gmt could not measure ${local} to midnight`);
  const { year, month, day, time } = record.phase;
  const utcDate = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const nextDate = addDate(date, { days: 1 });
  return {
    zone,
    /** The picture's window on Shanghai's clock: from an hour before midnight to an hour after, with the new moon's place in it (0 to 100). */
    timeline: {
      from: "23:00",
      to: "01:00",
      markerPercent: ((60 - minutes) / 120) * 100,
      nextDay: formatDate(nextDate, "en-GB", { day: "numeric", month: "long" }),
    },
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
 * The `date-hour` slide: the agents' own question (03:30 in Helsinki on 28 March 2027) asked of the
 * built-in `Date`, which knows only the machine's clock. What a machine set to Helsinki gives is
 * gmt's `resolveLocal` with `"compatible"`, the rule ECMA-262 gives `Date` for a skipped local time,
 * read back on Helsinki's clock. The skipped hour comes from the zone's own data.
 */
const HOUR_ASKED = { local: "2027-03-28T03:30:00", zone: "Europe/Helsinki" };
const hourInstant = resolveLocal(HOUR_ASKED.local, HOUR_ASKED.zone, {
  disambiguation: "compatible",
});
const hourJump = clockJump(HOUR_ASKED.zone, [
  Number(HOUR_ASKED.local.slice(0, 4)),
]);
if (hourInstant === "" || hourJump === null)
  throw new Error(
    `gmt cannot place ${HOUR_ASKED.local} in ${HOUR_ASKED.zone} for the date-hour slide`,
  );
export const DATE_HOUR = {
  zone: HOUR_ASKED.zone,
  /** The code, quoted as text and never run, with the machine's zone in a comment. */
  code: `new Date("${HOUR_ASKED.local.slice(0, 16)}") // on a computer set to ${cityOf(HOUR_ASKED.zone)}`, // date-ban: quoted as text; never run
  /** The wall time asked for, `HH:MM`. */
  expected: HOUR_ASKED.local.slice(11, 16),
  /** The wall time `Date` gives on a machine set to the zone, `HH:MM`. */
  result: convertUtcToZoned(hourInstant, HOUR_ASKED.zone).slice(11, 16),
  /** The hour the clocks skip that night: `from` and `to` as `HH:MM`. */
  jump: hourJump,
} as const;

/** The instant the `date-day` slide is about: midnight UTC on the 27th, a day before the clocks change in Helsinki. */
const DATE_ROW_INSTANT = "2027-03-27T00:00:00Z";
const dayIn = (zone: string) =>
  convertUtcToZoned(DATE_ROW_INSTANT, zone).slice(8, 10).replace(/^0/, "");

/**
 * The `date-day` slide: that midnight in UTC, then the day of the month `getDate()` reads on a
 * computer set to São Paulo. Both days are gmt's.
 */
export const DATE_DAY = {
  zone: "America/Sao_Paulo",
  /** The code, quoted as text and never run. */
  code: 'new Date("2027-03-27T00:00Z").getDate()', // date-ban: quoted as text; never run
  expected: dayIn("UTC"),
  result: dayIn("America/Sao_Paulo"),
} as const;

/**
 * The moment the `hidden-bugs` table holds as built: half past ten UTC on 28 March 2027. On the
 * stage it reads the time now instead (`live-zones.ts`); this is what it shows without script.
 */
const HIDDEN_INSTANT = "2027-03-28T10:30:00Z";

/** The fewest zones a test run should use: the company's (Helsinki for this talk), UTC, and two zones 24 hours apart. */
const HIDDEN_ZONES = [
  { zone: "Europe/Helsinki", label: "Europe/Helsinki, your company's" },
  { zone: "UTC", label: "UTC" },
  { zone: "Pacific/Apia", label: "Pacific/Apia" },
  { zone: "Pacific/Niue", label: "Pacific/Niue" },
] as const;

/**
 * The `hidden-bugs` slide: how to find the date bugs a test run in one time zone hides. Each zone
 * reads the same moment, worked out by gmt; Apia and Niue show the same time on different dates.
 */
export const HIDDEN_BUGS = {
  instant: HIDDEN_INSTANT,
  zones: HIDDEN_ZONES.map(({ zone, label }) => {
    const cells = zoneCells(convertUtcToZoned(HIDDEN_INSTANT, zone), (date) =>
      formatDate(date, "en-GB", { dateStyle: "medium" }),
    );
    if (cells === null)
      throw new Error(`gmt cannot read ${zone} at ${HIDDEN_INSTANT}`);
    return { zone, label, ...cells };
  }),
  /** One backend check and one UI check, each pinned to the exact value. */
  expects: [
    'expect(dueDate(order)).toBe("2027-03-28");',
    'await expect(page.getByTestId("due")).toHaveText("28 Mar 2027");',
  ].join("\n"),
  /** A GitHub Actions matrix that runs every test once in each zone. */
  pipeline: [
    "strategy:",
    "  matrix:",
    `    tz: [${HIDDEN_ZONES.map((z) => z.zone).join(", ")}]`,
    "env:",
    "  TZ: ${{ matrix.tz }}",
  ].join("\n"),
} as const;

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
  gaps: {
    season: "spring",
    plain:
      "A time in the skipped hour never happens. Temporal's rule moves it forward by the length of the skip; an answer that breaks the rule counts as wrong.",
  },
  overlaps: {
    season: "fall",
    plain:
      "One hour happens twice when the clocks go back. The right answer is the first one; most libraries pick the second, an hour off.",
  },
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
