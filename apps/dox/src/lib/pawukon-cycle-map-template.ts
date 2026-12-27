/**
 * The Pawukon Cycle Map's markup: the date, the two week days, the cycle and the calls, from kit
 * builders only, with ids from `idScope(idPrefix)`. `pawukon-cycle-map-mount.ts` wires it.
 */
import { CYCLE_MAP_PRESETS } from "~/data/pawukon-cycle-map-presets";
import { CYCLE_CELLS, SPELLING_NOTE, SUNRISE_NOTE } from "~/data/pawukon-names";
import {
  field,
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { chartKey } from "~/widgets/builders/chart-key";
import { select } from "~/widgets/builders/select";
import { dayGrid } from "~/widgets/families/calendrical/day-grid";
import { stepButton } from "~/widgets/families/calendrical/month-stepper";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { dayPlates } from "~/widgets/families/pawukon/day-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import styles from "~/widgets/tools/pawukon-cycle-map.module.css";
import { datedDayInputs } from "./dated-day-inputs";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import {
  MAX_CALL_LINES,
  WEEK_DAY_OPTIONS,
  matchPreset,
  readArgs,
  type CycleMapArgs,
} from "./pawukon-cycle-map";
import {
  COLUMNS,
  KEY_ITEMS,
  countLine,
  gridLabel,
  gridRows,
  shownLine,
} from "./pawukon-cycle-map-view";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "pawukon-cycle-map";

const ANY_DAY = [{ value: "", label: "Any day" }, ...WEEK_DAY_OPTIONS];

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library. The reader's own day is never baked into the
 * server's page.
 */
export function renderPawukonCycleMapTemplate(
  idPrefix: string,
  args: CycleMapArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, "");

  const inputs = datedDayInputs({
    matchPreset: () => matchPreset(state, ""),
    options: presetChoices(CUSTOM_PRESET_ID, CYCLE_MAP_PRESETS),
    day: {
      label: "Day of the cycle",
      max: CYCLE_CELLS - 1,
      value: 0,
      ends: ["1", String(CYCLE_CELLS)],
    },
  })(id, args, state.date);

  const pick = (name: "first" | "second", label: string): SafeHtml =>
    field({
      id: id(name),
      label,
      control: ({ id: cid }) =>
        select({ id: cid, options: ANY_DAY, value: state[name] }),
    });

  const picks = section(
    { id: id("picks"), heading: "2. Choose the week days", level: 3 },
    html`<div class="${styles.picks}">${pick("first", "A day of one week")}${pick(
      "second",
      "And a day of another",
    )}<div class="${styles.matches}">${stepButton({
      id: id("match-previous"),
      name: "previous",
      label: "Previous match",
    })}<span class="${styles.between}" aria-hidden="true">Match</span>${stepButton(
      {
        id: id("match-next"),
        name: "next",
        label: "Next match",
      },
    )}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "3. The cycle", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: dayPlates(null),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<p class="${styles.line}" id="${id("count")}">${countLine(null, state)}</p><div class="${styles.cycle}">${dayGrid(
        {
          part: id("grid"),
          label: gridLabel(null, state),
          columns: COLUMNS,
          rows: gridRows(null, state),
          unit: "wuku",
          anchors: [1, 10, 20, 30],
          stack: true,
        },
      )}</div><p class="${styles.line}" id="${id("shown")}">${shownLine(null)}</p>${chartKey(
        KEY_ITEMS,
      )}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Pawukon Cycle Map", scope: idPrefix },
    html`${inputs}${picks}${reading}${toolFooter({
      id,
      slotClass: styles.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the cycle shown",
      callsHeading: "4. The calls",
      notes: [SPELLING_NOTE, SUNRISE_NOTE],
      links: [
        {
          text: "See the dates of a holy day in Galungan Across the Years",
          href: encodeWidgetPermalink("galungan-across-the-years", {}),
        },
        {
          text: "See this date in Ten Weeks Side by Side",
          href: encodeWidgetPermalink("ten-weeks-side-by-side", {}),
        },
        {
          text: "Find a birthday in Balinese Birthday",
          href: encodeWidgetPermalink("balinese-birthday", {}),
        },
      ],
    })}`,
  );
}
