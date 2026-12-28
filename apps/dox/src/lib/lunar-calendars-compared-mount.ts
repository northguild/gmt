/**
 * Lunar Calendars Compared, mountable on its tool page and in the chat rail.
 *
 * The reader picks a year (typed, dragged, or a preset). Two lanes cut that ISO year into the
 * Vietnamese and the Chinese lunar months, a third lane hatches the days they read differently,
 * and a strip of years shows where the calendars disagree, with two buttons that jump from one
 * such year to the next. Every date on screen is a library call; the widget applies no calendar
 * rule (`lunar-calendars-compared.ts` reads them, `-view.ts` and `-lead.ts` write them).
 *
 * `renderLunarCalendarsComparedTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The scan reads the strip's years once; dragging the slider
 * reads nothing but the shown year, and only a typed year outside the slider reads new years.
 * The scan has its own `AbortController`, and unmounting aborts it too.
 */
import { onwardLinks } from "./onward-links";
import {
  button,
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
import {
  centerCurrentRows,
  lanesPager,
  paintLanesPager,
  wireLanesPager,
  wireStepsPages,
} from "~/widgets/families/calendrical/lanes-pager";
import { comparedMonthsKey } from "~/widgets/families/calendrical/compared-months";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetYearCells,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import { COMPARED } from "~/data/lunar-pair";
import { COMPARED_PRESETS } from "~/data/lunar-calendars-compared-presets";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/lunar-calendars-compared.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  allNotes,
  chosenYear,
  comparedYear,
  CUSTOM_PRESET_ID,
  isSeeded,
  matchPreset,
  newKnown,
  permalinkOf,
  presetState,
  readArgs,
  STRIP_SPAN,
  type ComparedState,
  type LunarCalendarsComparedArgs,
} from "./lunar-calendars-compared";
import {
  nearestDiffering,
  scanCompared,
} from "./lunar-calendars-compared-scan";
import {
  captionOf,
  leadGhosts,
  sentenceOf,
  type Near,
} from "./lunar-calendars-compared-lead";
import {
  comparedLanes,
  comparedPages,
  comparedPlates,
  newYearsSentence,
  type ComparedView,
} from "./lunar-calendars-compared-view";
import { stripKey, stripOf } from "./lunar-calendars-compared-strip";
import { loadLunarLib, type LunarLib } from "./lunar-lib";
import type { MountFn } from "./widget-mount";
import { readersYear, sliderRange } from "./year-input";
import { createSlicer } from "./yield-to-main";

export type { LunarCalendarsComparedArgs } from "./lunar-calendars-compared";

const WIDGET_NAME = "lunar-calendars-compared";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, COMPARED_PRESETS);

/** The most call lines a year prints, measured over 1900 to 2100 (109), so the frame never grows. */
const MAX_CALL_LINES = 110;

const JUMPS = [
  { name: "previous", label: "Previous year that differs" },
  { name: "next", label: "Next year that differs" },
] as const;

/** The widest each held line can read, from the strip's own years. */
const ghostsOf = () => leadGhosts(sliderRange(readersYear(), STRIP_SPAN));

/** A line of text that keeps the box of the longest thing it can say. */
const held = (text: string, ghosts: readonly string[]): SafeHtml =>
  hold(html`${text}`, ghosts, { ghostClass: styles.text });

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/** The blank view the server renders and the mount draws first: no fact about any year. */
const emptyView = (): ComparedView => ({
  pair: COMPARED,
  range: sliderRange(readersYear(), STRIP_SPAN),
  loaded: false,
  model: null,
  year: null,
  known: null,
});

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The strip, plates, lanes
 * and pages are drawn with no result here, without the library; `mount` draws every result.
 */
