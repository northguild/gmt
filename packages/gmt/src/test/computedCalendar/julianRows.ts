import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Julian read gives: `year` is astronomical (0 = 1 BCE). */
export interface JulianOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const MEEUS_TABLE_7A = "Meeus 1998, Table 7.a";
const MEEUS_FORMULA = "Meeus 1998, formula 7.1 with B = 0 and its inverse";
const RD_CHECK =
  "Reingold & Dershowitz 3rd ed., fixed-from-julian / julian-from-fixed";
const NUMBERING_NOTE =
  "Reingold & Dershowitz number 1 BCE as -1 and have no year 0; Meeus, ISO 8601, Temporal, ICU4X and GMT use year 0 = 1 BCE, so the check's year is the row's year minus 1.";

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

/**
 * The independent check, run for every row on 2026-12-12 by a script written for the story: it
 * reimplements the published `fixed-from-julian` arithmetic (no code or table copied), converts the
 * row's Julian date to an epoch day, and compares it to the row's ISO date. All 22 rows match.
 * Before year 1 the source writes the year differently, so the check disagrees on numbering only.
 */
const rdCheck = (year: number): OracleSource => ({
  cite: RD_CHECK,
  kind: "formula",
  agrees: year >= 1,
});

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  sources: OracleSource[],
): OracleRow<JulianOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources,
    checkedAgainst: [rdCheck(year)],
    note: year >= 1 ? "" : NUMBERING_NOTE,
  };
}

const INTER_GRAVISSIMAS = published(
  "Inter gravissimas (1582): the day after Julian 4 October is Gregorian 15 October",
);

/**
 * The Julian calendar rows. Epoch day = JDN - 2,440,588. Where a source prints a Julian Date at
 * noon or at a fraction of the day, the row is the ISO day that contains that instant.
 */
export const julianRows: readonly OracleRow<JulianOracleFields>[] = [
  // JDN 0 (JD -0.5 at 0 h; JD 0 at noon), the IAU Julian Date epoch.
  row("-004713-11-24", -4712, "M01", 1, [
    published(
      "IAU Julian Date epoch, Meeus 1998, ch. 7: JD 0.0 is 4713 BC January 1 at noon",
    ),
  ]),
  // A Julian leap day in a year the Gregorian calendar also has.
  row("-001000-02-19", -1000, "M02", 29, [
    published(`${MEEUS_TABLE_7A}: JD 1355866.5`),
  ]),
  row("-001000-07-03", -1000, "M07", 12, [
    published(`${MEEUS_TABLE_7A}: JD 1356001.0 at noon`),
  ]),
  row("-000123-12-28", -123, "M12", 31, [
    published(`${MEEUS_TABLE_7A}: JD 1676496.5`),
  ]),
  // The year rolls over one ISO day after the row above.
  row("-000123-12-29", -122, "M01", 1, [
    published(`${MEEUS_TABLE_7A}: JD 1676497.5`),
  ]),
  // Year 0 is a Julian leap year (era bce, eraYear 1).
  row("0000-02-27", 0, "M02", 29, [formula(MEEUS_FORMULA)]),
  row("0000-12-29", 0, "M12", 31, [formula(MEEUS_FORMULA)]),
  // Era ce, eraYear 1.
  row("0000-12-30", 1, "M01", 1, [formula(MEEUS_FORMULA)]),
  row("0333-01-28", 333, "M01", 27, [
    published("Meeus 1998, Example 7.b: JD 1842713.0 at noon"),
  ]),
  row("0837-04-14", 837, "M04", 10, [
    published(`${MEEUS_TABLE_7A}: JD 2026871.8 at 7 h`),
  ]),
  // The last Julian day before the reform, JD 2299159.5 at 0 h.
  row("1582-10-14", 1582, "M10", 4, [INTER_GRAVISSIMAS]),
  // The first Gregorian day. The bull prints "4 October, then 15 October", never "5 October", so
  // the Julian 5 October is derived: the Julian count goes on one day after Julian 4 October.
  row("1582-10-15", 1582, "M10", 5, [
    formula(
      "Inter gravissimas (1582): Julian 4 October is followed by Gregorian 15 October; the Julian count's next day is 5 October",
    ),
  ]),
  // The ten-day difference.
  row("1600-01-11", 1600, "M01", 1, [formula(MEEUS_FORMULA)]),
  // Julian-only leap days: the difference becomes 11, 13 and 14.
  row("1700-03-11", 1700, "M02", 29, [formula(MEEUS_FORMULA)]),
  row("1752-09-14", 1752, "M09", 3, [formula(MEEUS_FORMULA)]),
  row("1900-03-13", 1900, "M02", 29, [formula(MEEUS_FORMULA)]),
  row("1918-02-14", 1918, "M02", 1, [formula(MEEUS_FORMULA)]),
  row("2024-01-07", 2023, "M12", 25, [formula(MEEUS_FORMULA)]),
  // Orthodox Easter 2024 fell on Gregorian 5 May, Julian 22 April: Meeus 1998, ch. 8 Julian computus.
  row("2024-05-05", 2024, "M04", 22, [
    formula(MEEUS_FORMULA),
    formula(
      "Meeus 1998, ch. 8 Julian computus: Easter 2024 is April 22 (Julian)",
    ),
  ]),
  row("2100-03-14", 2100, "M02", 29, [formula(MEEUS_FORMULA)]),
  // Temporal's first and last dates.
  row("-271821-04-19", -271816, "M11", 19, [formula(MEEUS_FORMULA)]),
  row("+275760-09-13", 275755, "M01", 17, [formula(MEEUS_FORMULA)]),
];
