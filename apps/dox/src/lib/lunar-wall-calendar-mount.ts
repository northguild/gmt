/**
 * The Lunar Wall Calendar, mountable on its tool page and in the chat rail.
 *
 * The reader gives a date (typed, a preset, a month button or a key in the grid). The page is
 * that date's month with the date selected: each day shows its Vietnamese lunar date, and a
 * switch adds the Chinese one and hatches the days the two read differently. Every date on screen
 * is a library call; the widget applies no calendar rule (`lunar-wall-calendar.ts` reads them,
 * `-view.ts` writes them).
 *
 * `renderLunarWallCalendarTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. The grid's keys and clicks are `dateGrid`'s: a move inside the
 * month reselects a cell and reads nothing; a move into another month draws that month.
 */
import {
  button,
  chevron,
  dateInput,
  field,
  findWidget,
  hold,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  switchField,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import { signalPlates } from "~/widgets/families/holiday/signal-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import {
  callsFrame,
  callsSection,
} from "~/widgets/families/yearly/calls-frame";
import { dateGrid } from "~/widgets/primitives/date-grid";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/lunar-wall-calendar.module.css";
import { COMPARED } from "~/data/lunar-pair";
import {
  WALL_PRESETS,
  type WallPreset,
} from "~/data/lunar-wall-calendar-presets";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { lunarRow, sinceNote } from "./lunar-calendars";
import { loadLunarLib, type LunarLib } from "./lunar-lib";
import {
  callsOf,
  CUSTOM_PRESET_ID,
  isSeeded,
  matchPreset,
  maxCallLines,
  permalinkOf,
  presetState,
  readArgs,
  wallMonth,
  type LunarWallCalendarArgs,
  type WallMonth,
  type WallState,
} from "./lunar-wall-calendar";
import {
  dayName,
  monthSentence,
  pageOf,
  refusedSentence,
  wallKey,
  wallPlates,
} from "./lunar-wall-calendar-view";
import type { MountFn } from "./widget-mount";
import { readersDate } from "./year-input";

export type { LunarWallCalendarArgs } from "./lunar-wall-calendar";

const WIDGET_NAME = "lunar-wall-calendar";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, WALL_PRESETS);

const MAX_CALL_LINES = maxCallLines(COMPARED);

/** The widest note any calendar of the pair can show, so the held line keeps its box. */
const WIDEST_NOTE = sinceNote(COMPARED, Number.NEGATIVE_INFINITY) ?? "";

/**
 * The dates a date field can hold. The field blanks any other value (a year past four digits
 * with its sign, or text), and the early-input replay would then take that blank as the reader's
 * own, so a date the field cannot show is left off the server's markup and seeded by `mount`.
 */
const FIELD_DATE = /^\d{4,6}-\d{2}-\d{2}$/;

const SECOND_LABEL = lunarRow(COMPARED[1]).label;

const STEPS = [
  { name: "previous", label: "Previous month", months: -1 },
  { name: "next", label: "Next month", months: 1 },
] as const;

/** A line of text that keeps the box of the longest thing it can say. */
const held = (text: string): SafeHtml =>
  hold(html`${text}`, [WIDEST_NOTE], { ghostClass: styles.text });

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The month, plates and
 * calls are drawn with no result here, without the library; `mount` draws every result. The
 * reader's own day is never baked into the server's page, so "this month" shows no date there.
 */
