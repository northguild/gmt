// Range: case B (1217 ME)
//
// Makaranta 1 (up to 797 ME) and Makaranta 2 (798–1099 ME): no published date pair found.
//   Irwin (1909) §10, pp. 2–3, says no record survives of any calendar observed in Burma or
//   Arakan before 1100 ME. Eade, "Southeast Asian Ephemeris" (Cornell SEAP, 1989), could not be
//   read (no open copy). No Ohashi 2009 table could be found. Gislén and Eade, "The Calendars of
//   Southeast Asia. 2: Burma, Thailand, Laos and Cambodia", JAHH 22(3), 2019, pp. 417–430, give
//   the Makaranta rules but no Gregorian date pairs.
// Thandeikta (1100–1216 ME): Irwin Table I (pp. 42–47, as observed in Burma Proper) agrees with
//   the algorithm for 1201, 1202 and 1216. No published row was found for 1 Tagu 1100, since Table
//   I starts at 1101. These rows are not listed below because the range starts at 1217.
// Third era (1312 ME on): Irwin Table II is a 1909 forecast made with the second-era rule, so it
//   is cited only for 1 Tagu dates, which both rules share. Its watat years and Nayon lengths
//   for 1312 ME on (1344 common and 1345 watat; a 29-day Nayon in 1312) follow the old rule and
//   are not used. No printed source was found for 1982 or 1983, so the 1344/1345 watat flip is
//   pinned by core tests, not by an oracle row.

import type { OracleRow, OracleSource } from "./oracle";

/**
 * The fields a Burmese read gives to the harness. `year` is the lunar year, from 1 Tagu to the end
 * of Tabaung, and takes the number of the ME year that starts inside it. `solarYear` is the
 * printed ME year, which is `year - 1` from 1 Tagu up to the day before New Year.
 */
export interface BurmeseOracleFields {
  year: number;
  monthCode: string;
  day: number;
  solarYear: number;
}

const IRWIN =
  'Irwin, "The Burmese & Arakanese Calendars" (Rangoon, 1909), archive.org burmesearakanese00irwiiala';
const MMCAL =
  "Yan Naing Aye, mmcal ceMmDateTime.js, version 20260909 (yan9a/mmcal commit 9bd2349f)";

const MIRROR = "https://uzo.sakura.ne.jp/burma/nlm/nlm_data";

/** A masthead of The Global New Light of Myanmar (Ministry of Information daily), read at the mirror. */
function gnlm(issue: string, prints: string, path: string): string {
  return `The Global New Light of Myanmar, ${issue}, ${prints} (${MIRROR}/${path})`;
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

const CHECK = formula(MMCAL);

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  solarYear: number,
  sources: OracleSource[],
  checkedAgainst: OracleSource[] = [CHECK],
): OracleRow<BurmeseOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day, solarYear },
    sources,
    checkedAgainst,
    note: "",
  };
}

/**
 * The Burmese rows. Up to 1311 ME they come from Irwin's tables. From 1312 ME they come from the
 * dated masthead of the state daily, which prints the Myanmar date of each issue. A day the paper
 * did not print (it takes the Thingyan holidays) is counted from the nearest printed day in the
 * same month, and both issues are cited.
 *
 * 1 Tagu 1217 (1855-03-18) is before the range start, so it is not listed.
 */
