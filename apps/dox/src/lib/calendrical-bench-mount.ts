/**
 * The Calendrical Arithmetic Bench, mountable on its tool page and in the chat rail.
 *
 * The reader picks a start date, an operation, amounts, `overflow` and the unit each answer is
 * measured back in. The same sum runs in ISO and in each calendar of the registry; the lanes show
 * where each lands and a pager page per row has its result, how it reads, the difference measured
 * back and a verdict against ISO. Every string on screen is a library call: the widget computes no
 * date (`calendrical-bench.ts` builds the facts, `-lanes.ts` and `-pages.ts` the markup).
 *
 * `renderCalendricalBenchTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. Changing a control redraws in place, and every slot reserves
 * the widest answer the library gave, so nothing changes size.
 */
import { onwardLinks } from "./onward-links";
import { HOLY_DAY_NOTE } from "~/data/southeast-asian-lunar";
import { quietNote } from "~/widgets/families/calendrical/quiet-note";
import {
  dateInput,
  field,
  findWidget,
  hold,
  html,
  idScope,
  paintVerdict,
  section,
  select,
  setHtml,
  srOnly,
  verdict,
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
import { numberInput } from "~/widgets/families/timescale/number-input";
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
import styles from "~/widgets/tools/calendrical-bench.module.css";
import {
  BENCH_PRESETS,
  CUSTOM_PRESET_ID,
  MAX_CALL_LINES,
  benchFacts,
  isSeeded,
  localeOptions,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  verdictSamples,
  verdictText,
  type BenchFacts,
  type BenchInput,
  type CalendricalBenchArgs,
} from "./calendrical-bench";
import { benchLanes, emptyLanes } from "./calendrical-bench-lanes";
import {
  BENCH_OPS,
  BENCH_OVERFLOWS,
  BENCH_UNITS,
} from "./calendrical-bench-options";
import {
  benchPages,
  measureSamples,
  placeholderSamples,
  type BenchSamples,
} from "./calendrical-bench-pages";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import type { MountFn } from "./widget-mount";

export type { CalendricalBenchArgs } from "./calendrical-bench";

const WIDGET_NAME = "calendrical-bench";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, BENCH_PRESETS);

const cap = (word: string): string => word[0]!.toUpperCase() + word.slice(1);
const choices = (list: readonly string[]) =>
  list.map((value) => ({ value, label: cap(value) }));

const callsOf = (text: string): SafeHtml => callsFrame(text, MAX_CALL_LINES);

/** The amounts' boxes: JavaScript's whole-number range, not a limit of the library's. */
const AMOUNT = {
  min: Number.MIN_SAFE_INTEGER,
  max: Number.MAX_SAFE_INTEGER,
  step: 1,
} as const;

const verdictBlock = (text: ReturnType<typeof verdictText>): SafeHtml =>
  hold(
    verdict(text),
    verdictSamples().map((s) => verdict(s)),
  );

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The lanes and pages are drawn with no result here, without the library;
 * `mount` draws every result.
 */
export function renderCalendricalBenchTemplate(
  idPrefix: string,
  args: CalendricalBenchArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = isSeeded(args)
    ? readArgs(args)
    : presetState(BENCH_PRESETS[0]!);

  const inputs = section(
    { id: id("input"), heading: "1. A sum", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("start"),
      label: "Start (ISO date)",
      control: ({ id: cid }) => dateInput({ id: cid, value: state.start }),
    })}${field({
      id: id("op"),
      label: "Operation",
      control: ({ id: cid }) =>
        select({ id: cid, value: state.op, options: choices(BENCH_OPS) }),
    })}${BENCH_UNITS.map((unit) =>
      field({
        id: id(unit),
        label: cap(unit),
        control: ({ id: cid, describedBy }) =>
          numberInput({ id: cid, value: state[unit], describedBy, ...AMOUNT }),
      }),
    )}${field({
      id: id("overflow"),
      label: "Overflow",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: state.overflow,
          options: choices(BENCH_OVERFLOWS),
        }),
    })}${field({
      id: id("unit"),
      label: "Diff back in",
      control: ({ id: cid }) =>
        select({ id: cid, value: state.unit, options: choices(BENCH_UNITS) }),
    })}${localeField({
      id,
      value: state.locale,
      options: localeChoices(localeOptions(state.locale)),
    })}</div>`,
  );

  const lanes = emptyLanes();
  const reading = section(
    { id: id("reading"), heading: "2. Where the sum lands", level: 3 },
    html`${holidayFrame(
      html`<div id="${id("verdict")}" role="status" aria-label="Verdict">${verdictBlock(verdictText(null))}</div>${lanesPager(
        {
          id: id("lanes"),
          label: "Calendars",
          axis: lanes.axis,
          lanes: lanes.lanes,
          pages: benchPages(null, placeholderSamples()),
        },
      )}<p role="status" aria-label="Summary" id="${id("sentence")}">${srOnly("")}</p>`,
      { gate: "frame" },
    )}${quietNote(HOLY_DAY_NOTE)}`,
  );

  return widget(
    {
      name: WIDGET_NAME,
      label: "Calendrical Arithmetic Bench",
      scope: idPrefix,
    },
    html`${inputs}${reading}${toolFooter({ id, slotClass: styles.slot, maxCallLines: MAX_CALL_LINES, links: onwardLinks(WIDGET_NAME) })}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

