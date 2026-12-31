/**
 * Where 29 February Goes' markup: the controls, the lanes and pages, and the calls, from kit
 * builders only, with ids from `idScope(idPrefix)`. `where-29-february-goes-mount.ts` wires it.
 */
import { onwardLinks } from "./onward-links";
import {
  CUSTOM_PRESET_ID,
  LEAP_PRESETS,
} from "~/data/where-29-february-goes-presets";
import {
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { lanesPager } from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { yearControl } from "~/widgets/families/yearly/year-control";
import styles from "~/widgets/tools/where-29-february-goes.module.css";
import {
  matchPreset,
  readArgs,
  type Where29FebruaryGoesArgs,
} from "./where-29-february-goes";
import { LANES } from "./where-29-february-goes-lib";
import {
  answerOf,
  captionOf,
  KEY_ITEMS,
  lanesContent,
  linksOf,
} from "./where-29-february-goes-view";

export const WIDGET_NAME = "where-29-february-goes";

/** The slider's low end is at or before the year this far back; it spans twice as far. */
export const YEAR_SPAN = 48;
/** The years one slider step moves. */
const YEAR_STEP = 4;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, LEAP_PRESETS);

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Lanes, pages and calls
 * are drawn with no result, without the library; `mount` draws every result. The reader's own
 * year is never baked into the server's page.
 */
export function renderWhere29FebruaryGoesTemplate(
  idPrefix: string,
  args: Where29FebruaryGoesArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const { year } = readArgs(args, "");

  const inputs = section(
    { id: id("input"), heading: "1. A year", level: 3 },
    html`<div class="${dayControls.controls}">${presetCell({
      id,
      cellClass: dayControls.wide,
      value: matchPreset(year),
      options: PRESET_OPTIONS,
    })}${yearControl({
      id,
      label: "Year",
      sliderLabel: "Year slider",
      year,
      step: YEAR_STEP,
      span: YEAR_SPAN,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Where the day lands", level: 3 },
    holidayFrame(
      html`<div id="${id("answer")}" class="${styles["answer"]!}" data-gate="hold">${answerOf(null)}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div id="${id("caption")}" class="${styles["caption"]!}" data-gate="hold">${captionOf(null)}</div
      ><div id="${id("chart")}" class="${dayControls.slot} ${styles["chart"]!}">${lanesPager(
        {
          id: id("lanes"),
          label: "Calendar",
          ...lanesContent(LANES, null, String),
        },
      )}</div>${chartKey(KEY_ITEMS)}<div id="${id("links")}">${linksOf(null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: dayControls.slot,
    maxCallLines: 3,
    callsLabel: "Every call behind the open page",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Where 29 February Goes", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}
