import { panchang } from "./rashtriyaPanchang";
import type { HinduLunisolarReckoning } from "../../types/hindu-lunisolar-calendar-date";
import type { OracleRow, OracleSource } from "./oracle";

/*
 * Rows for the Hindu lunisolar calendar, read from the daily pages of the Rashtriya Panchang, the
 * almanac of the Government of India (India Meteorological Department), for the Saka years 1906,
 * 1914 and 1939 to 1948. A daily page gives the tithi at sunrise at the Central Station with the
 * new-moon month it falls in, so a row's `year` is the Shaka year, its `monthCode` the amanta
 * month and its `day` the tithi, 1 to 30: a dark half's "Krishna n" is 15 + n and "Amavasya" 30.
 *
 * A reckoning row takes its year from the almanac's table of eras, or its month name from the
 * almanac's table of the days each month begins, which for northern India names a dark half by the
 * full-moon month.
 *
 * What these rows cannot show: no almanac was read for 1983-04-14 to 1984-03-21, 1985-03-22 to
 * 1992-03-20 or 1993-03-22 to 2017-03-21, none reaches past April 2027, and none yet prints a year
 * that begins with a leap Chaitra, the first of which is after 2028. Where a printed day is known
 * to be a misprint, no row is taken from it.
 *
 * A second comparison, run on 2026-12-25: the astronomical lunisolar function of Reingold and
 * Dershowitz, Calendrical Calculations (`astro-hindu-lunar-from-fixed` of their `calendar.l`), which
 * names months the same way but takes sunrise at Ujjain. Its month number and leap flag were
 * compared with the calendar's at tithi 10 and tithi 25 of every month of the range, the next tithi
 * where one of those is skipped: 3,462 days, none differing. Tithis near sunrise were not compared.
 */

/** The fields of one day on the grid: the Shaka year, the amanta month and the tithi. */
export interface HinduLunisolarOracleFields {
  year: number;
  monthCode: string;
  /** The tithi, 1 to 30. */
  day: number;
  repeatedDay: "first" | "second" | null;
}

/** The labels of one day in a reckoning. */
export interface HinduLunisolarReckoningFields {
  reckoning: HinduLunisolarReckoning;
  year: number;
  monthCode: string;
  fortnight: "shukla" | "krishna";
  day: number;
}

const ARCHIVE = "https://archive.org/details/";
const RP_1906 = `Rashtriya Panchang 1906 Saka (1984–85), Bengali, ${ARCHIVE}in.ernet.dli.2015.339978`;
const RP_1914 = `Rashtriya Panchang 1914 Saka (1992–93), English, ${ARCHIVE}ijpk-rashtriya-panchang-saka-era-1914-1992-1993-ad-engl`;
const RP_1939 = `Rashtriya Panchang 1939 Saka (2017–18), Sanskrit, ${ARCHIVE}rAShTriya-panchAnga-archive, file Sanskrit_RP_1939SE.pdf`;
const RP_1940 = panchang(1940);
const RP_1941 = panchang(1941);
const RP_1942 = panchang(1942);
const RP_1943 = panchang(1943);
const RP_1944 = panchang(1944);
const RP_1945 = panchang(1945);
const RP_1946 = panchang(1946);
const RP_1947 = panchang(1947);
const RP_1948 = panchang(1948);

/** Where in an edition a reckoning row's year or month name is printed. */
const ERAS = "table of the years of the eras";
const FORTNIGHTS = "table of the days the months begin";
// Shukla 1 is skipped at sunrise, so the table of eras dates the year on the day before.
const NEW_YEAR_2026 =
  "daily page of 20 March 2026, the year from the table of eras";

/**
 * The independent check, run for every row on 2026-12-25: separate code written for the test
 * applied the rule of the calendar, and each reckoning's labels, to the Sun's and Moon's positions
 * from the Swiss Ephemeris 2.10.03 (pyswisseph, its built-in Moshier model), and only the resulting
 * dates were compared. All rows match.
 */
const CHECK: OracleSource = {
  cite: "Swiss Ephemeris 2.10.03 positions under the calendar's month and sunrise rules, computed by separate code written for the test",
  kind: "formula",
  agrees: true,
};

