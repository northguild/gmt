/**
 * The Lunar Birthday, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO birth date, the calendar the birthday is kept in (Chinese, dangi or Vietnamese), a
 * first year and a locale. Three plates read the birth date as GMT writes it, its month and the
 * first year's date; a table of eight consecutive years sets the exact date beside what `addDate`
 * gives when it constrains and when it rejects. Every date on screen is a library call; the
 * widget computes no date (`lunar-birthday.ts` builds the model).
 *
 * Built on the component kit: `renderLunarBirthdayTemplate` writes the markup from builders only,
 * with ids from `idScope(idPrefix)`, and `mount` finds its parts by those ids and delegates every
 * listener on the widget with the mount's `signal`. Dragging the year slider redraws in place and
 * nothing changes size: the table always has eight rows, and each date and word reserves its
 * widest text.
 */
import { onwardLinks } from "./onward-links";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { quietNote } from "~/widgets/families/calendrical/quiet-note";
import {
  dateInput,
  field,
  findWidget,
  hold,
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
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import { chips, type GmtChips } from "~/widgets/primitives/chips/chips";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  localeChoices,
  localeField,
  presetCell,
  presetChoices,
  syncLocale,
} from "~/widgets/families/yearly/calendar-fields";
import styles from "~/widgets/tools/lunar-birthday.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  BIRTHDAY_PRESETS,
  CUSTOM_PRESET_ID,
  isSeeded,
  localeOptions,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type BirthdayState,
  type LunarBirthdayArgs,
} from "./lunar-birthday";
import {
  buildModel,
  callsSizerText,
  carryYear,
  readsSamples,
  type BirthModel,
} from "./lunar-birthday-model";
import { blankModel, platesOf, tableOf } from "./lunar-birthday-tables";
import { NO_CALENDAR_DATE, refusedSentence } from "./calendrical-text";
import { ORDER_HINT } from "./calendar-systems";
import { LUNAR_CALENDARS, lunarYearNote } from "./lunar-calendars";
import { loadLunarLib, type LunarLib } from "./lunar-lib";
import type { MountFn } from "./widget-mount";
import { openingNote } from "~/data/lunar-birthday-presets";

export type { LunarBirthdayArgs } from "./lunar-birthday";

const WIDGET_NAME = "lunar-birthday";

/** The longest English month-day, the Born-on plate's line width until a locale is read. */
const FALLBACK_READS = ["September 28"];

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const SIZER_LINES = callsSizerText().split("\n").length;

function callsOf(text: string): SafeHtml {
  return callsFrame(text, SIZER_LINES);
}

/** The widest line the calendars can show for years their rules do not cover. */
const WIDEST_NOTE =
  lunarYearNote(
    LUNAR_CALENDARS.map((c) => c.id),
    -Infinity,
    Infinity,
  ) ?? "";

/** The line under the plates. Its slot is always reserved, so the page never moves. */
const noteOf = (text: string): SafeHtml =>
  hold(html`<span class="${styles.note}">${text}</span>`, [WIDEST_NOTE], {
    ghostClass: styles.note,
  });

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, BIRTHDAY_PRESETS);

function localeChoicesOf(locale: string) {
  return localeChoices(localeOptions(locale));
}

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates and the table are drawn blank here, without the library; `mount`
 * draws every result.
 */
