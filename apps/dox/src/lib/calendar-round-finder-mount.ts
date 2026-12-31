/**
 * The Calendar Round Finder, mountable on its tool page and in the chat rail.
 *
 * The reader names a Tzolkʼin, a Haabʼ, a date and a correlation. The tool finds the latest
 * Tzolkʼin, Haabʼ and Calendar Round on or before the date, draws every match in the one Calendar
 * Round that ends on that date, and reads the latest match of each. Every string on screen is a
 * library call: `finderFacts` holds the calls and `calendar-round-finder-view.ts` the markup.
 *
 * `renderCalendarRoundFinderTemplate` writes the chrome from builders only, without the library.
 * `mount` finds its parts by id and delegates every listener on the widget with the mount's
 * `signal`. A change redraws in place: the fields keep their elements, so focus survives typing,
 * and every readout reserves the widest answer.
 */
import { onwardLinks } from "./onward-links";
import {
  button,
  buttonRow,
  field,
  findWidget,
  html,
  idScope,
  section,
  setHtml,
  srOnly,
  textInput,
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
import {
  correlationField,
  paintCorrelationError,
  type CorrelationError,
} from "~/widgets/families/maya/correlation-field";
import { mayaGhosts, BLANK_GHOSTS } from "~/widgets/families/maya/maya-plates";
import {
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/calendar-round-finder.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  FINDER_FIELDS,
  MAX_CALL_LINES,
  callsOf,
  finderFacts,
  type CalendarRoundFinderArgs,
  type FinderFacts,
  type FinderField,
  type FinderState,
} from "./calendar-round-finder";
import {
  CUSTOM_PRESET_ID,
  FINDER_PRESETS,
  dayFields,
  isSeeded,
  permalinkOf,
  presetState,
  readArgs,
  settle,
} from "./calendar-round-finder-state";
import {
  handoffHintOf,
  headline,
  lanesOf,
  pagesOf,
  paintHeadline,
  refusedFields,
  sentenceOf,
  statusLine,
  statusOf,
  summarySlot,
  typedProblems,
} from "./calendar-round-finder-view";
import { printCalls } from "./calendrical-text";
import { loadMayaLib, type MayaLib } from "./maya-lib";
import type { MountFn } from "./widget-mount";
import { openingNote } from "~/data/calendar-round-finder-presets";

export type { CalendarRoundFinderArgs } from "./calendar-round-finder";

const WIDGET_NAME = "calendar-round-finder";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, FINDER_PRESETS);
const EARLIER_HINT = "This is the library's first date: nothing is earlier.";

const callsFrameOf = (text: string): SafeHtml =>
  callsFrame(text, MAX_CALL_LINES);

/** The id a field's input has under `id(...)`. */
const PART: Record<Exclude<FinderField, "correlation">, string> = {
  tzNumber: "tz-number",
  tzName: "tz-name",
  haabMonth: "haab-month",
  haabDay: "haab-day",
  onOrBefore: "on-or-before",
};

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

const textField = (
  id: (name: string) => string,
  key: Exclude<FinderField, "correlation">,
  label: string,
  value: string,
): SafeHtml =>
  field({
    id: id(PART[key]),
    label,
    control: (ids) =>
      textInput({
        id: ids.id,
        value,
        autocomplete: "off",
        spellcheck: false,
        describedBy: id("status"),
      }),
  });

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The lanes, the pages and
 * the plates are drawn with no result here, without the library; `mount` draws every result.
 */
