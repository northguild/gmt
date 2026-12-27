/**
 * One Day, Two Kurup's markup: the date controls, the two counts with their drawing, who keeps
 * each and the calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `one-day-two-kurup-mount.ts` wires it.
 */
import {
  KURUP_NAMES,
  KURUP_USERS,
  RULE_NOTE,
  SPELLING_NOTE,
  SUNSET_NOTE,
} from "~/data/javanese-names";
import { TWO_KURUP_PRESETS } from "~/data/one-day-two-kurup-presets";
import {
  html,
  idScope,
  link,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { quietNote } from "~/widgets/families/calendrical/quiet-note";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import styles from "~/widgets/tools/one-day-two-kurup.module.css";
import { datedDayInputs } from "./dated-day-inputs";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import { KURUPS } from "./javanese-reader";
import { matchPreset, readArgs, type TwoKurupArgs } from "./one-day-two-kurup";
import {
  DRAWING_KEY,
  drawingOf,
  platesOf,
  SHORT_NOTE,
  twoKurupPlates,
} from "./one-day-two-kurup-view";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "one-day-two-kurup";

/** The calls of one day: a conversion under each count and the weton. */
export const CALL_LINES = 3;

/** The last place of the longest civil month. */
const LAST_DAY_PLACE = 30;

const dayInputs = datedDayInputs({
  matchPreset,
  options: presetChoices(CUSTOM_PRESET_ID, TWO_KURUP_PRESETS),
  day: {
    label: "Day of the month",
    max: LAST_DAY_PLACE,
    value: 0,
    ends: ["First day", "Last day"],
  },
});

const uses = (id: (name: string) => string): SafeHtml =>
  section(
    { id: id("users"), heading: "3. Who uses each count", level: 3 },
    html`${KURUPS.map((kurup) => {
      const { text, links } = KURUP_USERS[kurup];
      return html`<p class="${styles.use}">${KURUP_NAMES[kurup]}: ${text}${links.map(
        ({ href, text: body }) => html` ${link({ href, body })}`,
      )}</p>`;
    })}`,
  );

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, drawing and calls
 * are drawn with no result, without the library; `mount` draws every result. The reader's own day
 * is never baked into the server's page.
 */
export function renderOneDayTwoKurupTemplate(
  idPrefix: string,
  args: TwoKurupArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const { date } = readArgs(args, "");

  const reading = section(
    { id: id("reading"), heading: "2. The same day in both", level: 3 },
    holidayFrame(
      html`<div id="${id("plates")}" data-gate="hold">${twoKurupPlates.frame(platesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div id="${id("chart")}" class="${dayControls.slot}" data-gate="hold">${drawingOf(null, null)}</div
      >${chartKey(DRAWING_KEY)}${quietNote(SHORT_NOTE)}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "One Day, Two Kurup", scope: idPrefix },
    html`${dayInputs(id, args, date)}${reading}${uses(id)}${toolFooter({
      id,
      slotClass: dayControls.slot!,
      maxCallLines: CALL_LINES,
      callsLabel: "Every call behind the chosen day",
      callsHeading: "4. The calls for this day",
      notes: [SUNSET_NOTE, RULE_NOTE, SPELLING_NOTE],
      links: [
        {
          text: "Javanese Month Starts",
          href: encodeWidgetPermalink("javanese-month-starts", {}),
        },
        {
          text: "The Eight-Year Windu",
          href: encodeWidgetPermalink("eight-year-windu", {}),
        },
        {
          text: "Weton Wheel",
          href: encodeWidgetPermalink("weton-wheel", {}),
        },
      ],
    })}`,
  );
}