export const BURMESE_ROWS: readonly OracleRow<BurmeseOracleFields>[] = [
  // Second era: Irwin Table I, observed calendar.
  // Range start. Irwin's Thingyan Tet is 14 April 1855, Tagu 28. He calls that day the solar New
  // Year (§20, §51), but the day after it is 1217 by either reckoning.
  row("1855-04-15", 1217, "M01", 29, 1217, [
    published(
      `${IRWIN}, Table I, pp. 46–47, 1217: Tagu waxing 1st 18 March 1855, Thingyan Tet 14 April 1855 (Tagu 28)`,
    ),
  ]),
  // A big watat year (Nayon 30).
  row("1872-07-20", 1234, "M04", 15, 1234, [
    published(
      `${IRWIN}, Table I, pp. 48–49, 1234: Nayon 30, Second Waso full moon 20 July`,
    ),
  ]),
  row("1899-07-21", 1261, "M04", 15, 1261, [
    published(
      `${IRWIN}, Table I, pp. 50–51, 1261: Nayon 29, Second Waso full moon 21 July`,
    ),
  ]),
  row("1901-07-30", 1263, "M04", 15, 1263, [
    published(
      `${IRWIN}, Table I, pp. 50–51, 1263: Nayon 30, Second Waso full moon 30 July`,
    ),
  ]),
  // A common year: Waso 15 is day 103 from 1 Tagu by Table IX's month lengths.
  row("1902-07-19", 1264, "M04", 15, 1264, [
    published(
      `${IRWIN}, Table I, pp. 50–51, 1264: Tagu waxing 1st 8 April 1902, no watat; month lengths Table IX, p. 39`,
    ),
  ]),
  // Irwin Table II, a 1909 forecast, cited only for 1 Tagu dates.
  row("1949-03-29", 1311, "M01", 1, 1310, [
    published(
      `${IRWIN}, Table II (1909 forecast), pp. 54–55, 1311: Tagu waxing 1st 29 March 1949`,
    ),
  ]),
  row("1950-03-18", 1312, "M01", 1, 1311, [
    published(
      `${IRWIN}, Table II (1909 forecast), pp. 54–55, 1312: Tagu waxing 1st 18 March 1950`,
    ),
  ]),

  // Third era: the state daily's masthead.
  // 1377: a watat year.
  row("2015-07-31", 1377, "M04", 15, 1377, [
    published(
      gnlm(
        "Vol. II, No. 101, 31 July 2015, p. 1",
        '"Fullmoon Day of Second Waso 1377 ME"',
        "nlm_2015/nlm_07_2015/nlm_31_07_2015.pdf",
      ),
    ),
  ]),
  // 1385: the intercalary month and the Waso after it.
  row("2023-07-02", 1385, "M03L", 15, 1385, [
    published(
      gnlm(
        "Vol. X, No. 76, 2 July 2023, p. 1",
        '"Fullmoon of First Waso 1385 ME"',
        "gnlm_2023/gnlm_07_2023/gnlm_02_07_2023.pdf",
      ),
    ),
  ]),
  row("2023-08-01", 1385, "M04", 15, 1385, [
    published(
      gnlm(
        "Vol. X, No. 106, 1 August 2023, p. 1",
        '"Full Moon of Second Waso 1385 ME"',
        "gnlm_2023/gnlm_08_2023/gnlm_01_08_2023.pdf",
      ),
    ),
  ]),
  row("2024-03-24", 1385, "M12", 15, 1385, [
    published(
      gnlm(
        "Vol. X, No. 342, 24 March 2024, p. 1",
        '"Full Moon of Tabaung 1385 ME"',
        "gnlm_2024/gnlm_03_2024/gnlm_24_03_2024.pdf",
      ),
    ),
  ]),
  // Hnaung Tagu: the new lunar year, still the old printed year.
  row("2024-04-12", 1386, "M01", 4, 1385, [
    published(
      gnlm(
        "Vol. X, No. 361, 12 April 2024, p. 1",
        '"4th Waxing of Tagu 1385 ME"',
        "gnlm_2024/gnlm_04_2024/gnlm_12_04_2024.pdf",
      ),
    ),
  ]),
  // The Atet day, not printed: four days after 12 April and the day before 17 April.
  row("2024-04-16", 1386, "M01", 8, 1385, [
    published(
      gnlm(
        "Vol. X, No. 361, 12 April 2024, p. 1",
        '"4th Waxing of Tagu 1385 ME"',
        "gnlm_2024/gnlm_04_2024/gnlm_12_04_2024.pdf",
      ),
    ),
    published(
      gnlm(
        "Vol. XI, No. 1, 17 April 2024, pp. 1 and 3",
        '"9th Waxing of Tagu 1386 ME"; New Year\'s Day "falls today"; "the 1385 ME Myanmar traditional Maha Thingyan festival on the morning of Atet Day yesterday"',
        "gnlm_2024/gnlm_04_2024/gnlm_17_04_2024.pdf",
      ),
    ),
  ]),
  // New Year 1386.
  row("2024-04-17", 1386, "M01", 9, 1386, [
    published(
      gnlm(
        "Vol. XI, No. 1, 17 April 2024, p. 1",
        '"9th Waxing of Tagu 1386 ME"; New Year\'s Day "falls today"',
        "gnlm_2024/gnlm_04_2024/gnlm_17_04_2024.pdf",
      ),
    ),
  ]),
  // The full-moon public holidays of 1386, a common year.
  row("2024-05-22", 1386, "M02", 15, 1386, [
    published(
      gnlm(
        "Vol. XI, No. 36, 22 May 2024, p. 1",
        '"Full Moon of Kason 1386 ME"',
        "gnlm_2024/gnlm_05_2024/gnlm_22_05_2024.pdf",
      ),
    ),
  ]),
  row("2024-07-20", 1386, "M04", 15, 1386, [
    published(
      gnlm(
        "Vol. XI, No. 95, 20 July 2024, p. 1",
        '"Full Moon of Waso 1386 ME"',
        "gnlm_2024/gnlm_07_2024/gnlm_20_07_2024.pdf",
      ),
    ),
  ]),
  row("2024-10-17", 1386, "M07", 15, 1386, [
    published(
      gnlm(
        "Vol. XI, No. 184, 17 October 2024, p. 1",
        '"Full Moon of Thadingyut 1386 ME"',
        "gnlm_2024/gnlm_10_2024/gnlm_17_10_2024.pdf",
      ),
    ),
  ]),
  row("2024-11-15", 1386, "M08", 15, 1386, [
    published(
      gnlm(
        "Vol. XI, No. 213, 15 November 2024, p. 1",
        '"Full Moon of Tazaungmone 1386 ME"',
        "gnlm_2024/gnlm_11_2024/gnlm_15_11_2024.pdf",
      ),
    ),
  ]),
  // 1387, a common year.
  row("2025-07-09", 1387, "M04", 15, 1387, [
    published(
      gnlm(
        "Vol. XII, No. 84, 9 July 2025, p. 1",
        '"Full Moon of Waso 1387 ME"',
        "gnlm_2025/gnlm_07_2025/gnlm_09_07_2025.pdf",
      ),
    ),
  ]),
  // 1388 starts its lunar year on 18 March 2026; Tagu waning 11 is day 26.
  row("2026-04-12", 1388, "M01", 26, 1387, [
    published(
      gnlm(
        "Vol. XII, No. 361, 12 April 2026, p. 1",
        '"11th Waning of Tagu 1387 ME"',
        "gnlm_2026/gnlm_04_2026/gnlm_12_04_2026.pdf",
      ),
    ),
  ]),
  // Hnaung Kason: Kason begins before New Year. Not printed: four days before 20 April.
  row("2026-04-16", 1388, "M02", 1, 1387, [
    published(
      gnlm(
        "Vol. XIII, No. 1, 20 April 2026, p. 1",
        '"5th Waxing of Kason 1388 ME"',
        "gnlm_2026/gnlm_04_2026/gnlm_20_04_2026.pdf",
      ),
    ),
    published(
      gnlm(
        "Vol. XIII, No. 2, 21 April 2026, pp. 8–9",
        'New Year "the transition from the Myanmar Era year 1387 to 1388", "the Myanmar New Year Day, on 17 April 2026"',
        "gnlm_2026/gnlm_04_2026/gnlm_21_04_2026.pdf",
      ),
    ),
  ]),
  row("2026-04-20", 1388, "M02", 5, 1388, [
    published(
      gnlm(
        "Vol. XIII, No. 1, 20 April 2026, p. 1",
        '"5th Waxing of Kason 1388 ME"',
        "gnlm_2026/gnlm_04_2026/gnlm_20_04_2026.pdf",
      ),
    ),
  ]),
  // 1388, a big watat year. From 1 Tagu on 18 March 2026, the First Waso full moon on 29 June
  // and the Waso full moon on 29 July hold only with a 30-day Nayon (29 days would give 28 June
  // and 28 July).
  row("2026-06-29", 1388, "M03L", 15, 1388, [
    published(
      gnlm(
        "Vol. XIII, No. 71, 29 June 2026, p. 1",
        '"Full Moon of First Waso 1388 ME"',
        "gnlm_2026/gnlm_06_2026/gnlm_29_06_2026.pdf",
      ),
    ),
  ]),
  row("2026-07-29", 1388, "M04", 15, 1388, [
    published(
      gnlm(
        "Vol. XIII, No. 101, 29 July 2026, p. 1",
        '"Full Moon of Second Waso 1388 ME"',
        "gnlm_2026/gnlm_07_2026/gnlm_29_07_2026.pdf",
      ),
    ),
  ]),
  row("2026-10-26", 1388, "M07", 15, 1388, [
    published(
      gnlm(
        "Vol. XIII, No. 190, 26 October 2026, p. 1",
        '"Full Moon Day of Thadingyut 1388 ME"',
        "gnlm_2026/gnlm_10_2026/gnlm_26_10_2026.pdf",
      ),
    ),
  ]),
  row("2026-11-24", 1388, "M08", 15, 1388, [
    published(
      gnlm(
        "Vol. XIII, No. 219, 24 November 2026, p. 1",
        '"Full Moon of Tazaungmone 1388 ME"',
        "gnlm_2026/gnlm_11_2026/gnlm_24_11_2026.pdf",
      ),
    ),
  ]),
];
