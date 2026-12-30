/*
 * The Hindu solar rows: the Bengali, Malayalam, Odia and Tamil months.
 *
 * Month starts, and the Bengali and Kollam years, come from three years of the _Rashtriya Panchang_
 * (India Meteorological Department, Positional Astronomy Centre): April 1984 to March 1985, April
 * 1992 to March 1993 and April 2025 to March 2026, with single month starts from other editions that
 * decide a rule or open a year. Some Malayalam days come from the Government of Kerala: its public
 * holiday lists, a gazette date and a new year it kept.
 *
 * Where the Panchang prints only the Kollam year that begins within the edition, the days before the
 * first of Chingam are counted as one less: 1159, 1167 and 1200, before its printed 1160, 1168 and
 * 1201. For the Odia and Tamil rows the Panchang is the source of the month and day only: the Kali
 * number is counted as Gregorian year + 3101 and changes on day 1 of the rule's first month. On
 * some days the Panchang is still in the Kali year before, and those rows say so.
 *
 * What these rows cannot show. No almanac was found for April 1983 to March 1984, April 1985 to
 * March 1992 or April 1993 to March 2017, and none prints a date after April 2027, so no row lies
 * there. In seven years from 2017 to 2025 the Panchang starts Medam a day before the rule. Kerala's
 * lists for 2021 and 2024 give the rule's day, so those seven starts have no row from the Panchang.
 */

import { panchang } from "./rashtriyaPanchang";
import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Hindu solar read gives to the harness. */
export interface HinduSolarOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const RP_1906 =
  "Rashtriya Panchang 1906 Saka (1984–85), Bengali, https://archive.org/details/in.ernet.dli.2015.339978";
const RP_1914 =
  "Rashtriya Panchang 1914 Saka (1992–93), English, https://archive.org/details/ijpk-rashtriya-panchang-saka-era-1914-1992-1993-ad-engl";
const RP_1939 =
  "Rashtriya Panchang 1939 Saka (2017–18), Sanskrit, https://archive.org/details/rAShTriya-panchAnga-archive, file Sanskrit_RP_1939SE.pdf";
const KERALA_2021 =
  "Government of Kerala, list of public holidays for 2021, copy of the notice, https://www.staffnews.in/2020/11/public-holidays-list-kerala-for-the-calendar-year-2021-notification.html";
const KERALA_2024 =
  "Government of Kerala, list of public holidays for 2024, copy of the notice, https://community.greythr.com/uploads/short-url/HZJTnMBl4NDYnD0p9bsLy2BLoz.pdf";
const KERALA_NEW_YEAR_2023 =
  "Asianet Newsable, 17 August 2023, report of Chingam 1 kept that day, https://newsable.asianetnews.com/lifestyle/chingam-1-today-kerala-embraces-malayalam-new-year-2023-significance-and-celebrations-anr-eai-rzihef";

/**
 * The independent check, run for every row on 2026-12-25: separate code written for the test
 * applied the rule of each calendar to the Sun's and Moon's positions from the Swiss Ephemeris
 * 2.10.03 (pyswisseph, its built-in Moshier model), and only the resulting dates were compared.
 * All rows match. It confirms the month and day only: its years come from the same fixed offsets.
 * The Malayalam rows were run again on 2026-12-29 with the limit of three fifths of the daylight,
 * and all match.
 */
const CHECK: OracleSource = {
  cite: "Swiss Ephemeris 2.10.03 positions under the calendar's month-start rule, computed by separate code written for the test",
  kind: "formula",
  agrees: true,
};

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  cite: string,
  note = "",
): OracleRow<HinduSolarOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources: [{ cite, kind: "published", agrees: note === "" }],
    checkedAgainst: [CHECK],
    note,
  };
}

const code = (month: number): string => `M${String(month).padStart(2, "0")}`;