/** The same rule on DE440 positions, run for 2 March 2018 only, by separate code. */
const DE440_TIE: OracleSource = {
  cite: "DE440 positions (Skyfield 1.55) under the calendar's sunrise rule, computed by separate code written for the test",
  kind: "formula",
  agrees: false,
};

/** 2 March 2018, where two ephemerides put the end of a tithi on either side of sunrise. */
const TIE_NOTE =
  "The full moon's tithi ends within a second of sunrise. The almanac prints Purnima, and so does the check on Swiss Ephemeris positions; on DE440 positions the tithi ends 0.63 s before sunrise, which would give tithi 16. The row follows the almanac.";

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  repeatedDay: HinduLunisolarOracleFields["repeatedDay"],
  cite: string,
  note = "",
  disputes: readonly OracleSource[] = [],
): OracleRow<HinduLunisolarOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day, repeatedDay },
    sources: [{ cite, kind: "published", agrees: true }],
    checkedAgainst: [CHECK, ...disputes],
    note,
  };
}

function reckoningRow(
  iso: string,
  reckoning: HinduLunisolarReckoning,
  year: number,
  monthCode: string,
  fortnight: HinduLunisolarReckoningFields["fortnight"],
  day: number,
  edition: string,
  table: string,
): OracleRow<HinduLunisolarReckoningFields> {
  return {
    iso,
    fields: { reckoning, year, monthCode, fortnight, day },
    sources: [
      { cite: `${edition}, ${table}`, kind: "published", agrees: true },
    ],
    checkedAgainst: [CHECK],
    note: "",
  };
}

