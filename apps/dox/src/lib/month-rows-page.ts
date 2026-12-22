/**
 * The page of a lanes pager that lists one year's months: month code, first day and length, as
 * the library's walk read them. One home for the tools that draw a calendar's months as lanes.
 */
import { table, type SafeHtml } from "~/widgets/builders";
import { stepsPage } from "~/widgets/families/calendrical/lanes-pager";
import type { MonthRow } from "./lunar-reader";

/** What a month reads when the library gave no length. */
const NO_LENGTH = "no date";

const MONTH_COLUMNS = [
  { key: "code", header: "Month", align: "start", numeric: false },
  { key: "first", header: "First day", align: "start", numeric: false },
  { key: "length", header: "Days", align: "start", numeric: true },
] as const;

/** `rows` as a table in a steps box, named `caption`. */
export const monthRowsPage = (
  caption: string,
  rows: readonly MonthRow[],
): SafeHtml =>
  stepsPage(
    table({
      caption,
      columns: MONTH_COLUMNS,
      rows: rows.map((row) => ({
        code: row.code,
        first: row.first,
        length: row.days === null ? NO_LENGTH : String(row.days),
      })),
      rowHeader: "code",
      layout: "fixed",
      stack: true,
    }),
  );
