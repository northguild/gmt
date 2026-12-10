/**
 * The Calendar Converter (CORE-117), mountable on its tool page and in the chat rail.
 *
 * The reader picks an ISO date, a calendar and a locale. Four plates read the RFC 9557 string
 * GMT writes and the date's year, month code and day in that calendar; a card reads the date as
 * text in the locale and builds it back from its fields; a second card sets the browser's own
 * Temporal beside GMT, field by field. Every string on screen is a library call (or, in the
 * browser card, the browser's): the widget computes no date (`calendar-converter.ts` builds the
 * model).
 *
 * Built on the component kit: `renderCalendarConverterTemplate` writes the markup from builders
 * only, with ids from `idScope(idPrefix)`, and `mount` finds its parts by those ids and
 * delegates every listener on the widget with the mount's `signal`. Changing a control redraws
 * in place and nothing changes size: every table has all its rows and every text reserves the
 * widest answer the library gave for any calendar.
 */
import {
  card,
  dateInput,
  disclosure,
  field,
  findWidget,
  html,
  idScope,
  section,
  select,
  selectOptions,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { grow } from "~/widgets/primitives/grow/grow";
import { preset, type GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/calendar-converter.module.css";
import { CALENDAR_SYSTEMS } from "./calendar-systems";
import type { CalendarLib } from "./calendar-lib";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  CONVERTER_PRESETS,
  CUSTOM_PRESET_ID,
  buildModel,
  isSeeded,
  localeOptions,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type CalendarConverterArgs,
  type ConverterModel,
  type ConverterState,
} from "./calendar-converter";
import {
  callsSizerText,
  measureSamples,
  placeholderSamples,
  type Samples,
} from "./calendar-converter-samples";
import {
  backOf,
  nativeNoteHeld,
  nativeOf,
  platesOf,
  readsOf,
} from "./calendar-converter-tables";
import { nativeTemporal } from "./native-temporal";
import type { MountFn } from "./widget-mount";

export type { CalendarConverterArgs } from "./calendar-converter";

const WIDGET_NAME = "calendar-converter";

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const SIZER_TEXT = callsSizerText();
const SIZER_LINES = SIZER_TEXT.split("\n").length;

function callsOf(text: string): SafeHtml {
  return callsFrame(text, SIZER_LINES);
}

const PRESET_OPTIONS = [
  { value: CUSTOM_PRESET_ID, label: "Custom", description: "" },
  ...CONVERTER_PRESETS.map(({ id: value, label, description }) => ({
    value,
    label,
    description,
  })),
];

const CALENDAR_OPTIONS = CALENDAR_SYSTEMS.map((c) => ({ value: c, label: c }));

function localeChoices(locale: string): { value: string; label: string }[] {
  return localeOptions(locale).map((l) => ({ value: l, label: l }));
}

/** The model before any library call: no date placed, nothing lit. */
function blankModel(native: boolean): ConverterModel {
  return {
    written: null,
    fields: null,
    long: null,
    month: null,
    back: { year: { kind: "signal" }, era: { kind: "signal" } },
    native: { kind: native ? "idle" : "none" },
    calls: [],
  };
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The result cards are drawn blank here, without the library; `mount` draws
 * every result.
 */
export function renderCalendarConverterTemplate(
  idPrefix: string,
  args: CalendarConverterArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = isSeeded(args)
    ? readArgs(args)
    : presetState(CONVERTER_PRESETS[0]!);
  const blank = blankModel(true);
  const samples = placeholderSamples();

  const inputs = section(
    {
      id: id("input"),
      heading: "1. A date, a calendar and a locale",
      level: 3,
    },
    html`<div class="${styles.controls}"><div class="${styles.wide}">${preset({
      id: id("preset"),
      label: "Preset",
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}</div>${field({
      id: id("date"),
      label: "Date",
      control: ({ id: cid }) => dateInput({ id: cid, value: state.date }),
    })}${field({
      id: id("calendar"),
      label: "Calendar",
      control: ({ id: cid }) =>
        select({ id: cid, value: state.calendar, options: CALENDAR_OPTIONS }),
    })}${field({
      id: id("locale"),
      label: "Locale",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: state.locale,
          options: localeChoices(state.locale),
        }),
    })}</div>${holidayFrame(
      html`<div class="${styles.plates}" aria-hidden="true">${grow(
        html`<div class="${styles.slot}" id="${id("plates")}">${signalPlates(platesOf(blank, samples))}</div>`,
      )}</div
        ><p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p>`,
      { gate: "frame" },
    )}`,
  );

  const readsCard = section(
    { id: id("reads"), heading: "2. Read as text, then built back", level: 3 },
    card(
      html`<div class="${styles.rows}" id="${id("reads-rows")}">${readsOf(blank, samples)}</div
        ><div class="${styles.rows}" id="${id("back-rows")}">${backOf(blank, samples)}</div>`,
    ),
  );

  const nativeCard = section(
    { id: id("native"), heading: "3. This browser's Temporal", level: 3 },
    card(
      html`<div id="${id("native-note")}">${nativeNoteHeld(blank)}</div
        ><div class="${styles.rows}" id="${id("native-rows")}">${nativeOf(blank, samples)}</div>`,
    ),
  );

  const calls = section(
    { id: id("calls"), heading: "4. The calls", level: 3 },
    disclosure({
      id: id("calls-toggle"),
      label: "Every call behind the plates, the cards and the browser's date",
      flow: true,
      children: grow(
        html`<div class="${styles.slot}" id="${id("calls-slot")}">${callsOf(SIZER_TEXT)}</div>`,
      ),
    }),
  );

  return widget(
    { name: WIDGET_NAME, label: "Calendar Converter", scope: idPrefix },
    html`${inputs}${readsCard}${nativeCard}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function sentenceOf(model: ConverterModel, state: ConverterState): string {
  const f = model.fields;
  if (model.written === null || f === null) {
    return `${state.date === "" ? "No date" : state.date}: NO SIGNAL, the library did not accept this date.`;
  }
  return `${state.date} in ${state.calendar}: ${model.written}. Year ${f.year}, month code ${f.monthCode}, day ${f.day}.`;
}

function setupWidget(
  root: HTMLElement,
  lib: CalendarLib,
  signal: AbortSignal,
): CalendarToolController<ConverterState> {
  const native = nativeTemporal();
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const calendarEl = el<HTMLSelectElement>("calendar");
  const localeEl = el<HTMLSelectElement>("locale");

  let state: ConverterState = presetState(CONVERTER_PRESETS[0]!);
  // Measured once: a library call per calendar and locale, never on a keystroke.
  const samples: Samples = measureSamples(lib);

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  function syncControls(): void {
    // A date the control refuses leaves it empty; the state keeps the refused string.
    dateEl.value = state.date;
    calendarEl.value = state.calendar;
    setHtml(localeEl, selectOptions(localeChoices(state.locale), state.locale));
    localeEl.value = state.locale;
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const model = buildModel(lib, native, state);
    setHtml(el("plates"), signalPlates(platesOf(model, samples)));
    setHtml(el("reads-rows"), readsOf(model, samples));
    setHtml(el("back-rows"), backOf(model, samples));
    setHtml(el("native-note"), nativeNoteHeld(model));
    setHtml(el("native-rows"), nativeOf(model, samples));
    setHtml(el("sentence"), srOnly(sentenceOf(model, state)));
    setHtml(el("calls-slot"), callsOf(model.calls.join("\n")));
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === dateEl) {
        state.date = dateEl.value;
        draw();
      }
    },
    { signal },
  );

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = CONVERTER_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === calendarEl) {
        const next = CALENDAR_SYSTEMS.find((c) => c === calendarEl.value);
        if (next) {
          state.calendar = next;
          draw();
        }
      } else if (e.target === localeEl) {
        state.locale = localeEl.value;
        draw();
      }
    },
    { signal },
  );

  function apply(next: ConverterState): void {
    state = next;
    syncControls();
    draw();
  }

  apply(state);

  return { readState: () => state, apply };
}

export const mountCalendarConverter: MountFn<CalendarConverterArgs> =
  calendarToolMount({
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
