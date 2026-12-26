/**
 * The Printed Bangla Date Check's markup: the controls, the answer section and the calls, from kit
 * builders only, with ids from `idScope(idPrefix)`. `printed-bangla-date-check-mount.ts` wires it.
 */
import { MONTH_CHOICES } from "~/data/bangla-calendar";
import {
  CUSTOM_PRESET_ID,
  PRINTED_PRESETS,
} from "~/data/printed-bangla-date-check-presets";
import {
  field,
  html,
  idScope,
  section,
  textInput,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { dateInput } from "~/widgets/builders/date-input";
import { presetDateFields } from "~/widgets/families/calendrical/calendar-date-fields";
import { isoPlates } from "~/widgets/families/bangla/rule-plates";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { callsSection } from "~/widgets/families/yearly/calls-frame";
import layout from "~/widgets/families/calendrical/tool-controls.module.css";
import styles from "~/widgets/tools/printed-bangla-date-check.module.css";
import {
  matchPreset,
  readArgs,
  type PrintedBanglaDateCheckArgs,
} from "./printed-bangla-date-check";
import {
  answerLine,
  KEY_ITEMS,
  lanesContent,
  linksOf,
  platesOf,
} from "./printed-bangla-date-check-view";

export const WIDGET_NAME = "printed-bangla-date-check";

const DATE_ERROR = "⟨ NO SIGNAL — date refused ⟩";

/** The ISO date field's own error, in a slot that is always laid out. */
export function dateError(refused: boolean): SafeHtml {
  return reservedText({
    text: refused ? DATE_ERROR : "",
    state: refused ? "signal" : "off",
    samples: [DATE_ERROR],
    wrap: true,
  });
}

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, PRINTED_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, strip and calls
 * are drawn with no result, without the library; `mount` draws every result.
 */
export function renderPrintedBanglaDateCheckTemplate(
  idPrefix: string,
  args: PrintedBanglaDateCheckArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const errorId = id("date-error");
  const preset = matchPreset(state);

  const inputs = section(
    { id: id("input"), heading: "1. What the paper says", level: 3 },
    html`<div class="${layout.controls}">${presetDateFields({
      cellClass: layout.wide,
      preset,
      presets: PRESET_OPTIONS,
      months: MONTH_CHOICES,
      id,
      monthCode: state.monthCode,
      day: state.day,
      year: field({
        id: id("year"),
        label: "Bangla year",
        control: ({ id: cid }) =>
          textInput({
            id: cid,
            value: state.year,
            inputMode: "numeric",
            autocomplete: "off",
            spellcheck: false,
            maxLength: 7,
          }),
      }),
    })}<div class="${layout.wide}">${field({
      id: id("date"),
      label: "ISO date on the paper (optional)",
      /* Only a preset's date is rendered: a date field blanks a date that does not exist, which
         would read as the reader clearing it. `mount` keeps and refuses a link's own text. */
      control: ({ id: cid }) =>
        dateInput({
          id: cid,
          value: preset === CUSTOM_PRESET_ID ? "" : state.date,
          describedBy: errorId,
        }),
    })}<p class="${styles.error}" id="${errorId}" aria-live="polite">${dateError(false)}</p></div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The three rules", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${isoPlates.frame(platesOf(null))}</div
      ><div id="${id("answer")}" class="${styles.answer}" role="status">${answerLine(null)}</div
      ><div id="${id("chart")}" class="${layout.slot}">${lanesPager({
        id: id("lanes"),
        label: "Lane",
        ...lanesContent(null, String),
      })}</div>${chartKey(KEY_ITEMS)}<div id="${id("links")}">${linksOf(null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(
    id,
    layout.slot,
    6,
    "Every call behind the answer",
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "Printed Bangla Date Check",
      scope: idPrefix,
    },
    html`${inputs}${reading}${calls}`,
  );
}
