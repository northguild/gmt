/**
 * What the mount of a tool that reads one day shares: its preset menu, day slider and paged chart,
 * and the wiring that has the preset and the date stepper set the date and follow it.
 */
import { wireMonthStepper } from "~/widgets/families/calendrical/month-stepper";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import type { GmtRange } from "~/widgets/primitives/range/range";
import { findWidget } from "~/widgets/root";
import { wirePresetChange, wireResults } from "./calendar-tool-mount";

interface DatedWiring {
  /** The date one step of the stepper away, or `""` for none. */
  step(date: string, by: -1 | 1): string;
  matchPreset(date: string, today: string): string;
  presetDate(preset: string, today: string): string | undefined;
  apply(state: { date: string }): void;
}

/** Has the preset menu and the date stepper set the date and follow it; returns the paint. */
export function wireDatedControls(
  widgetEl: HTMLElement,
  presetEl: GmtPreset,
  signal: AbortSignal,
  today: string,
  o: DatedWiring,
): (date: string) => void {
  const paintStepper = wireMonthStepper(
    widgetEl,
    signal,
    (date) => o.apply({ date }),
    o.step,
  );
  wirePresetChange(
    widgetEl,
    presetEl,
    (value) => {
      const date = o.presetDate(value, today);
      return date === undefined ? undefined : { date };
    },
    o.apply,
    signal,
  );
  return (date) => {
    presetEl.value = o.matchPreset(date, today);
    paintStepper(date);
  };
}

export function datedDayParts(
  root: HTMLElement,
  widget: string,
  signal: AbortSignal,
  today: string,
) {
  const { el: widgetEl, part: el } = findWidget(root, widget);
  const presetEl = el("preset").closest<GmtPreset>("gmt-preset")!;
  const daySlider = el("day").closest<GmtRange>("gmt-range")!;
  const chart = el("chart");

  /** Returns the paint to call with the tool's date on every draw. Every listener ends with `signal`. */
  function wire(o: DatedWiring): (date: string) => void {
    wireResults(widgetEl, chart, signal);
    return wireDatedControls(widgetEl, presetEl, signal, today, o);
  }

  return { widgetEl, el, daySlider, chart, wire };
}
