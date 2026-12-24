/**
 * What the views of the crescent tools share: the years they take, the words of a month with no
 * date, the room a date needs, the length of their calls and the preset, year and month fields.
 * `crescent-tool-mount.ts` wires those fields.
 */
import { CRESCENT_RANGE, monthLabel } from "~/data/crescent-examples";
import { field, html, select, type SafeHtml } from "~/widgets/builders";
import { calendarYearCells } from "~/widgets/families/calendrical/year-cells";
import { MONTH_CODES } from "./crescent-month-starts";

export const YEAR_BOUNDS = {
  min: CRESCENT_RANGE.firstYear,
  max: CRESCENT_RANGE.lastYear,
};

/** The most lines the calls of one month and its probes print. */
export const MAX_CALL_LINES = 19;

/** What a month says when a legal rule gives it no date. */
export const NO_DATE = "no date";

/** As wide as any ISO date of the calendar's years, to hold its room. */
export const DATE_SAMPLE = "2200-12-30";

/** The preset and year cells, with the month beside them. */
export function monthFields(
  o: Omit<Parameters<typeof calendarYearCells>[0], "label" | "bounds"> & {
    month: string;
  },
): SafeHtml {
  const { month, ...cells } = o;
  return html`${calendarYearCells({
    ...cells,
    label: "Year (AH)",
    bounds: YEAR_BOUNDS,
  })}<div>${field({
    id: o.id("month"),
    label: "Month",
    control: (ids) =>
      select({
        id: ids.id,
        options: MONTH_CODES.map((code) => ({
          value: code,
          label: monthLabel(code),
        })),
        value: month,
      }),
  })}</div>`;
}
