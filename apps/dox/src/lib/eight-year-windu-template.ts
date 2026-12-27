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
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { dayGrid } from "~/widgets/families/calendrical/day-grid";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { stepButton } from "~/widgets/families/calendrical/month-stepper";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { yearControl } from "~/widgets/families/yearly/year-control";
import { chips } from "~/widgets/primitives/chips/chips";
import styles from "~/widgets/tools/eight-year-windu.module.css";
import {
  matchPreset,
  readArgs,
  YEAR_BOUNDS,
  type EightYearWinduArgs,
} from "./eight-year-windu";
import {
  chartOf,
  gridOptions,
  platesOf,
  platesView,
} from "./eight-year-windu-view";
import { KURUPS } from "./javanese-reader";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "eight-year-windu";

/** The most lines the calls print: the first day in both counts, then twelve months. */
const CALL_LINES = 28;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, WINDU_PRESETS);

/** The other Javanese tools, in the order every list of them uses. */
const LINKS = [
  ["Javanese Month Starts", "javanese-month-starts"],
  ["Weton Wheel", "weton-wheel"],
  ["One Day Two Kurup", "one-day-two-kurup"],
] as const;

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Grid, plates, lanes and
 * calls are drawn with no result, without the library; `mount` draws every result. The reader's
 * own year is never baked into the server's page.
 */
export function renderEightYearWinduTemplate(
  idPrefix: string,
  args: EightYearWinduArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A year", level: 3 },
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
    })}<div class="${dayControls.wide} ${styles.below}"><div class="${styles.steps}">${stepButton(
      {
        id: id("previous"),
        name: "previous",
        label: "Previous windu",
      },
    )}${stepButton({
      id: id("next"),
      name: "next",
      label: "Next windu",
    })}</div><div class="${styles.kurup}" id="${id("kurup")}">${chips({
      kind: "radio",
      legend: "The lanes draw",
      name: id("kurup-choice"),
      items: KURUPS.map((kurup) => ({
        value: kurup,
        label: KURUP_NAMES[kurup],
        checked: kurup === state.kurup,
      })),
    })}</div></div></div>`,
  );

  const windu = section(
    { id: id("windu"), heading: "2. The eight years", level: 3 },
    holidayFrame(
      html`<div class="${styles.split}"><div class="${styles.grid}">${dayGrid(
        gridOptions(null, id("grid")),
      )}</div><div class="${styles.plates}" id="${id("plates")}" data-gate="hold">${platesView.frame(platesOf(null))}</div></div
      ><div id="${id("sentence")}" role="status"></div
      ><div id="${id("chart")}" class="${dayControls.slot}">${lanesPager({
        id: id("lanes"),
        label: "Year of the windu",
        compact: true,
        ...chartOf(null, state.kurup),
      })}</div>`,
      { gate: "frame" },
    ),
  );

  const footer = toolFooter({
    id,
    slotClass: dayControls.slot,
    maxCallLines: CALL_LINES,
    callsLabel: "Every call behind the shown year",
    notes: [RULE_NOTE, SUNSET_NOTE, SPELLING_NOTE],
    links: LINKS.map(([text, kind]) => ({
      text,
      href: encodeWidgetPermalink(kind, {}),
    })),
  });

  return widget(
    { name: WIDGET_NAME, label: "The Eight-Year Windu", scope: idPrefix },
    html`${inputs}${windu}${footer}`,
  );
}
