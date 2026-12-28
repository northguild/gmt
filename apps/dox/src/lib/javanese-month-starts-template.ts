/**
 * The markup Javanese Month Starts is rendered as, seeded with the arguments so the first paint
 * shows them. No date is drawn here: the mount reads every one from the library.
 */
import {
  CRESCENT_EXAMPLES,
  EXAMPLE_NOTE,
  PREDICTION_NOTE,
} from "~/data/crescent-examples";
import { RULE_NOTE, SUNSET_NOTE } from "~/data/javanese-names";
import {
  JAVANESE_STARTS_PRESETS,
  OPENING_EXAMPLE,
  YEAR_BOUNDS,
  openingNote,
} from "~/data/javanese-month-starts-presets";
import {
  button,
  chevron,
  disclosure,
  html,
  idScope,
  link,
  section,
  srOnly,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { pager } from "~/widgets/builders/pager";
import { checkedField } from "~/widgets/families/calendrical/checked-field";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { criterionFields } from "~/widgets/families/crescent/criterion-fields";
import { heldText } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { countKey } from "~/widgets/families/javanese/count-identity";
import { javaneseLinks } from "~/widgets/families/javanese/javanese-links";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { yearControl } from "~/widgets/families/yearly/year-control";
import plateSheet from "~/widgets/families/javanese/kurup-plates.module.css";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import styles from "~/widgets/tools/javanese-month-starts.module.css";
import { MAX_CALL_LINES } from "./crescent-tool-view";
import { isOwnCriterion } from "./crescent-state";
import { startRows, SOURCE_COUNTS } from "./javanese-month-starts-picture";
import {
  CUSTOM_PRESET_ID,
  DEFAULT_MONTH,
  matchPreset,
  readArgs,
  type FilledState,
  type JavaneseMonthStartsArgs,
  type JavaneseStartsState,
} from "./javanese-month-starts-state";
import { MONTH_CODES } from "./javanese-month-starts-read";
import { AGREEMENT_SIZERS, MOVES_SIZERS } from "./javanese-month-starts-text";
import {
  FIELD_ERRORS,
  FIELD_MONTH_SIZERS,
  fieldMonthText,
  platesOf,
  shownText,
  startPages,
} from "./javanese-month-starts-view";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "javanese-month-starts";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, JAVANESE_STARTS_PRESETS);

export const OPTIONS_TOGGLE = "options-toggle";

/** Whether the state uses what "More options" holds, so the group opens. */
export const usesOptions = (state: JavaneseStartsState): boolean =>
  state.announced !== "" || isOwnCriterion(state.criterion, OPENING_EXAMPLE);

/** The state the server draws: what the arguments say, before the reader's own date is asked. */
function served(args: JavaneseMonthStartsArgs): FilledState {
  const state = readArgs(args);
  const month = state.month ?? DEFAULT_MONTH;
  return {
    ...state,
    year: state.year ?? "",
    month,
    announcedMonth: state.announcedMonth ?? month,
  };
}

export function renderJavaneseMonthStartsTemplate(
  idPrefix: string,
  args: JavaneseMonthStartsArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = served(args);

  const jump = (name: "previous" | "next", label: string): SafeHtml =>
    button({ id: id(name), label, icon: chevron(name) });

  const options = disclosure({
    id: id(OPTIONS_TOGGLE),
    label: "More options",
    flow: true,
    open: usesOptions(state),
    children: html`<div class="${styles.options}"
      ><p>Both settings here change only the Islamic rule. Type your own values for the rule, or the announced start of the Islamic month beside the month shown below.</p
      ><div id="${id("rule")}">${criterionFields({
        id,
        legend: "The Islamic rule",
        examples: CRESCENT_EXAMPLES,
        state: state.criterion,
      })}</div
      ><div>${checkedField({
        id: id("announced"),
        label: "Announced start, typed by you",
        value: state.announcedMonth === state.month ? state.announced : "",
        errors: FIELD_ERRORS,
        name: "announced",
      })}${heldText({
        text: fieldMonthText(state, null),
        state: "ok",
        sizers: FIELD_MONTH_SIZERS,
        label: "The month of the typed date",
        gate: "hold",
      })}<p class="${styles.note}">A date refused here can still be announced when the start of the month before was announced too. ${link({ href: encodeWidgetPermalink("announced-month-start", {}), body: "Check that in Announced Month Start" })}.</p></div
    ></div>`,
  });

  const inputs = section(
    { id: id("input"), heading: "1. Choose a year", level: 3 },
    html`<div class="${dayControls.controls}">${presetCell({
      id,
      cellClass: dayControls.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
      note: openingNote,
    })}${yearControl({
      id,
      label: "Javanese year",
      sliderLabel: "Year slider",
      year: state.year,
      bounds: YEAR_BOUNDS,
      jumps: {
        previous: jump("previous", "Previous year"),
        next: jump("next", "Next year"),
      },
    })}<div class="${dayControls.wide}">${options}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. When each month starts", level: 3 },
    holidayFrame(
      html`<p class="${plateSheet.line}" id="${id("shown")}">${shownText(state)}</p
      ><div class="${plateSheet.pair}" id="${id("plates")}" data-gate="hold">${signalPlates(platesOf(state.month, null))}</div
      ><div class="${styles.chart}" id="${id("chart")}"
        >${chartKey(SOURCE_COUNTS.map(countKey))}<p class="${styles.caption}">Each mark is the day a month begins by the count it names. A mark further right is that many days later than the earliest.</p
        >${startRows(id("rows"), null)}${pager(
          "The month shown",
          startPages(state, null),
          {
            drives: id("rows"),
            named: true,
            start: MONTH_CODES.indexOf(state.month),
          },
        )}</div
      ><p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p>${heldText(
        {
          text: "",
          state: "ok",
          sizers: AGREEMENT_SIZERS,
          label: "Months that agree",
          gate: "hold",
        },
      )}${heldText({
        text: "",
        state: "ok",
        sizers: MOVES_SIZERS,
        label: "What your start moves",
        gate: "hold",
      })}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Javanese Month Starts", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({
      id,
      slotClass: dayControls.slot,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the month shown",
      notes: [RULE_NOTE, SUNSET_NOTE, EXAMPLE_NOTE, PREDICTION_NOTE],
      links: [
        ...javaneseLinks("javanese-month-starts"),
        {
          text: "Crescent Month Starts",
          href: encodeWidgetPermalink("crescent-month-starts", {}),
        },
        {
          text: "Announced Month Start",
          href: encodeWidgetPermalink("announced-month-start", {}),
        },
      ],
    })}`,
  );
}