export function renderCalendarRoundFinderTemplate(
  idPrefix: string,
  args: CalendarRoundFinderArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    {
      id: id("input"),
      heading: "1. A Tzolkʼin, a Haabʼ, a date and a correlation",
      level: 3,
    },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: state.preset,
      options: PRESET_OPTIONS,
      note: openingNote,
    })}<div class="${styles.group}" role="group" aria-label="Tzolkʼin">${textField(id, "tzNumber", "Tzolkʼin number", state.tzNumber)}${textField(id, "tzName", "Tzolkʼin name number", state.tzName)}</div><div class="${styles.group}" role="group" aria-label="Haabʼ">${textField(id, "haabMonth", "Haabʼ month number", state.haabMonth)}${textField(id, "haabDay", "Haabʼ day", state.haabDay)}</div>${textField(id, "onOrBefore", "On or before", state.onOrBefore)}${correlationField(
      {
        id: id("correlation"),
        label: "Correlation",
        value: state.correlation,
      },
    )}<div class="${styles.wide}">${buttonRow(
      html`${button({ id: id("read"), label: "Read from the On or before date" })}${button({ id: id("earlier"), label: "One Calendar Round earlier", describedBy: id("earlier-hint") })}`,
    )}<p class="${styles.hint}" id="${id("earlier-hint")}"></p></div><p class="${styles.status}" id="${id("status")}" aria-live="polite">${statusLine({ text: "", state: "off" })}</p></div>`,
  );

  const lanes = lanesOf(null);
  const reading = section(
    { id: id("reading"), heading: "2. The latest match of each", level: 3 },
    holidayFrame(
      html`${headline(id("headline"), null, BLANK_GHOSTS)}${lanesPager({
        id: id("lanes"),
        label: "Matches",
        axis: lanes.axis,
        lanes: lanes.lanes,
        pages: pagesOf(id("page"), null, BLANK_GHOSTS, ""),
      })}${summarySlot(id("sentence"))}`,
      { gate: "frame" },
    ),
  );

  return widget(
    { name: WIDGET_NAME, label: "Calendar Round Finder", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({ id, slotClass: styles.slot, maxCallLines: MAX_CALL_LINES, links: onwardLinks(WIDGET_NAME) })}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: MayaLib,
  signal: AbortSignal,
): CalendarToolController<FinderState> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const inputOf = Object.fromEntries(
    FINDER_FIELDS.map((key) => [
      key,
      el<HTMLInputElement>(key === "correlation" ? "correlation" : PART[key]),
    ]),
  ) as Record<FinderField, HTMLInputElement>;
  const correlationEl = inputOf.correlation.closest(
    "[data-correlation-field]",
  )!;
  const readEl = el<HTMLButtonElement>("read");
  const earlierEl = el<HTMLButtonElement>("earlier");
  const ghosts = mayaGhosts(lib);
  let state: FinderState = presetState(FINDER_PRESETS[0]!);
  /** The day before the window, where "One Calendar Round earlier" ends. */
  let before: string | null = null;

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wireLanesPager(widgetEl, signal);

  const correlationError = (facts: FinderFacts): CorrelationError =>
    facts.kind === "not-a-number" && facts.field === "correlation"
      ? "not-a-number"
      : facts.kind === "correlation-refused"
        ? "refused"
        : "none";

  function draw(): void {
    presetEl.value = state.preset;
    const facts = finderFacts(lib, state);
    const read = facts.kind === "read" ? facts : null;
    before = read?.window.before ?? null;

    const invalid = new Set<FinderField>([
      ...refusedFields(facts),
      ...typedProblems(state),
    ]);
    for (const key of FINDER_FIELDS) {
      if (key === "correlation") continue;
      if (invalid.has(key)) inputOf[key].setAttribute("aria-invalid", "true");
      else inputOf[key].removeAttribute("aria-invalid");
    }
    // The correlation's own slot says its state; "not a number" names it without a second line.
    paintCorrelationError(
      correlationEl,
      invalid.has("correlation") && facts.kind === "not-a-number"
        ? "not-a-number"
        : correlationError(facts),
    );
    setHtml(el("status"), statusLine(statusOf(facts, state)));

    earlierEl.disabled = read !== null && before === null;
    el("earlier-hint").textContent =
      read !== null && before === null ? EARLIER_HINT : "";

    paintHeadline(el("headline"), facts, ghosts);
    const lanes = lanesOf(read);
    paintLanesPager(widgetEl, {
      ...lanes,
      pages: pagesOf(id("page"), facts, ghosts, state.correlation),
    });
    const hint = widgetEl.querySelector<HTMLElement>('[id$="-handoff-hint"]');
    if (hint !== null) hint.textContent = handoffHintOf(facts);
    setHtml(el("sentence"), srOnly(sentenceOf(facts, state)));
    setHtml(el("calls-slot"), callsFrameOf(printCalls(callsOf(facts))));
  }

  function syncControls(): void {
    for (const key of FINDER_FIELDS) {
      if (inputOf[key].value !== state[key]) inputOf[key].value = state[key];
    }
  }

  function apply(next: FinderState): void {
    state = settle(lib, next);
    syncControls();
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      const key = FINDER_FIELDS.find((k) => inputOf[k] === e.target);
      if (key === undefined) return;
      state = { ...state, [key]: inputOf[key].value, preset: CUSTOM_PRESET_ID };
      draw();
    },
    { signal },
  );

  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = FINDER_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen) apply(presetState(chosen));
    },
    { signal },
  );

  widgetEl.addEventListener(
    "click",
    (e) => {
      if (!(e.target instanceof Element)) return;
      const pressed = e.target.closest("button");
      if (pressed === readEl) {
        const read = dayFields(lib, state.onOrBefore, state.correlation);
        if (read !== null)
          apply({ ...state, ...read, preset: CUSTOM_PRESET_ID });
      } else if (pressed === earlierEl) {
        if (before !== null) {
          apply({ ...state, onOrBefore: before, preset: CUSTOM_PRESET_ID });
        }
      }
    },
    { signal },
  );

  apply(state);

  return { readState: () => state, apply };
}

export const mountCalendarRoundFinder: MountFn<CalendarRoundFinderArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadMayaLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
