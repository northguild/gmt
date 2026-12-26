/**
 * Ten Weeks Side by Side, mountable on its tool page and in the chat rail.
 *
 * The reader picks a day. The tool draws two weeks of the Pawukon, a row for each of the ten weeks,
 * and names all ten values of the day. A pick inside the two weeks moves only the mark; a typed
 * date, a month arrow, a preset or a link sets the two weeks anew. The widget computes no date:
 * `ten-weeks-side-by-side.ts` reads them, `ten-weeks-side-by-side-view.ts` writes them.
 */
import { setHtml, srOnly, wireDisclosure } from "~/widgets/builders";
import { wireMonthStepper } from "~/widgets/families/calendrical/month-stepper";
import { paintDayPlates } from "~/widgets/families/pawukon/day-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import { roving, tabStop } from "~/widgets/primitives/roving";
import { findWidget } from "~/widgets/root";
import { TOOL_LINKS_LABEL } from "~/widgets/families/calendrical/tool-footer";
import {
  calendarToolMount,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";
import {
  MAX_CALL_LINES,
  callText,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetDate,
  readArgs,
  tenWeeksReader,
  type TenWeeksArgs,
  type TenWeeksState,
  type TwoWeeks,
} from "./ten-weeks-side-by-side";
import { WIDGET_NAME } from "./ten-weeks-side-by-side-template";
import {
  namedLines,
  sentenceOf,
  tenValues,
  weeksGrid,
  type WeekdayText,
} from "./ten-weeks-side-by-side-view";
import { encodeWidgetPermalink } from "./widget-permalink";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import { readersDate } from "./year-input";

export type { TenWeeksArgs } from "./ten-weeks-side-by-side";
export { renderTenWeeksSideBySideTemplate } from "./ten-weeks-side-by-side-template";

function setupWidget(
  root: HTMLElement,
  lib: PawukonLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<TenWeeksState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;
  const gridEl = el("grid");
  const cycleLink = widgetEl.querySelector<HTMLElement>(
    `[role="group"][aria-label="${TOOL_LINKS_LABEL}"] a[href*="pawukon-cycle-map"]`,
  );
  const steps = [el("back"), el("forward")];

  const reader = tenWeeksReader(lib);
  const weekday: WeekdayText = {
    long: (date) => lib.calendar.formatDate(date, "en", { weekday: "long" }),
    narrow: (date) =>
      lib.calendar.formatDate(date, "en", { weekday: "narrow" }),
  };
  let state: TenWeeksState = { date: today };
  /** The two weeks drawn; a refused date leaves them as they were. */
  let window: TwoWeeks | null = null;

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  const paintStepper = wireMonthStepper(
    widgetEl,
    signal,
    (date) => apply({ date }),
    (date, months) => lib.calendar.addDate(date, { months }),
  );

  const columns = (): HTMLButtonElement[] => [
    ...gridEl.querySelectorAll<HTMLButtonElement>("button[data-date]"),
  ];
  roving(gridEl, { items: columns, signal });

  /** The date a day from the shown one, `""` where there is none. */
  const stepped = (days: -1 | 1): string =>
    lib.calendar.addDate(state.date, { days });

  function draw(): void {
    const { date } = state;
    const facts = reader.read(date);
    presetEl.value = matchPreset(date, today);
    paintStepper(date);
    const held = window?.days.some((d) => d.date === date) ?? false;
    if (facts.day !== null && !held) {
      window = reader.windowOf(date, facts.day);
      const focused = gridEl.contains(document.activeElement);
      setHtml(gridEl, weeksGrid(window, weekday));
      if (focused)
        columns()
          .find((b) => b.dataset["date"] === date)
          ?.focus();
    }
    const days = window?.days ?? [];
    const shown = facts.day === null ? "" : date;
    for (const column of columns()) {
      const on = column.dataset["date"] === shown;
      column.setAttribute("aria-pressed", String(on));
      if (on) tabStop(columns(), column);
    }
    if (days.length > 0) {
      daySlider.formatValue = (n) => days[n]?.date ?? "";
      daySlider.max = days.length - 1;
      daySlider.ends = [days[0]!.date, days.at(-1)!.date];
      if (shown !== "") {
        daySlider.value = days.findIndex((d) => d.date === shown);
      }
    }
    steps.forEach((button, i) => {
      button.setAttribute(
        "aria-disabled",
        String(stepped(i === 0 ? -1 : 1) === ""),
      );
    });
    paintDayPlates(el("plates"), facts.day);
    setHtml(el("picked"), namedLines(facts, weekday));
    setHtml(el("values"), tenValues(facts.day, window, shown));
    setToolLink(
      cycleLink,
      shown === ""
        ? null
        : encodeWidgetPermalink("pawukon-cycle-map", { date: shown }),
    );
    setHtml(
      el("calls-slot"),
      callsFrame(
        callText(facts, facts.day === null ? null : window),
        MAX_CALL_LINES,
      ),
    );
    setHtml(el("sentence"), srOnly(sentenceOf(facts, weekday)));
  }

  /** A date from outside the grid: the two weeks are set round it. */
  function apply(next: TenWeeksState): void {
    state = next;
    window = null;
    draw();
  }

  /** A date picked in the grid, on the slider or by a step: the two weeks stay while they hold it. */
  function pick(date: string | undefined): void {
    if (date === undefined || date === "" || date === state.date) return;
    state = { date };
    draw();
  }

  const dateAt = (target: EventTarget | null): string | undefined =>
    (target as Element).closest<HTMLElement>("button[data-date]")?.dataset[
      "date"
    ];
  /* The arrow keys move focus, and the focused day is the picked one. */
  gridEl.addEventListener("focusin", (e) => pick(dateAt(e.target)), { signal });
  gridEl.addEventListener("click", (e) => pick(dateAt(e.target)), { signal });
  steps.forEach((button, i) => {
    button.addEventListener("click", () => pick(stepped(i === 0 ? -1 : 1)), {
      signal,
    });
  });
  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === daySlider) pick(window?.days[daySlider.value]?.date);
    },
    { signal },
  );
  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const date = presetDate(value, today);
      return date === undefined ? undefined : { date };
    },
    apply,
    signal,
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createTenWeeksSideBySideMount(
  today: () => string,
): MountFn<TenWeeksArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadPawukonLib,
    isSeeded,
    readArgs: (args: TenWeeksArgs) => readArgs(args, today()),
    permalinkOf,
    setup: (root: HTMLElement, lib: PawukonLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountTenWeeksSideBySide =
  createTenWeeksSideBySideMount(readersDate);