export function renderLunarCalendarsComparedTemplate(
  idPrefix: string,
  args: LunarCalendarsComparedArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const view = emptyView();
  const lanes = comparedLanes(view);
  const ghosts = ghostsOf();

  const inputs = section(
    { id: id("input"), heading: "1. Choose a year", level: 3 },
    html`<div class="${styles.controls}">${presetYearCells({
      id,
      cellClass: styles.wide,
      value: matchPreset(state),
      options: PRESET_OPTIONS,
      year: state.year,
      span: STRIP_SPAN,
    })}<div class="${styles.wide}"><div id="${id("strip")}">${stripOf(view)}</div>${stripKey()}</div>${JUMPS.map(
      (jump) =>
        html`<div class="${styles.jump}">${button({
          id: id(jump.name),
          label: jump.label,
          describedBy: id(`${jump.name}-caption`),
        })}<div id="${id(`${jump.name}-caption`)}">${held("", ghosts.caption)}</div></div>`,
    )}<div class="${styles.wide}" id="${id("lead")}" aria-hidden="true">${held("", ghosts.sentence)}</div></div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. What each calendar says", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(comparedPlates(view)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("note")}">${held("", [allNotes(COMPARED) ?? ""])}</div>${lanesPager(
        {
          id: id("lanes"),
          label: "Calendars",
          axis: lanes.axis,
          lanes: lanes.lanes,
          pages: comparedPages(view),
        },
      )}${comparedMonthsKey()}`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Lunar Calendars Compared", scope: idPrefix },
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
): CalendarToolController<ComparedState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const buttons = {
    previous: el<HTMLButtonElement>("previous"),
    next: el<HTMLButtonElement>("next"),
  };

  let state: ComparedState = presetState(COMPARED_PRESETS[0]);
  // The months already read: the scan fills it once, and a typed year outside the slider adds to it.
  const known = newKnown();
  let scanned = false;
  const scan = new AbortController();
  signal.addEventListener("abort", () => scan.abort(), { once: true });
  const ghosts = ghostsOf();

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (year) => {
      state.year = year;
      draw();
    },
    { span: STRIP_SPAN },
  );
  const range = yearInput.bounds;
  wireLanesPager(widgetEl, signal);
  wireStepsPages(widgetEl, signal);
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  function viewOf(): { view: ComparedView; near: Near | null } {
    const year = chosenYear(state.year);
    const view: ComparedView = {
      pair: COMPARED,
      range,
      loaded: true,
      model: year === null ? null : comparedYear(lib, COMPARED, year, known),
      year,
      known: scanned ? known : null,
    };
    const near =
      scanned && year !== null
        ? nearestDiffering(known, COMPARED, year, lib, range)
        : null;
    return { view, near };
  }

  function draw(): void {
    presetEl.value = matchPreset(state);
    const { view, near } = viewOf();
    const sentence = sentenceOf({
      typed: state.year,
      model: view.model,
      near,
      range,
    });
    const lanes = comparedLanes(view);
    setHtml(el("strip"), stripOf(view));
    setHtml(el("plates"), signalPlates(comparedPlates(view)));
    paintLanesPager(widgetEl, {
      lanes: lanes.lanes,
      axis: lanes.axis,
      pages: comparedPages(view),
    });
    for (const jump of JUMPS) {
      const target = near?.[jump.name] ?? null;
      setHtml(
        el(`${jump.name}-caption`),
        held(captionOf(target, near !== null), ghosts.caption),
      );
      buttons[jump.name].setAttribute("aria-disabled", String(target === null));
    }
    setHtml(el("lead"), held(sentence, ghosts.sentence));
    setHtml(el("sentence"), srOnly(`${newYearsSentence(view)} ${sentence}`));
    setHtml(
      el("note"),
      held(view.model?.note ?? "", [allNotes(COMPARED) ?? ""]),
    );
    setHtml(
      el("calls-slot"),
      callsFrame((view.model?.calls ?? []).join("\n"), MAX_CALL_LINES),
    );
    centerCurrentRows(widgetEl);
  }

  /** Reads the strip's years once, then draws again with the jump buttons and the strip's marks. */
  async function readStrip(): Promise<void> {
    widgetEl.dataset["state"] = "scanning";
    const done = await scanCompared(
      lib,
      COMPARED,
      range,
      known,
      createSlicer(),
      scan.signal,
    );
    if (!done) return;
    scanned = true;
    draw();
    widgetEl.dataset["state"] = "ready";
  }

  function apply(next: ComparedState): void {
    state = next;
    yearInput.set(state.year);
    draw();
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = COMPARED_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen !== undefined) apply(presetState(chosen));
    },
    { signal },
  );
  widgetEl.addEventListener(
    "click",
    (e) => {
      const target = e.target instanceof Element ? e.target : null;
      for (const jump of JUMPS) {
        if (target?.closest(`#${CSS.escape(buttons[jump.name].id)}`) === null) {
          continue;
        }
        const year = chosenYear(state.year);
        const near =
          year === null
            ? null
            : nearestDiffering(known, COMPARED, year, lib, range);
        const to = scanned ? near?.[jump.name] : null;
        if (to !== null && to !== undefined) apply({ year: String(to.year) });
      }
    },
    { signal },
  );

  draw();
  void readStrip();

  return { readState: () => state, apply };
}

export const mountLunarCalendarsCompared: MountFn<LunarCalendarsComparedArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadLunarLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
