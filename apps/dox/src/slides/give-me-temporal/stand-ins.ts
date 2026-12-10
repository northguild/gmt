/**
 * The `stand-ins` slide: the three libraries that stand in for Temporal until it is everywhere, one
 * column each. Every number is derived, never typed:
 *
 * - the calendar lines are our own probe's record, read through `calendars.ts` (the one reader of
 *   `intl-date-calendars.json`, written on Node 26 against native Temporal). A fault the record no
 *   longer shows fails the build, so the slide never says a bug is there after it is fixed.
 * - the two polyfills' filing counts are read from `data/upstream-filings.json`: a report is an issue we
 *   opened for a new defect, and a fix sent is a pull request we opened. A maintainer's pull request
 *   we only added evidence to is not ours, so it is not counted (`role` is not `contributor`).
 *
 * A line is a list of parts; a `wrong` part is a measured fault and shows in the danger colour.
 */
import {
  filings,
  type GitHubFiling,
  type UpstreamFiling,
} from "~/data/upstream-filings";
import { libraryTotals, zoneProbe } from "~/data/zone-probe";
import { calendarCells, type CalendarCell } from "./calendars";

interface LinePart {
  text: string;
  /** A measured fault. */
  wrong?: true;
}

interface StandIn {
  id: string;
  name: string;
  /** What the library is, in one line. */
  kind: string;
  lines: LinePart[][];
}

const plural = (n: number, one: string, many = `${one}s`): string =>
  `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

const sentence = (text: string): string =>
  text.replace(/^./, (c) => c.toUpperCase());

const ours = (f: UpstreamFiling): boolean => f.role !== "contributor";

const github = (repo: string) =>
  filings.filter(
    (f): f is GitHubFiling => f.tracker === "github" && f.repo === repo,
  );

/** One derived line per differing calendar cell: "Chinese: 3 of 201 years differ". */
function calendarLines(id: string): LinePart[][] {
  const cells = calendarCells(id);
  return Object.entries(cells).flatMap(([calendar, cell]) => {
    if (!cell.supported || cell.differ === 0) return [];
    const unit = calendarUnit(calendar);
    const verb = cell.throws === cell.differ ? "throw" : "differ";
    return [
      [
        { text: `${sentence(calendar)}: ` },
        {
          text: `${count(cell.differ)} of ${count(cell.samples)} ${unit} ${verb}`,
          wrong: true,
        },
        { text: "." },
      ],
    ];
  });
}

const count = (n: number): string => n.toLocaleString("en");
const calendarUnit = (calendar: string): string =>
  ({ persian: "years", japanese: "days", chinese: "years", indian: "months" })[
    calendar
  ] ?? "samples";

function fullcalendar(): StandIn {
  const repo = github("fullcalendar/temporal-polyfill");
  const reports = repo.filter(
    (f) => f.kind === "issue" && f.work === "report",
  ).length;
  const fixes = repo.filter((f) => f.kind === "pr" && ours(f)).length;
  return {
    id: "temporal-polyfill",
    name: "temporal-polyfill",
    kind: "The standard's API.",
    lines: [
      [
        { text: `${plural(reports, "bug")} reported`, wrong: true },
        { text: `, ${plural(fixes, "fix", "fixes")} sent.` },
      ],
      ...calendarLines("temporal-polyfill"),
    ],
  };
}

function jsTemporal(): StandIn {
  const fixes = github("js-temporal/temporal-polyfill").filter(
    (f) =>
      f.kind === "pr" && ours(f) && (f.work === "fix" || f.work === "port"),
  ).length;
  return {
    id: "js-temporal",
    name: "@js-temporal/polyfill",
    kind: "The standard's API.",
    lines: [
      [{ text: `${plural(fixes, "fix", "fixes")} sent.` }],
      ...calendarLines("js-temporal"),
    ],
  };
}

function internationalized(): StandIn {
  const { persian, japanese, chinese } = calendarCells(
    "internationalized-date",
  );
  if (!persian.supported || persian.differ === 0 || !persian.first)
    throw new Error(
      "stand-ins: the probe finds no Persian fault; the slide's line is stale",
    );
  const era = (text: string) => text.split(" ")[0]!;
  const read = japanese.supported ? japanese.first?.read : undefined;
  if (
    !japanese.supported ||
    !japanese.first ||
    !japanese.last ||
    !read ||
    era(read.gives) === era(read.expected)
  )
    throw new Error(
      "stand-ins: the probe finds no Japanese era fault; the slide's line is stale",
    );
  if (chinese.supported || chinese.reason !== "gregorian")
    throw new Error(
      "stand-ins: Chinese is no longer quietly Gregorian; the slide's line is stale",
    );
  const { first, last } = japanese;
  const years = `${first.sample.slice(0, 4)}–${last.sample.slice(0, 4)}`;
  return {
    id: "internationalized-date",
    name: "@internationalized/date",
    kind: "Its own classes, shaped like Temporal's.",
    lines: [
      [
        { text: "Persian: " },
        { text: plural(persian.differ, "year"), wrong: true },
        { text: " start a day late." },
      ],
      [
        { text: "Japanese: " },
        { text: `${years} in ${sentence(era(read.gives))}`, wrong: true },
        { text: `, where the standard says ${era(read.expected)}.` },
      ],
      [
        { text: "Chinese: " },
        { text: "quietly Gregorian", wrong: true },
        { text: "." },
      ],
    ],
  };
}

const NUMBER_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

/** The closing line: true only while all three get every zone experiment right. */
function closing(columns: readonly StandIn[]): string {
  const totals = libraryTotals();
  for (const { id } of columns) {
    const wrong = totals.find((t) => t.id === id)?.wrong;
    if (wrong !== 0)
      throw new Error(
        `stand-ins: ${id} is wrong ${wrong} time(s) in the zone probe; "pass" is stale`,
      );
  }
  const n = zoneProbe.experiments.length;
  const word = NUMBER_WORDS[n];
  if (!word) throw new Error(`stand-ins: no word for ${n} experiments`);
  const breaks = columns.filter(({ id }) =>
    Object.values(calendarCells(id)).some(
      (cell: CalendarCell) => !cell.supported || cell.differ > 0,
    ),
  );
  if (breaks.length === 0)
    throw new Error(
      "stand-ins: no stand-in breaks in experiment 5; the closing is stale",
    );
  const names =
    breaks.length === columns.length
      ? "all three"
      : breaks.map((c) => c.name).join(" and ");
  return `All three pass the ${word} zone experiments. Experiment ${n + 1} shows where ${names} break.`;
}

const columns = [internationalized(), fullcalendar(), jsTemporal()];

export const STAND_INS = { columns, closing: closing(columns) };
