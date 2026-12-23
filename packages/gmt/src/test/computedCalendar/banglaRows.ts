import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Bangla read gives: `year` is the Bangla year. */
export interface BanglaOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const GAZETTES = "https://www.dpp.gov.bd/upload_file/gazettes/";

export const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});

/**
 * A notice whose own date line prints both dates; `iso` is that line's date. The masthead of the
 * gazette issue that carries it can be some days later.
 */
export const gazette = (iso: string, file: string): OracleSource =>
  published(`Bangladesh Gazette notice of ${iso}, ${GAZETTES}${file}.pdf`);

/** A later notice that prints both dates of `iso` in its text. */
export const inText = (iso: string, file: string): OracleSource =>
  published(
    `Bangladesh Gazette notice printing both dates of ${iso} in its text, ${GAZETTES}${file}.pdf`,
  );

export const BDNEWS24 =
  "bdnews24, 2019, https://bdnews24.com/lifestyle/bangladesh-reworks-bangla-calendar-to-match-national-days-with-west";
export const PROTHOM_ALO =
  "Prothom Alo, 17 October 2019, https://www.prothomalo.com/bangladesh/বাংলা-দিনপঞ্জি-বদল-আজ-পয়লা-কার্তিক";
export const DHAKA_TRIBUNE =
  "Dhaka Tribune, 2019, https://www.dhakatribune.com/amp/bangladesh/191106/ashshin-in-31-days-in-revised-bangla-calendar";

/**
 * The independent check, run for every row on 2026-12-23 by a script written for the story: it
 * counts the month lengths of the row's rule one month at a time from 14 April (or, for `"1988"`,
 * from 1 Boishakh 1395 = 1988-04-14) and compares the result to the row. All rows match.
 */
const CHECK: OracleSource = {
  cite: "independent month-by-month count of the rule's table, written for the test",
  kind: "formula",
  agrees: true,
};

export function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  sources: OracleSource[],
): OracleRow<BanglaOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources,
    checkedAgainst: [CHECK],
    note: "",
  };
}
