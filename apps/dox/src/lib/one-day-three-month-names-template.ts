/**
 * One Day, Three Readings's markup: the date controls, the reading section and the calls, from
 * kit builders only, with ids from `idScope(idPrefix)`. `one-day-three-month-names-mount.ts` wires
 * it.
 */
import { onwardLinks } from "./onward-links";
import { MONTH_NAMES_PRESETS } from "~/data/one-day-three-month-names-presets";
import {
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import {
  laneChart,
  lanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import { datedDayInputs } from "./dated-day-inputs";
import {
  matchPreset,
  readArgs,
  WINDOW_REACH,
  type OneDayArgs,
} from "./one-day-three-month-names";
import {
  LANES_KEY,
  lanesContent,
  namesPlates,
  platesOf,
  RIBBON_KEY,
  ribbonContent,
} from "./one-day-three-month-names-view";

export const WIDGET_NAME = "one-day-three-month-names";

/** The calls of one reading: three reads, three builds back and two builds the other way. */
export const CALL_LINES = 8;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, MONTH_NAMES_PRESETS);

const dayInputs = datedDayInputs({
  matchPreset,
  options: PRESET_OPTIONS,
  day: {
    label: "Day in the window",
    max: WINDOW_REACH * 2,
    value: WINDOW_REACH,
    ends: [`${WINDOW_REACH} days before`, `${WINDOW_REACH} days after`],
  },
});

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, lanes and calls
 * are drawn with no result, without the library; `mount` draws every result. The reader's own day
 * is never baked into the server's page.
 */
export function renderOneDayThreeMonthNamesTemplate(
  idPrefix: string,
  args: OneDayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const { date } = readArgs(args, "");
  const inputs = dayInputs(id, args, date);

  const reading = section(
    { id: id("reading"), heading: "2. The three names", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${namesPlates.frame(platesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div id="${id("ribbon")}" class="${dayControls.slot}">${laneChart({
        id: id("half"),
        ...ribbonContent(null, null),
      })}</div>${chartKey(RIBBON_KEY)}<div class="${dayControls.slot}" id="${id("chart")}">${lanesPager(
        {
          id: id("lanes"),
          label: "Way of counting",
          ...lanesContent(null, null, null, String),
        },
      )}</div>${chartKey(LANES_KEY)}`,
      { gate: "frame" },
    ),
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "One Day, Three Readings",
      scope: idPrefix,
    },
    html`${inputs}${reading}${toolFooter({ id, slotClass: dayControls.slot, maxCallLines: CALL_LINES, callsLabel: "Every call behind the shown day", links: onwardLinks(WIDGET_NAME) })}`,
  );
}
