/**
 * The Rokuyō Day Finder, mountable on its tool page and in the chat rail.
 *
 * The reader picks a day name, a year and optionally a weekday. The tool marks every matching day
 * on a year grid, lists them month by month and shows one day under all three resolutions. It opens
 * with no name chosen and never picks one. Every name and date is a library call
 * (`rokuyo-day-finder.ts`); a year is read once, and slider moves are read once per frame.
 *
 * A list button or a press on a day of the grid shows that day. The pager and its buttons are the
 * keyboard path to every match; the grid is a picture.
 */
import { onwardLinks } from "./onward-links";
import { CUSTOM_PRESET_ID } from "~/data/rokuyo-day-finder-presets";
import {
  field,
  findWidget,
  html,
  idScope,
  section,
  select,
  setHtml,
  srOnly,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { wirePagers } from "~/widgets/builders/pager";
import {
  dayGrid,
  paintDayGrid,
  wireDayGrid,
} from "~/widgets/families/calendrical/day-grid";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import {
  paintResolutionFrame,
  paintResolutionPlates,
  resolutionFrame,
} from "~/widgets/families/japanese/resolution-plates";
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
import styles from "~/widgets/tools/rokuyo-day-finder.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import { callsOf, readDay, type DayReading } from "./japanese-reader";
import {
  NO_MATCHES,
  YEAR_BOUNDS,
  firstMatch,
  isSeeded,
  matchPreset,
  matchesOf,
  permalinkOf,
  presetYear,
  readArgs,
  rokuyoYear,
  weekdayOf,
  type FinderState,
  type Matches,
  type RokuyoDayFinderArgs,
  type RokuyoYear,
} from "./rokuyo-day-finder";
import {
  GRID_LEGEND,
  GRID_UNIT,
  NAME_OPTIONS,
  PRESET_LIST,
  WEEKDAY_OPTIONS,
  countPlates,
  emptyFrame,
  gridLabel,
  gridRows,
  linksOf,
  monthBody,
  monthPager,
  sentenceOf,
} from "./rokuyo-day-finder-view";
import { afterFrames } from "./slides/frames";
import type { MountFn } from "./widget-mount";
import { readersYear } from "./year-input";

export type { RokuyoDayFinderArgs } from "./rokuyo-day-finder";

const WIDGET_NAME = "rokuyo-day-finder";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, PRESET_LIST);

/** A day's reading under three resolutions makes six calls. */
const CALL_LINES = 6;

const monthSlot = (month: number): string => `month-${month}`;

/**
 * The widget's chrome, seeded with `args`. Nothing is read here: the grid, the counts, the pages
 * and the plates are drawn with no result, and `mount` draws every one.
 */
export function renderRokuyoDayFinderTemplate(
  idPrefix: string,
  args: RokuyoDayFinderArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const thisYear = readersYear();
  const state = readArgs(args, thisYear);

  const inputs = section(
    { id: id("input"), heading: "1. A day name and a year", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state.year, thisYear),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("rokuyo"),
      label: "Day name",
      control: ({ id: cid }) =>
        html`<div class="${styles.names}">${select({
          id: cid,
          value: state.rokuyo ?? "",
          options: NAME_OPTIONS,
        })}</div>`,
    })}${field({
      id: id("weekday"),
      label: "Weekday",
      control: ({ id: cid }) =>
        select({
          id: cid,
          value: String(state.weekday ?? ""),
          options: WEEKDAY_OPTIONS,
        }),
    })}${yearControl({
      id,
      label: "Year",
      sliderLabel: "Year slider",
      year: state.year,
      bounds: YEAR_BOUNDS,
    })}</div>`,
  );

  const days = section(
    { id: id("days"), heading: "2. The days of the year", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("counts"),
        plates: signalPlates(countPlates(state, null, NO_MATCHES)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${dayGrid({
        part: id("grid"),
        label: gridLabel(state),
        columns: 31,
        rows: gridRows(null, NO_MATCHES, null),
        legend: GRID_LEGEND,
        unit: GRID_UNIT,
      })}${monthPager(
        id("grid"),
        (month) => id(monthSlot(month)),
        (month) => monthBody(month, state, null, NO_MATCHES),
      )}<div id="${id("day")}">${resolutionFrame(emptyFrame(state, null))}</div
        ><div id="${id("links")}">${linksOf(null, false)}</div>`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Rokuyō Day Finder", scope: idPrefix },
    html`${inputs}${days}${toolFooter({ id, slotClass: styles.slot, maxCallLines: CALL_LINES, callsLabel: "Every call behind the shown day", links: onwardLinks(WIDGET_NAME) })}`,
  );
}

