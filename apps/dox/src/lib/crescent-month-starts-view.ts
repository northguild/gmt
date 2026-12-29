/**
 * What Crescent Month Starts writes on screen: the three plates, the lane of each month, the page
 * of each month, the key, the calls and the sentence a screen reader hears, with the markup the
 * page is rendered as. `crescent-month-starts-mount.ts` places what it draws.
 *
 * Every date and count is the library's, read by `crescent-month-starts.ts`. Text the library
 * refused is NO SIGNAL; a month with no date is a correct answer in muted words, never amber.
 */
import { CRESCENT_RANGE, UMALQURA_LAST_YEAR } from "~/data/calendar-ranges";
import {
  CRESCENT_EXAMPLES,
  EXAMPLE_NOTE,
  monthLabel,
  PREDICTION_NOTE,
} from "~/data/crescent-examples";
import {
  STARTS_PRESETS,
  openingNote,
} from "~/data/crescent-month-starts-presets";
import {
  hold,
  html,
  idScope,
  section,
  switchField,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import {
  lanesPager,
  type LanesPagerContent,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { criterionFields } from "~/widgets/families/crescent/criterion-fields";
import {
  MONTH_ROW_DAYS,
  monthRow,
  monthRows,
  monthRowsKey,
} from "~/widgets/families/calendrical/month-rows";
import {
  lettered,
  mutedCell,
  signalCell,
  startTable,
} from "~/widgets/families/crescent/start-table";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { compareSection } from "~/widgets/families/calendrical/year-cells";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { chips } from "~/widgets/primitives/chips/chips";
import styles from "~/widgets/tools/crescent-month-starts.module.css";
import {
  MONTH_CODES,
  OWN_SOURCE_ID,
  SOURCES,
  sourceLabel,
  sourcesOf,
  type SourceStart,
  type StartsFacts,
} from "./crescent-month-starts";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  readArgs,
  type CrescentMonthStartsArgs,
  type StartsState,
} from "./crescent-month-starts-state";
import { startPlates } from "./crescent-month-starts-plates";
import { MAX_CALL_LINES, YEAR_BOUNDS } from "./crescent-tool-view";
import { encodeWidgetPermalink } from "./widget-permalink";
import { SIGNAL_TEXT, NO_DATE } from "./calendrical-text";

export const WIDGET_NAME = "crescent-month-starts";

const NO_TABLE = `no table after ${UMALQURA_LAST_YEAR}`;

// ---------------------------------------------------------------------------
// Lanes and pages
// ---------------------------------------------------------------------------

const firstDay = (s: SourceStart): SafeHtml | string => {
  if (s.status === "date") return s.start;
  if (s.status === "refused") return signalCell(SIGNAL_TEXT);
  return mutedCell(s.status === "no-table" ? NO_TABLE : NO_DATE);
};

const dayCount = (s: SourceStart): SafeHtml | string => {
  if (s.status !== "date") return "";
  if (s.daysInMonth !== null) return String(s.daysInMonth);
  return mutedCell("not read");
};

type SourceName = Pick<SourceStart, "letter" | "label">;

const monthTable = (
  caption: string,
  rows: Parameters<typeof startTable>[0]["rows"],
): SafeHtml => startTable({ caption, rowsAre: "Source", rows });

/**
 * A month's table, with room for the longest words each of its sources can come to, so a year or a
 * typed value moves nothing. Switching a source changes the table's height.
 */
function monthPage(
  code: string,
  facts: StartsFacts | null,
  sources: readonly SourceName[],
): PageSpec {
  const month = facts?.months.find((m) => m.code === code);
  const year = facts?.year ?? null;
  const caption =
    year === null ? monthLabel(code) : `${monthLabel(code)}, year ${year}`;
  const rows = sources.map((source, i) => {
    const start = month?.starts[i];
    return {
      name: lettered(source),
      first: start === undefined ? "" : firstDay(start),
      days: start === undefined ? "" : dayCount(start),
    };
  });
  const tallest = sources.map((source) => ({
    name: lettered(source),
    first: mutedCell(NO_TABLE),
    days: mutedCell("not read"),
  }));
  return {
    row: code,
    label: monthLabel(code),
    body: hold(monthTable(caption, rows), [monthTable(caption, tallest)]),
  };
}

/** The sources a state names, before any reading. */
const namedSources = (state: StartsState) =>
  sourcesOf(state.shown).map((source) => ({
    letter: source.letter,
    label: sourceLabel(source, state.own),
  }));

/** The twelve lanes and pages, for `facts` or for none before the library has read. */
export function startLanes(
  state: StartsState,
  facts: StartsFacts | null,
): LanesPagerContent {
  const { axis, lanes } = monthRows({
    days: MONTH_ROW_DAYS,
    rows: MONTH_CODES.map((code) => {
      const month = facts?.months.find((m) => m.code === code);
      return monthRow(
        code,
        monthLabel(code),
        month && { sources: month.starts, groups: month.groups },
      );
    }),
  });
  const sources = facts?.sources ?? namedSources(state);
  return {
    axis,
    lanes,
    pages: MONTH_CODES.map((code) => monthPage(code, facts, sources)),
  };
}

// ---------------------------------------------------------------------------
// Key, calls and words
// ---------------------------------------------------------------------------

const UMALQURA = SOURCES.find((s) => s.id === "islamic-umalqura")!;

/** The line for a year past the Umm al-Qura table, named by that calendar's letter. */
const TABLE_ENDS = `${UMALQURA.letter}: ${NO_TABLE}.`;

/** The line's room, held while the calendar is on, so dragging past its table moves nothing. */
function tableNote(state: StartsState): SafeHtml | "" {
  if (!state.shown.includes(UMALQURA.letter)) return "";
  /* A year past the range is refused as a whole, so the table's end is not what to say. */
  const year = Number(state.year);
  const past = year > UMALQURA_LAST_YEAR && year <= CRESCENT_RANGE.lastYear;
  return html`<p class="${styles.note}">${reservedText({
    text: past ? TABLE_ENDS : "",
    state: past ? "live" : "off",
    samples: [TABLE_ENDS],
  })}</p>`;
}

/** The letter of each source on and the two marks of a lane, with the line for a missing table. */
export const startKey = (state: StartsState): SafeHtml =>
  html`${monthRowsKey(namedSources(state))}${tableNote(state)}`;

export const monthCalls = (facts: StartsFacts | null, code: string) =>
  facts === null
    ? []
    : [
        ...(facts.months.find((m) => m.code === code)?.calls ?? []),
        ...facts.problemCalls,
      ];

// ---------------------------------------------------------------------------
// The template
// ---------------------------------------------------------------------------

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, STARTS_PRESETS);

