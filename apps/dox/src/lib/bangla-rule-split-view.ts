/**
 * What the Bangla Rule Split shows, from its facts: the three plates, the lanes of one ISO year,
 * each rule's page and the status sentence. Kit builders only; no library call of its own beyond
 * the month names on the scale.
 */
import { RULE_LABELS, RULE_YEARS } from "~/data/bangla-calendar";
import { html, toolLinks, type SafeHtml } from "~/widgets/builders";
import { ruleRow, RULES } from "~/lib/bangla-reader";
import styles from "~/widgets/tools/bangla-rule-split.module.css";
import { banglaPlates } from "~/widgets/families/bangla/rule-plates";
import { isoMonthAxis } from "~/widgets/families/calendrical/iso-month-axis";
import {
  stepsPage,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { monthLane } from "~/widgets/families/calendrical/month-lane";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import {
  blankRows,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import type { BanglaCalendarRule } from "@northguild/gmt";
import {
  aloneStretches,
  type SplitFacts,
  type YearStanding,
} from "./bangla-rule-split";
import type { KeyedRun } from "./sample-runs";
import { encodeWidgetPermalink } from "./widget-permalink";
import { WIDEST_DATE } from "./widest-date";

/** The most stretches one rule stands alone in one ISO year, so a page always has these rows. */
const STRETCH_ROWS = 3;

/** The plates for a reading; `null` before the library has read anything. */
export function platesOf(
  facts: SplitFacts | null,
): Parameters<typeof banglaPlates.frame>[0] {
  if (facts === null) return banglaPlates.uniform("–", "muted");
  if (facts.reading === null) {
    return banglaPlates.uniform(SIGNAL_TEXT, "signal");
  }
  return {
    plates: facts.plates.map((plate) => ({ ...plate, state: "live" as const })),
    // A rule can give another day of the same month, so the month line is marked only when it differs.
    ...(facts.reading.answers > 1
      ? {
          differs:
            new Set(facts.plates.map((plate) => plate.bottom)).size > 1
              ? ("both" as const)
              : ("top" as const),
        }
      : {}),
    line: facts.line,
  };
}

const RUN_MARKS = {
  agree: { series: 1, pattern: "outline" },
  alone: { series: 2, pattern: "hatch" },
  three: { series: 3, pattern: "solid" },
} as const;

export const KEY_ITEMS = [
  { ...RUN_MARKS.agree, words: "All three rules give one date" },
  { ...RUN_MARKS.alone, words: "This rule differs from the other two" },
  { ...RUN_MARKS.three, words: "The three rules give three dates" },
  { series: 1, ringed: true, words: "The day shown" },
] as const;

/** A run is named by how it stands and the days it covers. */
const markOf = (run: KeyedRun, _: number, name: string) => ({
  label: run.key === "agree" ? `all three agree, ${name}` : name,
  ...(RUN_MARKS[run.key as keyof typeof RUN_MARKS] ?? RUN_MARKS.agree),
});

function laneOf(
  rule: BanglaCalendarRule,
  standing: YearStanding | null,
  shown: string | null,
): LaneSpec {
  const dates = standing?.window.dates ?? [];
  const at = shown === null ? -1 : dates.indexOf(shown);
  return monthLane<KeyedRun>({
    row: ruleRow(rule),
    label: RULE_LABELS[rule],
    runs: standing?.runs[rule] ?? [],
    days: dates.length,
    at: at < 0 ? null : at,
    atLabel: `The day shown, ${shown}`,
    markOf,
    dayName: (offset) => dates[offset]!,
    under: true,
  });
}

/** The years a rule was in use: up to the day the next one came in, or since it did. */
function inUse(rule: BanglaCalendarRule): string {
  const { from, firstYear } = RULE_YEARS[rule];
  const next = RULES[RULES.indexOf(rule) + 1];
  const began = `In use from ${from}, when Bangla year ${firstYear} began`;
  return next === undefined
    ? `${began}, to now.`
    : `${began}, until ${RULE_YEARS[next].from}.`;
}

const DATE_SAMPLES = [WIDEST_DATE];
const DAY_SAMPLES = ["366"];
/** A row with no stretch: a row header may not be empty. */
const UNUSED = "–";

function pageOf(
  rule: BanglaCalendarRule,
  standing: YearStanding | null,
): PageSpec {
  const stretches = standing === null ? [] : aloneStretches(standing, rule);
  const rows = [
    ...stretches.map((s) => ({
      from: heldWord(s.from, DATE_SAMPLES),
      to: heldWord(s.to, DATE_SAMPLES),
      days: heldWord(String(s.days), DAY_SAMPLES),
    })),
    ...blankRows(Math.max(0, STRETCH_ROWS - stretches.length), {
      from: heldWord(UNUSED, DATE_SAMPLES),
      to: heldWord(UNUSED, DATE_SAMPLES),
      days: heldWord(UNUSED, DAY_SAMPLES),
    }),
  ];
  const year = standing === null ? "" : ` in ${standing.year}`;
  const body: SafeHtml = html`<div class="${styles.stretches}">${yearTable<
    "from" | "to" | "days"
  >({
    caption: `Stands alone${year}, ${RULE_LABELS[rule]}`,
    columns: [
      { key: "from", header: "From", align: "start", numeric: true },
      { key: "to", header: "To", align: "start", numeric: true },
      { key: "days", header: "Days", align: "end", numeric: true },
    ],
    rows,
    rowHeader: "from",
    widths: ["38%", "38%", null],
  })}</div><p class="${styles.use}">${inUse(rule)}</p>`;
  return {
    row: ruleRow(rule),
    label: RULE_LABELS[rule],
    body: stepsPage(body),
  };
}

/**
 * The lanes and pages of one ISO year, with the shown day marked. `labelOf` writes a month start
 * on the scale.
 */
export function lanesContent(
  standing: YearStanding | null,
  shown: string | null,
  labelOf: (iso: string) => string,
): LanesPagerContent {
  return {
    axis: isoMonthAxis(
      standing?.window ?? { dates: [], monthStarts: [] },
      labelOf,
    ),
    lanes: RULES.map((rule) => laneOf(rule, standing, shown)),
    pages: RULES.map((rule) => pageOf(rule, standing)),
  };
}

/**
 * The links on to the tools that start from a Bangla date. A link carries the date when the three
 * rules agree on it, and no state when they differ, since this day then has more than one.
 */
export function linksOf(facts: SplitFacts | null): SafeHtml {
  const reading = facts?.reading;
  const agreed = reading?.answers === 1 ? reading.rows[0]!.date : null;
  const day = agreed && {
    year: String(agreed.year),
    monthCode: agreed.monthCode,
    day: String(agreed.day),
  };
  return toolLinks({
    label: "Open the day shown in another tool",
    links: [
      {
        text: "Check a printed Bangla date",
        href: encodeWidgetPermalink(
          "printed-bangla-date-check",
          day === null ? {} : { ...day, date: facts!.date },
        ),
      },
      {
        text: "This day in eight years",
        href: encodeWidgetPermalink("bangla-anniversary-dates", day ?? {}),
      },
    ],
  });
}

/** The status sentence: the day, each rule's date and how they stand. */
export function summaryOf(facts: SplitFacts): string {
  if (facts.reading === null) {
    return facts.date === ""
      ? "No signal. There is no ISO date to read."
      : `No signal. The library gives no Bangla date for ${facts.date}.`;
  }
  const answers = RULES.map(
    (rule, i) =>
      `${RULE_LABELS[rule]}: ${facts.plates[i]!.top}, ${facts.plates[i]!.bottom}.`,
  );
  return `${facts.date}. ${answers.join(" ")} ${facts.line}`;
}
