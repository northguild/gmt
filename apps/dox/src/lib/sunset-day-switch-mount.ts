/**
 * The Sunset Day Switch, mountable on its tool page and in the chat rail.
 *
 * The reader gives a local moment and the sunset time of that day for their place. The tool says
 * which Badíʿ day the moment is in: the library takes a date and not a moment, so before sunset
 * the local date is the one to ask about and from sunset on it is the next date. A figure draws
 * two civil days split at sunset, two plates give the day and the date it ends at sunset on, and
 * a line compares the answer with reading the local date alone. Every date and code is a library
 * call; the widget computes none (`sunset-day-switch-read.ts` reads them, `-view.ts` writes them).
 *
 * `renderSunsetDaySwitchTemplate` writes the markup from kit builders only, with ids from
 * `idScope(idPrefix)`; `mount` finds its parts by those ids and delegates every listener on the
 * widget with the mount's `signal`.
 */
import { onwardLinks } from "./onward-links";
import { BAHAI_PUBLISHED } from "~/data/calendar-ranges";
import {
  field,
  findWidget,
  hint,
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
  paintPublishedNote,
  publishedNote,
} from "~/widgets/families/calendrical/published-note";
import { holidayFrame } from "~/widgets/families/holiday/holiday-frame";
import { platesReadout } from "~/widgets/families/holiday/plates-readout";
import {
  paintSignalPlates,
  signalPlates,
} from "~/widgets/families/holiday/signal-plates";
import {
  presetChoices,
  presetCell,
} from "~/widgets/families/yearly/calendar-fields";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import { toolFooter } from "~/widgets/families/calendrical/tool-footer";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import styles from "~/widgets/tools/sunset-day-switch.module.css";
import {
  calendarToolMount,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { printCalls } from "./calendrical-text";
import {
  CUSTOM_PRESET_ID,
  MOMENT_MAX,
  SUNSET_MAX,
  SUNSET_PRESETS,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type SunsetDaySwitchArgs,
  type SunsetState,
} from "./sunset-day-switch";
import {
  MAX_CALL_LINES,
  callsOf,
  loadSunsetLib,
  sunsetFacts,
  type SunsetLib,
} from "./sunset-day-switch-read";
import {
  BLANK_GHOSTS,
  figure,
  ghostsOf,
  linksOf,
  sentenceOf,
  sunsetHint,
  sunsetPlates,
  verdictLine,
} from "./sunset-day-switch-view";
import type { MountFn } from "./widget-mount";

export type { SunsetDaySwitchArgs } from "./sunset-day-switch";

const WIDGET_NAME = "sunset-day-switch";

const PRESET_OPTIONS = presetChoices(CUSTOM_PRESET_ID, SUNSET_PRESETS);

// ---------------------------------------------------------------------------
// Markup
// ---------------------------------------------------------------------------

/**
 * The widget's chrome, seeded with `args` so the first paint shows them. With no args it shows
 * the first preset. The plates, the figure and the verdict are drawn with no reading here,
 * without the library; `mount` draws every result.
 */
export function renderSunsetDaySwitchTemplate(
  idPrefix: string,
  args: SunsetDaySwitchArgs = {},
): SafeHtml {
  const id = idScope(idPrefix);
  const state = readArgs(args);
  const preset = matchPreset(state);

  const inputs = section(
    { id: id("input"), heading: "1. A moment and a sunset", level: 3 },
    html`<div class="${styles.controls}">${presetCell({
      id,
      cellClass: styles.wide,
      value: preset,
      options: PRESET_OPTIONS,
    })}<div class="${styles.wide}">${field({
      id: id("moment"),
      label: "Local moment",
      hint: hint(
        id("moment-hint"),
        "A date, a time and a time zone, as in 2026-12-20T15:52:00+00:00[Europe/London].",
      ),
      control: ({ id: cid, describedBy }) =>
        textInput({
          id: cid,
          value: state.moment,
          inputMode: "text",
          autocomplete: "off",
          spellcheck: false,
          maxLength: MOMENT_MAX,
          describedBy,
        }),
    })}</div>${field({
      id: id("sunset"),
      label: "Sunset that day, local time",
      hint: hint(id("sunset-hint"), sunsetHint(preset !== CUSTOM_PRESET_ID)),
      control: ({ id: cid, describedBy }) =>
        textInput({
          id: cid,
          ...(state.sunset === "" ? {} : { value: state.sunset }),
          inputMode: "numeric",
          autocomplete: "off",
          spellcheck: false,
          maxLength: SUNSET_MAX,
          describedBy,
        }),
    })}</div>`,
  );

  const reading = section(
    {
      id: id("reading"),
      heading: "2. The Badí‘ day that moment is in",
      level: 3,
    },
    holidayFrame(
      html`${platesReadout({
        platesId: id("plates"),
        plates: signalPlates(sunsetPlates(null, BLANK_GHOSTS)),
        sentenceId: id("sentence"),
        gate: "hold",
      })}${publishedNote({
        part: id("note"),
        limit: BAHAI_PUBLISHED,
        year: null,
      })}<p class="${styles.verdict}" id="${id("verdict")}">${verdictLine(null, BLANK_GHOSTS)}</p><div id="${id("figure")}">${figure(null)}</div><p class="${styles.rule}">A Baháʼí day starts at sunset. At sunset exactly, the new day has begun.</p><div id="${id("links")}">${linksOf(null)}</div>`,
      { gate: "frame" },
    ),
  );

  const calls = toolFooter({
    id,
    slotClass: styles.slot,
    maxCallLines: MAX_CALL_LINES,
    links: onwardLinks(WIDGET_NAME),
  });

  return widget(
    { name: WIDGET_NAME, label: "Sunset Day Switch", scope: idPrefix },
    html`${inputs}${reading}${calls}`,
  );
}

// ---------------------------------------------------------------------------
// Wiring
// ---------------------------------------------------------------------------

function setupWidget(
  root: HTMLElement,
  lib: SunsetLib,
  signal: AbortSignal,
): CalendarToolController<SunsetState> {
  const { el: widgetEl, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const momentEl = el<HTMLInputElement>("moment");
  const sunsetEl = el<HTMLInputElement>("sunset");
  const noteEl = el("note");

  const ghosts = ghostsOf(lib);
  setHtml(el("plates"), signalPlates(sunsetPlates(null, ghosts)));
  setHtml(el("verdict"), verdictLine(null, ghosts));
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  let state: SunsetState = presetState(SUNSET_PRESETS[0]!);

  function draw(): void {
    const preset = matchPreset(state);
    presetEl.value = preset;
    const facts = sunsetFacts(lib, state);
    paintSignalPlates(el("plates"), sunsetPlates(facts, ghosts));
    paintPublishedNote(
      noteEl,
      BAHAI_PUBLISHED,
      facts.kind === "read" ? (facts.shown?.year ?? null) : null,
    );
    setHtml(el("verdict"), verdictLine(facts, ghosts));
    setHtml(el("sunset-hint"), sunsetHint(preset !== CUSTOM_PRESET_ID));
    setHtml(el("figure"), figure(facts));
    setHtml(el("links"), linksOf(facts));
    setHtml(el("sentence"), srOnly(sentenceOf(facts)));
    setHtml(
      el("calls-slot"),
      callsFrame(printCalls(callsOf(facts)), MAX_CALL_LINES),
    );
  }

  function apply(next: SunsetState): void {
    state = next;
    momentEl.value = state.moment;
    sunsetEl.value = state.sunset;
    draw();
  }

  widgetEl.addEventListener(
    "input",
    (e) => {
      if (e.target === momentEl) state.moment = momentEl.value;
      else if (e.target === sunsetEl) state.sunset = sunsetEl.value;
      else return;
      draw();
    },
    { signal },
  );
  widgetEl.addEventListener(
    "change",
    (e) => {
      if (e.target !== presetEl) return;
      const chosen = SUNSET_PRESETS.find((p) => p.id === presetEl.value);
      if (chosen) apply(presetState(chosen));
    },
    { signal },
  );

  apply(state);

  return { readState: () => state, apply };
}

export const mountSunsetDaySwitch: MountFn<SunsetDaySwitchArgs> =
  calendarToolMount({
    widget: WIDGET_NAME,
    load: loadSunsetLib,
    isSeeded,
    readArgs,
    permalinkOf,
    setup: setupWidget,
  });
