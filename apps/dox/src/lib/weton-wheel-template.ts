/**
 * Weton Wheel's markup: what the reader starts from, the weton and its dates, the ring beside
 * the month, the returns and the calls, from kit builders only, with ids from
 * `idScope(idPrefix)`. `weton-wheel-mount.ts` wires it.
 */
import { PASARAN, SPELLING_NOTE, SUNSET_NOTE } from "~/data/javanese-names";
import { WETON_WHEEL_PRESETS } from "~/data/weton-wheel-presets";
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
import { chartKey } from "~/widgets/builders/chart-key";
import { dateInput } from "~/widgets/builders/date-input";
import { blankMonthPage } from "~/widgets/builders/month-page";
import { select } from "~/widgets/builders/select";
import {
  besidePickedPanel,
  pickedLines,
} from "~/widgets/families/calendrical/picked-panel";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { chips } from "~/widgets/primitives/chips/chips";
import { range } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/weton-wheel.module.css";
import { NO_DATE } from "./calendrical-text";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import { WEEKDAY_LONG } from "./holiday-widgets";
import {
  MAX_CALL_LINES,
  matchPreset,
  readArgs,
  type WetonKind,
  type WetonWheelArgs,
} from "./weton-wheel";
import {
  KEY_ITEMS,
  platesOf,
  returnList,
  ringMarkup,
} from "./weton-wheel-view";
import { encodeWidgetPermalink } from "./widget-permalink";

export const WIDGET_NAME = "weton-wheel";

const SUNSET_HINT =
  "The Javanese day begins at sunset. This tool does not work out sunset.";

const KINDS: readonly { value: WetonKind; label: string }[] = [
  { value: "birth", label: "A birth date" },
  { value: "pair", label: "A weekday and pasaran" },
];

const WEEKDAY_CHOICES = WEEKDAY_LONG.map((label, i) => ({
  value: String(i + 1),
  label,
}));
const PASARAN_CHOICES = PASARAN.entries.map((e) => ({
  value: String(e.code),
  label: e.name,
}));

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. No date is read here:
 * the mount reads every one from the library. The reader's today is never baked into the
 * server's page.
 */
export function renderWetonWheelTemplate(
  idPrefix: string,
  args: WetonWheelArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const { start } = state;
  const birth = start.kind === "birth" ? start : undefined;
  const pair = start.kind === "pair" ? start : undefined;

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
  const choice = (
    name: "weekday" | "pasaran",
    label: string,
    options: typeof WEEKDAY_CHOICES,
    value: number | undefined,
  ): SafeHtml =>
    field({
      id: id(name),
      label,
      control: ({ id: cid }) =>
        select({ id: cid, options, value: String(value ?? 1) }),
    });
  const sunsetHint = hint(id("sunset-hint"), SUNSET_HINT);
  const kindFields = (kind: WetonKind, fields: SafeHtml): SafeHtml =>
    html`<div class="${styles.kind}" id="${id(`${kind}-fields`)}" ${start.kind === kind ? "" : html`hidden`}>${fields}</div>`;

  const inputs = section(
    { id: id("input"), heading: "1. Where do you start?", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide!,
      value: matchPreset(state, ""),
      options: presetChoices(CUSTOM_PRESET_ID, WETON_WHEEL_PRESETS),
    })}<div class="${styles.wide}">${chips({
      legend: "Start from",
      kind: "radio",
      name: id("kind"),
      items: KINDS.map((k) => ({ ...k, checked: k.value === start.kind })),
    })}</div><div class="${styles.kinds}">${kindFields(
      "birth",
      html`${dateField("birth", "Date of birth", birth?.birth ?? "")}<div class="${styles.sunset}">${switchField(
        {
          id: id("sunset"),
          label: "Born after sunset",
          checked: birth?.afterSunset ?? false,
          describedBy: sunsetHint.id,
        },
      )}${sunsetHint.html}</div>`,
    )}${kindFields(
      "pair",
      html`${choice("weekday", "Weekday", WEEKDAY_CHOICES, pair?.weekday)}${choice("pasaran", "Pasaran", PASARAN_CHOICES, pair?.pasaran)}`,
    )}</div>${dateField("from", "Search from", state.from ?? "")}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Your weton", level: 3 },
    holidayFrame(
      platesReadout({
        platesId: id("plates"),
        plates: signalPlates(platesOf(null, state)),
        sentenceId: id("sentence"),
        gate: "hold",
      }),
      { gate: "frame" },
    ),
  );

  const wheel = html`<div class="${styles.wheel}"><div id="${id("ring")}">${ringMarkup()}</div>${range(
    {
      id: id("day"),
      label: "Day of the round",
      min: 0,
      max: 0,
      step: 1,
      value: 0,
      valueText: NO_DATE,
      ends: ["1", "–"],
    },
  )}</div>`;

  const round = section(
    { id: id("round"), heading: "3. The round", level: 3 },
    holidayFrame(
      html`<div class="${styles.round}">${wheel}<div class="${styles.month}">${besidePickedPanel(
        {
          id,
          calendar: html`<div id="${id("month")}">${blankMonthPage("grid")}</div>`,
          previous: "The return before",
          next: "The return after",
          lines: pickedLines(NO_DATE, ""),
          body: { name: "key", content: chartKey(KEY_ITEMS) },
        },
      )}</div></div>`,
      { gate: "frame" },
    ),
  );

  const returns = section(
    { id: id("next"), heading: "4. The next returns", level: 3 },
    holidayFrame(
      html`<div id="${id("returns")}" data-gate="grid">${returnList(null)}</div>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Weton Wheel", scope: idPrefix },
    html`${inputs}${reading}${round}${returns}${toolFooter({
      id,
      slotClass: styles.slot!,
      maxCallLines: MAX_CALL_LINES,
      callsLabel: "Every call behind this weton",
      callsHeading: "5. The calls",
      notes: [SUNSET_NOTE, SPELLING_NOTE],
      links: [
        {
          text: "See how one day takes two dates in One Day, Two Kurup",
          href: encodeWidgetPermalink("one-day-two-kurup", {}),
        },
        {
          text: "See the years of a windu in The Eight-Year Windu",
          href: encodeWidgetPermalink("eight-year-windu", {}),
        },
        {
          text: "Find a Balinese birthday in Balinese Birthday",
          href: encodeWidgetPermalink("balinese-birthday", {}),
        },
      ],
    })}`,
  );
}