/**
 * The first days of consecutive months, as one edition prints them. The first is day 1 of `month`
 * of `year`; after `M12` the year goes up by one.
 */
function monthStarts(
  cite: string,
  year: number,
  month: number,
  isos: readonly string[],
): OracleRow<HinduSolarOracleFields>[] {
  return isos.map((iso, index) => {
    const months = month - 1 + index;

    return row(
      iso,
      year + Math.floor(months / 12),
      code((months % 12) + 1),
      1,
      cite,
    );
  });
}

/** One month start from another edition: day 1 of month `month`. */
const start = (
  iso: string,
  year: number,
  month: number,
  saka: number,
): OracleRow<HinduSolarOracleFields> =>
  row(iso, year, code(month), 1, panchang(saka));

export const HINDU_SOLAR_BENGALI_ROWS: readonly OracleRow<HinduSolarOracleFields>[] =
  [
    ...monthStarts(RP_1906, 1391, 1, [
      "1984-04-14",
      "1984-05-15",
      "1984-06-15",
      "1984-07-17",
      "1984-08-17",
      "1984-09-17",
      "1984-10-18",
      "1984-11-17",
      "1984-12-16",
      "1985-01-15",
      "1985-02-13",
      "1985-03-15",
    ]),
    ...monthStarts(RP_1914, 1399, 1, [
      "1992-04-14",
      "1992-05-15",
      "1992-06-15",
      "1992-07-17",
      "1992-08-17",
      "1992-09-17",
      "1992-10-18",
      "1992-11-17",
      "1992-12-16",
      "1993-01-15",
      "1993-02-13",
      "1993-03-15",
    ]),
    ...monthStarts(panchang(1947), 1432, 1, [
      "2025-04-15",
      "2025-05-16", // Outside the 24 minutes on either side of midnight.
      "2025-06-16",
      "2025-07-17",
      "2025-08-18",
      "2025-09-18",
      "2025-10-18",
      "2025-11-17",
      "2025-12-17",
      "2026-01-15",
      "2026-02-14",
      "2026-03-16",
    ]),
    start("2026-04-15", 1433, 1, 1948),
    // Sankrantis within 24 minutes of midnight: the tithi still current, the tithi changed, and
    // Karkata.
    start("2020-06-15", 1427, 3, 1942),
    start("2021-05-16", 1428, 2, 1943),
    start("2026-07-17", 1433, 4, 1948),
  ];

const KERALA_GAZETTE_2018 =
  "Kerala Gazette Extraordinary Vol. VII No. 347, 12 February 2018, dated 29 Makaram 1193, https://prsindia.org/files/bills_acts/bills_states/kerala/2018/No.12-18.pdf";

/**
 * A month start on which Kerala's own date and the _Rashtriya Panchang_ are a day apart. The row
 * holds Kerala's.
 */
function keralaStart(
  iso: string,
  year: number,
  month: number,
  kerala: string,
  almanac: string,
  note: string,
): OracleRow<HinduSolarOracleFields> {
  return {
    ...row(iso, year, code(month), 1, kerala, note),
    sources: [
      { cite: kerala, kind: "published", agrees: true },
      { cite: almanac, kind: "published", agrees: false },
    ],
  };
}

