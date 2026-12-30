/**
 * The Bikram Sambat Date Check's markup: the controls, the answer section and the calls, from kit
 * builders only, with ids from `idScope(idPrefix)`. `bikram-sambat-date-check-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  BIKRAM_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/bikram-sambat-date-check-presets";
import { BIKRAM_SAMBAT_MONTHS } from "~/data/nepal-calendars";
import {
  field,
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { dateInput } from "~/widgets/builders/date-input";
import { presetDateFields } from "~/widgets/families/calendrical/calendar-date-fields";
import { dayGrid } from "~/widgets/families/calendrical/day-grid";
import layout from "~/widgets/families/calendrical/day-controls.module.css";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import styles from "~/widgets/tools/bikram-sambat-date-check.module.css";
import {
  FIRST_YEAR_SHOWN,
  matchPreset,
  readArgs,
  YEAR_BOUNDS,
  type BikramSambatDateCheckArgs,
} from "./bikram-sambat-date-check";
import { bandOfYear } from "./bikram-sambat-date-check-evidence";
import {
  bandRow,
  KEY_ITEMS,
  lanesContent,
  startsDisclosure,
} from "./bikram-sambat-date-check-chart";
import {
  bikramPlates,
  captionLine,
  evidenceLine,
  gridOptions,
  platesOf,
  publishedSlot,
  untilSlot,
} from "./bikram-sambat-date-check-view";
import { yearNumber } from "./year-input";

export const WIDGET_NAME = "bikram-sambat-date-check";

/** The lines the calls frame holds: the date's and the second date's calls, and one for each month. */
export const CALLS_LINES = 18;

export const MONTH_CHOICES = BIKRAM_SAMBAT_MONTHS.months.map(({ code }) => ({
  code,
  text: BIKRAM_SAMBAT_MONTHS.textOf(code),
}));

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, BIKRAM_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, grid and calls are
 * drawn with no result, without the library; `mount` draws every result.
 */
export function renderBikramSambatDateCheckTemplate(
  idPrefix: string,
  args: BikramSambatDateCheckArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const dateField = (name: string, label: string, value: string): SafeHtml =>
    html`<div class="${layout.wide}">${field({
      id: id(name),
      label,
      control: ({ id: cid }) => dateInput({ id: cid, value }),
    })}</div>`;

  const inputs = section(
    { id: id("input"), heading: "1. Choose a date", level: 3 },
    html`<div class="${layout.controls}">${presetDateFields({
      cellClass: layout.wide,
      preset: matchPreset(state),
      presets: PRESET_OPTIONS,
      id,
      months: MONTH_CHOICES,
      monthCode: state.month,
      day: state.day,
      year: yearControl({
        id,
        label: "Bikram Sambat year",
        sliderLabel: "Bikram Sambat year, slider",
        year: state.year,
        bounds: YEAR_BOUNDS,
      }),
    })}${dateField("date", "ISO date", state.date)}${dateField(
      "until",
      "Years up to this ISO date (optional)",
      state.until,
    )}</div>`,
  );

  const year = yearNumber(state.year);
  const start = bandOfYear(Number.isNaN(year) ? FIRST_YEAR_SHOWN : year);

  const reading = section(
    { id: id("reading"), heading: "2. The date", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${bikramPlates.frame(platesOf(null))}</div
      ><div id="${id("evidence")}" class="${layout.slot}" role="status">${evidenceLine(null)}</div
      ><div id="${id("caption")}" class="${layout.slot}">${captionLine(null)}</div
      ><div class="${styles.year}">${dayGrid({ part: id("grid"), ...gridOptions(null) })}</div
      ><div id="${id("years")}" class="${layout.slot}" role="status">${untilSlot(null)}</div
      ><div id="${id("chart")}" class="${layout.slot}">${lanesPager({
        id: id("lanes"),
        label: "Years",
        ...(start === undefined ? {} : { start: bandRow(start) }),
        ...lanesContent(null, id("lanes")),
      })}</div>${chartKey(KEY_ITEMS)}<div id="${id("published")}" class="${layout.slot}">${publishedSlot(null)}</div>${startsDisclosure(id("starts"))}`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: layout.slot,
    maxCallLines: CALLS_LINES,
    callsLabel: "Every call behind this date",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    {
      name: WIDGET_NAME,
      label: "Bikram Sambat Date Check",
      scope: idPrefix,
    },
    html`${inputs}${reading}${calls}`,
  );
}
