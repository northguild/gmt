/**
 * Correlation Split, mountable on its tool page and in the chat rail.
 *
 * The reader gives an ISO date or a Long Count and two correlations. Two columns read it under
 * each, and a strip says how many days apart the two answers fall. Every answer is a library call
 * (`maya-correlation-split.ts` makes them); the widget computes no day, no Long Count place and
 * no range. A refused value shows NO SIGNAL once, on its field.
 *
 * `renderMayaCorrelationSplitTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`. Nothing animates.
 */
import { onwardLinks } from "./onward-links";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import {
  field,
  findWidget,
  html,
  idScope,
  paintCodeFrame,
  paintPlates,
  plates,
  section,
  select,
  setHtml,
  textInput,
  widget,
  type SafeHtml,
  wireDisclosure,
} from "~/widgets/builders";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { reservedText } from "~/widgets/families/holiday/reserved-text";
import {
  correlationField,
  paintCorrelationError,
} from "~/widgets/families/maya/correlation-field";
import {
  mayaGhosts,
  mayaPlates,
  paintMayaPlates,
} from "~/widgets/families/maya/maya-plates";
import { presetChoices } from "~/widgets/families/yearly/calendar-fields";
import { preset } from "~/widgets/primitives/preset/preset";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/maya-correlation-split.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import {
  CUSTOM_PRESET_ID,
  SPLIT_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  MAX_CALL_LINES,
  callsText,
  splitFacts,
  valueRefused,
  widestShift,
  type MayaCorrelationSplitArgs,
  type SplitFrom,
  type SplitInput,
} from "./maya-correlation-split";
import {
  column,
  correlationError,
  headingOf,
  linksOf,
  readingOf,
  shiftPlates,
  statusOf,
  status,
} from "./maya-correlation-split-view";
import { loadMayaLib, type MayaLib } from "./maya-lib";
import type { MountFn } from "./widget-mount";
import { signalText } from "./calendrical-text";
import { openingNote } from "~/data/maya-correlation-split-presets";

export type { MayaCorrelationSplitArgs } from "./maya-correlation-split";

const WIDGET_NAME = "maya-correlation-split";
const NO_SIGNAL_VALUE = signalText("invalid input");

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, SPLIT_PRESETS);
const FROM_OPTIONS = [
  { value: "date", label: "ISO date" },
  { value: "long-count", label: "Long Count" },
] as const;
const valueLabel = (from: SplitFrom): string =>
  FROM_OPTIONS.find((o) => o.value === from)!.label;

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. The plates and the strip
 * are drawn with no reading here, without the library; `mount` draws every result.
 */