export const HINDU_SOLAR_MALAYALAM_ROWS: readonly OracleRow<HinduSolarOracleFields>[] =
  [
    ...monthStarts(RP_1906, 1159, 9, [
      "1984-04-14",
      "1984-05-14",
      "1984-06-15",
      "1984-07-16",
      "1984-08-17",
      "1984-09-17",
      "1984-10-17",
      "1984-11-16",
      "1984-12-16",
      "1985-01-14",
      "1985-02-13",
      "1985-03-14",
    ]),
    ...monthStarts(RP_1914, 1167, 9, [
      "1992-04-14",
      "1992-05-14",
      "1992-06-15",
      "1992-07-16",
      "1992-08-17",
      "1992-09-17",
      "1992-10-17",
      "1992-11-16",
      "1992-12-16",
      "1993-01-14",
      "1993-02-13",
      "1993-03-15",
    ]),
    ...monthStarts(panchang(1947), 1200, 10, [
      "2025-05-15",
      "2025-06-15",
      "2025-07-17",
      "2025-08-17",
      "2025-09-17",
      "2025-10-18",
      "2025-11-17",
      "2025-12-16",
      "2026-01-15",
      "2026-02-13",
      "2026-03-15",
    ]),
    start("2026-08-17", 1202, 1, 1948),
    start("2019-09-17", 1195, 2, 1941),
    start("2021-10-17", 1197, 3, 1943),
    start("2021-11-16", 1197, 4, 1943),
    // The Sun entered the sign after three fifths of the daylight, and before 18 ghatikas.
    keralaStart(
      "2018-01-15",
      1193,
      6,
      KERALA_GAZETTE_2018,
      `${RP_1939}, page x`,
      "The gazette's date puts 1 Makaram 1193 on 15 January 2018. The Rashtriya Panchang prints 14 January.",
    ),
    // The Sun entered the sign before three fifths of the daylight, and after 18 ghatikas.
    keralaStart(
      "2023-08-17",
      1199,
      1,
      KERALA_NEW_YEAR_2023,
      panchang(1945),
      "Kerala kept 1 Chingam 1199 on 17 August 2023. The Rashtriya Panchang prints 18 August.",
    ),
    start("2023-09-18", 1199, 2, 1945),
    // Kerala's holiday lists.
    row("2021-01-02", 1196, "M05", 18, KERALA_2021),
    row("2021-03-11", 1196, "M07", 27, KERALA_2021),
    row("2021-04-14", 1196, "M09", 1, KERALA_2021),
    row("2021-05-13", 1196, "M09", 30, KERALA_2021),
    row("2021-07-20", 1196, "M12", 4, KERALA_2021),
    row("2021-08-15", 1196, "M12", 30, KERALA_2021),
    row("2021-08-19", 1197, "M01", 3, KERALA_2021),
    row("2021-10-14", 1197, "M02", 28, KERALA_2021),
    row("2021-10-19", 1197, "M03", 3, KERALA_2021),
    row("2021-12-25", 1197, "M05", 10, KERALA_2021),
    row("2024-03-31", 1199, "M08", 18, KERALA_2024),
    row("2024-04-14", 1199, "M09", 1, KERALA_2024),
    row("2024-09-15", 1200, "M01", 30, KERALA_2024),
    row("2024-10-12", 1200, "M02", 26, KERALA_2024),
  ];

/** The note of an Odia month that the Panchang starts a day after the rule. */
const odiaDiffers = (prints: string): string =>
  `The Rashtriya Panchang prints ${prints}, one day after the rule, which matches every other Odia month start compared.`;

/** The days the Panchang's list of year beginnings puts before the Kali year that GMT gives. */
const KALI_STARTS: Readonly<
  Record<string, { cite: string; kali: number; from: string }>
> = {
  "1984-04-13": { cite: RP_1906, kali: 5085, from: "15 April 1984" },
  "1992-04-13": { cite: RP_1914, kali: 5093, from: "15 April 1992" },
  "2017-04-13": { cite: RP_1939, kali: 5118, from: "14 April 2017" },
  "2025-04-13": { cite: panchang(1947), kali: 5126, from: "14 April 2025" },
};

/**
 * Rows of a calendar that counts Kali years: each published source stands for the month and day,
 * and a day the Panchang still counts in the year before records that as a second source.
 */