export const hinduLunisolarRows: readonly OracleRow<HinduLunisolarOracleFields>[] =
  [
    // The 1906 Saka edition.
    row("1984-03-22", 1905, "M12", 21, null, RP_1906),
    row("1984-04-01", 1905, "M12", 30, null, RP_1906),
    row("1984-04-02", 1906, "M01", 1, null, RP_1906),
    row("1984-04-05", 1906, "M01", 4, null, RP_1906),
    row("1984-04-28", 1906, "M01", 28, "first", RP_1906),
    row("1984-04-29", 1906, "M01", 28, "second", RP_1906),
    row("1984-08-27", 1906, "M06", 1, null, RP_1906),
    row("1984-09-01", 1906, "M06", 6, null, RP_1906),
    row("1984-09-02", 1906, "M06", 8, null, RP_1906),
    row("1984-10-17", 1906, "M07", 22, null, RP_1906),
    row("1984-10-25", 1906, "M08", 1, null, RP_1906),
    row("1985-02-10", 1906, "M11", 20, null, RP_1906),
    row("1985-02-11", 1906, "M11", 22, null, RP_1906),
    // The 1914 Saka edition.
    row("1992-03-29", 1913, "M12", 26, null, RP_1914),
    row("1992-04-04", 1914, "M01", 1, null, RP_1914),
    row("1992-07-07", 1914, "M04", 8, null, RP_1914),
    row("1992-10-09", 1914, "M07", 13, null, RP_1914),
    row("1992-10-26", 1914, "M08", 1, null, RP_1914),
    row("1992-12-04", 1914, "M09", 10, null, RP_1914),
    row("1992-12-06", 1914, "M09", 12, "first", RP_1914),
    row("1992-12-07", 1914, "M09", 12, "second", RP_1914),
    row("1993-01-26", 1914, "M11", 4, "first", RP_1914),
    row("1993-01-27", 1914, "M11", 4, "second", RP_1914),
    // The 1939 Saka edition.
    row("2017-04-19", 1939, "M01", 23, null, RP_1939),
    row("2017-07-16", 1939, "M04", 22, null, RP_1939),
    row("2017-09-05", 1939, "M06", 14, null, RP_1939),
    row("2017-10-20", 1939, "M08", 1, null, RP_1939),
    row("2018-03-01", 1939, "M12", 14, null, RP_1939),
    row("2018-03-02", 1939, "M12", 15, null, RP_1939, TIE_NOTE, [DE440_TIE]),
    row("2018-03-03", 1939, "M12", 17, null, RP_1939),
    // The 1940 Saka edition.
    row("2018-03-22", 1940, "M01", 5, null, RP_1940),
    row("2018-04-10", 1940, "M01", 25, "first", RP_1940),
    row("2018-05-16", 1940, "M03L", 1, null, RP_1940),
    row("2018-05-30", 1940, "M03L", 16, null, RP_1940),
    row("2018-06-14", 1940, "M03", 1, null, RP_1940),
    row("2018-07-07", 1940, "M03", 24, null, RP_1940),
    row("2018-10-03", 1940, "M06", 24, null, RP_1940),
    row("2019-01-20", 1940, "M10", 14, null, RP_1940),
    // The 1941 Saka edition.
    row("2019-04-10", 1941, "M01", 5, null, RP_1941),
    row("2019-07-07", 1941, "M04", 5, null, RP_1941),
    row("2019-10-03", 1941, "M07", 5, null, RP_1941),
    row("2020-01-20", 1941, "M10", 26, null, RP_1941),
    // The 1942 Saka edition.
    row("2020-04-10", 1942, "M01", 18, null, RP_1942),
    row("2020-07-07", 1942, "M04", 17, null, RP_1942),
    row("2020-10-03", 1942, "M07L", 17, "first", RP_1942),
    row("2021-01-20", 1942, "M10", 7, null, RP_1942),
    // The 1943 Saka edition.
    row("2021-04-10", 1942, "M12", 29, "first", RP_1943),
    row("2021-07-07", 1943, "M03", 28, null, RP_1943),
    row("2021-10-03", 1943, "M06", 27, null, RP_1943),
    row("2022-01-20", 1943, "M10", 17, null, RP_1943),
    // The 1944 Saka edition.
    row("2022-04-10", 1944, "M01", 9, null, RP_1944),
    row("2022-07-07", 1944, "M04", 8, null, RP_1944),
    row("2022-10-03", 1944, "M07", 8, null, RP_1944),
    row("2023-01-20", 1944, "M10", 28, null, RP_1944),
    // The 1945 Saka edition.
    row("2023-04-10", 1945, "M01", 19, null, RP_1945),
    row("2023-07-07", 1945, "M04", 20, null, RP_1945),
    row("2023-07-18", 1945, "M05L", 1, null, RP_1945),
    row("2023-08-17", 1945, "M05", 1, null, RP_1945),
    row("2023-09-15", 1945, "M05", 30, "second", RP_1945),
    row("2023-10-03", 1945, "M06", 19, null, RP_1945),
    row("2024-01-20", 1945, "M10", 10, null, RP_1945),
    // The 1946 Saka edition.
    row("2024-04-10", 1946, "M01", 2, null, RP_1946),
    row("2024-07-07", 1946, "M04", 2, null, RP_1946),
    row("2024-10-03", 1946, "M07", 1, null, RP_1946),
    row("2025-01-20", 1946, "M10", 21, null, RP_1946),
    // The 1947 Saka edition.
    row("2025-03-30", 1947, "M01", 1, null, RP_1947),
    row("2025-04-10", 1947, "M01", 13, null, RP_1947),
    row("2025-05-28", 1947, "M03", 2, null, RP_1947),
    row("2025-07-07", 1947, "M04", 12, null, RP_1947),
    row("2025-08-10", 1947, "M05", 16, null, RP_1947),
    row("2025-10-03", 1947, "M07", 11, null, RP_1947),
    row("2025-10-22", 1947, "M08", 1, null, RP_1947),
    row("2025-12-19", 1947, "M09", 30, "first", RP_1947),
    row("2025-12-20", 1947, "M09", 30, "second", RP_1947),
    row("2026-01-20", 1947, "M11", 2, null, RP_1947),
    row("2026-03-19", 1947, "M12", 30, null, RP_1947),
    row("2026-03-20", 1948, "M01", 2, null, RP_1947),
    // The 1948 Saka edition.
    row("2026-04-10", 1948, "M01", 23, null, RP_1948),
    row("2026-04-20", 1948, "M02", 3, null, RP_1948),
    row("2026-04-21", 1948, "M02", 5, null, RP_1948),
    row("2026-05-04", 1948, "M02", 18, "first", RP_1948),
    row("2026-05-05", 1948, "M02", 18, "second", RP_1948),
    row("2026-05-17", 1948, "M03L", 1, null, RP_1948),
    row("2026-06-15", 1948, "M03L", 30, null, RP_1948),
    row("2026-06-16", 1948, "M03", 2, null, RP_1948),
    row("2026-07-07", 1948, "M03", 22, null, RP_1948),
    row("2026-10-03", 1948, "M06", 22, null, RP_1948),
    row("2026-11-10", 1948, "M08", 1, null, RP_1948),
    row("2026-12-24", 1948, "M09", 15, null, RP_1948),
    row("2026-12-25", 1948, "M09", 17, null, RP_1948),
    row("2027-01-20", 1948, "M10", 13, null, RP_1948),
    row("2027-04-07", 1949, "M01", 1, null, RP_1948),
  ];

