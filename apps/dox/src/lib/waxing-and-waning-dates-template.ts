/**
 * The markup of Waxing and Waning Dates: the chrome `renderWaxingAndWaningDatesTemplate` writes
 * from kit builders, and the calendar lookups the markup and the mount share.
 */
import { onwardLinks } from "./onward-links";
import {
  FORTNIGHT_CALENDARS,
  type FortnightCalendarId,
} from "~/data/fortnight-calendars";
import {
  FORTNIGHT_PRESETS,
  openingNote,
} from "~/data/waxing-and-waning-dates-presets";
import {
  dateInput,
  field,
  html,
  idScope,
  section,
  select,
  textInput,
  widget,
  type SafeHtml,
  type SelectOption,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  monthCodeOptions,
  presetCalendarCells,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import styles from "~/widgets/tools/waxing-and-waning-dates.module.css";
import { byLabel } from "./calendar-systems";
import { calendricalRow } from "./calendrical-calendars";
import { lunarYearBoundsAround } from "./lunar-year-bounds";
import { MAX_CALL_LINES } from "./waxing-and-waning-dates";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  readArgs,
  type Direction,
  type FortnightState,
  type WaxingAndWaningDatesArgs,
} from "./waxing-and-waning-dates-state";
import {
  BLANK_GHOSTS,
  HALVES,
  dayPlates,
  holyDayNote,
  linksOf,
  monthDial,
  noteLine,
} from "./waxing-and-waning-dates-view";
import { yearNumber } from "./year-input";

export const WIDGET_NAME = "waxing-and-waning-dates";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, FORTNIGHT_PRESETS);

export const calendarOf = (id: FortnightCalendarId) =>
  FORTNIGHT_CALENDARS.find((c) => c.id === id)!;
const CALENDAR_OPTIONS: readonly SelectOption[] = byLabel(
  FORTNIGHT_CALENDARS.map(({ id }) => ({
    value: id,
    label: calendricalRow(id).label,
  })),
);
const openingCells = presetCalendarCells(
  styles.wide,
  PRESET_OPTIONS,
  CALENDAR_OPTIONS,
  openingNote,
);

/** The slider's ends for a state: around its year, inside its calendar's whole years. */
export const boundsOf = (state: FortnightState) => {
  const { range } = calendarOf(state.calendar);
  return lunarYearBoundsAround(
    range,
    yearNumber(state.year) || range.firstWholeYear,
  );
};

const DIRECTIONS: readonly { value: Direction; label: string }[] = [
  { value: "fortnight", label: "From the fortnight" },
  { value: "iso", label: "From an ISO date" },
];
const HALF_OPTIONS: readonly SelectOption[] = HALVES.map(({ half, label }) => ({
  value: half,
  label,
}));

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const setAttrs = (active: boolean): SafeHtml =>
  html`data-active="${String(active)}" ${active ? "" : html`inert`}`;

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates and the dial are drawn with no reading here, without the library;
 * `mount` draws every result.
 */
export function renderWaxingAndWaningDatesTemplate(
  idPrefix: string,
  args: WaxingAndWaningDatesArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A day, written two ways", level: 3 },
    html`<div class="${styles.controls}">${openingCells(id, matchPreset(state), state.calendar)}${field(
      {
        id: id("from"),
        label: "Direction",
        control: ({ id: cid }) =>
          select({ id: cid, options: DIRECTIONS, value: state.from }),
      },
    )}<div class="${styles.stack}"
      ><div class="${styles.set}" data-set="fortnight" ${setAttrs(state.from === "fortnight")}
        >${yearControl({
          id,
          label: calendarOf(state.calendar).yearLabel,
          sliderLabel: "Year slider",
          year: state.year,
          bounds: boundsOf(state),
        })}${field({
          id: id("month"),
          label: "Month code",
          control: ({ id: cid }) =>
            select({
              id: cid,
              options: monthCodeOptions([], state.monthCode),
              value: state.monthCode,
            }),
        })}${field({
          id: id("half"),
          label: "Half",
          control: ({ id: cid }) =>
            select({ id: cid, options: HALF_OPTIONS, value: state.half }),
        })}${field({
          id: id("fortnight-day"),
          label: "Fortnight day",
          control: ({ id: cid }) =>
            textInput({
              id: cid,
              value: state.fortnightDay,
              inputMode: "numeric",
              autocomplete: "off",
              spellcheck: false,
            }),
        })}</div
      ><div class="${styles.set}" data-set="iso" ${setAttrs(state.from === "iso")}
        >${field({
          id: id("date"),
          label: "ISO date",
          control: ({ id: cid }) => dateInput({ id: cid, value: state.date }),
        })}</div
      ></div
    ></div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading: "2. The month, a cell for each day",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(dayPlates(null, BLANK_GHOSTS)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<p class="${styles.line}" id="${id("note")}">${noteLine(null, BLANK_GHOSTS, state.monthCode)}</p>${monthDial(
        id("dial"),
        null,
      )}<p class="${styles.line}" id="${id("holy")}">${holyDayNote(state.calendar)}</p><div id="${id("links")}">${linksOf(null)}</div>`,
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
    { name: WIDGET_NAME, label: "Waxing and Waning Dates", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}
