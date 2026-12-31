/**
 * The Calendrical Converter, mountable on its tool page and in the chat rail.
 *
 * The reader picks an ISO date and a locale. A strip of the date's ISO year shows one lane per
 * calendar Temporal has no id for, each cut into its own months; each lane has a pager page with
 * the date's fields, its text and the date built back from its fields. Every string on screen is
 * a library call: the widget computes no date (`calendrical-converter.ts` builds the facts,
 * `-strip.ts` the lanes and `-pages.ts` the markup).
 *
 * Built on the component kit: `renderCalendricalConverterTemplate` writes the markup from
 * builders only, with ids from `idScope(idPrefix)`, and `mount` finds its parts by those ids and
 * delegates every listener on the widget with the mount's `signal`. Changing a control redraws in
 * place: the lanes and the pages keep their elements, and every text reserves the widest answer
 * the library gave, so nothing changes size.
 */
import { link } from "../widgets/builders/link";
import { onwardLinks } from "./onward-links";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { printedLeap } from "./lunar-reader";
import { quietNote } from "~/widgets/families/calendrical/quiet-note";
import { fieldText } from "./calendrical-field-text";
import {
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
import {
  lanesPager,
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  localeChoices,
  localeField,
  presetCell,
  presetChoices,
  syncLocale,
} from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/calendrical-converter.module.css";
import {
  CALENDRICAL_CALENDARS,
  CALENDRICAL_OUTSIDE_REGISTRY,
  CALENDRICAL_OUTSIDE_TOOLS,
  unhandledKind,
} from "./calendrical-calendars";
import { pageHref } from "./site";
import {
  CALENDRICAL_PRESETS,
  CUSTOM_PRESET_ID,
  MAX_CALL_LINES,
  converterFacts,
  isSeeded,
  localeOptions,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  textSamples,
  type CalendricalConverterArgs,
  type ConverterFacts,
  type ConverterState,
} from "./calendrical-converter";
import { emptyStrip, monthStrip } from "./calendrical-converter-strip";
import {
  measureFieldSamples,
  pageSpecs,
  placeholderSamples,
  stripContent,
  type PageSamples,
} from "./calendrical-converter-pages";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import {
  NO_CALENDAR_DATE,
  printCalls,
  refusedSentence,
} from "./calendrical-text";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import type { MountFn } from "./widget-mount";

export type { CalendricalConverterArgs } from "./calendrical-converter";

const WIDGET_NAME = "calendrical-converter";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, CALENDRICAL_PRESETS);

const callsOf = (text: string): SafeHtml => callsFrame(text, MAX_CALL_LINES);

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The lanes and pages are drawn with no result here, without the library;
 * `mount` draws every result.
 */
/** The calendars the picker leaves out, each linked to the tool that reads it. */
function outsideLine(): SafeHtml {
  const ids = Object.keys(
    CALENDRICAL_OUTSIDE_REGISTRY,
  ) as (keyof typeof CALENDRICAL_OUTSIDE_REGISTRY)[];
  const links = ids.map(
    (id, i) =>
      html`${i === 0 ? "" : ", "}${link({
        href: pageHref(`/tools/${CALENDRICAL_OUTSIDE_TOOLS[id]}/`),
        body: CALENDRICAL_OUTSIDE_REGISTRY[id],
      })}`,
  );
  return html`<p>Not here, because they need more than a date: ${links}.</p>`;
}

export function renderCalendricalConverterTemplate(
  idPrefix: string,
  args: CalendricalConverterArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = isSeeded(args)
    ? readArgs(args)
    : presetState(CALENDRICAL_PRESETS[0]!);

  const inputs = section(
    { id: id("input"), heading: "1. A date and a locale", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("date"),
      label: "ISO date",
      control: ({ id: cid }) => dateInput({ id: cid, value: state.date }),
    })}${localeField({
      id,
      value: state.locale,
      options: localeChoices(localeOptions(state.locale)),
    })}</div>${outsideLine()}`,
  );

  const strip = stripContent(null, emptyStrip());
  const reading = section(
    { id: id("reading"), heading: "2. The date in each calendar", level: 3 },
    html`${holidayFrame(
      html`${lanesPager({
        id: id("strip"),
        label: "Calendars",
        axis: strip.axis,
        lanes: strip.lanes,
        pages: pageSpecs(null, state.date, placeholderSamples()),
      })}<p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p>`,
      { gate: "frame" },
    )}${quietNote(HOLY_DAY_NOTE)}`,
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    {
      name: WIDGET_NAME,
      label: "Calendrical Converter",
      scope: idPrefix,
    },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

/** The sentence a screen reader hears: the date in each calendar, or why there is none. */
function sentenceOf(facts: ConverterFacts, state: ConverterState): string {
  if (facts.kind === "refused") {
    return `${state.date === "" ? "No date" : state.date}: ${refusedSentence("date")}`;
  }
  const each = facts.calendars.map((c) => {
    const label = CALENDRICAL_CALENDARS.find((r) => r.id === c.id)!.label;
    if (c.kind === "refused") return `${label}: ${NO_CALENDAR_DATE}.`;
    switch (c.calendarKind) {
      case "gregoryMonth":
        return `${label}: ${c.text.result}.`;
      case "fixedMonth":
      case "solarMonth":
      case "lunisolarMonth":
      case "lunisolarFortnight":
      case "buddhistFortnight":
      case "lunisolarPrintedDay": {
        const parts = ["year", "monthCode", "day"]
          .map((key) => c.fields.find((f) => f.key === key))
          .map((f) => `${f?.label.toLowerCase()} ${f?.value}`);
        // Which of two days with one number, said only where there are two.
        const which = c.fields.find((f) => f.key === "repeatedDay");
        if (which !== undefined && which.value !== "null")
          parts.push(fieldText(which));
        const month = c.fields.find((f) => f.key === "monthCode");
        const almanac = printedLeap(c.id, String(month?.value)).leapName;
        if (almanac !== undefined) parts.push(almanac);
        return `${label}: ${parts.join(", ")}.`;
      }
      default:
        return unhandledKind(c);
    }
  });
  return `${state.date} is ${facts.iso.result}. ${each.join(" ")}`;
}

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<ConverterState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const localeEl = el<HTMLSelectElement>("locale");

  let state: ConverterState = presetState(CALENDRICAL_PRESETS[0]!);
  // Measured once: a library call per field, locale and sample date, never on a keystroke.
  const samples: PageSamples = {
    fields: measureFieldSamples(lib),
    text: textSamples(lib, localeOptions(state.locale)),
  };
  const strip = emptyStrip();

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wireLanesPager(widgetEl, signal);

  function syncControls(): void {
    // A date the control refuses leaves it empty; the state keeps the refused string.
    dateEl.value = state.date;
    syncLocale(localeEl, localeOptions(state.locale), state.locale);
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const facts = converterFacts(lib, state);
    const month =
      facts.kind === "read" ? monthStrip(lib, state.date, state.locale) : null;
    paintLanesPager(widgetEl, {
      ...stripContent(month, strip),
      pages: pageSpecs(facts, state.date, samples),
    });
    setHtml(el("sentence"), srOnly(sentenceOf(facts, state)));
    setHtml(el("calls-slot"), callsOf(printCalls(facts.calls)));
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
        const chosen = CALENDRICAL_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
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

export const mountCalendricalConverter: MountFn<CalendricalConverterArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
