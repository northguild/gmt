/**
 * What Ramadan Across Years writes on screen: the three plates, the lane and the page of each year,
 * the sentence about an ISO year with two first days, with the markup the page is rendered as.
 * `ramadan-across-years-mount.ts` places what it draws.
 *
 * Every date and count is the library's, read by `ramadan-across-years.ts`. A year the rule gives no
 * date is a correct answer in muted words; only a value the library does not take is NO SIGNAL.
 */
import {
  CRESCENT_EXAMPLES,
  CRESCENT_RANGE,
  EXAMPLE_NOTE,
  monthLabel,
  PREDICTION_NOTE,
} from "~/data/crescent-examples";
import { RAMADAN_PRESETS } from "~/data/ramadan-across-years-presets";
import {
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import {
  lanesPager,
  tickedAxis,
  type LanesPagerContent,
  type LaneSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import { criterionFields } from "~/widgets/families/crescent/criterion-fields";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  signalPlates,
  type SignalPlate,
} from "~/widgets/families/holiday/signal-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import styles from "~/widgets/tools/ramadan-across-years.module.css";
import { YEAR_COUNT, type Bar } from "./iso-window-fit";
import {
  MAX_CALL_LINES,
  MONTH,
  NEXT_MONTH,
  type RamadanFacts,
  type RamadanYear,
} from "./ramadan-across-years";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  readArgs,
  type RamadanAcrossYearsArgs,
} from "./ramadan-across-years-state";
import { DATE_SAMPLE, NO_DATE, YEAR_BOUNDS } from "./crescent-tool-view";
import { plural } from "./plural";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "ramadan-across-years";

/** The first of the years read, so the last of them is still one of the calendar's. */
export const FIRST_YEAR_BOUNDS = {
  min: YEAR_BOUNDS.min,
  max: YEAR_BOUNDS.max - (YEAR_COUNT - 1),
};

/** The name of the pager of years. */
export const PAGER_LABEL = "The year shown";

/** What a year the rule gives no date reads: a correct answer, not NO SIGNAL. */
const AFTER_LAST = `after ${CRESCENT_RANGE.lastYear}`;
const DATE_SAMPLES = [DATE_SAMPLE, NO_DATE, AFTER_LAST];

const rowOf = (index: number): string => `y${index}`;

/** The year a lane's row stands for. */
export const yearOfRow = (row: string, firstYear: number): number =>
  firstYear + Number(row.slice(1));

/** Whether the typed year is one of those read. */
export const holdsYear = (year: string, facts: RamadanFacts): boolean =>
  facts.years.some((y) => String(y.year) === year);

/** The row of the open page's year; the first where the years read do not hold it. */
export const openRow = (year: string, facts: RamadanFacts): string =>
  rowOf(holdsYear(year, facts) ? Number(year) - facts.firstYear! : 0);

const range = (values: readonly number[]): [number, number] => [
  Math.min(...values),
  Math.max(...values),
];

// ---------------------------------------------------------------------------
// Plates over the eight years
// ---------------------------------------------------------------------------

/** "29 in 4 years, 30 in 4": the lengths that occur. */
function lengthsText(years: readonly RamadanYear[]): string {
  const counts = new Map<number, number>();
  for (const { days } of years) {
    if (days !== null) counts.set(days, (counts.get(days) ?? 0) + 1);
  }
  return [...counts]
    .sort(([a], [b]) => a - b)
    .map(([days, n], i) =>
      i === 0 ? `${days} in ${plural(n, "year")}` : `${days} in ${n}`,
    )
    .join(", ");
}

/** "10 to 12 days earlier". */
function movesText(years: readonly RamadanYear[]): string {
  const moves = years.flatMap((y) =>
    y.daysEarlier === null ? [] : [y.daysEarlier],
  );
  if (moves.length === 0) return "";
  const [low, high] = range(moves);
  return low === high
    ? `${plural(low, "day")} earlier`
    : `${low} to ${high} days earlier`;
}

/** Whether the library read nothing for these years, which is NO SIGNAL. The first is never past. */
const lost = (facts: RamadanFacts): boolean =>
  facts.firstYear === null || facts.years[0]!.status === "refused";