export const hinduLunisolarReckoningRows: readonly OracleRow<HinduLunisolarReckoningFields>[] =
  [
    reckoningRow(
      "2025-03-30",
      "shaka-amanta",
      1947,
      "M01",
      "shukla",
      1,
      RP_1947,
      ERAS,
    ),
    reckoningRow(
      "2026-03-20",
      "shaka-amanta",
      1948,
      "M01",
      "shukla",
      2,
      RP_1947,
      NEW_YEAR_2026,
    ),
    reckoningRow(
      "1984-04-02",
      "vikram-purnimanta",
      2041,
      "M01",
      "shukla",
      1,
      RP_1906,
      ERAS,
    ),
    reckoningRow(
      "1992-04-04",
      "vikram-purnimanta",
      2049,
      "M01",
      "shukla",
      1,
      RP_1914,
      ERAS,
    ),
    reckoningRow(
      "2025-03-30",
      "vikram-purnimanta",
      2082,
      "M01",
      "shukla",
      1,
      RP_1947,
      ERAS,
    ),
    reckoningRow(
      "2025-04-14",
      "vikram-purnimanta",
      2082,
      "M02",
      "krishna",
      1,
      RP_1947,
      FORTNIGHTS,
    ),
    reckoningRow(
      "2025-05-13",
      "vikram-purnimanta",
      2082,
      "M03",
      "krishna",
      1,
      RP_1947,
      FORTNIGHTS,
    ),
    reckoningRow(
      "2025-07-11",
      "vikram-purnimanta",
      2082,
      "M05",
      "krishna",
      1,
      RP_1947,
      FORTNIGHTS,
    ),
    reckoningRow(
      "2026-03-20",
      "vikram-purnimanta",
      2083,
      "M01",
      "shukla",
      2,
      RP_1947,
      NEW_YEAR_2026,
    ),
    reckoningRow(
      "2026-05-02",
      "vikram-purnimanta",
      2083,
      "M03",
      "krishna",
      1,
      RP_1948,
      FORTNIGHTS,
    ),
    reckoningRow(
      "2026-07-01",
      "vikram-purnimanta",
      2083,
      "M04",
      "krishna",
      1,
      RP_1948,
      FORTNIGHTS,
    ),
    reckoningRow(
      "2026-08-29",
      "vikram-purnimanta",
      2083,
      "M06",
      "krishna",
      1,
      RP_1948,
      FORTNIGHTS,
    ),
    reckoningRow(
      "2026-10-27",
      "vikram-purnimanta",
      2083,
      "M08",
      "krishna",
      1,
      RP_1948,
      FORTNIGHTS,
    ),
    reckoningRow(
      "2027-03-23",
      "vikram-purnimanta",
      2083,
      "M01",
      "krishna",
      1,
      RP_1948,
      FORTNIGHTS,
    ),
    reckoningRow(
      "1984-10-25",
      "vikram-kartikadi",
      2041,
      "M08",
      "shukla",
      1,
      RP_1906,
      ERAS,
    ),
    reckoningRow(
      "1992-10-26",
      "vikram-kartikadi",
      2049,
      "M08",
      "shukla",
      1,
      RP_1914,
      ERAS,
    ),
    reckoningRow(
      "2017-10-20",
      "vikram-kartikadi",
      2074,
      "M08",
      "shukla",
      1,
      RP_1939,
      ERAS,
    ),
    reckoningRow(
      "2018-11-08",
      "vikram-kartikadi",
      2075,
      "M08",
      "shukla",
      1,
      RP_1940,
      ERAS,
    ),
    reckoningRow(
      "2025-10-22",
      "vikram-kartikadi",
      2082,
      "M08",
      "shukla",
      1,
      RP_1947,
      ERAS,
    ),
    reckoningRow(
      "2026-11-10",
      "vikram-kartikadi",
      2083,
      "M08",
      "shukla",
      1,
      RP_1948,
      ERAS,
    ),
  ];
