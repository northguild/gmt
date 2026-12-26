/**
 * Galungan Across the Years, mountable on its tool page and in the chat rail.
 *
 * The reader picks a day of the Pawukon and a first year. The tool draws the dates of that day in
 * eight years as a calendar, and the month of the date the reader picks. The widget computes no date:
 * `galungan-across-the-years.ts` reads them, `galungan-across-the-years-view.ts` writes them.
 */
import type { IsoWeekday } from "@northguild/gmt";
import { setHtml, srOnly, wireDisclosure } from "~/widgets/builders";
import { paintSignalPlates } from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { roving, tabStop } from "~/widgets/primitives/roving";
import { findWidget } from "~/widgets/root";
import { TOOL_LINKS_LABEL } from "~/widgets/families/calendrical/tool-footer";
import {
  calendarToolMount,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { CUSTOM_PRESET_ID } from "./dated-presets";
import {
  MAX_CALL_LINES,
  callText,
  holyDayYears,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type PawukonDayArgs,
  type HolyDayState,
} from "./galungan-across-the-years";
import { WIDGET_NAME, yearBounds } from "./galungan-across-the-years-template";
import {
  datesShown,
  firstPick,
  holyDayPlates,
  namedFacts,
  namedLines,
  pickedMonth,
  sentenceOf,
  yearCalendar,
  yearOfDate,
  type NamedFacts,
} from "./galungan-across-the-years-view";
import { isoMonth } from "./iso-month";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";
import { encodeWidgetPermalink, type WidgetKind } from "./widget-permalink";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import { readersDate, readersYear, yearNumber } from "./year-input";

export type { PawukonDayArgs } from "./galungan-across-the-years";
export { renderGalunganAcrossTheYearsTemplate } from "./galungan-across-the-years-template";

/**
 * The calendar's date buttons and the two steps beside the month, which pick a date. The returned
 * function marks the picked one as pressed and as the one tab stop.
 */
function wireDates(o: {
  calendar: HTMLElement;
  /** Back, then forward. */
  steps: readonly HTMLElement[];
  signal: AbortSignal;
  facts: () => NamedFacts | null;
  picked: () => string;
  pick: (date: string) => void;
}): () => void {
  const { calendar, steps, signal } = o;
  const buttons = (): HTMLButtonElement[] => [
    ...calendar.querySelectorAll<HTMLButtonElement>("button[data-date]"),
  ];
  const stops = roving(calendar, { items: buttons, signal });

  /** The date `by` places from the picked one, `""` past either end. */
  function stepped(by: -1 | 1): string {
    const facts = o.facts();
    if (facts === null) return "";
    const all = datesShown(facts).map((d) => d.date);
    const at = all.indexOf(o.picked());
    return at === -1 ? "" : (all[at + by] ?? "");
  }

  const pick = (date: string): void => {
    if (date !== "") o.pick(date);
  };

  calendar.addEventListener(
    "click",
    (e) => {
      const button = (e.target as Element).closest<HTMLElement>(
        "button[data-date]",
      );
      if (button === null) return;
      stops.set(button);
      pick(button.dataset["date"]!);
    },
    { signal },
  );
  steps.forEach((button, i) => {
    button.addEventListener("click", () => pick(stepped(i === 0 ? -1 : 1)), {
      signal,
    });
  });

  return () => {
    for (const button of buttons()) {
      const on = button.dataset["date"] === o.picked();
      button.setAttribute("aria-pressed", String(on));
      if (on) tabStop(buttons(), button);
    }
    steps.forEach((button, i) => {
      button.setAttribute(
        "aria-disabled",
        String(stepped(i === 0 ? -1 : 1) === ""),
      );
    });
  };
}

function setupWidget(
  root: HTMLElement,
  lib: PawukonLib,
  signal: AbortSignal,
  today: string,
  thisYear: string,
): CalendarToolController<HolyDayState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const wukuEl = el<HTMLSelectElement>("wuku");
  const weekdayEl = el<HTMLSelectElement>("weekday");
  const toolLink = (kind: WidgetKind): HTMLElement | null =>
    widgetEl.querySelector<HTMLElement>(
      `[role="group"][aria-label="${TOOL_LINKS_LABEL}"] a[href*="${kind}"]`,
    );
  /** The tools a link hands the picked date to. */
  const dated = (["pawukon-cycle-map", "ten-weeks-side-by-side"] as const).map(
    (kind) => ({ kind, link: toolLink(kind) }),
  );

  let state = readArgs({}, thisYear);
  let facts: NamedFacts | null = null;
  /** The date the reader picked, `""` where the calendar holds none. */
  let date = "";
  /* A day chosen in the selects is the reader's own, whatever it is called elsewhere. */
  let custom = false;

  const weekdayOf = (date: string): string =>
    lib.calendar.formatDate(date, "en", { weekday: "long" });

  const years = wireYearControl(
    widgetEl,
    el,
    signal,
    (firstYear, fromSlider) => {
      state = { ...state, firstYear };
      if (!fromSlider && !Number.isNaN(yearNumber(firstYear))) {
        years.recentre(yearBounds(firstYear));
      }
      draw();
    },
    { bounds: yearBounds(state.firstYear) },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  const calendar = el("years");
  const markPicked = wireDates({
    calendar,
    steps: [el("back"), el("forward")],
    signal,
    facts: () => facts,
    picked: () => date,
    pick: (next) => {
      date = next;
      drawPick();
    },
  });

  /** What follows the picked date: its mark, its month, its year's calls, the link and the sentence. */
  function drawPick(): void {
    if (facts === null) return;
    const year = yearOfDate(facts, date);
    markPicked();
    setHtml(el("picked"), namedLines(year.dates.find((d) => d.date === date)));
    setHtml(el("month"), pickedMonth(isoMonth(lib.calendar, date), date));
    for (const { kind, link } of dated) {
      setToolLink(
        link,
        date === "" ? null : encodeWidgetPermalink(kind, { date }),
      );
    }
    setHtml(
      el("calls-slot"),
      callsFrame(callText(facts, year), MAX_CALL_LINES),
    );
    setHtml(el("sentence"), srOnly(sentenceOf(facts, state, date)));
  }

  function draw(): void {
    presetEl.value = custom ? CUSTOM_PRESET_ID : matchPreset(state, thisYear);
    wukuEl.value = String(state.wuku);
    weekdayEl.value = String(state.dayOfWeek);
    const next = namedFacts(holyDayYears(lib, state, today), weekdayOf);
    facts = next;
    paintSignalPlates(el("plates"), holyDayPlates(next));
    setHtml(calendar, yearCalendar(next));
    /* A date the calendar no longer holds is not picked. */
    if (!datesShown(next).some((d) => d.date === date)) date = firstPick(next);
    drawPick();
  }

  /** Writes a whole state into the controls and reads it. */
  function apply(next: HolyDayState): void {
    state = next;
    custom = false;
    date = "";
    years.recentre(yearBounds(state.firstYear));
    years.set(state.firstYear);
    draw();
  }

  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => presetState(value, thisYear),
    apply,
    signal,
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== wukuEl && e.target !== weekdayEl) return;
      state = {
        ...state,
        wuku: Number(wukuEl.value),
        dayOfWeek: Number(weekdayEl.value) as IsoWeekday,
      };
      custom = true;
      draw();
    },
    { signal },
  );

  apply(state);
  return { readState: () => state, apply };
}

export const mountGalunganAcrossTheYears: MountFn<PawukonDayArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadPawukonLib,
    isSeeded,
    readArgs: (args: PawukonDayArgs) => readArgs(args, String(readersYear())),
    permalinkOf,
    setup: (root: HTMLElement, lib: PawukonLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, readersDate(), String(readersYear())),
  });
