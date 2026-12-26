/**
 * Bangla Anniversary Dates' markup: the controls, the eight years, the later dates and the calls,
 * from kit builders only, with ids from `idScope(idPrefix)`. `-mount.ts` wires it.
 */
import { MONTH_CHOICES } from "~/data/bangla-calendar";
import {
  ANNIVERSARY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/bangla-anniversary-dates-presets";
import {
  field,
  html,
  idScope,
  section,
  select,
  srOnly,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { presetDateFields } from "~/widgets/families/calendrical/calendar-date-fields";
import { banglaPlates, isoPlates } from "~/widgets/families/bangla/rule-plates";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { callsSection } from "~/widgets/families/yearly/calls-frame";
import { yearControl } from "~/widgets/families/yearly/year-control";
import layout from "~/widgets/families/calendrical/tool-controls.module.css";
import styles from "~/widgets/tools/bangla-anniversary-dates.module.css";
import {
  LATER_CHOICES,
  matchPreset,
  readArgs,
  type BanglaAnniversaryDatesArgs,
} from "./bangla-anniversary-dates";
import { OVERFLOW_CHOICES } from "./overflow-choices";
import { KEY_ITEMS, lanesContent } from "./bangla-anniversary-dates-lanes";
import {
  landingOf,
  laterPlatesOf,
  linksOf,
  platesOf,
} from "./bangla-anniversary-dates-view";
import { sliderRange, yearNumber } from "./year-input";

export const WIDGET_NAME = "bangla-anniversary-dates";

/** How far each end of the year slider is from the year shown. */
export const YEAR_SPAN = 50;

/** A year for the slider's ends when the text is none: Bangla 1430 began in 2023. */
const FALLBACK_YEAR = 1430;

/** The slider's ends round the typed year. */
export function yearBounds(year: string): { min: number; max: number } {
  const typed = yearNumber(year);
  return sliderRange(Number.isNaN(typed) ? FALLBACK_YEAR : typed, YEAR_SPAN);
}

/** Calls in the frame: three builds, three adds and three diffs. */
export const CALL_LINES = 9;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, ANNIVERSARY_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, lanes and calls
 * are drawn with no result, without the library; `mount` draws every result.
 */
export function renderBanglaAnniversaryDatesTemplate(
  idPrefix: string,
  args: BanglaAnniversaryDatesArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A day and a first year", level: 3 },
    html`<div class="${layout.controls}">${presetDateFields({
      cellClass: layout.wide,
      preset: matchPreset(state),
      presets: PRESET_OPTIONS,
      months: MONTH_CHOICES,
      id,
      monthCode: state.monthCode,
      day: state.day,
      year: yearControl({
        id,
        label: "First Bangla year",
        sliderLabel: "First Bangla year slider",
        year: state.year,
        bounds: yearBounds(state.year),
      }),
    })}</div>`,
  );

  const eight = section(
    { id: id("reading"), heading: "2. Eight years", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${isoPlates.frame(platesOf(null, false))}</div
      ><div id="${id("sentence")}" role="status">${srOnly("")}</div
      ><div id="${id("chart")}" class="${layout.slot}">${lanesPager({
        id: id("lanes"),
        label: "Rule",
        ...lanesContent(null),
      })}</div>${chartKey(KEY_ITEMS)}`,
      { gate: "frame" },
    ),
  );

  const later = section(
    {
      id: id("later-section"),
      heading: "3. One to four years later",
      level: 3,
    },
    holidayFrame(
      html`<p class="${styles.note}">A leap day moves to the last day of the month in a year without it, so less than a whole year has passed.</p
      ><div class="${styles.later}">${field({
        id: id("later"),
        label: "Years later",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: String(state.later),
            options: LATER_CHOICES.map((n) => ({
              value: String(n),
              label: String(n),
            })),
          }),
      })}${field({
        id: id("overflow"),
        label: "If the day does not exist",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: state.overflow,
            options: [...OVERFLOW_CHOICES],
          }),
      })}</div><div id="${id("later-plates")}" data-gate="hold">${isoPlates.frame(laterPlatesOf(null, false))}</div
      ><div id="${id("landing")}" data-gate="hold">${banglaPlates.frame(landingOf(null, false))}</div
      ><div id="${id("links")}">${linksOf(state, null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(
    id,
    layout.slot,
    CALL_LINES,
    "Every call behind the answer",
    "4. The calls",
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "Bangla Anniversary Dates",
      scope: idPrefix,
    },
    html`${inputs}${eight}${later}${calls}`,
  );
}