export function renderLunarBirthdayTemplate(
  idPrefix: string,
  args: LunarBirthdayArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = isSeeded(args)
    ? readArgs(args)
    : presetState(BIRTHDAY_PRESETS[0]!);
  const blank = blankModel();

  const inputs = section(
    {
      id: id("input"),
      heading: "1. A birth date, a calendar and a year",
      level: 3,
    },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
      note: openingNote,
    })}${field({
      id: id("birth"),
      label: "Birth date",
      control: ({ id: cid }) => dateInput({ id: cid, value: state.birth }),
    })}${localeField({
      id,
      value: state.locale,
      options: localeChoicesOf(state.locale),
    })}${yearControl({
      id,
      label: "First year",
      sliderLabel: "First year slider",
      year: state.year,
    })}<div class="${styles.wide}">${chips({
      legend: "Calendar the birthday is kept in",
      kind: "radio",
      name: id("calendar"),
      items: LUNAR_CALENDARS.map(({ id: calendar, label }) => ({
        value: calendar,
        label,
        checked: state.calendar === calendar,
      })),
    })}${quietNote(ORDER_HINT)}${quietNote(HOLY_DAY_NOTE)}</div></div>${holidayFrame(
      html`${platesReadout({ platesId: id("plates"), plates: platesOf(blank, FALLBACK_READS), sentenceId: id("sentence") })}<div id="${id("note")}">${noteOf("")}</div><div class="${styles.rows}" id="${id("rows")}">${tableOf(blank.rows)}</div>`,
      { gate: "frame" },
    )}`,
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: SIZER_LINES,
    callsLabel: "Every call behind the plates and the first row",
    callsHeading: "2. The calls",
    frame: callsOf(callsSizerText()),
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Lunar Birthday", scope: idPrefix },
    html`${inputs}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function sentenceOf(model: BirthModel, state: BirthdayState): string {
  if (model.outOfRange) return `${state.birth}: ${NO_CALENDAR_DATE}.`;
  if (model.facts === null) {
    return `${state.birth === "" ? "No birth date" : state.birth}: ${refusedSentence("date")}`;
  }
  const f = model.facts;
  // No row has a year when the typed first year is refused.
  if (model.rows.every((r) => r.year === null)) {
    return `${state.birth}: ${refusedSentence("year")}`;
  }
  const rows = model.rows
    .map((r) =>
      r.year === null || r.exact === null
        ? `${r.year ?? "that year"}: not read`
        : `${r.year}: ${r.exact}, ${r.verdict}`,
    )
    .join("; ");
  return `Born ${f.written}, month ${f.monthCode}, ${f.leap ? "a leap month" : "a common month"}. ${rows}.`;
}

function setupWidget(
  root: HTMLElement,
  lib: LunarLib,
  signal: AbortSignal,
): CalendarToolController<BirthdayState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const chipsEl = widgetEl.querySelector<GmtChips>("gmt-chips")!;
  const birthEl = el<HTMLInputElement>("birth");
  const localeEl = el<HTMLSelectElement>("locale");

  let state: BirthdayState = presetState(BIRTHDAY_PRESETS[0]!);
  /** The locale the Born-on plate's line width was last measured for. */
  let sizedLocale = "";
  let reads: string[] = FALLBACK_READS;

  const yearInput = wireYearControl(widgetEl, el, signal, (year) => {
    state.year = year;
    draw();
  });
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  /** One library call per calendar, on a locale change only, never during a drag. */
  function sizeReads(): void {
    if (sizedLocale === state.locale) return;
    sizedLocale = state.locale;
    const measured = readsSamples(lib, state.locale);
    reads = measured.length === 0 ? FALLBACK_READS : measured;
  }

  function syncControls(): void {
    // A date the control refuses leaves it empty; the state keeps the refused string.
    birthEl.value = state.birth;
    yearInput.set(state.year);
    chipsEl.value = state.calendar;
    syncLocale(localeEl, localeOptions(state.locale), state.locale);
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    sizeReads();
    const model = buildModel(lib, state);
    setHtml(el("plates"), platesOf(model, reads));
    setHtml(el("note"), noteOf(model.note ?? ""));
    setHtml(el("rows"), tableOf(model.rows));
    setHtml(el("sentence"), srOnly(sentenceOf(model, state)));
    setHtml(el("calls-slot"), callsOf(model.calls.join("\n")));
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === birthEl) {
        state.birth = birthEl.value;
        draw();
      }
    },
    { signal },
  );

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = BIRTHDAY_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === chipsEl) {
        const next = LUNAR_CALENDARS.find((c) => c.id === chipsEl.value);
        if (next) {
          state.year = carryYear(lib, state, next.id);
          state.calendar = next.id;
          syncControls();
          draw();
        }
      } else if (e.target === localeEl) {
        state.locale = localeEl.value;
        draw();
      }
    },
    { signal },
  );

  function apply(next: BirthdayState): void {
    state = next;
    syncControls();
    draw();
  }

  apply(state);

  return { readState: () => state, apply };
}

export const mountLunarBirthday: MountFn<LunarBirthdayArgs> = calendarToolMount(
  {
    widget: WIDGET_NAME,
    load: loadLunarLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  },
);
