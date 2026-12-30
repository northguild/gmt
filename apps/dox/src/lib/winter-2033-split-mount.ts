/**
 * Winter 2033 Split, mountable on its tool page and in the chat rail.
 *
 * Three lanes, one per way of numbering the winter of 2033-34, run over the same days. The reader
 * slides along them or types an ISO date and reads three answers, or names a lunar date and reads
 * the ISO days it falls on. Every answer is a library call (`winter-2033-split.ts` makes them); the
 * widget computes no day and no month, and prefers no resolution.
 *
 * `renderWinter2033SplitTemplate` writes the markup from kit pieces only, with ids from
 * `idScope(idPrefix)`, with rows reserved for what the library fills; `mount` finds its parts by
 * those ids and delegates every listener on the widget with the mount's `signal`. Nothing animates.
 */
import { onwardLinks } from "./onward-links";
import { WINTER_PRESETS } from "~/data/winter-2033-split-presets";
import {
  field,
  findWidget,
  hold,
  html,
  idScope,
  paintCodeFrame,
  section,
  select,
  selectOptions,
  setHtml,
  textInput,
  toolLinks,
  widget,
  wireDisclosure,
  type SafeHtml,
} from "~/widgets/builders";
import {
  lanesPager,
  paintLanesPager,
  wireLanesPager,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  paintResolutionFrame,
  paintResolutionPlates,
  resolutionFrame,
} from "~/widgets/families/japanese/resolution-plates";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import {
  monthCodeOptions,
  presetCell,
  presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { chips, type GmtChips } from "~/widgets/primitives/chips/chips";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { range, type GmtRange } from "~/widgets/primitives/range/range";
import styles from "~/widgets/tools/winter-2033-split.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { loadJapaneseLib, type JapaneseLib } from "./japanese-lib";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import {
  codesOf,
  CUSTOM_PRESET_ID,
  DEFAULT_DATE,
  DEFAULT_LUNAR,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  winterCalls,
  winterFacts,
  winterWindow,
  type Winter2033SplitArgs,
  type WinterFacts,
  type WinterMode,
  type WinterState,
  type WinterWindow,
} from "./winter-2033-split";
import {
  lanesContent,
  linksOf,
  lunarFrame,
  offsetOf,
  OUTSIDE_SAMPLE,
  outsideText,
  PLATE_LINES,
} from "./winter-2033-split-view";

export type { Winter2033SplitArgs } from "./winter-2033-split";

const WIDGET_NAME = "winter-2033-split";
/** The calls a date prints, two per resolution; a lunar date prints one each. */
const MAX_CALL_LINES = 6;

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, WINTER_PRESETS);
const MODES = [
  { value: "date", label: "From a date" },
  { value: "lunar", label: "From a lunar date" },
] as const;