/** The three plates; blank before the library has read. */
export function ramadanPlates(facts: RamadanFacts | null): SignalPlate[] {
  const value = (text: string): string | null =>
    facts === null ? "" : lost(facts) ? null : text || NO_DATE;
  const years = facts?.years ?? [];
  const next = facts?.next ?? null;
  return [
    {
      caption: "Next first day",
      value: value(next?.first ?? ""),
      line: next === null ? "" : `year ${next.year}`,
      lineSamples: [`year ${CRESCENT_RANGE.lastYear}`],
      series: 1,
      samples: DATE_SAMPLES,
    },
    {
      caption: "Days in the month",
      value: value(lengthsText(years)),
      line: "",
      series: 3,
      samples: ["29 in 4 years, 30 in 4", NO_DATE],
    },
    {
      caption: "Moves each year",
      value: value(movesText(years)),
      line: "",
      series: 2,
      samples: ["10 to 12 days earlier", NO_DATE],
    },
  ];
}

// ---------------------------------------------------------------------------
// Lanes and pages
// ---------------------------------------------------------------------------

/** What a year with no first day reads. */
const unreadText = (year: RamadanYear): string | null =>
  year.status === "refused"
    ? null
    : year.status === "past"
      ? AFTER_LAST
      : NO_DATE;

function laneOf(
  i: number,
  year: RamadanYear | undefined,
  bar: Bar | null,
): LaneSpec {
  const spec = {
    row: rowOf(i),
    label: year === undefined ? "Year" : String(year.year),
    under: true,
  };
  if (year === undefined) return { ...spec, marks: [], values: [] };
  if (bar === null || year.days === null) {
    return {
      ...spec,
      marks: [
        {
          label:
            year.first === ""
              ? (unreadText(year) ?? "NO SIGNAL")
              : `from ${year.first}, no first day of ${NEXT_MONTH}`,
          at: 0,
          span: 1,
          series: 1,
          empty: true,
        },
      ],
      values: [],
    };
  }
  /* The date is written inwards from the nearer end of its bar, so it stays in the lane. */
  const early = bar.at + bar.span / 2 < 0.5;
  return {
    ...spec,
    marks: [
      {
        label: `${year.first} to ${year.last}, ${plural(year.days, "day")}`,
        at: bar.at,
        span: bar.span,
        series: 1,
      },
    ],
    values: [
      {
        text: year.first,
        at: early ? bar.at : bar.at + bar.span,
        ...(early ? { from: true as const } : { to: true as const }),
        under: true,
        keep: true,
      },
    ],
  };
}

/** The plates of one year's page and the line saying how far it moved. */
function yearBody(year: RamadanYear | undefined): SafeHtml {
  const value = (text: string): string | null =>
    year === undefined ? "" : text || unreadText(year);
  const date = (caption: string, iso: string): SignalPlate => ({
    caption,
    value: value(iso),
    line: "",
    series: 1,
    samples: DATE_SAMPLES,
  });
  const days = year?.days ?? null;
  const moved = year?.daysEarlier ?? null;
  return html`${signalPlates([
    date("First day", year?.first ?? ""),
    date("Last day", year?.last ?? ""),
  ])}${signalPlates([
    {
      caption: "Days",
      value: value(days === null ? "" : String(days)),
      line: "",
      series: 3,
      samples: ["30", NO_DATE, AFTER_LAST],
    },
    date(`First day of ${monthLabel(NEXT_MONTH)}`, year?.nextMonth ?? ""),
  ])}<p class="${styles.moved}">${reservedText({
    text:
      moved === null
        ? ""
        : `${plural(moved, "day")} earlier than the year before`,
    state: "live",
    samples: ["12 days earlier than the year before"],
    wrap: true,
  })}</p>`;
}

