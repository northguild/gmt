/**
 * Balinese Birthday, mountable on its tool page and in the chat rail.
 *
 * The reader gives a birth date and says whether it was before sunrise. The tool names the
 * Pawukon day and lists its next returns beside the calendar birthdays. The widget computes no
 * date: `balinese-birthday.ts` reads them, `balinese-birthday-view.ts` writes them.
 */
import { setHtml, srOnly, wireDisclosure } from "~/widgets/builders";
import { paintDayPlates } from "~/widgets/families/pawukon/day-plates";
import { callsFrame } from "~/widgets/families/yearly/calls-frame";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { findWidget } from "~/widgets/root";
import { TOOL_LINKS_LABEL } from "~/widgets/families/calendrical/tool-footer";
import {
  MAX_CALL_LINES,
  balineseBirthday,
  callText,
  isSeeded,
  matchPreset,
  permalinkOf,
  presetState,
  readArgs,
  type BalineseBirthdayArgs,
  type BirthdayState,
} from "./balinese-birthday";
import { WIDGET_NAME } from "./balinese-birthday-template";
import {
  birthdayLists,
  readLineHtml,
  sentenceOf,
} from "./balinese-birthday-view";
import {
  calendarToolMount,
  wirePresetChange,
  type CalendarToolController,
} from "./calendar-tool-mount";
import { NO_DATE } from "./calendrical-text";
import { loadPawukonLib, type PawukonLib } from "./pawukon-lib";
import { encodeWidgetPermalink, type WidgetKind } from "./widget-permalink";
import type { MountFn } from "./widget-mount";
import { setToolLink } from "./widget-ui";
import { readersDate } from "./year-input";

export type { BalineseBirthdayArgs } from "./balinese-birthday";
export { renderBalineseBirthdayTemplate } from "./balinese-birthday-template";

/** The tools a link hands the day read to. */
const DATED = ["pawukon-cycle-map", "ten-weeks-side-by-side"] as const;

function setupWidget(
  root: HTMLElement,
  lib: PawukonLib,
  signal: AbortSignal,
  today: string,
): CalendarToolController<BirthdayState> {
  const { el: widgetEl, id, part: el } = findWidget(root, WIDGET_NAME);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const birthEl = el<HTMLInputElement>("birth");
  const fromEl = el<HTMLInputElement>("from");
  const sunriseEl = el<HTMLInputElement>("sunrise");
  const links = DATED.map((kind: WidgetKind) => ({
    kind,
    link: widgetEl.querySelector<HTMLElement>(
      `[role="group"][aria-label="${TOOL_LINKS_LABEL}"] a[href*="${kind}"]`,
    ),
  }));
  let state = readArgs({}, today);

  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });

  function draw(): void {
    const facts = balineseBirthday(lib, state, today);
    presetEl.value = matchPreset(state, today);
    paintDayPlates(
      el("plates"),
      facts.day,
      facts.status === "outside" ? NO_DATE : undefined,
    );
    setHtml(el("read"), readLineHtml(facts, state));
    setHtml(el("lists"), birthdayLists(id, facts));
    for (const { kind, link } of links) {
      setToolLink(
        link,
        facts.dateRead === ""
          ? null
          : encodeWidgetPermalink(kind, { date: facts.dateRead }),
      );
    }
    setHtml(el("calls-slot"), callsFrame(callText(facts), MAX_CALL_LINES));
    setHtml(el("sentence"), srOnly(sentenceOf(facts, state)));
  }

  /** Writes a whole state into the controls and reads it. */
  function apply(next: BirthdayState): void {
    state = next;
    birthEl.value = state.birth;
    fromEl.value = state.from ?? today;
    sunriseEl.checked = state.beforeSunrise;
    draw();
  }

  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => presetState(value, today),
    apply,
    signal,
  );
  const typed = (e: Event): void => {
    if (e.target === birthEl) state = { ...state, birth: birthEl.value };
    else if (e.target === fromEl) state = { ...state, from: fromEl.value };
    else if (e.target === sunriseEl) {
      state = { ...state, beforeSunrise: sunriseEl.checked };
    } else return;
    draw();
  };
  widgetEl.addEventListener("input", typed, { signal });
  widgetEl.addEventListener("change", typed, { signal });
  apply(state);

  return { readState: () => state, apply };
}

/** The mount, with the reader's day supplied: tests pass a fixed one so none reads the clock. */
export function createBalineseBirthdayMount(
  today: () => string,
): MountFn<BalineseBirthdayArgs> {
  return calendarToolMount({
    widget: WIDGET_NAME,
    load: loadPawukonLib,
    isSeeded,
    readArgs: (args: BalineseBirthdayArgs) => readArgs(args, today()),
    permalinkOf,
    setup: (root: HTMLElement, lib: PawukonLib, signal: AbortSignal) =>
      setupWidget(root, lib, signal, today()),
  });
}

export const mountBalineseBirthday = createBalineseBirthdayMount(readersDate);
