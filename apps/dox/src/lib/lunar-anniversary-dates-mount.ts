/**
 * Lunar Anniversary Dates, mountable on its tool page and in the chat rail.
 *
 * The reader chooses a lunar month and day and a first year. For eight consecutive lunar years
 * the tool shows the ISO date each calendar gives it (Vietnamese and Chinese), how far apart the
 * two are, and a year that lacks the day as "no date". Every date on screen is a library call;
 * the widget applies no calendar rule (`lunar-anniversary-dates.ts` builds the model).
 *
 * One scan reads the slider's years when the page mounts. The Month select offers the codes it
 * found and waits, disabled, until it ends; a change of month, day or year then builds dates
 * from what was read and reads no month again.
 *
 * `renderLunarAnniversaryDatesTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`, which also stops the scan.
 */
import { onwardLinks } from "./onward-links";
import {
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
import {
  scanLine,
  SCANNING_TEXT,
  scannedText,
} from "~/widgets/families/calendrical/scan-lanes";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/lunar-anniversary-dates.module.css";
import { COMPARED } from "~/data/lunar-pair";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  ANNIVERSARY_PRESETS,
  CALL_LINES,
  CUSTOM_PRESET_ID,
  FIRST_YEAR_SPAN,
  anniversary,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  scanYears,
  weekdaySamples,
  type AnniversaryState,
  type KnownYears,
  type LunarAnniversaryDatesArgs,
} from "./lunar-anniversary-dates";
import { longestMonth, monthCodesOf } from "./lunar-anniversary-dates-months";
import {
  FALLBACK_WEEKDAYS,
  chartOf,
  lineOf,
  lineSamples,
  nextText,
  platesOf,
  statusOf,
} from "./lunar-anniversary-dates-view";
import { tableOf } from "./lunar-anniversary-dates-table";
import { loadLunarLib, type LunarLib } from "./lunar-lib";
import { lunarReader } from "./lunar-reader";
import { scanLunarYears } from "./lunar-scan";
import type { MountFn } from "./widget-mount";
import { createSlicer } from "./yield-to-main";

export type { LunarAnniversaryDatesArgs } from "./lunar-anniversary-dates";

const WIDGET_NAME = "lunar-anniversary-dates";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, ANNIVERSARY_PRESETS);
const SAMPLES = lineSamples(COMPARED);

/** The options of a select: the found values, with the typed one added when it is none of them. */
function choices(found: readonly string[], selected: string) {
  const list = found.includes(selected) ? found : [...found, selected];
  return list.map((value) => ({ value, label: value }));
}

const daysUpTo = (longest: number): string[] =>
  Array.from({ length: longest }, (_, i) => String(i + 1));

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The plates, chart and
 * table are drawn with no result here, without the library; `mount` draws every result.
 */
export function renderLunarAnniversaryDatesTemplate(
  idPrefix: string,
  args: LunarAnniversaryDatesArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. Choose a lunar month and day", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("month"),
      label: "Month",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: state.monthCode,
          options: choices([], state.monthCode),
          disabled: true,
        }),
    })}${field({
      id: id("day"),
      label: "Day",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: state.day,
          options: choices(
            daysUpTo(longestMonth(new Map(), COMPARED)),
            state.day,
          ),
        }),
    })}${yearControl({
      id,
      label: "First year",
      sliderLabel: "First year slider",
      year: state.year,
      span: FIRST_YEAR_SPAN,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The coming years", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: platesOf(null, COMPARED, FALLBACK_WEEKDAYS),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<p class="${styles.line}" id="${id("line")}" aria-hidden="true">${lineOf("", SAMPLES.sentence)}</p>${scanLine(id("scan"))}<div id="${id("chart")}">${chartOf(null, COMPARED)}</div><div class="${styles.rows}" id="${id("rows")}">${tableOf(null, COMPARED)}</div><p class="${styles.line}" id="${id("next")}">${lineOf("", SAMPLES.next)}</p><p class="${styles.line}" id="${id("note")}">${lineOf("", SAMPLES.note)}</p>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Lunar Anniversary Dates", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: LunarLib,
  signal: AbortSignal,
): CalendarToolController<AnniversaryState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const monthEl = el<HTMLSelectElement>("month");
  const dayEl = el<HTMLSelectElement>("day");

  let state: AnniversaryState = presetState(ANNIVERSARY_PRESETS[0]!);
  const known: KnownYears = new Map();
  let scanned = false;
  // Measured once: the weekday names the library writes, so a plate's line holds the longest.
  const weekdays = weekdaySamples(lib);

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      draw();
    },
    { span: FIRST_YEAR_SPAN },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  /** The month and day options: what the scan found once it ended, the chosen values before. */
  function syncOptions(): void {
    const codes = scanned ? monthCodesOf(known, COMPARED) : [];
    setHtml(
      monthEl,
      selectOptions(choices(codes, state.monthCode), state.monthCode),
    );
    monthEl.value = state.monthCode;
    monthEl.disabled = !scanned;
    const longest = longestMonth(known, COMPARED);
    setHtml(
      dayEl,
      selectOptions(choices(daysUpTo(longest), state.day), state.day),
    );
    dayEl.value = state.day;
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const model = anniversary(lib, COMPARED, known, state);
    setHtml(
      el("plates"),
      platesOf(
        model,
        COMPARED,
        weekdays.length === 0 ? FALLBACK_WEEKDAYS : weekdays,
      ),
    );
    setHtml(el("chart"), chartOf(model, COMPARED));
    setHtml(el("rows"), tableOf(model, COMPARED));
    const status = statusOf(model, state, COMPARED);
    setHtml(el("line"), lineOf(model === null ? "" : status, SAMPLES.sentence));
    setHtml(el("sentence"), srOnly(status));
    setHtml(el("next"), lineOf(nextText(model, state, COMPARED), SAMPLES.next));
    setHtml(el("note"), lineOf(model?.note ?? "", SAMPLES.note));
    setHtml(
      el("calls-slot"),
      callsFrame(model === null ? "" : model.calls.join("\n"), CALL_LINES),
    );
  }

  async function scan(): Promise<void> {
    widgetEl.dataset["state"] = "scanning";
    el("scan").textContent = SCANNING_TEXT;
    const years = scanYears();
    await scanLunarYears(
      COMPARED.map((id) => lunarReader(lib, id)),
      years,
      known,
      createSlicer(),
      signal,
    );
    if (signal.aborted) return;
    scanned = true;
    syncOptions();
    draw();
    el("scan").textContent = scannedText({ min: years.from, max: years.to });
    widgetEl.dataset["state"] = "ready";
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = ANNIVERSARY_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === monthEl) {
        state.monthCode = monthEl.value;
        draw();
      } else if (e.target === dayEl) {
        state.day = dayEl.value;
        draw();
      }
    },
    { signal },
  );

  function apply(next: AnniversaryState): void {
    state = next;
    syncOptions();
    yearInput.set(state.year);
    draw();
  }

  apply(state);
  void scan();

  return { readState: () => state, apply };
}

export const mountLunarAnniversaryDates: MountFn<LunarAnniversaryDatesArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadLunarLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
