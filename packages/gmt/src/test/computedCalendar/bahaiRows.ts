import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Baháʼí read gives the harness. */
export interface BahaiOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});
const formula = (cite: string): OracleSource => ({
  cite,
  kind: "formula",
  agrees: true,
});

const TABLE_A = published(
  "Baháʼí World Centre, Badíʿ dates 172 to 221 BE, Table A (Naw-Rúz, Twin Holy Birthdays, Ayyám-i-Há; ʿAláʾ begins when Ayyám-i-Há ends)",
);
const TABLE_B = published(
  "Baháʼí World Centre, Badíʿ dates 172 to 221 BE, Table B (holy days in a year when Naw-Rúz is 21 March)",
);
const COUNTED = formula(
  "day count from the Naw-Rúz that Table A of the Baháʼí World Centre prints for the year",
);
const JPL = formula(
  "day count from the year starts JPL DE440 gives: March equinox against a 50 arcminute sunset at Tehran",
);

/**
 * The independent check, run for every row by a script written for the test: it chains year lengths
 * of 365 and 366 days from 21 March 2015, taking the 366-day years from JPL DE440, and counts 19-day
 * months and Ayyám-i-Há from each start. No GMT code is in it. The chain meets all 50 starts of
 * Table A.
 */
const CHECK = formula("independent day count, written for the test");

const CC_SAMPLE_DATES =
  "Reingold & Dershowitz, Calendrical Calculations, the authors' sample dates, Future Bahai column";

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  source: OracleSource,
): OracleRow<BahaiOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources: [source],
    checkedAgainst: [CHECK],
    note: "",
  };
}

/** A row of the book's sample dates, which run one day behind the World Centre's table. */
function sampleDateRow(
  base: OracleRow<BahaiOracleFields>,
  printed: string,
): OracleRow<BahaiOracleFields> {
  return {
    ...base,
    checkedAgainst: [
      CHECK,
      { cite: CC_SAMPLE_DATES, kind: "published", agrees: false },
    ],
    note: `The column prints month/day ${printed}, one day earlier. It is one day behind the World Centre's table on every row compared: it names the day differently, or was made before the worldwide rule of 2014.`,
  };
}

export const bahaiRows: readonly OracleRow<BahaiOracleFields>[] = [
  row("2015-03-21", 172, "M01", 1, TABLE_A),
  row("2015-04-21", 172, "M02", 13, TABLE_B),
  row("2015-05-02", 172, "M03", 5, TABLE_B),
  row("2015-05-24", 172, "M04", 8, TABLE_B),
  row("2015-05-29", 172, "M04", 13, TABLE_B),
  row("2015-07-10", 172, "M06", 17, TABLE_B),
  row("2015-11-26", 172, "M14", 4, TABLE_B),
  row("2015-11-28", 172, "M14", 6, TABLE_B),
  row("2016-02-25", 172, "M18", 19, COUNTED),
  row("2016-02-26", 172, "M18L", 1, TABLE_A),
  row("2016-02-29", 172, "M18L", 4, TABLE_A),
  row("2016-03-01", 172, "M19", 1, TABLE_A),
  row("2016-03-19", 172, "M19", 19, COUNTED),
  row("2016-03-20", 173, "M01", 1, TABLE_A),
  row("2017-10-21", 174, "M12", 7, TABLE_A),
  row("2018-02-25", 174, "M18L", 1, TABLE_A),
  row("2018-03-01", 174, "M18L", 5, TABLE_A),
  row("2018-03-02", 174, "M19", 1, TABLE_A),
  row("2018-03-20", 174, "M19", 19, COUNTED),
  row("2018-03-21", 175, "M01", 1, TABLE_A),
  row("2026-03-20", 182, "M19", 19, COUNTED),
  row("2026-03-21", 183, "M01", 1, TABLE_A),
  row("2026-11-10", 183, "M13", 7, TABLE_A),
  row("2026-12-20", 183, "M15", 9, COUNTED),
  sampleDateRow(row("2038-11-10", 195, "M13", 8, COUNTED), "13/7"),
  row("2059-03-19", 215, "M19", 19, COUNTED),
  row("2059-03-20", 216, "M01", 1, TABLE_A),
  row("2064-11-10", 221, "M13", 8, TABLE_A),
  row("2065-03-19", 221, "M19", 19, COUNTED),
  row("2092-03-18", 248, "M19", 19, JPL),
  row("2092-03-19", 249, "M01", 1, JPL),
  sampleDateRow(row("2094-07-18", 251, "M07", 7, JPL), "7/6"),
  row("2205-03-20", 361, "M19", 19, JPL),
];