function setupWidget(
  root: HTMLElement,
  lib: JapaneseLib,
  signal: AbortSignal,
): CalendarToolController<FinderState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const nameEl = el<HTMLSelectElement>("rokuyo");
  const weekdayEl = el<HTMLSelectElement>("weekday");
  const gridEl = el("grid");
  const thisYear = readersYear();

  let state = readArgs({}, thisYear);
  let year: RokuyoYear | null = null;
  let matches: Matches = NO_MATCHES;
  let waiting = false;

  /** The counts, the grid's marks and the month lists: what a name, year or weekday changes. */
  function draw(): void {
    year = rokuyoYear(lib, state.year);
    matches = matchesOf(year, state.rokuyo, state.weekday);
    presetEl.value = matchPreset(state.year, thisYear);
    paintSignalPlates(el("counts"), countPlates(state, year, matches));
    setHtml(el("sentence"), srOnly(sentenceOf(state, year, matches)));
    for (let month = 1; month <= 12; month += 1) {
      setHtml(el(monthSlot(month)), monthBody(month, state, year, matches));
    }
    drawDay();
  }

  /** The day shown: its marks, its plates, its calls and its links. No list is rewritten. */
  function drawDay(): void {
    paintDayGrid(gridEl, {
      label: gridLabel(state),
      rows: gridRows(year, matches, state.shown),
      unit: GRID_UNIT,
    });
    thin();
    for (const button of widgetEl.querySelectorAll("[data-day]")) {
      button.setAttribute(
        "aria-pressed",
        String(button.getAttribute("data-day") === state.shown),
      );
    }
    const reading: DayReading | null =
      state.shown === null ? null : readDay(lib, state.shown);
    if (reading === null) {
      paintResolutionFrame(el("day"), emptyFrame(state, year));
    } else {
      paintResolutionPlates(el("day"), reading);
    }
    // With no day shown, the calls are those of the first match: the form each day takes.
    const first = firstMatch(matches);
    const called = reading ?? (first === null ? null : readDay(lib, first));
    setHtml(
      el("calls-slot"),
      callsFrame(called === null ? "" : callsOf(called).join("\n"), CALL_LINES),
    );
    setHtml(
      el("links"),
      linksOf(
        state.shown,
        reading?.kind === "read" && reading.day.kind === "split",
      ),
    );
  }

  /** Turns the pager to the shown day's month, by the press on its row that the pager hears. */
  function turnToShown(): void {
    const day = year?.days.find((d) => d.iso === state.shown);
    if (day === undefined) return;
    gridEl.querySelector<HTMLElement>(`[data-row="${day.month}"]`)?.click();
  }

  const setYear = (next: string): void => {
    state.year = next;
    // A day shown belongs to its year.
    if (!state.shown?.startsWith(`${next}-`)) state.shown = null;
  };

  const yearInput = wireYearControl(
    widgetEl,
    el,
    signal,
    (next) => {
      setYear(next);
      if (waiting) return;
      waiting = true;
      // A drag sends many years a frame; the last is the one read.
      afterFrames(
        window,
        1,
        () => {
          waiting = false;
          draw();
        },
        signal,
      );
    },
    { bounds: YEAR_BOUNDS },
  );
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wirePagers(widgetEl, signal);

  // The press also reaches the row, so the pager turns to the month on its own.
  const thin = wireDayGrid(gridEl, signal, (row, column) => {
    const day = year?.days.find(
      (d) => d.month === row + 1 && d.day === column + 1,
    );
    if (day === undefined) return;
    state.shown = day.iso;
    drawDay();
  });

  function apply(next: FinderState): void {
    state = next;
    nameEl.value = state.rokuyo ?? "";
    weekdayEl.value = String(state.weekday ?? "");
    yearInput.set(state.year);
    draw();
    turnToShown();
  }

  widgetEl.addEventListener(
    "click",
    (e) => {
      if (!(e.target instanceof Element)) return;
      const iso = e.target.closest("[data-day]")?.getAttribute("data-day");
      if (!iso) return;
      state.shown = iso;
      drawDay();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const next = presetYear(presetEl.value, thisYear);
        if (next === null) return;
        setYear(next);
        yearInput.set(next);
      } else if (e.target === nameEl) {
        state.rokuyo = readArgs({ rokuyo: nameEl.value }, thisYear).rokuyo;
      } else if (e.target === weekdayEl) {
        state.weekday = weekdayOf(weekdayEl.value);
      } else return;
      draw();
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

export const mountRokuyoDayFinder: MountFn<RokuyoDayFinderArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadJapaneseLib,
    isSeeded,
    readArgs: (args: RokuyoDayFinderArgs) => readArgs(args, readersYear()),
    permalinkOf,
    setup: setupWidget,
  });
