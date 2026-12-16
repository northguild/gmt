/**
 * The Fixed Feast Finder, mountable on its tool page and in the chat rail.
 *
 * The reader gives a month code, a day and a year. For each calendar the tool asks the library
 * where that month and day fall in the year (a plate per calendar), reads the fifty years each
 * side of it (a lane per calendar, and a page of the years where the date changes, is missing or
 * lands twice) and offers each lane's rule to the Holiday Rule Builder. Every date on screen is a
 * library call; the widget applies no calendar rule (`fixed-feast-finder.ts` and
 * `fixed-feast-scan.ts` read them, `fixed-feast-finder-view.ts` writes them).
 *
 * `renderFixedFeastFinderTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The scan has its own `AbortController`: any change to the
 * month, day or year aborts it and starts the next, and unmounting aborts it too.
 */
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
  centerCurrentRows,
  lanesPager,
  paintLanesPager,
  wireLanesPager,
  wireStepsPages,
} from "~/widgets/families/calendrical/lanes-pager";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  localeChoices,
  localeField,
  presetCell,
  presetChoices,
  syncLocale,
} from "~/widgets/families/yearly/calendar-fields";
import {
  callsFrame,
  callsSection,
} from "~/widgets/families/yearly/calls-frame";
import {
  wireYearControl,
  yearControl,
} from "~/widgets/families/yearly/year-control";
import { numberInput } from "~/widgets/families/timescale/number-input";
import { grow } from "~/widgets/primitives/grow/grow";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/fixed-feast-finder.module.css";
import { printCalls } from "./calendrical-text";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { localeList } from "./curated-timezones";
import {
  CUSTOM_PRESET_ID,
  FEAST_PRESETS,
  MAX_CALL_LINES,
  WINDOW_SPAN,
  chosenYear,
  feastFacts,
  isSeeded,
  loadFeastLib,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  rulesOf,
  type FeastLib,
  type FeastState,
  type FixedFeastFinderArgs,
} from "./fixed-feast-finder";
import {
  feastLanes,
  feastPages,
  feastPlates,
  FIXED_GHOSTS,
  handoffHint,
  handoffId,
  plateGhosts,
  sentenceOf,
  windowOf,
  type FeastView,
} from "./fixed-feast-finder-view";
import { scanFeast, type FeastYear, type KnownYears } from "./fixed-feast-scan";
import { JULIAN_MONTH_CODES } from "./holiday-rule-builder";
import type { MountFn } from "./widget-mount";
import { readersYear } from "./year-input";
import { createSlicer } from "./yield-to-main";

export type { FixedFeastFinderArgs } from "./fixed-feast-finder";

const WIDGET_NAME = "fixed-feast-finder";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, FEAST_PRESETS);

const SCANNING_TEXT = "Reading years…";

const scannedText = (w: { min: number; max: number }): string =>
  `Read every year from ${w.min} to ${w.max}.`;

/** The month codes on offer, with the typed one added when it is none of them. */
function monthOptions(selected: string) {
  const list = JULIAN_MONTH_CODES.includes(selected)
    ? JULIAN_MONTH_CODES
    : [...JULIAN_MONTH_CODES, selected];
  return list.map((value) => ({ value, label: value }));
}

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The plates, lanes and
 * pages are drawn with no result here, without the library; `mount` draws every result.
 */