/** The eight lanes and pages, for `facts` or for none before the library has read. */
export function ramadanLanes(facts: RamadanFacts | null): LanesPagerContent {
  const lanes: LaneSpec[] = [];
  const pages: LanesPagerContent["pages"][number][] = [];
  for (let i = 0; i < YEAR_COUNT; i += 1) {
    const year = facts?.years[i];
    const lane = laneOf(i, year, facts?.bars[i] ?? null);
    lanes.push(lane);
    pages.push({ row: lane.row, label: lane.label, body: yearBody(year) });
  }
  return { axis: tickedAxis(facts?.ticks ?? []), lanes, pages };
}

const ramadanKey = (): SafeHtml =>
  chartKey([
    {
      series: 1,
      words: `${monthLabel(MONTH)}, from its first day to the first day of ${monthLabel(NEXT_MONTH)}`,
    },
    { series: 1, pattern: "dotted", words: "No date" },
  ]);

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

const ONE_EACH = "Each of these years has one first day in its own ISO year.";
const twiceText = (isoYear: string, first: string, second: string): string =>
  `In ${isoYear} the month begins twice: ${first} and ${second}.`;

/** The sentence about ISO years; blank unless it can be said of all eight. */
function twiceSentence(facts: RamadanFacts | null): string {
  if (facts === null || lost(facts)) return "";
  if (facts.twice !== null) {
    const { isoYear, first, second } = facts.twice;
    return twiceText(isoYear, first, second);
  }
  return facts.years.every((y) => y.first !== "") ? ONE_EACH : "";
}

export const twiceNote = (facts: RamadanFacts | null): SafeHtml =>
  reservedText({
    text: twiceSentence(facts),
    state: "live",
    samples: [ONE_EACH, twiceText("2030", DATE_SAMPLE, DATE_SAMPLE)],
    wrap: true,
  });

/** The sentence a screen reader hears for the eight years and the open one. */
export function sentenceOf(facts: RamadanFacts, open: string): string {
  if (lost(facts)) {
    return facts.firstYear === null
      ? "NO SIGNAL, the library read no such years."
      : "NO SIGNAL on a value of the rule, so no year is read.";
  }
  const [next, days, moves] = ramadanPlates(facts);
  const i = Number(openRow(open, facts).slice(1));
  const year = facts.years[i]!;
  const shown =
    year.first === ""
      ? `Year ${year.year} has no date.`
      : `Year ${year.year}: ${year.first} to ${year.last || NO_DATE}.`;
  return `Next first day ${next!.value}. Days in the month ${days!.value}. Moves ${moves!.value}. ${twiceSentence(facts)} ${shown}`;
}

// ---------------------------------------------------------------------------
// The template
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library.
 */
export function renderRamadanAcrossYearsTemplate(
  idPrefix: string,
  args: RamadanAcrossYearsArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. Which years, by which rule", level: 3 },
    html`<div class="${styles.controls}">${calendarYearCells({
      id,
      cellClass: styles.wide!,
      preset: matchPreset(state),
      options: presetChoices(CUSTOM_PRESET_ID, RAMADAN_PRESETS),
      year: state.firstYear ?? "",
      label: "First year (AH)",
      bounds: FIRST_YEAR_BOUNDS,
    })}<div class="${styles.wide}" id="${id("criterion")}">${criterionFields({
      id,
      legend: "The rule that computes",
      examples: CRESCENT_EXAMPLES,
      state: state.criterion,
    })}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Eight first days", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(ramadanPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${ramadanKey()}<div class="${styles.slot}" id="${id("lanes-slot")}">${lanesPager(
        { id: id("lanes"), label: PAGER_LABEL, ...ramadanLanes(null) },
      )}</div><p class="${styles.twice}" id="${id("twice")}">${twiceNote(null)}</p>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Ramadan Across Years", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({
      id,
      slotClass: styles.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the year shown",
      notes: [EXAMPLE_NOTE, PREDICTION_NOTE],
      links: [
        {
          text: "Compare the sources of one year in Crescent Month Starts",
          href: encodeWidgetPermalink("crescent-month-starts", {}),
        },
        {
          text: "See what an announced date moves in Announced Month Start",
          href: encodeWidgetPermalink("announced-month-start", {}),
        },
        {
          text: "See how the values change a date in Crescent Threshold Map",
          href: encodeWidgetPermalink("crescent-threshold-map", {}),
        },
      ],
    })}`,
  );
}
