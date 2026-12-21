/**
 * The two cells every Baháʼí tool opens its controls with: the preset menu and the year control,
 * which reads the years the library has Baháʼí dates for. One home, so the tools' first controls
 * cannot drift apart.
 */
import { BAHAI_RANGE } from "~/data/bahai-calendar";
import { html, type SafeHtml } from "~/widgets/builders";
import {
  presetCell,
  type presetChoices,
} from "~/widgets/families/yearly/calendar-fields";
import { yearControl } from "~/widgets/families/yearly/year-control";

/** The ends of the year slider: the years the library reads. */
export const BAHAI_YEAR_BOUNDS = {
  min: BAHAI_RANGE.firstYear,
  max: BAHAI_RANGE.lastYear,
};

interface BahaiYearCellsOptions {
  id: (name: string) => string;
  /** The preset cell's wide-column class, from the tool's own module. */
  cellClass: string;
  preset: string;
  options: ReturnType<typeof presetChoices>;
  year: string;
}

export function bahaiYearCells(o: BahaiYearCellsOptions): SafeHtml {
  return html`${presetCell({
    id: o.id,
    cellClass: o.cellClass,
    value: o.preset,
    options: o.options,
  })}${yearControl({
    id: o.id,
    label: "Baháʼí year (BE)",
    sliderLabel: "Year slider",
    year: o.year,
    bounds: BAHAI_YEAR_BOUNDS,
  })}`;
}