export function renderMayaCorrelationSplitTemplate(
  idPrefix: string,
  args: MayaCorrelationSplitArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);

  const inputs = section(
    { id: id("input"), heading: "1. A day and two correlations", level: 3 },
    html`<div class="${styles.controls}"><div class="${styles.wide}">${preset({
      id: id("preset"),
      label: "Preset",
      value: matchPreset(state),
      options: PRESET_OPTIONS,
      note: openingNote,
    })}</div>${field({
      id: id("from"),
      label: "Start from",
      control: (ids) =>
        select({
          id: ids.id,
          options: FROM_OPTIONS,
          value: state.from,
        }),
    })}${field({
      id: id("value"),
      label: valueLabel(state.from),
      control: (ids) =>
        html`${textInput({
          id: ids.id,
          value: state.value,
          autocomplete: "off",
          spellcheck: false,
          describedBy: id("value-error"),
        })}<p class="${styles.valueError}" id="${id("value-error")}" data-error="none" aria-live="polite">${reservedText(
          {
            text: "",
            samples: [NO_SIGNAL_VALUE],
            wrap: true,
          },
        )}</p>`,
    })}${correlationField({
      id: id("a"),
      label: "Correlation A",
      value: state.a,
    })}${correlationField({
      id: id("b"),
      label: "Correlation B",
      value: state.b,
    })}</div>`,
  );

  const reading = section(
    { id: id("reading"), heading: "2. The two readings", level: 3 },
    holidayFrame(
      html`<div class="${styles.columns}">${column(id, "a", state)}${column(id, "b", state)}</div
        ><div class="${styles.strip}" id="${id("shift")}">${plates(
          shiftPlates({ kind: "none", why: "columns", calls: [] }, 0),
          { gate: "shift" },
        )}</div
        ><div id="${id("links")}">${linksOf(state, {
          a: { kind: "blank", of: "value" },
          b: { kind: "blank", of: "value" },
          shift: { kind: "none", why: "columns", calls: [] },
        })}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    callsLabel: "Every call behind the two readings",
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Maya Correlation Split", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: MayaLib,
  signal: AbortSignal,
): CalendarToolController<SplitInput> {
  const { el: widgetEl, part: el, id } = findWidget(root, WIDGET_NAME);
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const fromEl = el<HTMLSelectElement>("from");
  const valueEl = el<HTMLInputElement>("value");
  const inputOf = {
    a: el<HTMLInputElement>("a"),
    b: el<HTMLInputElement>("b"),
  };
  const fieldOf = {
    a: inputOf.a.closest("[data-correlation-field]")!,
    b: inputOf.b.closest("[data-correlation-field]")!,
  };

  // The ghosts and the widest shift are the library's own, read once.
  const ghosts = mayaGhosts(lib);
  const widest = widestShift(lib);
  for (const letter of ["a", "b"] as const) {
    setHtml(
      el(`${letter}-plates`),
      mayaPlates({
        id: id(`${letter}-plates-row`),
        withDate: true,
        reading: { kind: "blank" },
        ghosts,
      }),
    );
  }

  let state: SplitInput = readArgs({});

  function draw(): void {
    const facts = splitFacts(lib, state);
    presetEl.value = matchPreset(state);
    if (fromEl.value !== state.from) fromEl.value = state.from;
    const label = widgetEl.querySelector(`label[for="${id("value")}"]`);
    if (label !== null && label.textContent !== valueLabel(state.from)) {
      label.textContent = valueLabel(state.from);
    }
    for (const [letter, typed, column] of [
      ["a", state.a, facts.a],
      ["b", state.b, facts.b],
    ] as const) {
      paintCorrelationError(fieldOf[letter], correlationError(column));
      const heading = el(`${letter}-heading`);
      const text = headingOf(letter.toUpperCase(), typed, column);
      if (heading.textContent !== text) heading.textContent = text;
      const said = statusOf(column, state.from);
      setHtml(el(`${letter}-status`), status(said.text, said.signal));
      paintMayaPlates(el(`${letter}-plates`), readingOf(column), {
        withDate: true,
        ghosts,
      });
    }
    // The value's one NO SIGNAL sits on its field.
    const refused = valueRefused(facts);
    const errorEl = el("value-error");
    errorEl.setAttribute("data-error", refused ? "refused" : "none");
    setHtml(
      errorEl,
      reservedText({
        text: refused ? NO_SIGNAL_VALUE : "",
        state: refused ? "signal" : "live",
        samples: [NO_SIGNAL_VALUE],
        wrap: true,
      }),
    );
    if (refused) valueEl.setAttribute("aria-invalid", "true");
    else valueEl.removeAttribute("aria-invalid");
    paintPlates(el("shift"), shiftPlates(facts.shift, widest));
    setHtml(el("links"), linksOf(state, facts));
    paintCodeFrame(el("calls-slot"), callsText(facts));
  }

  function apply(next: SplitInput): void {
    state = next;
    valueEl.value = state.value;
    inputOf.a.value = state.a;
    inputOf.b.value = state.b;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === valueEl) state.value = valueEl.value;
      else if (e.target === inputOf.a) state.a = inputOf.a.value;
      else if (e.target === inputOf.b) state.b = inputOf.b.value;
      else return;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target === presetEl) {
        const chosen = SPLIT_PRESETS.find((p) => p.id === presetEl.value);
        if (chosen) apply(presetState(chosen));
      } else if (e.target === fromEl) {
        state.from = fromEl.value === "date" ? "date" : "long-count";
        draw();
      }
    },
    { signal },
  );
  apply(state);
  return { readState: () => state, apply };
}

export const mountMayaCorrelationSplit: MountFn<MayaCorrelationSplitArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadMayaLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