/** The sentence a screen reader hears: each row's result, or why there is none. */
function sentenceOf(facts: BenchFacts, state: BenchInput): string {
  if (facts.kind !== "done") return verdictText(facts).detail;
  return `${state.start}, ${state.op}: ${facts.rows
    .map(
      (r) =>
        `${r.row === "iso" ? "ISO" : r.row} ${r.result.result === "" ? "no date" : r.result.result}`,
    )
    .join("; ")}.`;
}

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<BenchInput> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const startEl = el<HTMLInputElement>("start");
  const opEl = el<HTMLSelectElement>("op");
  const overflowEl = el<HTMLSelectElement>("overflow");
  const unitEl = el<HTMLSelectElement>("unit");
  const localeEl = el<HTMLSelectElement>("locale");
  const amountEls = Object.fromEntries(
    BENCH_UNITS.map((u) => [u, el<HTMLInputElement>(u)]),
  ) as Record<(typeof BENCH_UNITS)[number], HTMLInputElement>;

  let state: BenchInput = presetState(BENCH_PRESETS[0]!);
  // Measured once: a library call per locale, sample date and unit, never on a keystroke.
  const samples: BenchSamples = measureSamples(
    lib,
    localeOptions(state.locale),
  );

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wireLanesPager(widgetEl, signal);

  function syncControls(): void {
    startEl.value = state.start;
    opEl.value = state.op;
    overflowEl.value = state.overflow;
    unitEl.value = state.unit;
    for (const u of BENCH_UNITS) amountEls[u].value = state[u];
    syncLocale(localeEl, localeOptions(state.locale), state.locale);
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const facts = benchFacts(lib, state);
    const lanes =
      facts.kind === "done" ? benchLanes(lib, state, facts.rows) : emptyLanes();
    paintLanesPager(widgetEl, { ...lanes, pages: benchPages(facts, samples) });
    const text = verdictText(facts);
    const live = el("verdict").querySelector("p");
    if (live !== null) paintVerdict(live, text);
    setHtml(el("sentence"), srOnly(sentenceOf(facts, state)));
    setHtml(el("calls-slot"), callsOf(printCalls(facts.calls)));
  }

  function read(): void {
    state = {
      start: startEl.value,
      op: BENCH_OPS.find((o) => o === opEl.value) ?? state.op,
      overflow:
        BENCH_OVERFLOWS.find((o) => o === overflowEl.value) ?? state.overflow,
      unit: BENCH_UNITS.find((u) => u === unitEl.value) ?? state.unit,
      years: amountEls.years.value,
      months: amountEls.months.value,
      weeks: amountEls.weeks.value,
      days: amountEls.days.value,
      locale: localeEl.value,
    };
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (
        e.target instanceof HTMLInputElement &&
        e.target.closest("gmt-preset") === null
      ) {
        read();
      }
    },
    { signal },
  );

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = BENCH_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (
        e.target instanceof HTMLSelectElement &&
        e.target.closest("gmt-preset") === null
      ) {
        read();
      }
    },
    { signal },
  );

  function apply(next: BenchInput): void {
    state = next;
    syncControls();
    draw();
  }

  apply(state);

  return { readState: () => state, apply };
}

export const mountCalendricalBench: MountFn<CalendricalBenchArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
