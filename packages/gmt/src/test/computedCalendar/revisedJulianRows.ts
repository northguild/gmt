import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Revised Julian read gives: `year` is astronomical (0 = 1 BCE). */
export interface RevisedJulianOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

/*
 * The rule is M. Milanković, "Das Ende des julianischen Kalenders und der neue Kalender der
 * orientalischen Kirchen", Astronomische Nachrichten 220 (23), 379-384, 1924,
 * doi:10.1002/asna.19232202303. The text was not read, so no row claims to be printed there: every
 * row is derived from the leap rule below and checked by a day walk.
 */
const LEAP_RULE =
  "the leap rule (a centurial year is leap iff year mod 900 is 200 or 600)";

const formula = (): OracleSource => ({
  cite: `a plain year-by-year day count from RJ 1923-10-14 = ISO 1923-10-14 using ${LEAP_RULE}`,
  kind: "formula",
  agrees: true,
});
/** The calendar equals ISO from 1600-03-01 to 2800-02-28 and from 2900-03-01 to 3200-02-28. */
const isoAgreement: OracleSource = {
  cite: "Temporal ISO calendar fields; equal in the ranges the decisions imply",
  kind: "formula",
  agrees: true,
};

const inAgreementRange = (iso: string): boolean =>
  (iso >= "1600-03-01" && iso <= "2800-02-28") ||
  (iso >= "2900-03-01" && iso <= "3200-02-28");

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  sources: OracleSource[],
): OracleRow<RevisedJulianOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources,
    checkedAgainst: inAgreementRange(iso) ? [isoAgreement] : [],
    note: "",
  };
}

/**
 * Revised Julian rows. Reingold and Dershowitz have no Revised Julian functions, so no other
 * check is claimed outside the ISO agreement ranges. Every `formula` row was also computed
 * independently on 2026-12-12 by a year-by-year count script and matches.
 */
export const revisedJulianRows: readonly OracleRow<RevisedJulianOracleFields>[] =
  [
    // The anchor: RJ 1923-10-14 is ISO 1923-10-14.
    row("1923-10-14", 1923, "M10", 14, [formula()]),
    row("1923-10-13", 1923, "M10", 13, [formula()]),
    row("2000-02-29", 2000, "M02", 29, [formula()]),
    row("2024-12-25", 2024, "M12", 25, [formula()]),
    // First divergence: Gregorian 2800 is leap, Revised Julian 2800 is not.
    row("2800-02-29", 2800, "M03", 1, [formula()]),
    row("2800-03-01", 2800, "M03", 2, [formula()]),
    // A Revised Julian only leap day.
    row("2900-02-28", 2900, "M02", 29, [formula()]),
    row("2900-03-01", 2900, "M03", 1, [formula()]),
    row("3200-02-29", 3200, "M03", 1, [formula()]),
    row("3300-02-28", 3300, "M02", 29, [formula()]),
    row("3600-03-01", 3600, "M03", 2, [formula()]),
    // 1600 is not leap in the Revised Julian calendar; the calendars agree again from March.
    row("1600-02-29", 1600, "M02", 28, [formula()]),
    row("1600-03-01", 1600, "M03", 1, [formula()]),
    row("1582-10-15", 1582, "M10", 14, [formula()]),
    // 1500 leaves 600 on division by 900, so it is leap.
    row("1500-03-01", 1500, "M02", 29, [formula()]),
    row("0001-01-01", 1, "M01", 1, [formula()]),
    // Year 0 is centurial with 0 hundreds, so it is not leap (unlike Julian and Gregorian).
    row("0000-02-29", 0, "M02", 28, [formula()]),
    // Era bce, eraYear 2.
    row("0000-01-01", -1, "M12", 31, [formula()]),
    row("-001000-01-01", -1001, "M12", 31, [formula()]),
    // Temporal's first and last dates.
    row("-271821-04-19", -271821, "M02", 2, [formula()]),
    row("+275760-09-13", 275760, "M11", 28, [formula()]),
  ];
