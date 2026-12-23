/**
 * Holy Day Across Three Calendars' markup: the controls, the reading section and the sentences the
 * page always shows, from kit builders only, with ids from `idScope(idPrefix)`.
 * `holy-day-across-three-calendars-mount.ts` wires it.
 */
import {
  HOLY_DAYS,
  HOLY_DAY_PRESETS,
  HOLY_MONTH_CODES,
  OTHER_DAY,
} from "~/data/holy-day-across-three-calendars-presets";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import {
  button,
  buttonRow,
  field,
  html,
  idScope,
  section,
  select,
  textInput,
  toolLinks,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { yearStepper } from "~/widgets/families/holiday/year-stepper";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import styles from "~/widgets/tools/holy-day-across-three-calendars.module.css";
import {
  CUSTOM_PRESET_ID,
  matchPreset,
  readArgs,
  type HolyDayArgs,
} from "./holy-day-across-three-calendars-state";
import {
  apartLine,
  datePlates,
  holyKey,
  lanesContent,
} from "./holy-day-across-three-calendars-view";
import { readersYear, slidingBounds } from "./year-input";
import { pageHref } from "./site";

export const WIDGET_NAME = "holy-day-across-three-calendars";

/** The first year the Khmer calendar has a date in, the earliest of the three. */
const FIRST_YEAR = 1913;
const LAST_YEAR = 275759;
const YEAR_SPAN = 100;

export const PUBLISHED_EXCEPTION =
  "In 1995, 1996 and 1997 the published Thai calendar starts the lunar year one day before the general rule.";

export const LANE_ORDER_NOTE =
  "The three calendars are listed in alphabetical order: Khmer, Lao, Thai.";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, HOLY_DAY_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The plates and lanes are
 * drawn with no reading here, without the library; `mount` draws every result.
 */
export function renderHolyDayTemplate(
  idPrefix: string,
  args: HolyDayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const other = state.day === OTHER_DAY;
  const lanes = lanesContent(null, null, state.day);

  const inputs = section(
    { id: id("input"), heading: "1. A holy day and a year", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("day"),
      label: "Day",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: state.day,
          options: [
            ...HOLY_DAYS.map((d) => ({ value: d.id, label: d.label })),
            { value: OTHER_DAY, label: "Another day" },
          ],
        }),
    })}<div id="${id("other")}" class="${styles.other}" ${other ? "" : html`hidden`}>${field(
      {
        id: id("month-code"),
        label: "Month code",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: state.monthCode,
            options: HOLY_MONTH_CODES.map((c) => ({ value: c, label: c })),
          }),
      },
    )}${field({
      id: id("day-of-month"),
      label: "Day of the month",
      control: ({ id: cid }) =>
        textInput({
          id: cid,
          value: state.dayOfMonth,
          inputMode: "numeric",
          autocomplete: "off",
          spellcheck: false,
        }),
    })}</div>${yearStepper({
      id: id("year"),
      label: "Year (ISO)",
      value: state.year,
      ...slidingBounds(readersYear(), YEAR_SPAN, {
        min: FIRST_YEAR,
        max: LAST_YEAR,
      }),
      prevLabel: "Previous year",
      nextLabel: "Next year",
    })}<div class="${styles.wide}">${buttonRow(
      html`${button({ id: id("differ-prev"), label: "Previous year in which the dates differ" })}${button({ id: id("differ-next"), label: "Next year in which the dates differ" })}`,
    )}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The date in each country", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(datePlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("apart")}">${apartLine(null, null)}</div><div id="${id("lanes-slot")}">${lanesPager(
        { id: id("lanes"), label: "The calls for each country", ...lanes },
      )}</div>${holyKey()}<p class="${styles.note}">${LANE_ORDER_NOTE}</p><p class="${styles.note}">${PUBLISHED_EXCEPTION}</p><p class="${styles.note}">${HOLY_DAY_NOTE}</p>${toolLinks(
        {
          label: "More on these calendars",
          links: [
            {
              text: "Month codes",
              href: pageHref("/tools/waxing-and-waning-dates/#month-codes"),
            },
          ],
        },
      )}`,
      { gate: "frame" },
    ),
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "Holy Day Across Three Calendars",
      scope: idPrefix,
    },
    html`${inputs}${reading}`,
  );
}
