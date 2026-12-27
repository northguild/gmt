/**
 * Weton Wheel, mountable on its tool page and in the chat rail.
 *
 * The reader starts from a birth date or from a weekday and a pasaran: whichever was set last.
 * With a birth, the two menus show its weton. The tool gives the dates
 * with that pair on both sides of a search date, turns a ring through the days between two of
 * them beside the month, and lists the returns to come. The widget computes no date:
 * `weton-wheel.ts` reads them and `weton-wheel-view.ts` writes them.
 *
 * The ring, the slider and the month hold one picked day. A slider drag stays in the round it
 * started in, so its far end is the next date with the pair; any other pick reads the round of
 * the day picked.
 */
import { setHtml, srOnly, wireDisclosure } from "~/widgets/builders";
import { paintCycleRing } from "~/widgets/builders/cycle-ring";
import { wireMonthStepper } from "~/widgets/families/calendrical/month-stepper";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { dateGrid } from "~/widgets/primitives/date-grid";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import { findWidget } from "~/widgets/root";
import {
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { NO_DATE } from "./calendrical-text";
import { isoMonth, moveDate, type IsoMonth } from "./iso-month";
import type { JavaneseLib } from "./javanese-lib";
import { findOnOrAfter, findOnOrBefore, longDate } from "./javanese-reader";
import { javaneseToolMount } from "./javanese-tool-mount";
import {
  MAX_CALL_LINES,
  callText,
  isSeeded,
  matchPreset,
  permalinkOf,
  pickedCalls,
  placeIn,
  presetState,
  readArgs,
  roundOf,
  wetonWheel,
  type WetonFacts,
  type WetonRound,
  type WetonWheelArgs,
  type WetonWheelState,
} from "./weton-wheel";
import { WIDGET_NAME } from "./weton-wheel-template";
import {
  hubOf,
  pageOf,
  pairWords,
  platesOf,
  returnList,
  sentenceOf,
  sliderText,
  stopText,
  turnsOf,
  underRing,
} from "./weton-wheel-view";
import type { MountFn } from "./widget-mount";
import { readersDate } from "./year-input";

export type { WetonWheelArgs } from "./weton-wheel";
export { renderWetonWheelTemplate } from "./weton-wheel-template";

function setupWidget(
  root: HTMLElement,
  lib: JavaneseLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<WetonWheelState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const sunsetEl = el<HTMLInputElement>("sunset");
  const weekdayEl = el<HTMLSelectElement>("weekday");
  const pasaranEl = el<HTMLSelectElement>("pasaran");
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;
  const sliderInput = el<HTMLInputElement>("day");
  const monthEl = el("month");
  const ringEl = el("ring").querySelector<HTMLElement>("[data-cycle-ring]")!;
  const steps = [
    { button: el("back"), by: -1, find: findOnOrBefore },
    { button: el("forward"), by: 1, find: findOnOrAfter },
  ] as const;

  let state = readArgs({});
  let facts: WetonFacts = wetonWheel(lib, state, today);
  let round: WetonRound | null = null;
  let month: IsoMonth | null = null;
  let picked = "";

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  const wetonOf = (date: string) =>
    date === "" ? null : lib.javanese.convertDateToJavaneseWeton(date);

  /** The date with the pair before or after the picked day, or `""`. */
  function stepFrom({ by, find }: (typeof steps)[number]): string {
    if (facts.weton === null || picked === "") return "";
    const beside = lib.calendar.addDate(picked, { days: by });
    return beside === "" ? "" : find(lib, facts.weton, beside).date;
  }

  const roundFor = (date: string): WetonRound | null =>
    facts.weton === null || date === ""
      ? null
      : roundOf(lib, facts.weton, date);

  /** Turns the ring and the slider to the picked day. */
  function paintRound(): void {
    const day = wetonOf(picked);
    const held = round !== null && day !== null ? round : null;
    ringEl.setAttribute(
      "data-state",
      facts.status === "refused" ? "lost" : held === null ? "idle" : "live",
    );
    paintCycleRing(
      ringEl,
      held === null ? [null, null] : turnsOf(day!),
      hubOf(held, picked),
    );
    setHtml(el("under"), underRing(held === null ? null : day));
    sliderInput.disabled = held === null;
    if (held !== null) {
      const length = held.days.length;
      const last = held.next === null ? length - 1 : length;
      daySlider.formatValue = (n) => stopText(n, length);
      daySlider.max = last;
      daySlider.ends = ["1", last === length ? "1 again" : String(length)];
      daySlider.value = placeIn(held, picked);
    } else {
      /* No round: the slider drops the last one's day. */
      daySlider.formatValue = () => NO_DATE;
      daySlider.max = 0;
      daySlider.ends = ["1", "–"];
      daySlider.value = 0;
    }
    sliderInput.setAttribute(
      "aria-valuetext",
      held === null ? "No round to show" : sliderText(lib, held, picked, day!),
    );
  }

  /** Everything that follows the picked day. */
  function paintPicked(): void {
    paintRound();
    el("title").textContent = picked === "" ? NO_DATE : longDate(lib, picked);
    for (const step of steps) {
      step.button.setAttribute("aria-disabled", String(stepFrom(step) === ""));
    }
    setHtml(
      el("calls-slot"),
      callsFrame(
        callText([...facts.calls, ...pickedCalls(lib, round, picked)]),
        MAX_CALL_LINES,
      ),
    );
  }

  const say = (text: string): void => setHtml(el("sentence"), srOnly(text));

  /** The status: the picked day. */
  function sayPicked(): void {
    const day = wetonOf(picked);
    if (day === null) return;
    say(`${longDate(lib, picked)}, ${pairWords(day, facts.weton!)}.`);
  }

  const monthFor = (date: string): IsoMonth | null =>
    date === "" ? null : isoMonth(lib.calendar, date);

  function drawMonth(): void {
    month = monthFor(picked);
    setHtml(monthEl, pageOf(lib, month, facts.weton, picked));
  }

  const grid = dateGrid(monthEl, {
    signal,
    move: (iso, by) => moveDate(lib.calendar, iso, by),
    onSelect: (iso) => pick(iso, roundFor(iso)),
  });

  /** A day chosen on the grid, the slider or a step button. */
  function pick(date: string, next: WetonRound | null): void {
    picked = date;
    round = next;
    if (!grid.select(date)) drawMonth();
    paintPicked();
  }

  /** Reads the whole state again: the picked day returns to the search date. */
  function draw(): void {
    facts = wetonWheel(lib, state, today);
    picked = facts.weton === null ? "" : facts.from;
    round = roundFor(picked);
    presetEl.value = matchPreset(state, today);
    const plates = platesOf(facts, state);
    if (el("plates").childElementCount === 0) {
      setHtml(el("plates"), signalPlates(plates));
    } else paintSignalPlates(el("plates"), plates);
    paintBirth(state.start.kind === "birth" ? state.start.birth : "");
    paintFrom(state.from ?? today);
    /* The menus say the weton in use, a birth's own included. */
    if (state.start.kind === "birth" && facts.weton !== null) {
      weekdayEl.value = String(facts.weton.dayOfWeek);
      pasaranEl.value = String(facts.weton.pasaran);
    }
    setHtml(el("returns"), returnList(facts, facts.from === today));
    drawMonth();
    paintPicked();
    say(sentenceOf(facts, state));
  }

  /** Writes a whole state into the controls and reads it. */
  function apply(next: WetonWheelState): void {
    state = next;
    const { start } = state;
    sunsetEl.checked = start.kind === "birth" && start.afterSunset;
    if (start.kind === "pair") {
      weekdayEl.value = String(start.weekday);
      pasaranEl.value = String(start.pasaran);
    }
    draw();
  }

  const dayBeside = (date: string, days: -1 | 1): string =>
    moveDate(lib.calendar, date, { days });
  const paintBirth = wireMonthStepper(
    el("birth-field"),
    signal,
    (birth) => {
      state = {
        ...state,
        start: { kind: "birth", birth, afterSunset: sunsetEl.checked },
      };
      draw();
    },
    dayBeside,
  );
  const paintFrom = wireMonthStepper(
    el("from-field"),
    signal,
    (from) => {
      state = { ...state, from };
      draw();
    },
    dayBeside,
  );

  const typed = (e: Event): void => {
    if (e.target === weekdayEl || e.target === pasaranEl) {
      sunsetEl.checked = false;
      state = {
        ...state,
        start: {
          kind: "pair",
          weekday: Number(weekdayEl.value),
          pasaran: Number(pasaranEl.value),
        },
      };
    } else if (e.target === sunsetEl && state.start.kind === "birth") {
      /* Without a birth the switch waits for one. */
      state = {
        ...state,
        start: { ...state.start, afterSunset: sunsetEl.checked },
      };
    } else return;
    draw();
  };
  widgetEl.addEventListener("input", typed, { signal });
  widgetEl.addEventListener("change", typed, { signal });
  wirePresetChange(widgetEl, presetEl, presetState, apply, signal);

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== daySlider || round === null) return;
      const date = round.days[daySlider.value]?.date ?? round.next?.date;
      if (date !== undefined) pick(date, round);
    },
    { signal },
  );
  /* The status speaks once, when a drag ends. */
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === daySlider) sayPicked();
    },
    { signal },
  );
  for (const step of steps) {
    step.button.addEventListener(
      "click",
      () => {
        const date = stepFrom(step);
        if (date === "") return;
        pick(date, roundFor(date));
        sayPicked();
      },
      { signal },
    );
  }
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createWetonWheelMount(
  today: () => string,
): MountFn<WetonWheelArgs> {
  return javaneseToolMount(today, {
    widget: WIDGET_NAME,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
}

export const mountWetonWheel = createWetonWheelMount(readersDate);
