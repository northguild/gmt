/**
 * Lent Window Across Years' markup: the controls, the reading section and the calls frame, from
 * kit builders only, with ids from `idScope(idPrefix)`. `lent-window-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import { BURMESE_RANGE } from "~/data/calendar-ranges";
import {
  field,
  html,
  idScope,
  section,
  select,
  textInput,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { scanLine } from "~/widgets/families/calendrical/scan-lanes";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  monthCodeOptions,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { range } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/lent-window.module.css";
import { lunarYearBoundsAround } from "./lunar-year-bounds";
import { MAX_CALL_LINES, YEAR_COUNT, type LentFacts } from "./lent-window";
import {
  CUSTOM_PRESET_ID,
  LENT_PRESETS,
  inputOf,
  matchPreset,
  readArgs,
  type LentState,
  type LentWindowArgs,
} from "./lent-window-state";
import {
  lentKey,
  lentLanes,
  lentPages,
  linksOf,
  windowPlates,
} from "./lent-window-view";
import { yearNumber } from "./year-input";

export const WIDGET_NAME = "lent-window";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, LENT_PRESETS);

/** The first-year control's ends before the library has said anything: around the first preset. */
export const FIRST_BOUNDS = lunarYearBoundsAround(
  BURMESE_RANGE,
  LENT_PRESETS[0]!.firstYear,
);

/** The ends of the chosen-year slider: the eight years from `first`, or 0 to 7 for none. */
export function chosenEnds(firstYear: string): { min: number; max: number } {
  const first = yearNumber(firstYear);
  const min = Number.isInteger(first) ? first : 0;
  return { min, max: min + YEAR_COUNT - 1 };
}

/** The chosen year held to the window: the typed year if it is in it, else the nearest end. */
export function inWindow(state: LentState): number {
  const { min, max } = chosenEnds(state.firstYear);
  const chosen = yearNumber(state.chosen);
  return Number.isInteger(chosen) ? Math.min(max, Math.max(min, chosen)) : min;
}

/** The lanes and their pages, for `facts` (`null` before a reading): one place writes both renders. */
export function lanesMarkup(
  id: (local: string) => string,
  state: LentState,
  facts: LentFacts | null,
): SafeHtml {
  const first = yearNumber(state.firstYear);
  const lanes = lentLanes(facts, first);
  return lanesPager({
    id: id("lanes"),
    label: "The chosen year",
    axis: lanes.axis,
    lanes: lanes.lanes,
    pages: lentPages(facts, first, inputOf(state)),
  });
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates and lanes are drawn with no reading here, without the library;
 * `mount` draws every result.
 */
export function renderLentWindowTemplate(
  idPrefix: string,
  args: LentWindowArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const ends = chosenEnds(state.firstYear);
  const chosen = inWindow(state);
  const codeField = (name: string, label: string, value: string) =>
    field({
      id: id(name),
      label,
      control: ({ id: cid }) =>
        select({ id: cid, options: monthCodeOptions([], value), value }),
    });
  const dayField = (name: string, label: string, value: string) =>
    field({
      id: id(name),
      label,
      control: ({ id: cid }) =>
        textInput({
          id: cid,
          value,
          inputMode: "numeric",
          autocomplete: "off",
          spellcheck: false,
        }),
    });

  const inputs = section(
    {
      id: id("input"),
      heading: "1. A window between two lunar dates",
      level: 3,
    },
    html`<div class="${styles.controls}">${calendarYearCells({
      id,
      cellClass: styles.wide,
      preset: matchPreset(state),
      options: PRESET_OPTIONS,
      year: state.firstYear,
      label: "First year (ME)",
      bounds: FIRST_BOUNDS,
    })}${codeField("start-month", "Start month", state.startMonth)}${dayField("start-day", "Start day", state.startDay)}${codeField("end-month", "End month", state.endMonth)}${dayField("end-day", "End day", state.endDay)}<div class="${styles.wide}">${range(
      {
        id: id("chosen"),
        label: "Chosen year",
        min: ends.min,
        max: ends.max,
        step: 1,
        value: chosen,
        valueText: String(chosen),
        ends: [String(ends.min), String(ends.max)],
      },
    )}</div></div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading: "2. The same window in eight years",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(windowPlates(null, true)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${scanLine(id("scan"))}<div id="${id("lanes-slot")}">${lanesMarkup(id, state, null)}</div>${lentKey()}<div id="${id("links")}">${linksOf()}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Lent Window Across Years", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}
