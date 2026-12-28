/*
 * The Tibetan (Phugpa) rows.
 *
 * What these rows cannot show. The earliest printed almanac compared here is that of 2003, and
 * only its ninth month, as transcribed on a Unicode issue (the page scans were not seen). No
 * printed almanac from before 2003 was compared. Every earlier row is calculated: from Janson's
 * formulas and tables, or from Henning's computed calendar archive. Henning's epoch data for the
 * texts of 1681, 1687 and 1927 (http://www.kalacakra.org/calendar/epochs.htm) give the same mean
 * date, anomaly and mean Sun as Janson's constants, and the years of his archive compared here,
 * back to 1450, agree, but neither shows what an almanac of the time printed.
 *
 * Henning's archive steps the Moon's anomaly by 3781/105840 a lunar day, and GMT by 1/28, as the
 * almanacs do (Janson section 7). The two part on a few days; those rows mark him as disagreeing.
 *
 * Every value marked "Janson's formulas" was computed by separate code written from sections 5 to
 * 7 of the paper. Dates before 1582-10-15 that a source prints in the Julian calendar are given
 * here in the Gregorian one.
 */

import type { KalacakraOracleFields } from "./kalacakraCore";
import type { OracleRow, OracleSource } from "./oracle";

const JANSON =
  'Svante Janson, "Tibetan calendar mathematics" (arXiv:1401.6285)';

const published = (cite: string, agrees = true): OracleSource => ({
  cite,
  kind: "published",
  agrees,
});
const formula = (cite: string, agrees = true): OracleSource => ({
  cite,
  kind: "formula",
  agrees,
});

const CHECK = formula(`${JANSON}, formulas of sections 5 to 7`);
/** New Years 1927 to 2046. */
const TABLE_1 = formula(`${JANSON}, section 1, Table 1`);
/** New Years 2000 to 2030. */
const TABLE_9 = formula(`${JANSON}, section A.13, Table 9`);
/** The leap months of 2000 to 2020: the month number, not the date of its first day. */
const TABLE_7 = formula(`${JANSON}, section A.13, Table 7`);
const ALMANAC_2003 = published(
  "Tibetan almanac for 2003, month 9, as transcribed by Élie Roux in comment 169437 on Unicode issue ICU-22275 (https://unicode-org.atlassian.net/browse/ICU-22275)",
);

/** Henning's computed calendar for one Tibetan year. */
function henning(year: number, agrees = true): OracleSource {
  return formula(
    `Edward Henning, Tibetan calendar archive, http://www.kalacakra.org/calendar/tdata/pl_${year}.txt`,
    agrees,
  );
}

/** One month of the calendar FPMT publishes. */
function fpmt(year: number, month: string, agrees = true): OracleSource {
  return published(
    `FPMT Tibetan calendar, https://fpmt.org/resources/calendar/${year}/${month}.php`,
    agrees,
  );
}

/** The note of a day on which Henning's Moon step gives another date. */
const moonStep = (prints: string): string =>
  `Henning prints ${prints}: his archive steps the Moon's anomaly by 3781/105840, GMT and the almanacs by 1/28.`;

/** The note of a day on which FPMT prints a day number the rule does not give. */
const fpmtDiffers = (prints: number): string =>
  `FPMT prints ${prints}. A lunar day ends within 75 minutes of the start of this civil day, and the cause of the difference has not been found.`;

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  repeatedDay: "first" | "second" | null,
  sources: OracleSource[],
  note = "",
): OracleRow<KalacakraOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day, repeatedDay },
    sources,
    checkedAgainst: [CHECK],
    note,
  };
}

