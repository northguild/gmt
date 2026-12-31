/**
 * One Day, Two Kurup's markup: the date controls, the two counts' plates and month, who keeps
 * each and the calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `one-day-two-kurup-mount.ts` wires it.
 */
import {
  KURUP_USERS,
  RULE_NOTE,
  SPELLING_NOTE,
  SUNSET_NOTE,
} from "~/data/javanese-names";
import { TWO_KURUP_PRESETS } from "~/data/one-day-two-kurup-presets";
import {
  html,
  idScope,
  section,
  sourceLink,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { blankMonthPage } from "~/widgets/builders/month-page";
import dayControls from "~/widgets/families/calendrical/day-controls.module.css";
import { monthTitleRow } from "~/widgets/families/calendrical/month-stepper";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  COUNT_IDENTITY,
  countKey,
  countMark,
  countSwatch,
} from "~/widgets/families/javanese/count-identity";
import { javaneseLinks } from "~/widgets/families/javanese/javanese-links";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import plateStyles from "~/widgets/families/javanese/kurup-plates.module.css";
import styles from "~/widgets/tools/one-day-two-kurup.module.css";
import { datedDayInputs } from "./dated-day-inputs";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import { KURUPS } from "./javanese-reader";
import { matchPreset, readArgs, type TwoKurupArgs } from "./one-day-two-kurup";
import { monthsOf, platesOf, sharedOf } from "./one-day-two-kurup-view";

export const WIDGET_NAME = "one-day-two-kurup";

/** The calls of one day: a conversion under each count and the weton. */
export const CALL_LINES = 3;

const dayInputs = datedDayInputs({
  matchPreset,
  options: presetChoices(CUSTOM_PRESET_ID, TWO_KURUP_PRESETS),
  heading: "1. Choose a day",
  dateLabel: "Day",
  unit: "day",
});

const KEY_ITEMS = [
  { ...countKey("asapon"), words: "Asapon, upper number" },
  { ...countKey("aboge"), words: "Aboge, lower number" },
  { mark: countMark("asapon", 1, { begins: true }), words: "A month begins" },
];

const uses = (id: (name: string) => string): SafeHtml =>
  section(
    { id: id("users"), heading: "3. Who uses each count", level: 3 },
    html`<div class="${styles.uses}">${KURUPS.map((kurup) => {
      const { text, links } = KURUP_USERS[kurup];
      return html`<div class="${styles.use}" data-count="${kurup}"
        ><p class="${styles.name}">${countSwatch(kurup)}${COUNT_IDENTITY[kurup].name}</p
        ><p>${text}</p
        ><p>${links.map(
          ({ href, text: body }) => html`${sourceLink({ href, body })} `,
        )}</p></div
      >`;
    })}</div>`,
  );

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. Plates, month and calls
 * are drawn with no result, without the library; `mount` draws every result. The reader's own day
 * is never baked into the server's page.
 */
export function renderOneDayTwoKurupTemplate(
  idPrefix: string,
  args: TwoKurupArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const { date } = readArgs(args, "");
  const month = html`<div class="${styles.calendar}"
    >${monthTitleRow({ id, title: "Month" })}<div class="${styles.lines}" id="${id("spans")}">${monthsOf(null, null)}</div
    ><div id="${id("month")}">${blankMonthPage("grid", { titled: false })}</div
    >${chartKey(KEY_ITEMS)}</div>`;

  const reading = section(
    { id: id("reading"), heading: "2. The same day in both counts", level: 3 },
    holidayFrame(
      html`<div class="${plateStyles.pair}" id="${id("plates")}" data-gate="hold"
        >${signalPlates(platesOf(null))}</div
      ><div id="${id("sentence")}" role="status"></div
      ><div id="${id("shared")}">${sharedOf(null)}</div
      >${month}`,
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
      links: javaneseLinks("one-day-two-kurup"),
    })}`,
  );
}
