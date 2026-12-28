/**
 * The Days Before New Year's markup: the year, the plates, the lanes with their pages and the
 * calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `days-before-new-year-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  CUSTOM_PRESET_ID,
  DAYS_PRESETS,
} from "~/data/days-before-new-year-presets";
import {
  chartKey,
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import { isoPlates } from "~/widgets/families/zoroastrian/variant-plates";
import styles from "~/widgets/tools/days-before-new-year.module.css";
import {
  matchPreset,
  readArgs,
  YEAR_BOUNDS,
  type DaysArgs,
} from "./days-before-new-year";
import { KEY_ITEMS, lanesContent } from "./days-before-new-year-lanes";
import { platesOf, projectionSlot } from "./days-before-new-year-view";
import { yearNumber } from "./year-input";

export const WIDGET_NAME = "days-before-new-year";
/** The lines the calls frame holds: for each calendar, three reads and two calls at each end. */
export const CALL_LINES = 21;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, DAYS_PRESETS);

/** The second section's heading; the year is left out where the text is no whole number. */
export function yearHeading(year: string): string {
  return Number.isInteger(yearNumber(year))
    ? `2. How the year ends in ${yearNumber(year)}`
    : "2. How the year ends";
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, lanes, tables and
 * calls are drawn with no result, without the library; `mount` draws every result.
 */
export function renderDaysBeforeNewYearTemplate(
  idPrefix: string,
  args: DaysArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. The year", level: 3 },
    html`<div class="${dayControls.controls}">${presetCell({
      id,
      cellClass: dayControls.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${yearControl({
      id,
      label: "ISO year",
      sliderLabel: "ISO year slider",
      year: state.year,
      bounds: YEAR_BOUNDS,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: yearHeading(state.year), level: 3 },
    html`${holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${isoPlates.frame(platesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div class="${styles.note}" id="${id("projection")}">${projectionSlot("")}</div>`,
      { gate: "frame" },
    )}<div id="${id("chart")}">${lanesPager({
      id: id("lanes"),
      label: "Calendar",
      ...lanesContent(null),
    })}</div>${chartKey(KEY_ITEMS)}`,
  );

  const calls = toolFooter({
    id,
    slotClass: dayControls.slot,
    maxCallLines: CALL_LINES,
    callsLabel: "The calls behind the new year and the Gatha days",
    callsHeading: "3. The calls",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "The Days Before New Year", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}