export function renderFixedFeastFinderTemplate(
  idPrefix: string,
  args: FixedFeastFinderArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const view: FeastView = {
    window: windowOf(chosenYear(state.year) ?? readersYear(), WINDOW_SPAN),
    state,
    lib: null,
    facts: null,
    years: [],
  };
  const lanes = feastLanes(view);

  const inputs = section(
    { id: id("input"), heading: "1. A month and day", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("month"),
      label: "Month code",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: state.monthCode,
          options: monthOptions(state.monthCode),
        }),
    })}${field({
      id: id("day"),
      label: "Day",
      control: ({ id: cid, describedBy }) =>
        numberInput({
          id: cid,
          value: state.day,
          describedBy,
          min: 1,
          max: 31,
          step: 1,
        }),
    })}${yearControl({
      id,
      label: "Year",
      sliderLabel: "Year slider",
      year: state.year,
    })}${localeField({
      id,
      value: state.locale,
      options: localeChoices(localeList(state.locale)),
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. Where the date lands", level: 3 },
    holidayFrame(
      html`<div class="${styles.plates}" aria-hidden="true">${grow(
        html`<div class="${styles.slot}" id="${id("plates")}">${signalPlates(
          feastPlates(view, FIXED_GHOSTS),
        )}</div>`,
        { gate: "hold" },
      )}</div
        ><p class="${styles.scan}" id="${id("scan")}">${SCANNING_TEXT}</p
        >${lanesPager({
          id: id("lanes"),
          label: "Calendars",
          axis: lanes.axis,
          lanes: lanes.lanes,
          pages: feastPages(view, id),
        })}<p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p>`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(id, styles.slot, MAX_CALL_LINES);

  return widget(
    { name: WIDGET_NAME, label: "Fixed Feast Finder", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

/** What identifies a scan: a change to any of these reads the years again. */
const scanKey = (s: FeastState): string =>
  JSON.stringify([s.monthCode, s.day, s.year]);

function setupWidget(
  root: HTMLElement,
  lib: FeastLib,
  signal: AbortSignal,
): CalendarToolController<FeastState> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const monthEl = el<HTMLSelectElement>("month");
  const dayEl = el<HTMLInputElement>("day");
  const localeEl = el<HTMLSelectElement>("locale");

  let state: FeastState = presetState(FEAST_PRESETS[0]!);
  let years: readonly FeastYear[] = [];
  let win = windowOf(chosenYear(state.year) ?? readersYear(), WINDOW_SPAN);
  let scanned = "";
  let scanning: AbortController | null = null;
  // The years read for the current month and day: a slider step reads only the year that enters
  // the window. Bounded, as the year is limited to YEAR_MIN..YEAR_MAX.
  let known: KnownYears = new Map();
  let knownFor = "";
  // Measured once for each locale: a library call per preset and year, never on a keystroke.
  const ghosts = new Map<string, string[]>();
  const ghostsOf = (locale: string): string[] => {
    const known = ghosts.get(locale) ?? plateGhosts(lib, locale);
    ghosts.set(locale, known);
    return known;
  };

  const yearInput = wireYearControl(widgetEl, el, signal, (year) => {
    state.year = year;
    changed();
  });
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wireLanesPager(widgetEl, signal);
  wireStepsPages(widgetEl, signal);
  // The scan has its own controller, so a change can stop it without unmounting.
  signal.addEventListener("abort", () => scanning?.abort(), { once: true });

  function draw(): void {
    presetEl.value = matchPreset(state);
    const facts = feastFacts(lib, state);
    const view: FeastView = { window: win, state, lib, facts, years };
    setHtml(
      el("plates"),
      signalPlates(feastPlates(view, ghostsOf(state.locale))),
    );
    paintLanesPager(widgetEl, {
      ...feastLanes(view),
      pages: feastPages(view, id),
    });
    for (const { row } of rulesOf(state)) {
      const hint = widgetEl.querySelector<HTMLElement>(
        `[id="${CSS.escape(id(`${handoffId(row)}-hint`))}"]`,
      );
      if (hint !== null) {
        hint.textContent = handoffHint(facts.lanes.find((l) => l.row === row));
      }
    }
    setHtml(el("sentence"), srOnly(sentenceOf(view)));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(facts.calls), MAX_CALL_LINES),
    );
    // Measured after the last write, so a step lays the page out once.
    centerCurrentRows(widgetEl);
  }

  /** Stops the running scan and reads the years around the chosen one. */
  async function rescan(): Promise<void> {
    scanning?.abort();
    const own = new AbortController();
    scanning = own;
    scanned = scanKey(state);
    years = [];
    const year = chosenYear(state.year);
    if (year === null) {
      draw();
      el("scan").textContent = scannedText(win);
      widgetEl.dataset["state"] = "ready";
      return;
    }
    win = windowOf(year, WINDOW_SPAN);
    el("scan").textContent = SCANNING_TEXT;
    widgetEl.dataset["state"] = "scanning";
    draw();
    const rulesKey = JSON.stringify([state.monthCode, state.day]);
    if (rulesKey !== knownFor) {
      known = new Map();
      knownFor = rulesKey;
    }
    const read = await scanFeast(
      lib,
      rulesOf(state),
      win.min,
      win.max,
      known,
      createSlicer(),
      own.signal,
    );
    if (own.signal.aborted) return;
    years = read;
    draw();
    el("scan").textContent = scannedText(win);
    widgetEl.dataset["state"] = "ready";
  }

  /** The controls changed: read the years again when the month, day or year did. */
  function changed(): void {
    if (scanKey(state) !== scanned) void rescan();
    else draw();
  }

  function apply(next: FeastState): void {
    state = next;
    setHtml(
      monthEl,
      selectOptions(monthOptions(state.monthCode), state.monthCode),
    );
    monthEl.value = state.monthCode;
    dayEl.value = state.day;
    yearInput.set(state.year);
    syncLocale(localeEl, localeList(state.locale), state.locale);
    changed();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === dayEl) {
        state.day = dayEl.value;
        changed();
      }
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = FEAST_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen, state.locale));
      } else if (e.target === monthEl) {
        state.monthCode = monthEl.value;
        changed();
      } else if (e.target === localeEl) {
        state.locale = localeEl.value;
        changed();
      }
    },
    { signal },
  );

  apply(state);

  return { readState: () => state, apply };
}

export const mountFixedFeastFinder: MountFn<FixedFeastFinderArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadFeastLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
