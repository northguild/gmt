/**
 * India and Nepal, Day by Day's markup: the date controls, the reading section and the calls, from
 * kit builders only, with ids from `idScope(idPrefix)`. `india-and-nepal-day-by-day-mount.ts`
 * wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  INDIA_NEPAL_DEFAULT,
  INDIA_NEPAL_PRESETS,
} from "~/data/india-and-nepal-day-by-day-presets";
import {
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { scanLine } from "~/widgets/families/calendrical/scan-lanes";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import { datedDayInputs } from "./dated-day-inputs";
import {
  matchPreset,
  readArgs,
  type IndiaNepalArgs,
} from "./india-and-nepal-day-by-day";
import {
  OVERVIEW_KEY,
  overviewContent,
} from "./india-and-nepal-day-by-day-overview";
import {
  drawingOf,
  DRAWING_KEY,
  indiaNepalPlates,
  MONTH_SAMPLES,
  platesOf,
  YEAR_SAMPLES,
} from "./india-and-nepal-day-by-day-view";

export const WIDGET_NAME = "india-and-nepal-day-by-day";

/** The calls of one day: a conversion and a build in each of the two calendars. */
export const CALL_LINES = 4;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, INDIA_NEPAL_PRESETS);

/** The longest month of Nepal Sambat, less the first day the slider starts at. */
const LAST_DAY_PLACE = 29;

const dayInputs = datedDayInputs({
  matchPreset,
  options: PRESET_OPTIONS,
  day: {
    label: "Day of the month",
    max: LAST_DAY_PLACE,
    value: 0,
    ends: ["First day", "Last day"],
  },
});

/** A line that changes in place and keeps the room of its longest text. */
export const heldLine = (text: string, samples: readonly string[]): SafeHtml =>
  reservedText({
    text,
    samples,
    wrap: true,
    state: text === "" ? "off" : "live",
  });

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, drawing, overview
 * and calls are drawn with no result, without the library; `mount` draws every result.
 */
export function renderIndiaAndNepalDayByDayTemplate(
  idPrefix: string,
  args: IndiaNepalArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const { date } = readArgs(args);
  // With nothing asked for, the tool opens on its default day, not on the reader's.
  const inputs = dayInputs(
    id,
    args.date === undefined
      ? { preset: INDIA_NEPAL_DEFAULT.id, ...args }
      : args,
    date,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The same day in both", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${indiaNepalPlates.frame(platesOf(null))}</div
      ><p id="${id("year-line")}">${heldLine("", YEAR_SAMPLES)}</p
      ><div id="${id("sentence")}" role="status"></div
      ><p id="${id("month-line")}">${heldLine("", MONTH_SAMPLES)}</p
      ><div id="${id("drawing")}">${drawingOf(null, null)}</div
      >${chartKey(DRAWING_KEY)}${scanLine(id("scan"), "Reading days…")}<div
        class="${dayControls.slot}" id="${id("chart")}"
        >${lanesPager({
          id: id("overview"),
          label: "ISO year",
          ...overviewContent(null, null, id, String),
        })}</div
      >${chartKey(OVERVIEW_KEY)}`,
      { gate: "frame" },
    ),
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "India and Nepal, Day by Day",
      scope: idPrefix,
    },
    html`${inputs}${reading}${toolFooter({ id, slotClass: dayControls.slot, maxCallLines: CALL_LINES, callsLabel: "Every call behind the shown day", links: onwardLinks(WIDGET_NAME) })}`,
  );
}