/** The sources that have a switch of their own, under the chips of the examples. */
export const SWITCH_SOURCES = SOURCES.filter(
  (source) => !CRESCENT_EXAMPLES.some((e) => e.id === source.id),
);

const switchLabel = (id: string, letter: string, label: string): string =>
  id === OWN_SOURCE_ID ? "Add your own values" : `${letter}. ${label}`;

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is drawn here:
 * the mount reads every one from the library.
 */
export function renderCrescentMonthStartsTemplate(
  idPrefix: string,
  args: CrescentMonthStartsArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const own = state.shown.includes(
    SOURCES.find((s) => s.id === OWN_SOURCE_ID)!.letter,
  );

  const inputs = compareSection({
    id,
    cellClass: styles.wide!,
    preset: matchPreset(state),
    options: PRESET_OPTIONS,
    note: openingNote,
    year: state.year ?? "",
    label: "Year (AH)",
    bounds: YEAR_BOUNDS,
    gridClass: styles.controls!,
    rest: html`<div class="${styles.wide}">${chips({
      legend: "Example rules",
      kind: "checkbox",
      name: id("examples"),
      items: SOURCES.filter((s) =>
        CRESCENT_EXAMPLES.some((e) => e.id === s.id),
      ).map((source) => ({
        value: source.letter,
        label: `${source.letter}. ${source.label}`,
        checked: state.shown.includes(source.letter),
      })),
    })}</div><div class="${styles.switches}">${SWITCH_SOURCES.map((source) =>
      switchField({
        id: id(source.id),
        label: switchLabel(source.id, source.letter, source.label),
        value: source.letter,
        checked: state.shown.includes(source.letter),
      }),
    )}</div><div class="${styles.wide}" id="${id("own-values")}"${own ? "" : html` hidden`}>${criterionFields(
      {
        id,
        legend: "Your own values",
        examples: CRESCENT_EXAMPLES,
        state: state.own,
      },
    )}</div>`,
  });

  const reading = section(
    { id: id("reading"), heading: "2. When each month starts", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(startPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("key")}">${startKey(state)}</div><div class="${styles.slot}" id="${id("lanes-slot")}">${lanesPager(
        {
          id: id("lanes"),
          label: "The month shown",
          start: state.month,
          ...startLanes(state, null),
        },
      )}</div>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Crescent Month Starts", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({
      id,
      slotClass: styles.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the month shown",
      notes: [EXAMPLE_NOTE, PREDICTION_NOTE],
      links: [
        {
          text: "Write one date in other calendars in Calendar Converter",
          href: encodeWidgetPermalink("calendar-converter", {}),
        },
        {
          text: "Check an announced date in Announced Month Start",
          href: encodeWidgetPermalink("announced-month-start", {}),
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
