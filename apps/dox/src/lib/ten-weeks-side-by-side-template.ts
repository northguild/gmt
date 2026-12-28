/**
 * Ten Weeks Side by Side's markup: the date controls, the grid of two weeks with the picked date's
 * ten values, and the calls, from kit builders only, with ids from `idScope(idPrefix)`.
 * `ten-weeks-side-by-side-mount.ts` wires it.
 */
import { SPELLING_NOTE, SUNRISE_NOTE } from "~/data/pawukon-names";
import { TEN_WEEKS_PRESETS } from "~/data/ten-weeks-side-by-side-presets";
import {
  html,
  idScope,
  section,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { dayPlates } from "~/widgets/families/pawukon/day-plates";
import { besidePickedPanel } from "~/widgets/families/calendrical/picked-panel";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import layout from "~/widgets/families/calendrical/tool-controls.module.css";
import styles from "~/widgets/tools/ten-weeks-side-by-side.module.css";
import { datedDayInputs } from "./dated-day-inputs";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import {
  MAX_CALL_LINES,
  WINDOW_DAYS,
  matchPreset,
  readArgs,
  type TenWeeksArgs,
} from "./ten-weeks-side-by-side";
import {
  GRID_LABEL,
  namedLines,
  tenValues,
  weeksGrid,
  weeksKey,
} from "./ten-weeks-side-by-side-view";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "ten-weeks-side-by-side";

const dayInputs = datedDayInputs({
  matchPreset,
  options: presetChoices(CUSTOM_PRESET_ID, TEN_WEEKS_PRESETS),
  day: {
    label: "Day in the two weeks",
    max: WINDOW_DAYS - 1,
    value: WINDOW_DAYS / 2,
    ends: ["first day", "last day"],
  },
});

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library. The reader's own day is never baked into the
 * server's page.
 */
export function renderTenWeeksSideBySideTemplate(
  idPrefix: string,
  args: TenWeeksArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const inputs = dayInputs(id, args, readArgs(args, "").date);

  const reading = section(
    { id: id("reading"), heading: "2. The ten weeks", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: dayPlates(null),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${weeksKey()}${besidePickedPanel({
        id,
        calendar: html`<div
          class="${styles.grid}"
          id="${id("grid")}"
          role="group"
          aria-label="${GRID_LABEL}"
          data-gate="grid"
        >${weeksGrid(null, null)}</div>`,
        previous: "Previous day",
        next: "Next day",
        lines: namedLines(null, null),
        body: { name: "values", content: tenValues(null, null, "") },
      })}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Ten Weeks Side by Side", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({
      id,
      slotClass: layout.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind the shown day",
      notes: [SPELLING_NOTE, SUNRISE_NOTE],
      links: [
        {
          text: "See this date in Pawukon Cycle Map",
          href: encodeWidgetPermalink("pawukon-cycle-map", {}),
        },
        {
          text: "See the dates of a holy day in Galungan Across the Years",
          href: encodeWidgetPermalink("galungan-across-the-years", {}),
        },
        {
          text: "Find a birthday in Balinese Birthday",
          href: encodeWidgetPermalink("balinese-birthday", {}),
        },
      ],
    })}`,
  );
}
