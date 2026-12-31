/**
 * The Bangla Rule Split's markup: the controls, the reading section and the calls, from kit
 * builders only, with ids from `idScope(idPrefix)`. `bangla-rule-split-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  SPLIT_PRESETS,
  CUSTOM_PRESET_ID,
} from "~/data/bangla-rule-split-presets";
import {
  field,
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { dateInput } from "~/widgets/builders/date-input";
import { banglaPlates } from "~/widgets/families/bangla/rule-plates";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import { range } from "~/widgets/primitives/range/range";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import {
  matchPreset,
  readArgs,
  type BanglaRuleSplitArgs,
} from "./bangla-rule-split";
import {
  KEY_ITEMS,
  lanesContent,
  linksOf,
  platesOf,
} from "./bangla-rule-split-view";

export const WIDGET_NAME = "bangla-rule-split";

/** How far each end of the year slider is from the year shown. */
export const YEAR_SPAN = 50;
/** The last day of a leap year, counted from 0: the slider's end until the mount reads a year. */
const LAST_DAY = 365;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, SPLIT_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, lanes and calls
 * are drawn with no result, without the library; `mount` draws every result. The reader's own day
 * is never baked into the server's page.
 */
export function renderBanglaRuleSplitTemplate(
  idPrefix: string,
  args: BanglaRuleSplitArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const { date } = readArgs(args, "");

  const inputs = section(
    { id: id("input"), heading: "1. A day", level: 3 },
    html`<div class="${dayControls.controls}">${presetCell({
      id,
      cellClass: dayControls.wide,
      value: matchPreset(date),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("date"),
      label: "ISO date",
      control: ({ id: cid }) => dateInput({ id: cid, value: date }),
    })}${yearControl({
      id,
      label: "ISO year",
      sliderLabel: "ISO year slider",
      year: "",
      span: YEAR_SPAN,
    })}<div class="${dayControls.wide}">${range({
      id: id("day"),
      label: "Day",
      min: 0,
      max: LAST_DAY,
      step: 1,
      value: 0,
      valueText: "–",
      ends: ["1 Jan", "31 Dec"],
    })}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The three rules", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${banglaPlates.frame(platesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div id="${id("chart")}" class="${dayControls.slot}">${lanesPager({
        id: id("lanes"),
        label: "Rule",
        ...lanesContent(null, null, String),
      })}</div>${chartKey(KEY_ITEMS)}<div id="${id("links")}">${linksOf(null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: dayControls.slot,
    maxCallLines: 3,
    callsLabel: "Every call behind the shown day",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Bangla Rule Split", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}
