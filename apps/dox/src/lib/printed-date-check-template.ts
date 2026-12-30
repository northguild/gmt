/**
 * A printed date check's markup: the controls, the answer section and the calls, from kit
 * builders only, with ids from `idScope(idPrefix)`. `printed-date-check-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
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
import {
  lanesPager,
  type LanesPagerContent,
} from "~/widgets/families/calendrical/lanes-pager";
import styles from "~/widgets/families/calendrical/printed-date-check.module.css";
import layout from "~/widgets/families/calendrical/tool-controls.module.css";
import type { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import type {
  PrintedArgs,
  PrintedPreset,
  PrintedState,
} from "./printed-date-check";
import { signalText } from "./calendrical-text";

const DATE_ERROR = signalText("date refused");

/** The ISO date field's own error, in a slot that is always laid out. */
export function dateError(refused: boolean): SafeHtml {
  return reservedText({
    text: refused ? DATE_ERROR : "",
    state: refused ? "signal" : "off",
    samples: [DATE_ERROR],
    wrap: true,
  });
}

/** What a tool's markup and its mount both need. */
export interface PrintedMarkup<Facts> {
  /** The widget's slug. */
  widget: string;
  months: Parameters<typeof presetDateFields>[0]["months"];
  plates: ReturnType<typeof variantPlates>;
  view: {
    platesOf(
      facts: Facts | null,
    ): Parameters<ReturnType<typeof variantPlates>["frame"]>[0];
    answerLine(facts: Facts | null): SafeHtml;
    keyItems: Parameters<typeof chartKey>[0];
    lanesContent(
      facts: Facts | null,
      labelOf: (iso: string) => string,
    ): LanesPagerContent;
  };
  linksOf(facts: Facts | null): SafeHtml;
  /** The calls the frame holds: a build and a reading per variant. */
  callLines: number;
}

interface PrintedTemplateConfig<Facts> extends PrintedMarkup<Facts> {
  label: string;
  yearLabel: string;
  /** The answer section's heading. */
  readingHeading: string;
  customId: string;
  presets: readonly PrintedPreset[];
  readArgs(args: PrintedArgs): PrintedState;
  matchPreset(state: PrintedState): string;
}

function markup<Facts>(
  config: PrintedTemplateConfig<Facts>,
  idPrefix: string,
  args: PrintedArgs,
): SafeHtml {
  const id = idScope(idPrefix);
  const state = config.readArgs(args);
  const errorId = id("date-error");
  const preset = config.matchPreset(state);

  const inputs = section(
    { id: id("input"), heading: "1. What the paper says", level: 3 },
    html`<div class="${layout.controls}">${presetDateFields({
      cellClass: layout.wide,
      preset,
      presets: presetChoices(config.customId, config.presets),
      months: config.months,
      id,
      monthCode: state.monthCode,
      day: state.day,
      year: field({
        id: id("year"),
        label: config.yearLabel,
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
          value: preset === config.customId ? "" : state.date,
          describedBy: errorId,
        }),
    })}<p class="${styles.error}" id="${errorId}" aria-live="polite">${dateError(false)}</p></div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: config.readingHeading, level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${config.plates.frame(config.view.platesOf(null))}</div
      ><div id="${id("answer")}" class="${styles.answer}" role="status">${config.view.answerLine(null)}</div
      ><div id="${id("chart")}" class="${layout.slot}">${lanesPager({
        id: id("lanes"),
        label: "Lane",
        ...config.view.lanesContent(null, String),
      })}</div>${chartKey(config.view.keyItems)}<div id="${id("links")}">${config.linksOf(null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: layout.slot,
    maxCallLines: config.callLines,
    callsLabel: "Every call behind the answer",
    links: onwardLinks(config.widget),
  });

  return widget(
    {
      name: config.widget,
      label: config.label,
      scope: idPrefix,
    },
    html`${inputs}${reading}${calls}`,
  );
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, strip and calls
 * are drawn with no result, without the library; `mount` draws every result.
 */
export function printedDateTemplate<Facts>(
  config: PrintedTemplateConfig<Facts>,
) {
  return (idPrefix: string, args: PrintedArgs = {}): SafeHtml =>
    markup(config, idPrefix, args);
}
