/**
 * Four Moon Days Planner's markup: the controls, the readout, the year grid, the pages and the
 * calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `four-moon-days-planner-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import {
  MOON_DAY_CALENDARS,
  MOON_DAY_PRESETS,
  openingNote,
} from "~/data/four-moon-days-planner-presets";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import {
  html,
  idScope,
  section,
  toolLinks,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { unbrokenDates } from "~/widgets/builders/nobreak";
import { copy } from "~/widgets/primitives/copy/copy";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCalendarCells,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { yearControl } from "~/widgets/families/yearly/year-control";
import styles from "~/widgets/tools/four-moon-days-planner.module.css";
import { MOON_DAY_RANGES } from "./four-moon-days-planner";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  readArgs,
  type MoonDayArgs,
} from "./four-moon-days-planner-state";
import {
  NEXT_SAMPLES,
  WHY_SAMPLES,
  listText,
  moonGrid,
  moonKey,
  moonPager,
  moonPlates,
} from "./four-moon-days-planner-view";
import { lunarYearBoundsAround } from "./lunar-year-bounds";
import { WIDEST_LUNAR_READ } from "./calendrical-calls";
import { pageHref } from "./site";

export const WIDGET_NAME = "four-moon-days-planner";

/** The lines the calls frame holds: a month's build, its four reads and one weekday. */
export const CALL_LINES = 6;

const CALENDAR_OPTIONS = MOON_DAY_CALENDARS.map(({ id, label }) => ({
  value: id,
  label,
}));

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, MOON_DAY_PRESETS);

const openingCells = presetCalendarCells(
  styles.wide,
  PRESET_OPTIONS,
  CALENDAR_OPTIONS,
  openingNote,
);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The grid and plates are
 * drawn with no reading here, without the library; `mount` draws every result.
 */
export function renderMoonDaysTemplate(
  idPrefix: string,
  args: MoonDayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const range = MOON_DAY_RANGES[state.calendar];

  const inputs = section(
    { id: id("input"), heading: "1. A calendar and a lunar year", level: 3 },
    html`<div class="${styles.controls}">${openingCells(id, matchPreset(state), state.calendar)}${yearControl(
      {
        id,
        label: "Lunar year",
        sliderLabel: "Lunar year slider",
        year: state.year ?? "",
        bounds: lunarYearBoundsAround(
          range,
          Number(state.year) || range.firstWholeYear,
        ),
      },
    )}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The moon days of the year", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(moonPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<p class="${styles.line}" id="${id("why")}">${reservedText({
        text: "",
        state: "off",
        samples: WHY_SAMPLES,
        wrap: true,
      })}</p><p class="${styles.line}" id="${id("next")}">${reservedText({
        text: "",
        state: "off",
        samples: NEXT_SAMPLES,
        wrap: true,
        format: unbrokenDates,
      })}</p><div class="${styles.year}" id="${id("year-frame")}">${moonGrid(
        id("grid"),
        null,
      )}</div>${moonKey()}<div id="${id("pager-slot")}" class="${styles.pages}">${moonPager(id("grid"), null, "")}</div><div class="${styles.copy}"><span>Copy the list</span>${copy(
        { label: "Copy the list", text: listText(null) },
      )}</div><p class="${styles.note}">${HOLY_DAY_NOTE}</p>${toolLinks({
        label: "More on these calendars",
        links: [
          {
            text: "Waxing and Waning Dates",
            href: pageHref("/tools/waxing-and-waning-dates/"),
          },
          {
            text: "Holy Day Across Three Calendars",
            href: pageHref("/tools/holy-day-across-three-calendars/"),
          },
        ],
      })}`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: "",
    maxCallLines: CALL_LINES,
    callsLabel: "Every call behind the list of days",
    frame: callsFrame("", CALL_LINES, WIDEST_LUNAR_READ),
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    {
      name: WIDGET_NAME,
      label: "Four Moon Days Planner",
      scope: idPrefix,
    },
    html`${inputs}${reading}${calls}`,
  );
}
