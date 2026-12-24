/**
 * What Announced Month Start writes on screen: the two plates, the strip of days, the lane and the
 * page of each month, the sentence under them and the error lines of the two date fields, with the
 * markup the page is rendered as. `announced-month-start-mount.ts` places what it draws.
 *
 * Every date and count is the library's, read by `announced-month-start.ts`. A date the library
 * does not take is a correct answer in muted words; only text that is not a date is NO SIGNAL.
 */
import { ANNOUNCED_PRESETS } from "~/data/announced-month-start-presets";
import {
  CRESCENT_EXAMPLES,
  CRESCENT_RANGE,
  EXAMPLE_NOTE,
  monthLabel,
  PREDICTION_NOTE,
} from "~/data/crescent-examples";
import {
  field,
  html,
  idScope,
  section,
  select,
  switchField,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { checkedField } from "~/widgets/families/calendrical/checked-field";
import {
  lanesPager,
  type LanesPagerContent,
} from "~/widgets/families/calendrical/lanes-pager";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import { criterionFields } from "~/widgets/families/crescent/criterion-fields";
import {
  MONTH_ROW_DAYS,
  monthRows,
  monthRowsKey,
  type MonthRow,
} from "~/widgets/families/crescent/month-rows";
import {
  lettered,
  mutedCell,
  startTable,
} from "~/widgets/families/crescent/start-table";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { chips } from "~/widgets/primitives/chips/chips";
import styles from "~/widgets/tools/announced-month-start.module.css";
import {
  monthName,
  MONTHS_DRAWN,
  type AnnouncedFacts,
  type FollowedMonth,
  type MonthSpan,
} from "./announced-month-start";
import {
  announcedPlates,
  announcedValue,
  DATE_ERRORS,
  stripItems,
} from "./announced-month-start-plates";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  readArgs,
  type AnnouncedMonthStartArgs,
} from "./announced-month-start-state";
import { MONTH_CODES } from "./crescent-month-starts";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "announced-month-start";

export const YEAR_BOUNDS = {
  min: CRESCENT_RANGE.firstYear,
  max: CRESCENT_RANGE.lastYear,
};

/** The most lines the calls and their probes print. */
export const MAX_CALL_LINES = 19;

const NOT_READ = "not read";

/** The name of the pager of months. */
export const PAGER_LABEL = "The month shown";

const SEQUENCES = [
  { letter: "C", label: "computed" },
  { letter: "A", label: "announced" },
] as const;

// ---------------------------------------------------------------------------
// Lanes, pages and the sentence
// ---------------------------------------------------------------------------

/**
 * What row `i` and its page's tab are called. A year that is read runs out of months only at the
 * calendar's last one; the rows past it keep the names that follow, so the tabs keep their room.
 */
function rowName(i: number, facts: AnnouncedFacts | null): string {
  const month = facts?.months[i];
  if (month !== undefined) return monthName(month, facts!.year);
  const last = facts?.months.at(-1);
  if (last === undefined) return "Month";
  const n = MONTH_CODES.indexOf(last.code) + i - (facts!.months.length - 1);
  return monthName(
    {
      code: MONTH_CODES[n % MONTH_CODES.length]!,
      year: last.year + Math.floor(n / MONTH_CODES.length),
    },
    facts!.year,
  );
}

function monthRow(
  i: number,
  facts: AnnouncedFacts | null,
  month: FollowedMonth | undefined,
): MonthRow {
  const row = `m${i}`;
  if (month === undefined) {
    const note =
      facts === null
        ? "reading"
        : facts.year === null
          ? NOT_READ
          : `after ${CRESCENT_RANGE.lastYear}`;
    return { row, label: rowName(i, facts), starts: [], note };
  }
  return {
    row,
    label: rowName(i, facts),
    starts: month.starts,
    ...(month.announced === null ? { note: "computed only" } : {}),
  };
}

const lengthCell = ({ days }: MonthSpan): SafeHtml | string =>
  days === null ? mutedCell(NOT_READ) : String(days);

const CHANGE_SAMPLES = ["starts 9 days earlier; has 29 days instead of 30"];

const changeText = (month: FollowedMonth): string => {
  if (month.announced === null) return "";
  return month.changes.length === 0 ? "no change" : month.changes.join("; ");
};

function monthBody(
  facts: AnnouncedFacts | null,
  month: FollowedMonth | undefined,
): SafeHtml {
  const [computed, announced] = SEQUENCES;
  return html`${startTable({
    caption:
      month === undefined
        ? "Month"
        : `${monthLabel(month.code)}, year ${month.year}`,
    rowsAre: "Sequence",
    rows: [
      {
        name: lettered(computed),
        first: month?.computed.start ?? "",
        days: month === undefined ? "" : lengthCell(month.computed),
      },
      {
        name: lettered(announced),
        first:
          month === undefined
            ? ""
            : (month.announced?.start ??
              mutedCell(announcedValue(facts!) ?? "NO SIGNAL")),
        days: month?.announced ? lengthCell(month.announced) : "",
      },
    ],
  })}<p class="${styles.change}">${reservedText({
    text: month === undefined ? "" : changeText(month),
    state: "live",
    samples: CHANGE_SAMPLES,
    wrap: true,
  })}</p>`;
}

