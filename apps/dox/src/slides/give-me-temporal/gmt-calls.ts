/**
 * What each bug slide's GMT step runs (`GMT_CALLS`), kept apart from the slides' drawn content
 * (`content.ts`) so each module stays small. Every bug code and value is read from `reports.ts`
 * and `content.ts`, never typed.
 */
import type { GmtCall } from "~/components/slides/types";
import { codeText } from "~/lib/slides/gmt-call";
import { probeLibrary, reproScript, VISUALS } from "./content";
import { KINDS } from "./kinds";
import { REPORTS } from "./reports";

/**
 * The Gaelic run's options: the date in the Unicode ticket's run, in `gd` (Scottish Gaelic), as a
 * year and a short month.
 */
const gaelic = [
  "2024-12-30",
  "gd",
  { year: "numeric", month: "short" },
] as const;

/**
 * What each bug slide's GMT step runs, on the same input as the filing, and the value each call
 * should give: the filing's own expected value where it states one, else the cited rule (tzdb for
 * Manila). The `want` marks GMT's result right or wrong, and `bug` is what the filed bug gives for
 * the same input, printed in red beside it, in its filing's own value or words. `content.test.ts`
 * holds each `want` and each `bug` to its report, and each result to its `want`.
 */
export const GMT_CALLS = {
  abort: [
    {
      module: "plain/format",
      name: "formatDate",
      args: gaelic,
      want: REPORTS.abort[1].repro.want,
      bug: {
        by: "Intl",
        code: reproScript(REPORTS.abort[1].repro.code),
        gives: codeText(REPORTS.abort[1].repro.output[0]),
      },
    },
    {
      module: "plain/format",
      name: "formatDateToParts",
      args: gaelic,
      want: [
        { type: "month", value: "Dùbh" },
        { type: "literal", value: " " },
        { type: "year", value: "2024" },
      ],
      bug: {
        by: "Intl",
        code: reproScript(REPORTS.abort[0].repro.code),
        gives: REPORTS.abort[0].observed,
      },
    },
  ],
  years: [
    {
      module: "plain/format",
      name: "formatDate",
      args: [
        "2124-03-20",
        "en-u-ca-persian",
        { year: "numeric", month: "long", day: "numeric" },
      ],
      want: "Farvardin 1, 1503 AP",
      bug: {
        by: VISUALS.counters.tehran.observed.label,
        code: REPORTS.years[1].repro.code,
        gives: VISUALS.counters.tehran.observed.value,
      },
    },
    {
      module: "plain/format",
      name: "formatDate",
      args: [
        "1870-03-01",
        "en-u-ca-japanese",
        { era: "short", year: "numeric" },
      ],
      want: "1870 AD",
      bug: {
        by: probeLibrary("js-temporal"),
        code: REPORTS.years[3].repro.code,
        gives: REPORTS.years[3].observed,
      },
    },
  ],
  dayOff: [
    // The month before Saka -4791 starts on 20 February -4713; one month later is the first day of
    // Saka -4791, the day the filing's example sets directly.
    {
      module: "plain/calculate",
      name: "addDate",
      args: ["-004713-02-20[u-ca=indian]", { months: 1 }],
      want: `${JSON.parse(REPORTS.dayOff[0].repro.want)}[u-ca=indian]`,
      bug: {
        by: VISUALS.runs.kolkata.runtime,
        code: REPORTS.dayOff[0].repro.code,
        gives: REPORTS.dayOff[0].repro.output[0],
      },
    },
    {
      module: "calendar/rules",
      name: "holidayDates",
      args: [
        {
          name: "Spring Festival",
          kind: "calendarFixed",
          calendar: "chinese",
          monthCode: "M01",
          day: 1,
        },
        2027,
      ],
      want: ["2027-02-06"],
      bug: {
        by: VISUALS.runs.shanghai.runtime,
        code: REPORTS.dayOff[1].repro.code,
        gives: REPORTS.dayOff[1].repro.output[0],
      },
    },
  ],
  manila: [
    {
      module: "instant/convert",
      name: "resolveLocal",
      args: [
        "1844-12-30T12:00:00",
        "Asia/Manila",
        { disambiguation: "reject" },
      ],
      want: "1844-12-31T03:56:08Z",
    },
    {
      module: "instant/convert",
      name: "classifyLocal",
      args: ["1844-12-31T12:00:00", "Asia/Manila"],
      want: "nonexistent",
      bug: {
        by: VISUALS.runs.manila.runtime,
        code: REPORTS.manila[0].repro.code,
        gives: REPORTS.manila[0].repro.output[0],
      },
    },
    {
      module: "instant/convert",
      name: "resolveLocal",
      args: [
        "1845-01-01T12:00:00",
        "Asia/Manila",
        { disambiguation: "reject" },
      ],
      want: "1845-01-01T03:56:08Z",
    },
  ],
  engines: [
    {
      module: "plain/calculate",
      name: "diffDateAsDuration",
      args: [
        "2000-01-01",
        "2001-01-01",
        "years",
        { smallestUnit: "months", roundingMode: "halfExpand" },
      ],
      want: "P1Y",
      bug: {
        by: "Node 26",
        code: REPORTS.engines[0].repro.code,
        gives: REPORTS.engines[0].repro.output[0],
      },
    },
  ],
  // The kinds slide's day after 27 March 2027, the date the grid's calls name; `bug` is the value
  // `nextDay` gave for a local time east of UTC (`date-kinds-run.json`).
  kinds: [
    {
      module: "plain/calculate",
      name: "addDate",
      args: ["2027-03-27", { days: 1 }],
      want: "2027-03-28",
      bug: {
        by: "Date",
        code: KINDS.file.kinds.find((k) => k.id === "local")!.call,
        gives: "2027-03-27",
      },
    },
  ],
} as const satisfies Record<string, readonly GmtCall[]>;
