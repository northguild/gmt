/**
 * The table under the Lunar Anniversary Dates chart: the date in eight consecutive years, one
 * column for each calendar and the days between. Always eight rows, so a redraw never changes its
 * height. Built from the kit's `yearTable`; `lunar-anniversary-dates-mount.ts` places it.
 */
import { type SafeHtml } from "~/widgets/builders";
import {
  blankRows,
  heldDate,
  heldWord,
  yearTable,
} from "~/widgets/families/yearly/year-rows";
import { NO_DATE_TEXT } from "./calendar-converter";
import {
  type AnniversaryModel,
  type AnniversaryRow,
} from "./lunar-anniversary-dates";
import {
  APART_SAMPLES,
  apartText,
  labelOf,
} from "./lunar-anniversary-dates-view";
import { WIDEST_DATE } from "./widest-date";
import { ROW_COUNT } from "./year-rows";
import type { LunarPair } from "./lunar-calendars";

type ColumnKey = "year" | "first" | "second" | "apart";

const dateCell = (value: string | null | undefined): SafeHtml =>
  heldDate(value === undefined ? null : (value ?? NO_DATE_TEXT), [
    WIDEST_DATE,
    NO_DATE_TEXT,
  ]);

/** The table of eight years: always eight rows, so a redraw never changes its height. */
export function tableOf(
  model: AnniversaryModel | null,
  pair: LunarPair,
): SafeHtml {
  const columns = [
    { key: "year", header: "Year", align: "start", numeric: true },
    { key: "first", header: labelOf(pair, 0), align: "start", numeric: false },
    { key: "second", header: labelOf(pair, 1), align: "start", numeric: false },
    { key: "apart", header: "Days apart", align: "start", numeric: false },
  ] as const;
  const rows =
    model === null
      ? blankRows<AnniversaryRow | null>(ROW_COUNT, null)
      : model.rows;
  return yearTable<ColumnKey>({
    caption: "The date in eight consecutive years",
    columns,
    rows: rows.map((row) => ({
      year: row === null ? "-" : String(row.year),
      first: dateCell(row === null ? undefined : row.dates[0]),
      second: dateCell(row === null ? undefined : row.dates[1]),
      apart: heldWord(
        row === null
          ? null
          : row.apart === null
            ? NO_DATE_TEXT
            : apartText(row.apart),
        APART_SAMPLES,
      ),
    })),
    rowHeader: "year",
    widths: ["14%", "28%", "28%"],
  });
}
