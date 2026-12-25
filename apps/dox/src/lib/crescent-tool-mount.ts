/**
 * The mount of a tool that reads crescent visibility: `calendarToolMount` with the crescent
 * library's loader, and the wiring of the preset, year and month fields two of them share.
 */
import { wireDisclosure, type findWidget } from "~/widgets/builders";
import { wireYearControl } from "~/widgets/families/yearly/year-control";
import type { GmtPreset } from "~/widgets/primitives/preset/preset";
import { calendarToolMount, wirePresetChange } from "./calendar-tool-mount";
import { loadCrescentLib, type CrescentLib } from "./crescent-lib";
import { YEAR_BOUNDS } from "./crescent-tool-view";
import type { MountFn } from "./widget-mount";

export function crescentToolMount<Args, State>(
  o: Omit<
    Parameters<typeof calendarToolMount<Args, State, CrescentLib>>[0],
    "load"
  >,
): MountFn<Args> {
  return calendarToolMount({ ...o, load: loadCrescentLib });
}

/**
 * Wires the fields `monthFields` writes, and the disclosure of the calls. The function returned
 * writes a year and a month into the fields.
 */
export function wireMonthFields<Input>(o: {
  widgetEl: HTMLElement;
  el: ReturnType<typeof findWidget>["part"];
  signal: AbortSignal;
  presetEl: GmtPreset;
  presetNamed: (value: string) => Input | undefined;
  apply: (next: Input) => void;
  setYear: (year: string) => void;
  setMonth: (month: string) => void;
}): (year: string, month: string) => void {
  const { widgetEl, el, signal } = o;
  const monthEl = el<HTMLSelectElement>("month");
  const yearInput = wireYearControl(widgetEl, el, signal, o.setYear, {
    bounds: YEAR_BOUNDS,
  });
  wireDisclosure(widgetEl.querySelector<HTMLElement>("[data-disclosure]")!, {
    signal,
  });
  wirePresetChange(widgetEl, o.presetEl, o.presetNamed, o.apply, signal);
  monthEl.addEventListener("change", () => o.setMonth(monthEl.value), {
    signal,
  });
  return (year, month) => {
    yearInput.set(year);
    monthEl.value = month;
  };
}