/** The widget's chrome, seeded with `args` so the first paint shows them. `mount` draws every answer. */
export function renderWinter2033SplitTemplate(
  idPrefix: string,
  args: Winter2033SplitArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const date = state.mode === "date" ? state.date : DEFAULT_DATE;
  const lunar = state.mode === "lunar" ? state : DEFAULT_LUNAR;
  const hidden = (mode: WinterMode): SafeHtml =>
    state.mode === mode ? html`` : html`hidden`;
  const textField = (name: string, label: string, value: string): SafeHtml =>
    field({
      id: id(name),
      label,
      control: (ids) =>
        textInput({
          id: ids.id,
          value,
          autocomplete: "off",
          spellcheck: false,
        }),
    });

  const inputs = section(
    { id: id("input"), heading: "1. A day or a lunar date", level: 3 },
    html`<div class="${styles.controls}" data-gate="winter-controls">${presetCell(
      {
        id,
        cellClass: "",
        value: matchPreset(state),
        options: PRESET_OPTIONS,
      },
    )}${chips({
      legend: "Mode",
      kind: "radio",
      name: id("mode"),
      items: MODES.map((m) => ({ ...m, checked: m.value === state.mode })),
    })}<div class="${styles.groups}">
      <div class="${styles.group}" id="${id("date-group")}" ${hidden("date")}>${textField("date", "ISO date", date)}</div>
      <div class="${styles.group}" id="${id("lunar-group")}" ${hidden("lunar")}>${textField("year", "Lunar year", lunar.year)}${field(
        {
          id: id("month"),
          label: "Month code",
          control: (ids) =>
            select({
              id: ids.id,
              options: monthCodeOptions([], lunar.monthCode),
              value: lunar.monthCode,
            }),
        },
      )}${textField("day", "Lunar day", lunar.day)}</div>
    </div></div>`,
  );

  const blank = {
    plates: [0, 1, 2].map(() => ({
      top: "",
      bottom: "",
      state: "live" as const,
    })),
    line: "",
    lineSamples: PLATE_LINES,
  };

  const reading = section(
    { id: id("reading"), heading: "2. Three readings of one winter", level: 3 },
    html`<div class="${styles.results}">
      <div id="${id("lanes")}">${lanesPager({
        id: id("rows"),
        label: "Resolution",
        ...lanesContent(null, null),
      })}</div>
      <div class="${styles.sliderFrame}">
        <div class="${styles.sliderRow}">
          <span class="${styles.sliderLabel}" aria-hidden="true">Day</span>
          ${range({
            id: id("slider"),
            label: "Day in the figure",
            min: 0,
            max: 1,
            step: 1,
            value: 0,
            valueText: date,
            disabled: state.mode === "lunar",
            gate: "winter-slider",
          })}
        </div>
      </div>
      <div class="${styles.outside}" role="status">${hold(
        html`<span id="${id("outside")}"></span>`,
        [OUTSIDE_SAMPLE],
      )}</div>
      <div id="${id("plates")}" data-gate="winter-plates">${resolutionFrame(blank)}</div>
      <div id="${id("links")}">${toolLinks({
        label: "Open this date in another tool",
        links: linksOf(null),
      })}</div>
    </div>`,
  );

  return widget(
    { name: WIDGET_NAME, label: "Winter 2033 Split", scope: idPrefix },
    html`${inputs}${reading}${toolFooter({ id, slotClass: styles.slot!, maxCallLines: MAX_CALL_LINES, links: onwardLinks(WIDGET_NAME) })}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

/** Where the thumb rests for a date the figure does not hold: the nearer end. */
const restingAt = (figure: WinterWindow, iso: string): number =>
  iso < figure.days[0]! ? 0 : figure.days.length - 1;

function setupWidget(
  root: HTMLElement,
  lib: JapaneseLib,
  signal: AbortSignal,
): CalendarToolController<WinterState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const modeEl = widgetEl.querySelector<GmtChips>("gmt-chips")!;
  const slider = el("slider").closest<GmtRange>("gmt-range")!;
  const dateEl = el<HTMLInputElement>("date");
  const yearEl = el<HTMLInputElement>("year");
  const monthEl = el<HTMLSelectElement>("month");
  const dayEl = el<HTMLInputElement>("day");

  const figure = winterWindow(lib);
  let monthCode = monthEl.value;
  /** The value the slider says instead of its day, for a date outside the figure. */
  let outsideValue: string | null = null;
  slider.max = figure.days.length - 1;

  const mode = (): WinterMode => (modeEl.value === "lunar" ? "lunar" : "date");
  const readState = (): WinterState =>
    mode() === "date"
      ? { mode: "date", date: dateEl.value }
      : { mode: "lunar", year: yearEl.value, monthCode, day: dayEl.value };

  function drawMonths(): void {
    const options = monthCodeOptions(codesOf(lib, yearEl.value), monthCode);
    setHtml(monthEl, selectOptions(options, monthCode));
    monthEl.value = monthCode;
  }

  function drawSlider(facts: WinterFacts): void {
    slider.disabled = facts.mode === "lunar";
    outsideValue = null;
    if (facts.mode === "date" && facts.reading.kind !== "refused") {
      const { iso } = facts.reading;
      const at = offsetOf(figure, iso);
      if (at === null) outsideValue = `${iso}, outside the figure`;
      slider.value = at ?? restingAt(figure, iso);
    }
    // Setting the formatter redraws the chip and `aria-valuetext`.
    slider.formatValue = (n) => outsideValue ?? figure.days[n] ?? "";
  }

  function draw(): void {
    const state = readState();
    const facts = winterFacts(lib, state);
    presetEl.value = matchPreset(state);
    el("date-group").hidden = state.mode !== "date";
    el("lunar-group").hidden = state.mode !== "lunar";
    drawMonths();
    drawSlider(facts);
    paintLanesPager(el("lanes"), lanesContent(figure, facts));
    if (facts.mode === "date") {
      paintResolutionPlates(el("plates"), facts.reading);
    } else {
      paintResolutionFrame(el("plates"), lunarFrame(facts.reading));
    }
    el("outside").textContent = outsideText(figure, facts);
    const links = el("links").querySelectorAll("a");
    linksOf(facts).forEach((link, i) =>
      setToolLink(links[i]!, link.href ?? null),
    );
    paintCodeFrame(el("calls-slot"), winterCalls(facts).join("\n"));
  }

  function apply(next: WinterState): void {
    modeEl.value = next.mode;
    if (next.mode === "date") {
      dateEl.value = next.date;
    } else {
      yearEl.value = next.year;
      monthCode = next.monthCode;
      dayEl.value = next.day;
    }
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === slider) dateEl.value = figure.days[slider.value]!;
      else if (
        e.target !== dateEl &&
        e.target !== yearEl &&
        e.target !== dayEl
      ) {
        return;
      }
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        if (presetEl.value !== CUSTOM_PRESET_ID)
          apply(presetState(presetEl.value));
      } else if (e.target === monthEl) {
        monthCode = monthEl.value;
        draw();
      } else if (e.target === modeEl) {
        draw();
      }
    },
    { signal },
  );

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wireLanesPager(el("lanes"), signal);
  draw();
  return { readState, apply };
}

export const mountWinter2033Split: MountFn<Winter2033SplitArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadJapaneseLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
