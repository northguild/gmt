/**
 * Buddhist Year Check's markup: the controls, the reading section and the sentences the page
 * always shows, from kit builders only, with ids from `idScope(idPrefix)`.
 * `buddhist-year-check-mount.ts` wires it.
 */
import { BUDDHIST_YEAR_PRESETS } from "~/data/buddhist-year-check-presets";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import {
  button,
  buttonRow,
  field,
  html,
  idScope,
  section,
  textInput,
  toolLinks,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { scanLanes } from "~/widgets/families/calendrical/scan-lanes";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { yearStepper } from "~/widgets/families/holiday/year-stepper";
import { numberInput } from "~/widgets/families/timescale/number-input";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { range } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/buddhist-year-check.module.css";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  type BuddhistYearArgs,
} from "./buddhist-year-check-state";
import {
  changeLines,
  lanesContent,
  yearKey,
  yearPlates,
} from "./buddhist-year-check-view";
import { readersYear, slidingBounds } from "./year-input";
import { pageHref } from "./site";

export const WIDGET_NAME = "buddhist-year-check";

const LAST_YEAR = 275759;
const YEAR_SPAN = 100;
/** The days of a leap year: the slider's length until the mount reads the year's own. */
const LONGEST_YEAR = 366;

export const LANE_ORDER_NOTE =
  "The three calendars are listed in alphabetical order: Khmer, Lao, Thai.";

export const PRINTED_NOTE =
  "Year numbers follow each country's printed calendar.";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, BUDDHIST_YEAR_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no date the field is
 * blank until the mount writes the reader's today. The plates and lanes are drawn with no reading
 * here, without the library; `mount` draws every result.
 */
export function renderBuddhistYearTemplate(
  idPrefix: string,
  args: BuddhistYearArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const date =
    args.date ??
    BUDDHIST_YEAR_PRESETS.find((p) => p.id === args.preset)?.date ??
    "";

  const inputs = section(
    { id: id("input"), heading: "1. A day", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset({ date }),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("date"),
      label: "Date (ISO)",
      control: ({ id: cid }) =>
        textInput({
          id: cid,
          value: date,
          autocomplete: "off",
          spellcheck: false,
        }),
    })}${yearStepper({
      id: id("year"),
      label: "Year (ISO)",
      value: "",
      ...slidingBounds(readersYear(), YEAR_SPAN, { min: 1, max: LAST_YEAR }),
      prevLabel: "Previous year",
      nextLabel: "Next year",
    })}${field({
      id: id("day"),
      label: "Day of the year",
      control: ({ id: cid }) =>
        numberInput({
          id: cid,
          value: "",
          min: 1,
          max: LONGEST_YEAR,
          step: 1,
        }),
    })}<div class="${styles.wide}">${range({
      id: id("day-slider"),
      label: "Day slider",
      min: 1,
      max: LONGEST_YEAR,
      step: 1,
      value: 1,
      valueText: "Day 1",
      ends: ["1", String(LONGEST_YEAR)],
    })}</div><div class="${styles.wide}">${buttonRow(
      html`${button({ id: id("change-prev"), label: "Previous change" })}${button({ id: id("change-next"), label: "Next change" })}`,
    )}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The year number on this day", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(yearPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("lines")}">${changeLines(null, null)}</div><div id="${id("lanes-slot")}">${scanLanes(
        {
          scanId: id("scan"),
          lanesId: id("lanes"),
          ...lanesContent(null, null, null),
        },
      )}</div>${yearKey()}<p class="${styles.note}">${LANE_ORDER_NOTE}</p><p class="${styles.note}">${PRINTED_NOTE}</p><p class="${styles.note}">${HOLY_DAY_NOTE}</p>${toolLinks(
        {
          label: "More on these calendars",
          links: [
            {
              text: "Calendar systems",
              href: pageHref("/guides/core-date-operations/calendar-systems/"),
            },
            {
              text: "Calendrical Converter",
              href: pageHref("/tools/calendrical-converter/"),
            },
          ],
        },
      )}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Buddhist Year Check", scope: idPrefix },
    html`${inputs}${reading}`,
  );
}
