/**
 * Galungan Across the Years' markup: the day of the cycle, the first year, the eight years and the
 * calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `galungan-across-the-years-mount.ts` wires it.
 */
import { HOLY_DAY_PRESETS } from "~/data/galungan-across-the-years-presets";
import {
  SPELLING_NOTE,
  SUNRISE_NOTE,
  WEEKDAYS,
  WUKU,
} from "~/data/pawukon-names";
import {
  field,
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { select } from "~/widgets/builders/select";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { besidePickedPanel } from "~/widgets/families/calendrical/picked-panel";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { yearControl } from "~/widgets/families/yearly/year-control";
import layout from "~/widgets/families/calendrical/tool-controls.module.css";
import styles from "~/widgets/tools/galungan-across-the-years.module.css";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import {
  MAX_CALL_LINES,
  matchPreset,
  readArgs,
  type PawukonDayArgs,
} from "./galungan-across-the-years";
import {
  CALENDAR_LABEL,
  holyDayKey,
  holyDayPlates,
  namedLines,
  pickedMonth,
  yearCalendar,
} from "./galungan-across-the-years-view";
import { encodeWidgetPermalink } from "./widget-permalink";
import { readersYear, sliderRange, yearNumber } from "./year-input";

export const WIDGET_NAME = "galungan-across-the-years";

/** The slider's ends: round the year typed, or round the reader's. */
export const yearBounds = (year: string) => {
  const typed = yearNumber(year);
  return sliderRange(Number.isNaN(typed) ? readersYear() : typed);
};

const options = (named: typeof WUKU | typeof WEEKDAYS) =>
  named.entries.map(({ code }) => ({
    value: String(code),
    label: (named as typeof WUKU).textOf(code),
  }));

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library. The reader's own year is never baked into the
 * server's page.
 */
export function renderGalunganAcrossTheYearsTemplate(
  idPrefix: string,
  args: PawukonDayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, "");

  const pick = (
    name: "wuku" | "weekday",
    label: string,
    named: typeof WUKU | typeof WEEKDAYS,
    value: number,
  ): SafeHtml =>
    field({
      id: id(name),
      label,
      control: ({ id: cid }) =>
        select({ id: cid, options: options(named), value: String(value) }),
    });

  const inputs = section(
    { id: id("input"), heading: "1. Choose a day of the cycle", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: layout.wide!,
      value: matchPreset(state, ""),
      options: presetChoices(CUSTOM_PRESET_ID, HOLY_DAY_PRESETS),
    })}${pick("wuku", "Wuku", WUKU, state.wuku)}${pick(
      "weekday",
      "Day of the week",
      WEEKDAYS,
      state.dayOfWeek,
    )}${yearControl({
      id,
      label: "First year",
      sliderLabel: "Year slider",
      year: state.firstYear,
      bounds: yearBounds(state.firstYear),
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Eight years", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(holyDayPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${holyDayKey()}${besidePickedPanel({
        id,
        calendar: html`<div
          class="${styles.years}"
          id="${id("years")}"
          role="group"
          aria-label="${CALENDAR_LABEL}"
          data-gate="grid"
        >${yearCalendar(null)}</div>`,
        previous: "Previous date shown",
        next: "Next date shown",
        lines: namedLines(undefined),
        body: {
          name: "month",
          className: styles.page!,
          content: pickedMonth(null, ""),
        },
      })}`,
      { gate: "frame" },
    ),
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "Galungan Across the Years",
      scope: idPrefix,
    },
    html`${inputs}${reading}${toolFooter({
      id,
      slotClass: layout.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the picked date",
      notes: [SPELLING_NOTE, SUNRISE_NOTE],
      links: [
        {
          text: "See this date in Pawukon Cycle Map",
          href: encodeWidgetPermalink("pawukon-cycle-map", {}),
        },
        {
          text: "See this date in Ten Weeks Side by Side",
          href: encodeWidgetPermalink("ten-weeks-side-by-side", {}),
        },
        {
          text: "Find a birthday in Balinese Birthday",
          href: encodeWidgetPermalink("balinese-birthday", {}),
        },
      ],
    })}`,
  );
}
