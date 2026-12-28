/**
 * When Each Solar Month Begins' markup: the date controls, the reading section and the calls, from
 * kit builders only, with ids from `idScope(idPrefix)`. `when-each-solar-month-begins-mount.ts`
 * wires it.
 */
import { onwardLinks } from "./onward-links";
import { SOLAR_STARTS_PRESETS } from "~/data/when-each-solar-month-begins-presets";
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
  type SolarStartsArgs,
} from "./when-each-solar-month-begins";
import {
  MONTH_KEY,
  YEAR_KEY,
  yearContent,
} from "./when-each-solar-month-begins-lanes";
import {
  monthContent,
  platesOf,
  solarPlates,
} from "./when-each-solar-month-begins-view";

export const WIDGET_NAME = "when-each-solar-month-begins";

/** The calls of one day: a read and a built month start in each of the five calendars. */
export const CALL_LINES = 10;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, SOLAR_STARTS_PRESETS);

/** The longest ISO month, less the first day the slider starts at. */
const LAST_DAY_PLACE = 30;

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

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, lanes and calls
 * are drawn with no result, without the library; `mount` draws every result. The reader's own day
 * is never baked into the server's page.
 */
export function renderWhenEachSolarMonthBeginsTemplate(
  idPrefix: string,
  args: SolarStartsArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const { date } = readArgs(args, "");
  const inputs = dayInputs(id, args, date);

  const reading = section(
    { id: id("reading"), heading: "2. The month starts", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${solarPlates.frame(platesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div class="${dayControls.slot}" id="${id("chart")}">${lanesPager({
        id: id("lanes"),
        label: "Calendar",
        ...monthContent(null, false, { dayOf: String, dateOf: String }),
      })}</div>${chartKey(MONTH_KEY)}<div id="${id("strip")}" class="${dayControls.slot}">${laneChart(
        { id: id("year"), ...yearContent(null, String) },
      )}</div>${chartKey(YEAR_KEY)}`,
      { gate: "frame" },
    ),
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "When Each Solar Month Begins",
      scope: idPrefix,
    },
    html`${inputs}${reading}${toolFooter({ id, slotClass: dayControls.slot, maxCallLines: CALL_LINES, callsLabel: "Every call behind the shown day", links: onwardLinks(WIDGET_NAME) })}`,
  );
}
