/**
 * The Eight-Year Windu's markup: the controls, the windu section and the footer, from kit
 * builders only, with ids from `idScope(idPrefix)`. `eight-year-windu-mount.ts` wires it.
 */
import {
  CUSTOM_PRESET_ID,
  WINDU_PRESETS,
} from "~/data/eight-year-windu-presets";
import {
  KURUP_NAMES,
  RULE_NOTE,
  SPELLING_NOTE,
  SUNSET_NOTE,
} from "~/data/javanese-names";
import {
  button,
  chevron,
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { dayGrid } from "~/widgets/families/calendrical/day-grid";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { javaneseLinks } from "~/widgets/families/javanese/javanese-links";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { yearControl } from "~/widgets/families/yearly/year-control";
import { chips } from "~/widgets/primitives/chips/chips";
import plateStyles from "~/widgets/families/javanese/kurup-plates.module.css";
import styles from "~/widgets/tools/eight-year-windu.module.css";
import {
  matchPreset,
  readArgs,
  YEAR_BOUNDS,
  type EightYearWinduArgs,
} from "./eight-year-windu";
import { lengthsOf, monthsOf } from "./eight-year-windu-lengths";
import { factsLine, gridOptions, platesOf } from "./eight-year-windu-view";
import { KURUPS } from "./javanese-reader";

export const WIDGET_NAME = "eight-year-windu";

/** The most lines the calls print: the first day in both counts, then twelve months. */
const CALL_LINES = 28;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, WINDU_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, grid, months and
 * calls are drawn with no result, without the library; `mount` draws every result. The reader's
 * own year is never baked into the server's page.
 */
export function renderEightYearWinduTemplate(
  idPrefix: string,
  args: EightYearWinduArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const jump = (name: "previous" | "next", label: string): SafeHtml =>
    button({ id: id(name), label, icon: chevron(name) });

  const inputs = section(
    { id: id("input"), heading: "1. Choose a year", level: 3 },
    html`<div class="${dayControls.controls}">${presetCell({
      id,
      cellClass: dayControls.wide,
      value: matchPreset(state, null),
      options: PRESET_OPTIONS,
    })}${yearControl({
      id,
      label: "Javanese year",
      sliderLabel: "Javanese year slider",
      year: state.year ?? "",
      bounds: YEAR_BOUNDS,
      jumps: {
        previous: jump("previous", "Previous windu"),
        next: jump("next", "Next windu"),
      },
    })}</div>`,
  );

  const year = section(
    { id: id("windu"), heading: "2. The new year in both counts", level: 3 },
    holidayFrame(
      html`<div class="${plateStyles.pair}" id="${id("plates")}" data-gate="hold"
        >${signalPlates(platesOf(null))}</div
      ><div id="${id("facts")}">${factsLine(null)}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div class="${styles.grid}"
        ><p class="${styles.caption}">Each number is a year of the windu, placed on the weekday and market day its new year falls on.</p>${dayGrid(
          gridOptions(null, id("grid")),
        )}</div
      >`,
      { gate: "frame" },
    ),
  );

  const months = section(
    { id: id("months"), heading: "3. How long each month is", level: 3 },
    holidayFrame(
      html`<div id="${id("kurup")}">${chips({
        kind: "radio",
        legend: "Month lengths in",
        name: id("kurup-choice"),
        items: KURUPS.map((kurup) => ({
          value: kurup,
          label: KURUP_NAMES[kurup],
          checked: kurup === state.kurup,
        })),
      })}</div
      ><div id="${id("lengths")}">${lengthsOf(null, state.kurup, id)}</div
      ><div id="${id("table")}">${monthsOf(null, state.kurup)}</div>`,
    ),
  );

  const footer = toolFooter({
    id,
    slotClass: dayControls.slot,
    maxCallLines: CALL_LINES,
    callsLabel: "Every call behind the shown year",
    callsHeading: "4. The calls for this year",
    notes: [RULE_NOTE, SUNSET_NOTE, SPELLING_NOTE],
    links: javaneseLinks("eight-year-windu"),
  });

  return widget(
    { name: WIDGET_NAME, label: "The Eight-Year Windu", scope: idPrefix },
    html`${inputs}${year}${months}${footer}`,
  );
}
