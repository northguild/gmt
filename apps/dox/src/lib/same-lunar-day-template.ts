/**
 * Same Lunar Day Every Month's markup: the controls, the chart, the list, the dates to copy and
 * the calls frame, from kit builders only, with ids from `idScope(idPrefix)`.
 * `same-lunar-day-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  codeFrame,
  field,
  html,
  idScope,
  section,
  switchField,
  textInput,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCell,
  presetChoices,
  calendarField,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { range } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/same-lunar-day.module.css";
import { MAX_CALL_LINES, STEP_COUNT } from "./same-lunar-day";
import { PRINTED_DAY_CHOICES } from "./printed-days";
import {
  CUSTOM_PRESET_ID,
  SAME_LUNAR_DAY_PRESETS,
  readArgs,
  type SameLunarDayArgs,
} from "./same-lunar-day-state";
import {
  linksOf,
  stepPages,
  stepPlates,
  stepTable,
} from "./same-lunar-day-view";
import { stepKey, stepLanes } from "./same-lunar-day-lanes";
import { openingNote } from "~/data/same-lunar-day-presets";

export const WIDGET_NAME = "same-lunar-day";

/** The slider's last day before the library has read the start's year. */
const FIRST_YEAR_DAYS = 354;

export const dayValueText = (day: number, days: number): string =>
  `Day ${day} of ${days}`;

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. Every result is blank here, without the library; `mount` draws them.
 */
export function renderSameLunarDayTemplate(
  idPrefix: string,
  args: SameLunarDayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A lunar day to keep", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: state.preset,
      options: presetChoices(CUSTOM_PRESET_ID, SAME_LUNAR_DAY_PRESETS),
      note: openingNote,
    })}${calendarField({
      id: id("calendar"),
      options: PRINTED_DAY_CHOICES,
      value: state.calendar,
    })}${field({
      id: id("start"),
      label: "Start date (ISO)",
      control: ({ id: cid }) =>
        textInput({
          id: cid,
          value: state.start ?? "",
          autocomplete: "off",
          spellcheck: false,
        }),
    })}<div class="${styles.wide}">${range({
      id: id("day"),
      label: "Start, by day of its lunar year",
      min: 1,
      max: FIRST_YEAR_DAYS,
      step: 1,
      value: 1,
      valueText: dayValueText(1, FIRST_YEAR_DAYS),
      ends: ["First day", "Last day"],
    })}</div><div class="${styles.wide}">${switchField({
      id: id("reject"),
      label: "Reject a month without the number, do not move the date",
      checked: state.overflow === "reject",
    })}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The day, month after month", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(stepPlates(null, 0, state.calendar)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div class="${styles.chart}" id="${id("lanes-slot")}">${lanesPager({
        id: id("lanes"),
        label: "The chosen month",
        axis: html``,
        lanes: stepLanes(null),
        pages: stepPages(null),
      })}</div>${stepKey()}<div class="${styles.list}" id="${id("list")}">${stepTable(null)}</div><div id="${id("dates")}">${codeFrame(
        {
          label: "Dates",
          copyLabel: "Copy dates",
          copyText: "",
          minLines: STEP_COUNT,
          scrollable: false,
        },
      )}</div><div id="${id("links")}">${linksOf()}</div>`,
      { gate: "frame" },
    ),
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "Same Lunar Day Every Month",
      scope: idPrefix,
    },
    html`${inputs}${reading}${toolFooter({ id, slotClass: styles.slot, maxCallLines: MAX_CALL_LINES, links: onwardLinks(WIDGET_NAME) })}`,
  );
}
