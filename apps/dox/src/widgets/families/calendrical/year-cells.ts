/**
 * calendarYearCells: the two cells a calendar tool opens its controls with, the preset menu and
 * the year control. One home, so the tools' first controls cannot drift apart. The tool passes the
 * calendar's own year label and the years the library reads; this file holds neither.
 */
import { html, type SafeHtml } from "../../builders/html";
import { presetCell, type presetChoices } from "../yearly/calendar-fields";
import { yearControl } from "../yearly/year-control";

interface CalendarYearCellsOptions {
  id: (name: string) => string;
  /** The preset cell's wide-column class, from the tool's own module. */
  cellClass: string;
  preset: string;
  options: ReturnType<typeof presetChoices>;
  year: string;
  /** The year control's label: the calendar's year, with its era. */
  label: string;
  /** The ends of the year slider. */
  bounds: { min: number; max: number };
  /** The years one slider step moves; 1 when omitted. */
  step?: number;
}

export function calendarYearCells(o: CalendarYearCellsOptions): SafeHtml {
  return html`${presetCell({
    id: o.id,
    cellClass: o.cellClass,
    value: o.preset,
    options: o.options,
  })}${yearControl({
    id: o.id,
    label: o.label,
    sliderLabel: "Year slider",
    year: o.year,
    bounds: o.bounds,
    ...(o.step === undefined ? {} : { step: o.step }),
  })}`;
}
