/**
 * The Calendar Converter, mountable on its tool page and in the chat rail.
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
import { onwardLinks } from "./onward-links";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import {
  card,
  dateInput,
  field,
  findWidget,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  localeChoices,
  localeField,
  presetCell,
  presetChoices,
  syncLocale,
  calendarField,
} from "~/widgets/families/yearly/calendar-fields";
import styles from "~/widgets/tools/calendar-converter.module.css";
import {
  CALENDAR_SYSTEMS,
  TEMPORAL_CALENDARS,
  calendarLabel,
} from "./calendar-systems";
import { loadCalendarLib, type CalendarLib } from "./calendar-lib";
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
import { refusedSentence } from "./calendrical-text";
import { openingNote } from "~/data/calendar-converter-presets";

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

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, CONVERTER_PRESETS);

const CALENDAR_OPTIONS = TEMPORAL_CALENDARS.map(({ id, label }) => ({
  value: id,
  label,
}));

function localeChoicesOf(locale: string) {
  return localeChoices(localeOptions(locale));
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
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
      note: openingNote,
    })}${field({
      id: id("date"),
      label: "Date",
      control: ({ id: cid }) => dateInput({ id: cid, value: state.date }),
    })}${calendarField({
      id: id("calendar"),
      value: state.calendar,
      options: CALENDAR_OPTIONS,
    })}${localeField({
      id,
      value: state.locale,
      options: localeChoicesOf(state.locale),
    })}</div>${holidayFrame(
      html`${platesReadout({ platesId: id("plates"), plates: signalPlates(platesOf(blank, samples)), sentenceId: id("sentence") })}`,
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

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: SIZER_LINES,
    callsLabel:
      "Every call behind the plates, the cards and the browser's date",
    callsHeading: "4. The calls",
    frame: callsOf(SIZER_TEXT),
    links: onwardLinks(WIDGET_NAME),
  });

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
    return `${state.date === "" ? "No date" : state.date}: ${refusedSentence("date")}`;
  }
  return `${state.date} in ${calendarLabel(state.calendar)}: ${model.written}. Year ${f.year}, month code ${f.monthCode}, day ${f.day}.`;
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
    syncLocale(localeEl, localeOptions(state.locale), state.locale);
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
    widget: WIDGET_NAME,
    load: loadCalendarLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
