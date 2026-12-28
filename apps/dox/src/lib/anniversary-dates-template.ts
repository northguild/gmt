/**
 * An anniversary tool's markup: the controls, the eight years, the later dates and the calls, from
 * kit builders only, with ids from `idScope(idPrefix)`. `anniversary-dates-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  field,
  html,
  idScope,
  section,
  select,
  srOnly,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import styles from "~/widgets/families/calendrical/anniversary.module.css";
import { presetDateFields } from "~/widgets/families/calendrical/calendar-date-fields";
import layout from "~/widgets/families/calendrical/tool-controls.module.css";
import type { variantPlates } from "~/widgets/families/calendrical/variant-plates";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import {
  CUSTOM_PRESET_ID,
  LATER_CHOICES,
  type AnniversaryArgs,
  type AnniversaryPreset,
  type AnniversaryState,
} from "./anniversary-dates";
import { OVERFLOW_CHOICES } from "./overflow-choices";
import { sliderRange, yearNumber } from "./year-input";

/** How far each end of the year slider is from the year shown. */
const YEAR_SPAN = 50;

/** The slider's ends round the typed year, round `fallback` when the text is no year. */
export const yearBoundsAround =
  (fallback: number) =>
  (year: string): { min: number; max: number } => {
    const typed = yearNumber(year);
    return sliderRange(Number.isNaN(typed) ? fallback : typed, YEAR_SPAN);
  };

/** What a tool's markup and its mount both need. */
export interface AnniversaryMarkup {
  /** The widget's slug. */
  widget: string;
  months: Parameters<typeof presetDateFields>[0]["months"];
  /** The ISO date plates, one per variant. */
  plates: ReturnType<typeof variantPlates>;
  /** A set of its own for the first year's plates, where `view.platesOf` draws something else
   *  than an ISO date over its weekday. */
  first?: { plates: ReturnType<typeof variantPlates>; className: string };
  /** The plates for a calendar date, one per variant. */
  datePlates: ReturnType<typeof variantPlates>;
  yearBounds(year: string): { min: number; max: number };
  /** The calls the frame holds: a build, an add and a diff per variant. */
  callLines: number;
}

type Frame = Parameters<ReturnType<typeof variantPlates>["frame"]>[0];

interface AnniversaryTemplateConfig extends AnniversaryMarkup {
  label: string;
  yearLabel: string;
  presets: readonly AnniversaryPreset[];
  readArgs(args: AnniversaryArgs): AnniversaryState;
  matchPreset(state: AnniversaryState): string;
  view: {
    platesOf(facts: null, loaded: boolean): Frame;
    laterPlatesOf(rows: null, loaded: boolean): Frame;
    landingOf(rows: null, loaded: boolean): Frame;
  };
  /** The sentence above the two later choices. */
  note: string;
  /** The chart of the eight years, drawn with no result, and its key. */
  chart: { html(id: ReturnType<typeof idScope>): SafeHtml; key: SafeHtml };
  linksOf(state: AnniversaryState, facts: null): SafeHtml;
}

function markup(
  config: AnniversaryTemplateConfig,
  idPrefix: string,
  args: AnniversaryArgs,
): SafeHtml {
  const id = idScope(idPrefix);
  const state = config.readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A day and a first year", level: 3 },
    html`<div class="${layout.controls}">${presetDateFields({
      cellClass: layout.wide,
      preset: config.matchPreset(state),
      presets: presetChoices(CUSTOM_PRESET_ID, config.presets),
      months: config.months,
      id,
      monthCode: state.monthCode,
      day: state.day,
      year: yearControl({
        id,
        label: config.yearLabel,
        sliderLabel: `${config.yearLabel} slider`,
        year: state.year,
        bounds: config.yearBounds(state.year),
      }),
    })}</div>`,
  );

  const eight = section(
    { id: id("reading"), heading: "2. Eight years", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" class="${config.first?.className ?? ""}" data-gate="hold">${(config.first?.plates ?? config.plates).frame(config.view.platesOf(null, false))}</div
      ><div id="${id("sentence")}" role="status">${srOnly("")}</div
      ><div id="${id("chart")}" class="${layout.slot}">${config.chart.html(id)}</div>${config.chart.key}`,
      { gate: "frame" },
    ),
  );

  const later = section(
    {
      id: id("later-section"),
      heading: "3. One to four years later",
      level: 3,
    },
    holidayFrame(
      html`<p class="${styles.note}">${config.note}</p
      ><div class="${styles.later}">${field({
        id: id("later"),
        label: "Years later",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: String(state.later),
            options: LATER_CHOICES.map((n) => ({
              value: String(n),
              label: String(n),
            })),
          }),
      })}${field({
        id: id("overflow"),
        label: "If the day does not exist",
        control: ({ id: cid }) =>
          select({
            id: cid,
            value: state.overflow,
            options: [...OVERFLOW_CHOICES],
          }),
      })}</div><div id="${id("later-plates")}" data-gate="hold">${config.plates.frame(config.view.laterPlatesOf(null, false))}</div
      ><div id="${id("landing")}" data-gate="hold">${config.datePlates.frame(config.view.landingOf(null, false))}</div
      ><div id="${id("links")}">${config.linksOf(state, null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: layout.slot,
    maxCallLines: config.callLines,
    callsLabel: "Every call behind the answer",
    callsHeading: "4. The calls",
    links: onwardLinks(config.widget),
  });

  return widget(
    {
      name: config.widget,
      label: config.label,
      scope: idPrefix,
    },
    html`${inputs}${eight}${later}${calls}`,
  );
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, lanes and calls
 * are drawn with no result, without the library; `mount` draws every result.
 */
export function anniversaryTemplate(config: AnniversaryTemplateConfig) {
  return (idPrefix: string, args: AnniversaryArgs = {}): SafeHtml =>
    markup(config, idPrefix, args);
}
