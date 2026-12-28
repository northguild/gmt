/**
 * One Festival, Three Dates' markup: the controls, the plates, the chart with its table and the
 * calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `one-festival-three-dates-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  CALENDAR_NAMES,
  FESTIVALS,
  MONTH_CHOICES,
} from "~/data/zoroastrian-calendar";
import {
  CUSTOM_PRESET_ID,
  FESTIVAL_PRESETS,
} from "~/data/one-festival-three-dates-presets";
import {
  field,
  html,
  idScope,
  section,
  select,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { pager } from "~/widgets/builders/pager";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { calendarDateFields } from "~/widgets/families/calendrical/calendar-date-fields";
import { dateLines } from "~/widgets/families/calendrical/date-lines";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import { isoPlates } from "~/widgets/families/zoroastrian/variant-plates";
import styles from "~/widgets/tools/one-festival-three-dates.module.css";
import {
  CHART_YEARS,
  matchPreset,
  OTHER_DAY,
  readArgs,
  type FestivalArgs,
} from "./one-festival-three-dates";
import { chartView } from "./one-festival-three-dates-chart";
import {
  captionOf,
  platesOf,
  projectionSlot,
  tableOf,
} from "./one-festival-three-dates-view";
import { yearNumber } from "./year-input";
import { VARIANTS } from "./zoroastrian-reader";

export const WIDGET_NAME = "one-festival-three-dates";
export const YEAR_BOUNDS = { min: CHART_YEARS.from, max: CHART_YEARS.to };
/** The lines the calls frame holds: three reads, six builds, the weekdays and the days between. */
export const CALL_LINES = 13;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, FESTIVAL_PRESETS);
const FESTIVAL_OPTIONS = [
  ...FESTIVALS.map(({ id: value, name: label }) => ({ value, label })),
  { value: OTHER_DAY, label: "Another day" },
];

/** The second section's heading; the year is left out where the text is no whole number. */
export function datesHeading(year: string): string {
  return Number.isInteger(yearNumber(year))
    ? `2. Three dates in ${yearNumber(year)}`
    : "2. Three dates";
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, chart, table and
 * calls are drawn with no result, without the library; `mount` draws every result.
 */
export function renderOneFestivalThreeDatesTemplate(
  idPrefix: string,
  args: FestivalArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A day and a year", level: 3 },
    html`<div class="${dayControls.controls}">${presetCell({
      id,
      cellClass: dayControls.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}<div class="${dayControls.wide}">${field({
      id: id("festival"),
      label: "Festival",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: state.festival,
          options: FESTIVAL_OPTIONS,
        }),
    })}</div>${calendarDateFields({
      id,
      year: yearControl({
        id,
        label: "ISO year",
        sliderLabel: "ISO year slider",
        year: state.year,
        bounds: YEAR_BOUNDS,
      }),
      months: MONTH_CHOICES,
      monthCode: state.monthCode,
      day: state.day,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: datesHeading(state.year), level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${isoPlates.frame(platesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div class="${styles.note}" id="${id("projection")}">${projectionSlot("")}</div>`,
      { gate: "frame" },
    ),
  );

  const chartId = id("chart");
  const chart = section(
    { id: id("lines"), heading: "3. From 1800 to 2200", level: 3 },
    html`<div class="${styles.note}" id="${id("caption")}">${captionOf(null)}</div
    ><div id="${chartId}">${dateLines(chartView(null, null, "", null))}</div
    >${pager(
      "Calendar",
      VARIANTS.map((variant) => ({
        label: CALENDAR_NAMES[variant],
        row: variant,
        body: html`<div data-table="${variant}">${tableOf(variant, null, [])}</div>`,
      })),
      { drives: chartId, named: true },
    )}`,
  );

  const calls = toolFooter({
    id,
    slotClass: dayControls.slot,
    maxCallLines: CALL_LINES,
    callsLabel: "Every call behind the plates",
    callsHeading: "4. The calls",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    {
      name: WIDGET_NAME,
      label: "One Festival, Three Dates",
      scope: idPrefix,
    },
    html`${inputs}${reading}${chart}${calls}`,
  );
}