function kaliRows(
  rows: readonly OracleRow<HinduSolarOracleFields>[],
): OracleRow<HinduSolarOracleFields>[] {
  return rows.map((entry) => {
    const sources = entry.sources.map((source) => ({
      ...source,
      cite: `${source.cite}, month and day`,
    }));
    const listed = KALI_STARTS[entry.iso];
    if (!listed) return { ...entry, sources };
    const differs = `The Rashtriya Panchang starts Kali ${listed.kali} on ${listed.from}, so for it this day is still in ${listed.kali - 1}; the Kali year here changes on day 1 of the rule's first month.`;

    return {
      ...entry,
      sources: [
        ...sources,
        {
          cite: `${listed.cite}, list of the days on which the years begin: Kali ${listed.kali} from ${listed.from}`,
          kind: "published",
          agrees: false,
        },
      ],
      note: entry.note ? `${entry.note} ${differs}` : differs,
    };
  });
}

export const HINDU_SOLAR_ODIA_ROWS: readonly OracleRow<HinduSolarOracleFields>[] =
  kaliRows([
    ...monthStarts(RP_1906, 5085, 1, [
      "1984-04-13",
      "1984-05-14",
      "1984-06-14",
      "1984-07-16",
      "1984-08-16",
      "1984-09-16",
      "1984-10-16",
      "1984-11-15",
      "1984-12-15",
      "1985-01-13",
      "1985-02-12",
      "1985-03-14",
    ]),
    ...monthStarts(RP_1914, 5093, 1, [
      "1992-04-13",
      "1992-05-14",
      "1992-06-14",
      "1992-07-16",
      "1992-08-16",
      "1992-09-16",
      "1992-10-16",
      "1992-11-15",
      "1992-12-15",
      "1993-01-13",
      "1993-02-12",
      "1993-03-14",
    ]),
    ...monthStarts(panchang(1947), 5126, 1, [
      "2025-04-13",
      "2025-05-14",
      "2025-06-15",
      "2025-07-16",
      "2025-08-16",
      "2025-09-16",
      "2025-10-17",
      "2025-11-16",
      "2025-12-15",
      "2026-01-14",
      "2026-02-12",
      "2026-03-14",
    ]),
    start("2026-04-14", 5127, 1, 1948),
    row("2017-04-13", 5118, "M01", 1, RP_1939, odiaDiffers("14 April 2017")),
    row(
      "2019-10-17",
      5120,
      "M07",
      1,
      panchang(1941),
      odiaDiffers("18 October 2019"),
    ),
    row(
      "2019-11-16",
      5120,
      "M08",
      1,
      panchang(1941),
      odiaDiffers("17 November 2019"),
    ),
    row(
      "2020-01-14",
      5120,
      "M10",
      1,
      panchang(1941),
      odiaDiffers("15 January 2020"),
    ),
  ]);

export const HINDU_SOLAR_TAMIL_ROWS: readonly OracleRow<HinduSolarOracleFields>[] =
  kaliRows([
    ...monthStarts(RP_1906, 5085, 1, [
      "1984-04-13",
      "1984-05-14",
      "1984-06-14",
      "1984-07-16",
      "1984-08-16",
      "1984-09-16",
      "1984-10-17",
      "1984-11-16",
      "1984-12-15",
      "1985-01-14",
      "1985-02-12",
      "1985-03-14",
    ]),
    ...monthStarts(RP_1914, 5093, 1, [
      "1992-04-13",
      "1992-05-14",
      "1992-06-15",
      "1992-07-16",
      "1992-08-16",
      "1992-09-16",
      "1992-10-17",
      "1992-11-16",
      "1992-12-15",
      "1993-01-14",
      "1993-02-12",
      "1993-03-14",
    ]),
    ...monthStarts(panchang(1947), 5126, 1, [
      "2025-04-14",
      "2025-05-15",
      "2025-06-15",
      "2025-07-16",
      "2025-08-17",
      "2025-09-17",
      "2025-10-17",
      "2025-11-16",
      "2025-12-16",
      "2026-01-14",
      "2026-02-13",
      "2026-03-15",
    ]),
    start("2026-04-14", 5127, 1, 1948),
  ]);
