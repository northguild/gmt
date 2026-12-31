/**
 * Skipped and Repeated Days, mountable on its tool page and in the chat rail.
 *
 * The reader chooses a calendar, a year and a lunar month, and drags through the month's civil
 * days: the plates show the number printed on the day, the drawing joins each number to its dates
 * and the calls are printed. Every date and number is a library call (`printed-days.ts` reads the
 * month, `skipped-and-repeated-days.ts` the day, `-view.ts` writes them).
 *
 * `renderSkippedAndRepeatedDaysTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids.
 */
import { onwardLinks } from "./onward-links";
import { KALACAKRA_RANGE } from "~/data/calendar-ranges";
import { paintDayThreads } from "~/widgets/families/calendrical/day-threads";
import {
  disclosure,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  widget,
  type SafeHtml,
} from "~/widgets/builders";
import { heldText, paintHeldText } from "~/widgets/families/holiday/held-text";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import styles from "~/widgets/tools/skipped-and-repeated-days.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadCalendricalLib, type CalendricalLib } from "./calendrical-lib";
import { printCalls } from "./calendrical-text";
import { type PrintedDayId, type PrintedMonth } from "./printed-days";
import {
  MAX_CALL_LINES,
  dayFacts,
  monthCodesOf,
  type DayInput,
} from "./skipped-and-repeated-days";
import { printedMonthFields, wirePrintedMonth } from "./printed-month-controls";
import {
  SKIP_PRESETS,
  isSeeded,
  permalinkOf,
  readArgs,
  type SkippedAndRepeatedDaysArgs,
} from "./skipped-and-repeated-days-state";
import {
  SENTENCE_SIZERS,
  dayPlates,
  monthDrawing,
  monthTable,
  sentenceOf,
  summaryOf,
  valueTextOf,
} from "./skipped-and-repeated-days-view";
import type { MountFn } from "./widget-mount";
import { yearNumber } from "./year-input";
import { openingNote } from "~/data/skipped-and-repeated-days-presets";

export type { SkippedAndRepeatedDaysArgs } from "./skipped-and-repeated-days-state";

const WIDGET_NAME = "skipped-and-repeated-days";

const rangeOf = (calendar: PrintedDayId) => KALACAKRA_RANGE[calendar];

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. Nothing is read here: `mount` draws every result.
 */
export function renderSkippedAndRepeatedDaysTemplate(
  idPrefix: string,
  args: SkippedAndRepeatedDaysArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A lunar month", level: 3 },
    printedMonthFields({
      id,
      classes: { controls: styles.controls, wide: styles.wide },
      presets: SKIP_PRESETS,
      note: openingNote,
      state,
      day: {
        label: "Day of the month, by count",
        max: rangeOf(state.calendar).longestMonth,
      },
    }),
  );

  const reading = section(
    { id: id("reading"), heading: "2. Numbers and dates", level: 3 },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(dayPlates(null)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}<div id="${id("summary")}">${heldText({
        text: "",
        state: "ok",
        sizers: SENTENCE_SIZERS,
        label: "The month's numbers",
        gate: "hold",
      })}</div><div id="${id("drawing")}" data-gate="hold">${monthDrawing(null, 1)}</div>${disclosure(
        {
          id: id("rows-toggle"),
          label: "The month as a table",
          flow: true,
          children: html`<div id="${id("rows")}">${monthTable(null)}</div>`,
        },
      )}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Skipped and Repeated Days", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({ id, slotClass: styles.slot, maxCallLines: MAX_CALL_LINES, links: onwardLinks(WIDGET_NAME) })}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: CalendricalLib,
  signal: AbortSignal,
): CalendarToolController<DayInput> {
  const controls = wirePrintedMonth(root, {
    widget: WIDGET_NAME,
    signal,
    presets: SKIP_PRESETS,
    dayMax: (state) => rangeOf(state.calendar).longestMonth,
    draw,
  });
  const { el, daySlider } = controls;
  /** The month the drawing and the table show, so a drag only moves the mark. */
  let drawn: string | null = null;

  function drawMonth(
    calendar: PrintedDayId,
    month: PrintedMonth | null,
    count: number,
  ): void {
    const key = month === null ? "" : `${calendar} ${month.year} ${month.code}`;
    if (key === drawn) {
      if (month !== null) paintDayThreads(el("drawing"), String(count));
      return;
    }
    drawn = key;
    setHtml(el("drawing"), monthDrawing(month, count));
    setHtml(el("rows"), monthTable(month));
  }

  function draw(state: DayInput): void {
    const asked = state.month;
    const facts = dayFacts(lib, state);
    const ok = facts.kind === "ok" ? facts : null;
    if (ok !== null) state.month = ok.month.code;
    const year = yearNumber(state.year);
    controls.offerMonths(
      Number.isInteger(year) ? monthCodesOf(lib, state.calendar, year) : [],
    );
    if (ok !== null) {
      daySlider.formatValue = () => valueTextOf(ok);
      daySlider.max = ok.month.days;
      daySlider.ends = ["1", String(ok.month.days)];
      daySlider.value = ok.count;
    }
    paintSignalPlates(el("plates"), dayPlates(facts));
    const line = summaryOf(facts, asked);
    paintHeldText(el("summary"), line.text, line.state);
    drawMonth(state.calendar, ok?.month ?? null, ok?.count ?? 1);
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(ok?.calls ?? []), MAX_CALL_LINES),
    );
    setHtml(el("sentence"), srOnly(sentenceOf(facts, asked)));
  }

  controls.apply(controls.state());

  return { readState: controls.state, apply: controls.apply };
}

export const mountSkippedAndRepeatedDays: MountFn<SkippedAndRepeatedDaysArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadCalendricalLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
