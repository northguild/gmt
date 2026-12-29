/**
 * What Announced Month Start writes on screen: the two plates, the strip of days, the lane and the
 * page of each month, the sentence under them and the error lines of the two date fields, with the
 * markup the page is rendered as. `announced-month-start-mount.ts` places what it draws.
 *
 * Every date and count is the library's, read by `announced-month-start.ts`. A date the library
 * does not take is a correct answer in muted words; only text that is not a date is NO SIGNAL.
 */
import { CRESCENT_RANGE } from "~/data/calendar-ranges";
import {
  ANNOUNCED_PRESETS,
  openingNote,
} from "~/data/announced-month-start-presets";
import {
  CRESCENT_EXAMPLES,
  EXAMPLE_NOTE,
  monthLabel,
  PREDICTION_NOTE,
} from "~/data/crescent-examples";
import {
  hold,
  html,
  idScope,
  section,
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
import { criterionFields } from "~/widgets/families/crescent/criterion-fields";
import {
  MONTH_ROW_DAYS,
  monthRows,
  monthRowsKey,
  type MonthRow,
} from "~/widgets/families/calendrical/month-rows";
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
  criterionLost,
  monthName,
  MONTHS_DRAWN,
  type AnnouncedFacts,
  type FollowedMonth,
  type MonthSpan,
} from "./announced-month-start";
import {
  announcedPlates,
  announcedValue,
  LONGEST_WORDS,
  stripItems,
} from "./announced-month-start-plates";
import { DATE_SAMPLE, MAX_CALL_LINES, monthFields } from "./crescent-tool-view";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  readArgs,
  type AnnouncedMonthStartArgs,
} from "./announced-month-start-state";
import { DATE_ERRORS } from "./crescent-announced-start";
import { MONTH_CODES } from "./crescent-month-starts";
import { encodeWidgetPermalink } from "./widget-permalink";
import { refusedSentence, SIGNAL_WORD } from "./calendrical-text";

export const WIDGET_NAME = "announced-month-start";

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
        : facts.computed === null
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

/**
 * A month's table, with room for the longest words each row can hold, so a typed date or a year
 * moves nothing.
 */
function monthTable(
  facts: AnnouncedFacts | null,
  month: FollowedMonth | undefined,
): SafeHtml {
  const [computed, announced] = SEQUENCES;
  const caption =
    month === undefined
      ? "Month"
      : `${monthLabel(month.code)}, year ${month.year}`;
  const drawn = (
    ...cells: readonly { first: SafeHtml | string; days: SafeHtml | string }[]
  ) =>
    startTable({
      caption,
      rowsAre: "Sequence",
      rows: [computed, announced].map((sequence, i) => ({
        name: lettered(sequence),
        ...cells[i]!,
      })),
    });
  const live =
    month === undefined
      ? drawn({ first: "", days: "" }, { first: "", days: "" })
      : drawn(
          { first: month.computed.start, days: lengthCell(month.computed) },
          {
            first:
              month.announced?.start ??
              mutedCell(announcedValue(facts!) ?? SIGNAL_WORD),
            days: month.announced ? lengthCell(month.announced) : "",
          },
        );
  return hold(
    live,
    LONGEST_WORDS.map((words) => {
      const cells = { first: mutedCell(words), days: mutedCell(NOT_READ) };
      return drawn({ ...cells, first: DATE_SAMPLE }, cells);
    }),
  );
}

const monthBody = (
  facts: AnnouncedFacts | null,
  month: FollowedMonth | undefined,
): SafeHtml =>
  html`${monthTable(facts, month)}<p class="${styles.change}">${reservedText({
    text: month === undefined ? "" : changeText(month),
    state: "live",
    samples: CHANGE_SAMPLES,
    wrap: true,
  })}</p>`;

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
  if (facts.year === null) return refusedSentence("year");
  if (criterionLost(facts)) {
    return `${SIGNAL_WORD} on a value of the rule, so nothing is compared.`;
  }
  if (facts.computed === null) {
    return "The computed month has no date, so nothing is compared.";
  }
  if (facts.announced === null) {
    const { status } = facts.verdict;
    if (status === "blank") return `No announced date, ${ONLY_COMPUTED}`;
    return status === "not-a-date"
      ? `${SIGNAL_WORD} on the announced date, ${ONLY_COMPUTED}`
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
  return `Computed ${computed!.value ?? SIGNAL_WORD}, announced ${announced!.value ?? SIGNAL_WORD}.${reason} ${outcomeOf(facts)}`;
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
    html`<div class="${styles.controls}">${monthFields({
      id,
      cellClass: styles.wide!,
      preset: matchPreset(state),
      options: presetChoices(CUSTOM_PRESET_ID, ANNOUNCED_PRESETS),
      note: openingNote,
      year: state.year,
      month: state.month,
    })}<div>${dateField("announced", "Announced first day")}</div><div class="${styles.wide}">${switchField(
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
