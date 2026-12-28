/**
 * The Rokuyō Calendar, mountable on its tool page and in the chat rail.
 *
 * The reader gives a date (typed, a preset, a month button or a key in the grid). The page is
 * that date's month with the date picked: each day shows its rokuyō, a figure under it shows the
 * six-day cycle step and break, and plates give the picked day under all three ways of numbering
 * the winter of 2033-34. Every date and name on screen is a library call
 * (`rokuyo-calendar.ts` reads them, `-view.ts` writes them).
 *
 * `renderRokuyoCalendarTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` delegates every listener with the mount's `signal`. The grid's keys
 * and clicks are `dateGrid`'s: a move inside the month reads nothing; a move into another month
 * reads that month.
 */
import { onwardLinks } from "./onward-links";
import { ROKUYO_PRESETS } from "~/data/rokuyo-calendar-presets";
import styles from "~/widgets/tools/rokuyo-calendar.module.css";
import timelineStyles from "~/widgets/builders/timeline.module.css";
import {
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
  monthInputs,
  wireMonthStepper,
} from "~/widgets/families/calendrical/month-stepper";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import {
  paintResolutionPlates,
  resolutionFrame,
  uniformFrame,
} from "~/widgets/families/japanese/resolution-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import { dateGrid } from "~/widgets/primitives/date-grid";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { moveDate } from "./iso-month";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import type { DayReading } from "./japanese-reader";
import { onWidthChange, thinTickLabels } from "./label-fit";
import {
  callLines,
  CUSTOM_PRESET_ID,
  isSeeded,
  matchPreset,
  maxCallLines,
  permalinkOf,
  presetDate,
  readArgs,
  rokuyoMonth,
  type RokuyoCalendarArgs,
  type RokuyoMonth,
  type RokuyoState,
} from "./rokuyo-calendar";
import {
  caption,
  dayName,
  figureOf,
  links,
  pageOf,
} from "./rokuyo-calendar-view";
import type { MountFn } from "./widget-mount";
import { readersDate, yearNumber } from "./year-input";

export type { RokuyoCalendarArgs } from "./rokuyo-calendar";

const WIDGET_NAME = "rokuyo-calendar";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, ROKUYO_PRESETS);

/** The plates before the library has read anything: a dash, and no claim. */
const blankPlates = (): SafeHtml => resolutionFrame(uniformFrame("–", "muted"));

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The month, figure,
 * plates and calls are drawn with no result here, without the library; `mount` draws every
 * result. The reader's own day is never baked into the server's page.
 */
export function renderRokuyoCalendarTemplate(
  idPrefix: string,
  args: RokuyoCalendarArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, "");
  const inputs = monthInputs({
    id,
    styles,
    preset: matchPreset(state, ""),
    options: PRESET_OPTIONS,
    date: state.date,
  });

  const reading = section(
    { id: id("reading"), heading: "2. The month", level: 3 },
    holidayFrame(
      html`<div id="${id("month")}" class="${styles.month}">${pageOf(null, "")}</div
      ><div id="${id("figure")}">${figureOf(null, "")}</div
      ><div id="${id("plates")}" data-gate="hold">${blankPlates()}</div
      ><div id="${id("sentence")}" role="status"></div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.calls,
    maxCallLines,
    callsLabel: "Every call behind the date shown",
    links: onwardLinks(WIDGET_NAME),
  });
  const onward = html`<div id="${id("links")}">${links("", null, { kind: "refused", iso: "" })}</div>`;

  return widget(
    { name: WIDGET_NAME, label: "Rokuyō Calendar", scope: idPrefix },
    html`${inputs}${reading}${calls}${onward}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: JapaneseLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<RokuyoState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const monthEl = el("month");
  const figureEl = el("figure");

  let state: RokuyoState = { date: today };
  let month: RokuyoMonth | null = null;

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  /** The month holding `date`: the one already read when the day is in it, else read afresh. */
  const monthFor = (date: string): RokuyoMonth | null =>
    month?.days.some((d) => d.iso === date) === true
      ? month
      : rokuyoMonth(lib, date);

  const readingOf = (date: string): DayReading =>
    month?.days.find((d) => d.iso === date)?.reading ?? {
      kind: "refused",
      iso: date,
    };

  /** Keep the axis numbers and the month codes apart at this width. */
  function fit(): void {
    for (const row of figureEl.querySelectorAll<HTMLElement>(
      `.${timelineStyles.axis}, [data-row="month"] > .${timelineStyles.track}`,
    )) {
      thinTickLabels(row, `.${timelineStyles.tick}, .${timelineStyles.value}`);
    }
  }
  const stopWatching = onWidthChange(figureEl, fit);
  signal.addEventListener("abort", stopWatching, { once: true });

  /** Everything but the grid and the status. */
  function drawReading(): void {
    const reading = readingOf(state.date);
    presetEl.value = matchPreset(state, today);
    paintStepper(state.date);
    setHtml(figureEl, figureOf(month, state.date));
    fit();
    paintResolutionPlates(el("plates"), reading);
    setHtml(
      el("calls-slot"),
      callsFrame(callLines(month, reading).join("\n"), maxCallLines),
    );
    const year =
      month === null
        ? null
        : yearNumber(lib.calendar.parseYearFromCalendarDate(state.date));
    setHtml(el("links"), links(state.date, year, reading));
  }

  /** The status: the picked day, and after a control what the month shows. */
  function say(withMonth: boolean): void {
    const day = month?.days.find((d) => d.iso === state.date);
    const text =
      day === undefined
        ? `The library gives no month for ${state.date === "" ? "an empty date" : state.date}.`
        : withMonth
          ? `${dayName(day)}. ${caption(month)}`
          : dayName(day);
    setHtml(el("sentence"), srOnly(text));
  }

  /** A control (not the grid) set the date: the whole page is drawn again. */
  function draw(): void {
    month = monthFor(state.date);
    setHtml(monthEl, pageOf(month, state.date));
    drawReading();
    say(true);
  }

  const grid = dateGrid(monthEl, {
    signal,
    move: (iso, by) => moveDate(lib.calendar, iso, by),
    onSelect(iso) {
      state = { date: iso };
      month = monthFor(iso);
      if (!grid.select(iso)) setHtml(monthEl, pageOf(month, iso));
      drawReading();
      say(false);
    },
  });

  function apply(next: RokuyoState): void {
    state = next;
    draw();
  }

  const paintStepper = wireMonthStepper(
    widgetEl,
    signal,
    (date) => apply({ date }),
    (date, months) => moveDate(lib.calendar, date, { months }),
  );

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = ROKUYO_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen !== undefined) apply({ date: presetDate(chosen, today) });
    },
    { signal },
  );
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createRokuyoCalendarMount(
  today: () => string,
): MountFn<RokuyoCalendarArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadJapaneseLib,
    isSeeded,
    readArgs: (args: RokuyoCalendarArgs) => readArgs(args, today()),
    permalinkOf: (state: RokuyoState) => permalinkOf(state, today()),
    setup: (root: HTMLElement, lib: JapaneseLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountRokuyoCalendar = createRokuyoCalendarMount(readersDate);