export function renderLunarWallCalendarTemplate(
  idPrefix: string,
  args: LunarWallCalendarArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args, "");
  /** A month button either side of the date: an arrow, named by its label. */
  const stepButton = (step: (typeof STEPS)[number]): SafeHtml =>
    button({
      id: id(step.name),
      label: step.label,
      icon: chevron(step.name),
      labelHidden: true,
    });

  const inputs = section(
    { id: id("input"), heading: "1. Choose a date", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: matchPreset(state, ""),
      options: PRESET_OPTIONS,
    })}${field({
      id: id("date"),
      label: "Date",
      control: ({ id: cid, describedBy }) =>
        html`<div class="${styles.steps}">${stepButton(STEPS[0])}${dateInput({
          id: cid,
          value: FIELD_DATE.test(state.date) ? state.date : "",
          describedBy,
        })}${stepButton(STEPS[1])}</div>`,
    })}${switchField({
      id: id("compare"),
      label: `Also show the ${SECOND_LABEL} date`,
      checked: state.compare,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The month", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(wallPlates(null, COMPARED)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("month")}" class="${styles.month}">${pageOf(null, COMPARED, state.compare)}</div
      ><div id="${id("note")}">${held("")}</div>${wallKey()}`,
      { gate: "frame" },
    ),
  );

  const calls = callsSection(id, styles.slot, MAX_CALL_LINES);

  return widget(
    { name: WIDGET_NAME, label: "Lunar Wall Calendar", scope: idPrefix },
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
  today: string,
): CalendarToolController<WallState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const dateEl = el<HTMLInputElement>("date");
  const compareEl = el<HTMLInputElement>("compare");
  const monthEl = el("month");
  const buttons = {
    previous: el<HTMLButtonElement>("previous"),
    next: el<HTMLButtonElement>("next"),
  };

  let state: WallState = presetState(WALL_PRESETS[0], today);
  let model: WallMonth | null = null;
  /** The month sentence the status last said, so a move inside a month does not repeat it. */
  let said = "";

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  /** The month holding `date`: the one on the page when the day is in it, else read afresh. */
  function modelFor(date: string): WallMonth | null {
    const day = model?.days.find((d) => d.iso === date);
    return model !== null && day !== undefined
      ? { ...model, selected: day }
      : wallMonth(lib, COMPARED, date);
  }

  const stepped = (months: number): string =>
    lib.calendar.addDate(state.date, { months });

  function drawMonth(): void {
    setHtml(monthEl, pageOf(model, COMPARED, state.compare));
  }

  /** Everything but the grid and the status: the controls, plates, note, buttons and calls. */
  function drawReading(): void {
    presetEl.value = matchPreset(state, today);
    if (dateEl.value !== state.date) dateEl.value = state.date;
    compareEl.checked = state.compare;
    setHtml(el("plates"), signalPlates(wallPlates(model, COMPARED)));
    setHtml(el("note"), held(model?.note ?? ""));
    for (const step of STEPS) {
      buttons[step.name].setAttribute(
        "aria-disabled",
        String(stepped(step.months) === ""),
      );
    }
    setHtml(
      el("calls-slot"),
      callsFrame(
        model === null
          ? ""
          : callsOf(model, COMPARED, state.date, state.compare).join("\n"),
        MAX_CALL_LINES,
      ),
    );
  }

  /** The status, said once: the day and the month after a control, the month alone after a key. */
  function say(withDay: boolean): void {
    const month =
      model === null ? "" : monthSentence(model, COMPARED, state.compare);
    if (model === null) {
      said = "";
      setHtml(el("sentence"), srOnly(refusedSentence(state.date)));
    } else if (withDay) {
      said = month;
      setHtml(
        el("sentence"),
        srOnly(
          `${dayName(model, model.selected, COMPARED, state.compare)}. ${month}`,
        ),
      );
    } else if (month !== said) {
      said = month;
      setHtml(el("sentence"), srOnly(month));
    }
  }

  /** A control (not the grid) set the date: the whole page is drawn again. */
  function draw(): void {
    model = modelFor(state.date);
    drawMonth();
    drawReading();
    say(true);
  }

  const grid = dateGrid(monthEl, {
    signal,
    move: (iso, by) => lib.calendar.addDate(iso, by),
    onSelect(iso) {
      state.date = iso;
      model = modelFor(iso);
      if (!grid.select(iso)) drawMonth();
      drawReading();
      say(false);
    },
  });

  function apply(next: WallState): void {
    state = next;
    draw();
  }

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = WALL_PRESETS.find(
          (p: WallPreset) => p.id === presetEl.value,
        );
        if (chosen !== undefined) {
          apply({ ...presetState(chosen, today), compare: state.compare });
        }
      } else if (e.target === compareEl) {
        state.compare = compareEl.checked;
        draw();
      }
    },
    { signal },
  );
  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target !== dateEl) return;
      state.date = dateEl.value;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "click",
    (e) => {
      const target = e.target instanceof Element ? e.target : null;
      for (const step of STEPS) {
        if (target?.closest(`#${CSS.escape(buttons[step.name].id)}`) === null) {
          continue;
        }
        const to = stepped(step.months);
        if (to !== "") apply({ ...state, date: to });
      }
    },
    { signal },
  );

  apply(state);

  return { readState: () => state, apply };
}

/**
 * The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock.
 * "This month" is that day's month, and a preset or permalink naming it matches by that day.
 */
export function createLunarWallCalendarMount(
  today: () => string,
): MountFn<LunarWallCalendarArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadLunarLib,
    isSeeded,
    readArgs: (args: LunarWallCalendarArgs) => readArgs(args, today()),
    permalinkOf: (state: WallState) => permalinkOf(state, today()),
    setup: (root: HTMLElement, lib: LunarLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountLunarWallCalendar = createLunarWallCalendarMount(readersDate);
