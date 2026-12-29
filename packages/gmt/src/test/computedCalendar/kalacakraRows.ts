/*
 * What the Mongolian (`mongolianRows.ts`) and Tibetan (`tibetanRows.ts`) rows share: Janson's
 * paper as a source, and the shape of a row.
 */
import type { KalacakraOracleFields } from "./kalacakraCore";
import type { OracleRow, OracleSource } from "./oracle";

export const JANSON =
  'Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285)';

export const published = (cite: string, agrees = true): OracleSource => ({
  cite,
  kind: "published",
  agrees,
});
export const formula = (cite: string, agrees = true): OracleSource => ({
  cite,
  kind: "formula",
  agrees,
});

/** New Years 2000 to 2030. */
export const TABLE_9 = formula(`${JANSON}, section A.13, Table 9`);
/** The leap months of 2000 to 2020: the month number, not the date of its first day. */
export const TABLE_7 = formula(`${JANSON}, section A.13, Table 7`);

/** Builds one calendar's rows; `check` is the separate computation every row was compared with. */
export function rowsCheckedAgainst(check: OracleSource) {
  return (
    iso: string,
    year: number,
    monthCode: string,
    day: number,
    repeatedDay: "first" | "second" | null,
    sources: OracleSource[],
    note = "",
  ): OracleRow<KalacakraOracleFields> => ({
    iso,
    fields: { year, monthCode, day, repeatedDay },
    sources,
    checkedAgainst: [check],
    note,
  });
}
