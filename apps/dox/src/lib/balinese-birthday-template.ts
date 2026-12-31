/**
 * Balinese Birthday's markup: the birth, the day it reads as, the birthdays to come and the calls,
 * from kit builders only, with ids from `idScope(idPrefix)`, which `balinese-birthday-mount.ts` wires.
 */
import { BALINESE_BIRTHDAY_PRESETS } from "~/data/balinese-birthday-presets";
import { SPELLING_NOTE, SUNRISE_NOTE } from "~/data/pawukon-names";
import {
  field,
  hint,
  html,
  idScope,
  section,
  switchField,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { dateInput } from "~/widgets/builders/date-input";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { dayPlates } from "~/widgets/families/pawukon/day-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import layout from "~/widgets/families/calendrical/tool-controls.module.css";
import styles from "~/widgets/tools/balinese-birthday.module.css";
import {
  MAX_CALL_LINES,
  matchPreset,
  readArgs,
  type BalineseBirthdayArgs,
} from "./balinese-birthday";
import { birthdayLists, readLineHtml } from "./balinese-birthday-view";
import { NO_DATE } from "./calendrical-text";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "balinese-birthday";

const SUNRISE_HINT =
  "A Balinese day begins at sunrise, so an earlier birth belongs to the day before. This tool does not work out sunrise.";

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library. The reader's today is never baked into the
 * server's page.
 */
export function renderBalineseBirthdayTemplate(
  idPrefix: string,
  args: BalineseBirthdayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, "");

  const dateField = (
    name: "birth" | "from",
    label: string,
    value: string,
  ): SafeHtml =>
    field({
      id: id(name),
      label,
      control: ({ id: cid }) => dateInput({ id: cid, value }),
    });
  const sunriseHint = hint(id("sunrise-hint"), SUNRISE_HINT);

  const inputs = section(
    { id: id("input"), heading: "1. When were you born?", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: layout.wide!,
      value: matchPreset(state, ""),
      options: presetChoices(CUSTOM_PRESET_ID, BALINESE_BIRTHDAY_PRESETS),
    })}${dateField("birth", "Date of birth", state.birth)}${dateField(
      "from",
      "Show returns from",
      state.from ?? "",
    )}<div class="${layout.wide}">${switchField({
      id: id("sunrise"),
      label: "Born before sunrise",
      checked: state.beforeSunrise,
      describedBy: sunriseHint.id,
    })}${sunriseHint.html}</div></div>`,
  );

  const day = section(
    { id: id("day"), heading: "2. Your day", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: dayPlates(null, NO_DATE),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<p class="${styles.read}" id="${id("read")}">${readLineHtml(null, state)}</p>`,
      { gate: "frame" },
    ),
  );

  const returns = section(
    { id: id("returns"), heading: "3. The next returns", level: 3 },
    holidayFrame(
      html`<div class="${styles.lists}" id="${id("lists")}" data-gate="grid">${birthdayLists(id, null)}</div>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Balinese Birthday", scope: idPrefix },
    html`${inputs}${day}${returns}${toolFooter({
      id,
      slotClass: layout.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind these birthdays",
      callsHeading: "4. The calls",
      notes: [SPELLING_NOTE, SUNRISE_NOTE],
      links: [
        {
          text: "See this day in Pawukon Cycle Map",
          href: encodeWidgetPermalink("pawukon-cycle-map", {}),
        },
        {
          text: "See this day in Ten Weeks Side by Side",
          href: encodeWidgetPermalink("ten-weeks-side-by-side", {}),
        },
        {
          text: "See the dates of a holy day in Galungan Across the Years",
          href: encodeWidgetPermalink("galungan-across-the-years", {}),
        },
      ],
    })}`,
  );
}
