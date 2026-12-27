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
} from "~/data/javanese-month-starts-presets";
import {
  disclosure,
  html,
  idScope,
  link,
  section,
  srOnly,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { checkedField } from "~/widgets/families/calendrical/checked-field";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { compareSection } from "~/widgets/families/calendrical/year-cells";
import { criterionFields } from "~/widgets/families/crescent/criterion-fields";
import { heldText } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import styles from "~/widgets/tools/javanese-month-starts.module.css";
import { MAX_CALL_LINES } from "./crescent-tool-view";
import { isOwnCriterion } from "./crescent-state";
import {
  CUSTOM_PRESET_ID,
  DEFAULT_MONTH,
  matchPreset,
  readArgs,
  type FilledState,
  type JavaneseMonthStartsArgs,
} from "./javanese-month-starts-state";
import { AGREEMENT_SIZERS, MOVES_SIZERS } from "./javanese-month-starts-text";
import {
  FIELD_ERRORS,
  FIELD_MONTH_SIZERS,
  fieldMonthText,
  startKey,
  startLanes,
} from "./javanese-month-starts-view";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "javanese-month-starts";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, JAVANESE_STARTS_PRESETS);

export const RULE_TOGGLE = "rule-toggle";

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

  const inputs = compareSection({
    id,
    cellClass: styles.wide!,
    preset: matchPreset(state),
    options: PRESET_OPTIONS,
    year: state.year,
    label: "Javanese year",
    bounds: YEAR_BOUNDS,
    gridClass: styles.controls!,
    rest: html`<div class="${styles.wide}">${disclosure({
      id: id(RULE_TOGGLE),
      label: "Change the rule",
      flow: true,
      open: isOwnCriterion(state.criterion, OPENING_EXAMPLE),
      children: html`<div id="${id("rule")}">${criterionFields({
        id,
        legend: "The Islamic rule",
        examples: CRESCENT_EXAMPLES,
        state: state.criterion,
      })}</div>`,
    })}</div><div class="${styles.wide}">${checkedField({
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
    })}<p class="${styles.note}">A date refused here can still be announced when the start of the month before was announced too. ${link({ href: encodeWidgetPermalink("announced-month-start", {}), body: "Check that in Announced Month Start" })}.</p></div>`,
  });

  const reading = section(
    { id: id("reading"), heading: "2. When each month starts", level: 3 },
    holidayFrame(
      html`<div id="${id("key")}">${startKey(state.criterion)}</div><div class="${styles.slot}" id="${id("lanes-slot")}">${lanesPager(
        {
          id: id("lanes"),
          label: "The month shown",
          start: state.month,
          ...startLanes(state, null),
        },
      )}</div><p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p>${heldText(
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
      slotClass: styles.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the month shown",
      notes: [RULE_NOTE, SUNSET_NOTE, EXAMPLE_NOTE, PREDICTION_NOTE],
      links: [
        {
          text: "Read one date under both counts in One Day, Two Kurup",
          href: encodeWidgetPermalink("one-day-two-kurup", {}),
        },
        {
          text: "Compare the Islamic rules alone in Crescent Month Starts",
          href: encodeWidgetPermalink("crescent-month-starts", {}),
        },
        {
          text: "Check an announced date in Announced Month Start",
          href: encodeWidgetPermalink("announced-month-start", {}),
        },
      ],
    })}`,
  );
}