/** The six lanes and pages, for `facts` or for none before the library has read. */
export function announcedLanes(
  facts: AnnouncedFacts | null,
): LanesPagerContent {
  const months = Array.from(
    { length: MONTHS_DRAWN },
    (_, i) => facts?.months[i],
  );
  const { axis, lanes } = monthRows({
    days: MONTH_ROW_DAYS,
    rows: months.map((month, i) => monthRow(i, facts, month)),
  });
  return {
    axis,
    lanes,
    pages: months.map((month, i) => ({
      row: `m${i}`,
      label: rowName(i, facts),
      body: monthBody(facts, month),
    })),
  };
}

/** The page that opens: the chosen month's. */
export const chosenRow = (facts: AnnouncedFacts): string =>
  `m${Math.max(
    0,
    facts.months.findIndex(
      (m) => m.code === facts.month && m.year === facts.year,
    ),
  )}`;

const ONLY_COMPUTED = "so only the computed months are drawn.";

/** The one sentence under the chart: from which month the two agree again. */
export function outcomeOf(facts: AnnouncedFacts): string {
  if (facts.year === null) return "NO SIGNAL, the library reads no such year.";
  if (facts.computed === null) {
    return "The computed month has no date, so nothing is compared.";
  }
  if (facts.announced === null) {
    const { status } = facts.verdict;
    if (status === "blank") return `No announced date, ${ONLY_COMPUTED}`;
    return status === "not-a-date"
      ? `NO SIGNAL on the announced date, ${ONLY_COMPUTED}`
      : `The announced date is not accepted, ${ONLY_COMPUTED}`;
  }
  if (facts.months.every((m) => m.changes.length === 0)) {
    return "Nothing moves: both sequences agree.";
  }
  if (facts.agreesFrom === null) {
    return "The two sequences do not agree again in the months read.";
  }
  const after =
    facts.movesAfter > 0
      ? ` More months past the ones drawn differ: ${facts.movesAfter}.`
      : "";
  return `From ${monthName(facts.agreesFrom, facts.year)} on, both sequences agree again.${after}`;
}

export const outcomeText = (facts: AnnouncedFacts | null): SafeHtml =>
  reservedText({
    text: facts === null ? "" : outcomeOf(facts),
    state: "live",
    samples: [`The announced date is not accepted, ${ONLY_COMPUTED}`],
    wrap: true,
  });

/** The sentence a screen reader hears. */
export function sentenceOf(facts: AnnouncedFacts): string {
  const [computed, announced] = announcedPlates(facts);
  const reason =
    facts.verdict.status === "refused" ? ` ${facts.verdict.reason}` : "";
  return `Computed ${computed!.value ?? "NO SIGNAL"}, announced ${announced!.value ?? "NO SIGNAL"}.${reason} ${outcomeOf(facts)}`;
}

// ---------------------------------------------------------------------------
// The template
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library.
 */
export function renderAnnouncedMonthStartTemplate(
  idPrefix: string,
  args: AnnouncedMonthStartArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const dateField = (name: "announced" | "before", label: string): SafeHtml =>
    checkedField({
      id: id(name),
      label,
      value: state[name] ?? "",
      errors: DATE_ERRORS,
      name,
    });

  const inputs = section(
    { id: id("input"), heading: "1. What was announced", level: 3 },
    html`<div class="${styles.controls}">${calendarYearCells({
      id,
      cellClass: styles.wide!,
      preset: matchPreset(state),
      options: presetChoices(CUSTOM_PRESET_ID, ANNOUNCED_PRESETS),
      year: state.year,
      label: "Year (AH)",
      bounds: YEAR_BOUNDS,
    })}<div>${field({
      id: id("month"),
      label: "Month",
      control: (ids) =>
        select({
          id: ids.id,
          options: MONTH_CODES.map((code) => ({
            value: code,
            label: monthLabel(code),
          })),
          value: state.month,
        }),
    })}</div><div>${dateField("announced", "Announced first day")}</div><div class="${styles.wide}">${switchField(
      {
        id: id("before-on"),
        label: "The month before was announced too",
        checked: state.before !== null,
      },
    )}</div><div class="${styles.wide}" id="${id("before-field")}"${state.before === null ? html` hidden` : ""}>${dateField(
      "before",
      "Announced first day of the month before",
    )}</div><div class="${styles.wide}" id="${id("criterion")}">${criterionFields(
      {
        id,
        legend: "The rule that computes",
        examples: CRESCENT_EXAMPLES,
        state: state.criterion,
      },
    )}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. What moves", level: 3 },
    holidayFrame(
      html`<div class="${styles.strip}" id="${id("strip")}">${chips({
        legend: "Days round the computed start",
        kind: "radio",
        name: id("day"),
        items: stripItems([]),
      })}</div>${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(announcedPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${monthRowsKey(SEQUENCES)}<div class="${styles.slot}" id="${id("lanes-slot")}">${lanesPager(
        {
          id: id("lanes"),
          label: PAGER_LABEL,
          ...announcedLanes(null),
        },
      )}</div><p class="${styles.outcome}" id="${id("outcome")}">${outcomeText(null)}</p>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Announced Month Start", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({
      id,
      slotClass: styles.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the dates",
      notes: [EXAMPLE_NOTE, PREDICTION_NOTE],
      links: [
        {
          text: "Compare the computed months in Crescent Month Starts",
          href: encodeWidgetPermalink("crescent-month-starts", {}),
        },
        {
          text: "Follow M09 over eight years in Ramadan Across Years",
          href: encodeWidgetPermalink("ramadan-across-years", {}),
        },
        {
          text: "See how the values change a date in Crescent Threshold Map",
          href: encodeWidgetPermalink("crescent-threshold-map", {}),
        },
      ],
    })}`,
  );
}
