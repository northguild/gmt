/**
 * The chrome of Losar and Tsagaan Sar and the blocks a redraw writes again, drawn without the
 * library. `losar-and-tsagaan-sar-mount.ts` wires them; the pieces are the kit's.
 */
import { onwardLinks } from "./onward-links";
import {
  button,
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { comparedMonthsKey } from "~/widgets/families/calendrical/compared-months";
import {
  laneChart,
  lanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { heldText } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import { LOSAR_PRESETS, PAIR } from "~/data/losar-and-tsagaan-sar-presets";
import styles from "~/widgets/tools/losar-and-tsagaan-sar.module.css";
import { SLIDER_REACH, WINDOW, windowBounds } from "./losar-and-tsagaan-sar";
import {
  matchPreset,
  readArgs,
  type LosarArgs,
  type LosarState,
} from "./losar-and-tsagaan-sar-state";
import {
  COUNTS_SIZER,
  losarPlates,
  monthLanes,
  rowOfYear,
  yearLanes,
  yearPages,
  yearsAxis,
  type LosarView,
} from "./losar-and-tsagaan-sar-view";
import { lunarYearNote } from "./lunar-calendars";
import { readersYear, slidingBounds, yearNumber } from "./year-input";

export const WIDGET_NAME = "losar-and-tsagaan-sar";
const CUSTOM = "custom";

const PRESET_OPTIONS = presetChoices(CUSTOM, LOSAR_PRESETS);

/** The most call lines one year prints: a few for each New Year and the days between. */
export const MAX_CALL_LINES = 14;

export const JUMPS = [
  { name: "previous", step: -1, label: "Previous year they differ" },
  { name: "next", step: 1, label: "Next year they differ" },
] as const;

/** Every note the years before a calendar came into force can show. */
const NOTES = lunarYearNote(PAIR, -Infinity, Infinity) ?? "";

/** The first years the slider offers, round the reader's year. */
export const sliderBounds = () =>
  slidingBounds(readersYear(), SLIDER_REACH, windowBounds(PAIR));

export const presetOf = (state: LosarState): string =>
  matchPreset(state, PAIR)?.id ?? CUSTOM;

export const yearsChart = (id: string, view: LosarView): SafeHtml =>
  lanesPager({
    id,
    label: "Years",
    compact: true,
    start: view.from === null ? undefined : rowOfYear(view.from, view.year),
    axis: yearsAxis(view),
    lanes: yearLanes(view),
    pages: yearPages(view),
  });

export const monthsChart = (id: string, view: LosarView): SafeHtml =>
  laneChart({ id, ...monthLanes(view) });

const chosenKey = (): SafeHtml =>
  chartKey([
    { series: 1, shape: "disc", words: "Losar, a filled disc" },
    { series: 2, shape: "frame", words: "Tsagaan Sar, an open square" },
    { series: 3, pattern: "solid", words: "The days between them" },
  ]);

/** The view before anything is read: no fact about any year. */
export function unread(state: LosarState): LosarView {
  const from = yearNumber(state.from);
  return {
    pair: PAIR,
    year: state.year,
    ...(Number.isNaN(from)
      ? { from: null, status: "refused" }
      : { from, status: "blank" }),
  };
}

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. It is drawn without the
 * library; `mount` draws every result.
 */
export function renderLosarAndTsagaanSarTemplate(
  idPrefix: string,
  args: LosarArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, PAIR);
  const view = unread(state);

  const inputs = section(
    { id: id("input"), heading: "1. Choose the years", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: presetOf(state),
      options: PRESET_OPTIONS,
    })}${yearControl({
      id,
      label: `First year of the ${WINDOW} shown`,
      sliderLabel: "Year slider",
      year: state.from,
      bounds: sliderBounds(),
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Both New Years", level: 3 },
    holidayFrame(
      html`<div id="${id("chart")}">${yearsChart(id("lanes"), view)}</div>${chosenKey()}<div class="${styles.jumps}">${JUMPS.map(
        (jump) => button({ id: id(jump.name), label: jump.label }),
      )}</div>${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(losarPlates(view)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("months")}">${monthsChart(id("month-lanes"), view)}</div>${comparedMonthsKey()}<div id="${id("counts")}">${heldText({ text: "", state: "ok", sizers: [COUNTS_SIZER], label: "Counts" })}</div><div id="${id("note")}">${heldText({ text: "", state: "note", sizers: [NOTES], label: "Note" })}</div>`,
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
    { name: WIDGET_NAME, label: "Losar and Tsagaan Sar", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}
