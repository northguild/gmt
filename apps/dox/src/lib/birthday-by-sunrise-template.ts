/**
 * Birthday by Sunrise's markup: the birth, the figure and its plates, the birthdays with their
 * lanes and pages and the calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `birthday-by-sunrise-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  BIRTHDAY_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/birthday-by-sunrise-presets";
import {
  chartKey,
  field,
  html,
  idScope,
  section,
  select,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { dateInput } from "~/widgets/builders/date-input";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import {
  laneChart,
  lanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { quietNote } from "~/widgets/families/calendrical/quiet-note";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import { zoroastrianPlates } from "~/widgets/families/zoroastrian/variant-plates";
import styles from "~/widgets/tools/birthday-by-sunrise.module.css";
import {
  FIRST_BOUNDS,
  matchPreset,
  readArgs,
  SUNRISE_CHOICES,
  type BirthdayArgs,
} from "./birthday-by-sunrise";
import { FIGURE_AXIS, figureLanes } from "./birthday-by-sunrise-figure";
import {
  birthdayPlates,
  birthdayPlatesOf,
  birthPlatesOf,
  KEY_ITEMS,
  lanesContent,
  projectionSlot,
} from "./birthday-by-sunrise-view";
import { OVERFLOW_CHOICES } from "./overflow-choices";

export const WIDGET_NAME = "birthday-by-sunrise";
/** The lines the calls frame holds: the day before, then per calendar two reads, eight adds and a diff. */
export const CALL_LINES = 34;

export const SUNRISE_NOTE =
  "Sunrise is at a different time each day. Use the time where the person was born.";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, BIRTHDAY_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Figure, plates, lanes,
 * tables and calls are drawn with no result, without the library; `mount` draws every result.
 */
export function renderBirthdayBySunriseTemplate(
  idPrefix: string,
  args: BirthdayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const choice = (
    name: string,
    label: string,
    value: string,
    options: readonly { value: string; label: string }[],
  ): SafeHtml =>
    field({
      id: id(name),
      label,
      control: ({ id: cid }) =>
        select({ id: cid, value, options: [...options] }),
    });

  const inputs = section(
    { id: id("input"), heading: "1. The birth", level: 3 },
    html`<div class="${dayControls.controls}">${presetCell({
      id,
      cellClass: dayControls.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("date"),
      label: "Birth date",
      control: ({ id: cid }) => dateInput({ id: cid, value: state.date }),
    })}${choice("sunrise", "Time of birth", state.sunrise, SUNRISE_CHOICES)}</div>`,
  );

  const day = section(
    { id: id("day"), heading: "2. The day you were born", level: 3 },
    holidayFrame(
      html`<div id="${id("figure")}" class="${dayControls.slot}">${laneChart({
        id: `${id("figure")}-lanes`,
        lanes: figureLanes(null),
        axis: FIGURE_AXIS,
      })}</div>${quietNote(SUNRISE_NOTE)}<div id="${id("plates")}" data-gate="hold">${zoroastrianPlates.frame(birthPlatesOf(null))}</div>`,
      { gate: "frame" },
    ),
  );

  const birthdays = section(
    { id: id("reading"), heading: "3. Birthdays", level: 3 },
    holidayFrame(
      html`<div class="${dayControls.controls}">${yearControl({
        id,
        label: "First birthday shown",
        sliderLabel: "First birthday shown slider",
        year: state.first,
        bounds: FIRST_BOUNDS,
      })}${choice("overflow", "If the day does not exist", state.overflow, OVERFLOW_CHOICES)}</div
      ><div id="${id("later-plates")}" data-gate="hold">${birthdayPlates.frame(birthdayPlatesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div class="${styles.note}" id="${id("projection")}">${projectionSlot("")}</div
      ><div id="${id("chart")}" class="${dayControls.slot}">${lanesPager({
        id: id("lanes"),
        label: "Calendar",
        ...lanesContent(null),
      })}</div>${chartKey(KEY_ITEMS)}`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: dayControls.slot,
    maxCallLines: CALL_LINES,
    callsLabel: "The calls behind the birth date and the birthdays",
    callsHeading: "4. The calls",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Birthday by Sunrise", scope: idPrefix },
    html`${inputs}${day}${birthdays}${calls}`,
  );
}
