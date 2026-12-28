/**
 * Maya Twin Wheels' markup and the link to the Calendar Round Finder. The markup is the kit's
 * builders only, with ids from `idScope(idPrefix)`; `maya-twin-wheels-mount.ts` finds its parts by
 * those ids.
 */
import { onwardLinks } from "./onward-links";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import {
  button,
  buttonRow,
  field,
  html,
  idScope,
  section,
  textInput,
  toolLinks,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { correlationField } from "~/widgets/families/maya/correlation-field";
import { mayaPlates, BLANK_GHOSTS } from "~/widgets/families/maya/maya-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { preset } from "~/widgets/primitives/preset/preset";
import { range } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/maya-twin-wheels.module.css";
import {
  CUSTOM_PRESET_ID,
  MAX_CALL_LINES,
  WHEELS_PRESETS,
  matchPreset,
  readArgs,
  type DayFacts,
  type MayaTwinWheelsArgs,
  type Wheels,
} from "./maya-twin-wheels";
import { placesLine, ringOf, statusLine } from "./maya-twin-wheels-view";
import { encodeWidgetPermalink } from "./widget-permalink";
import { openingNote } from "~/data/maya-twin-wheels-presets";

export const WIDGET_NAME = "maya-twin-wheels";
const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, WHEELS_PRESETS);
export const BLANK: Wheels = { kind: "blank" };

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The ring and the plates
 * are drawn blank here, without the library; `mount` draws every result. "Today" has no date
 * here (the server does not know the reader's), so that preset's end box starts empty.
 */
export function renderMayaTwinWheelsTemplate(
  idPrefix: string,
  args: MayaTwinWheelsArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, "");

  const inputs = section(
    { id: id("input"), heading: "1. An end date and a correlation", level: 3 },
    html`<div class="${styles.controls}"><div class="${styles.wide}">${preset({
      id: id("preset"),
      label: "Preset",
      value: matchPreset({ ...state, day: 0 }, ""),
      options: PRESET_OPTIONS,
      note: openingNote,
    })}</div>${field({
      id: id("end"),
      label: "End date",
      control: (ids) =>
        textInput({
          id: ids.id,
          value: state.end,
          autocomplete: "off",
          spellcheck: false,
        }),
    })}${correlationField({
      id: id("correlation"),
      label: "Correlation",
      value: state.correlation,
    })}<div class="${styles.wide}">${range({
      id: id("day"),
      label: "Day",
      min: 0,
      max: 0,
      step: 1,
      value: 0,
      valueText: "Day 0",
      ends: ["0", "–"],
    })}</div><div class="${styles.wide}">${buttonRow(
      html`${button({ id: id("play-tzolkin"), label: "Play one Tzolkʼin round" })}${button(
        { id: id("play-haab"), label: "Play one Haabʼ round" },
      )}`,
    )}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The two wheels", level: 3 },
    holidayFrame(
      html`<div class="${styles.stage}"><div class="${styles.ringSlot}" id="${id("ring")}">${ringOf(BLANK)}</div
        ><div class="${styles.facts}"><div id="${id("plates")}">${mayaPlates({
          id: id("plates-row"),
          withDate: true,
          reading: { kind: "blank" },
          ghosts: BLANK_GHOSTS,
        })}</div><div id="${id("status")}">${statusLine(BLANK, null, 0)}</div
          ><div id="${id("places")}">${placesLine(BLANK, null)}</div
          ><div id="${id("links")}">${linksOf()}</div></div></div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    callsLabel: "Every call behind the two wheels",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Maya Twin Wheels", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

/** The link to the Finder, with no address until a day is read. */
const linksOf = (): SafeHtml =>
  toolLinks({
    label: "Open this pair in another Maya tool",
    links: [
      { text: "Find this pair's other dates in the Calendar Round Finder" },
    ],
  });

/** The Finder's address for the pair this day reads. */
export const finderHref = (facts: DayFacts, correlation: number): string =>
  encodeWidgetPermalink("calendar-round-finder", {
    tzNumber: String(facts.reading.tzolkin.number),
    tzName: facts.reading.tzolkin.name,
    haabMonth: facts.reading.haab.month,
    haabDay: String(facts.reading.haab.day),
    onOrBefore: facts.iso,
    correlation: String(correlation),
  });