export const TIBETAN_ROWS: readonly OracleRow<KalacakraOracleFields>[] = [
  // Years before the first printed almanac compared.
  row("1450-01-23", 1450, "M01", 1, null, [henning(1450)]),
  row("1600-02-15", 1600, "M01", 1, null, [henning(1600)]),
  row("1800-02-24", 1800, "M01", 1, null, [henning(1800)]),
  row("1900-03-02", 1900, "M01", 1, null, [henning(1900)]),
  // New Years.
  row("1927-03-04", 1927, "M01", 1, null, [TABLE_1]),
  row("1954-02-04", 1954, "M00L", 1, null, [TABLE_1]),
  row("1977-02-19", 1977, "M01", 2, "first", [henning(1977)]),
  row("1992-03-05", 1992, "M01", 1, null, [TABLE_1]),
  row("2000-02-06", 2000, "M00L", 1, null, [TABLE_1, TABLE_9, henning(2000)]),
  row("2000-03-07", 2000, "M01", 1, null, [henning(2000)]),
  row("2019-02-05", 2019, "M00L", 1, null, [TABLE_1, TABLE_9]),
  row("2024-02-10", 2024, "M01", 1, null, [
    TABLE_1,
    TABLE_9,
    henning(2024),
    fpmt(2024, "February"),
  ]),
  row("2025-02-28", 2025, "M01", 1, null, [
    TABLE_1,
    TABLE_9,
    henning(2025),
    fpmt(2025, "February"),
  ]),
  row("2026-02-18", 2026, "M01", 1, null, [
    TABLE_1,
    TABLE_9,
    fpmt(2026, "February"),
  ]),
  row("2046-02-06", 2046, "M01", 1, null, [TABLE_1]),
  // The first day of a leap month `MnnL`. Almanacs print it under the number of the month after it.
  row("2002-11-05", 2002, "M09L", 1, null, [TABLE_7, henning(2002)]),
  row("2005-07-07", 2005, "M05L", 1, null, [TABLE_7, henning(2005)]),
  row("2008-04-07", 2008, "M02L", 1, null, [TABLE_7, henning(2008)]),
  row("2010-12-06", 2010, "M10L", 1, null, [TABLE_7, henning(2010)]),
  row("2013-09-06", 2013, "M07L", 1, null, [TABLE_7, henning(2013)]),
  row("2016-05-07", 2016, "M03L", 1, null, [TABLE_7, henning(2016)]),
  row("2021-10-07", 2021, "M08L", 1, null, [henning(2021)]),
  row("2024-07-06", 2024, "M05L", 1, null, [henning(2024), fpmt(2024, "July")]),
  // Skipped and repeated days.
  row("2003-10-30", 2003, "M09", 6, null, [ALMANAC_2003, henning(2003)]),
  row("2003-11-10", 2003, "M09", 17, "first", [ALMANAC_2003, henning(2003)]),
  row("2003-11-11", 2003, "M09", 17, "second", [ALMANAC_2003, henning(2003)]),
  row("2025-11-10", 2025, "M09", 21, null, [
    henning(2025),
    fpmt(2025, "November"),
  ]),
  row("2025-11-20", 2025, "M09", 30, "second", [
    henning(2025),
    fpmt(2025, "November"),
  ]),
  // Days on which the two Moon steps give different dates.
  row(
    "2001-02-10",
    2000,
    "M12",
    17,
    null,
    [henning(2000, false)],
    moonStep("18"),
  ),
  row(
    "2006-05-10",
    2006,
    "M03",
    13,
    "first",
    [henning(2006, false)],
    moonStep("12"),
  ),
  row(
    "2025-11-19",
    2025,
    "M09",
    30,
    "first",
    [fpmt(2025, "November"), henning(2025, false)],
    moonStep("29"),
  ),
  // Days on which FPMT prints another number.
  row(
    "2022-12-03",
    2022,
    "M10",
    11,
    null,
    [fpmt(2022, "December", false), henning(2022)],
    fpmtDiffers(10),
  ),
  row(
    "2023-11-09",
    2023,
    "M09",
    26,
    "second",
    [fpmt(2023, "November", false), henning(2023)],
    fpmtDiffers(27),
  ),
  row(
    "2024-12-08",
    2024,
    "M10",
    8,
    null,
    [fpmt(2024, "December", false), henning(2024)],
    fpmtDiffers(7),
  ),
];
