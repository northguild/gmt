import type { JapaneseLunisolarResolution } from "../../types/japanese-lunisolar-calendar-date";
import type { OracleRow, OracleSource, ScanFields } from "./oracle";

/** The fields a Japanese lunisolar read gives to the harness: `year` is the related ISO year. */
export type JapaneseLunisolarOracleFields = ScanFields;

type Row = OracleRow<JapaneseLunisolarOracleFields>;

const MOON_PAGE =
  "National Astronomical Observatory of Japan (NAOJ), 暦Wiki, 中秋の名月とは: the date of month 8 day 15 of each year, https://eco.mtk.nao.ac.jp/koyomi/wiki/C3E6BDA9A4CECCBEB7EEA4C8A4CF.html";
const NAOJ_2033 =
  "NAOJ, 暦Wiki 2033年問題: the first day of each month, https://eco.mtk.nao.ac.jp/koyomi/wiki/C2C0B1A2C2C0CDDBCEF12F2033C7AFCCE4C2EA.html";
const NAOJ_2014 =
  "NAOJ, topic 2014: the first day of each month of 1984-85 and 2014, https://eco.mtk.nao.ac.jp/koyomi/topics/html/topics2014.html";
const YUASA =
  "Yuasa Yoshimi, 2017年の六曜（六輝）問題, Saitama Gakuen University bulletin (humanities) 16, https://saigaku.repo.nii.ac.jp/records/478";
// Month 9's new moon, 53 seconds before midnight, falls on the 25th in the printed almanac too.
const ALMANAC_1908 =
  "明治四十一年略本暦, the official almanac for 1908, which prints the lunar day beside each solar day; National Diet Library scan, https://dl.ndl.go.jp/pid/3462573, spreads 5 and 6";
const CHINESE_RULE =
  "the Chinese calendar rule (Reingold & Dershowitz, Calendrical Calculations, 'The Chinese Calendar') at UTC+9 on JPL DE440 new moons and solar terms, run for lunar 1888 to 2102 by the table generator, scripts/japan-years.py";
const DIFFERS =
  "The Chinese rule gives the naming with leap month 11; this resolution names the day differently.";

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});

/** `agrees` is `false` only for a date this resolution names differently from leap month 11. */
function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  source: OracleSource,
  agrees = true,
): Row {
  return {
    iso,
    fields: { year, monthCode, day },
    sources: [source],
    checkedAgainst: [{ cite: CHINESE_RULE, kind: "formula", agrees }],
    note: agrees ? "" : DIFFERS,
  };
}

/** Month 8 day 15, one per lunar year, from the NAOJ page. */
const MOON_DATES = [
  "1919-10-08",
  "1938-10-08",
  "2011-09-12",
  "2012-09-30",
  "2013-09-19",
  "2014-09-08",
  "2015-09-27",
  "2016-09-15",
  "2017-10-04",
  "2018-09-24",
  "2019-09-13",
  "2020-10-01",
  "2021-09-21",
  "2022-09-10",
  "2023-09-29",
  "2024-09-17",
  "2025-10-06",
  "2026-09-25",
  "2027-09-15",
  "2028-10-03",
  "2029-09-22",
  "2030-09-12",
  "2031-10-01",
  "2032-09-19",
  "2034-09-27",
  "2035-09-16",
  "2036-10-04",
  "2037-09-24",
  "2038-09-13",
  "2039-10-02",
  "2040-09-21",
  "2041-09-10",
  "2042-09-28",
  "2043-09-17",
  "2044-10-05",
  "2045-09-25",
  "2046-09-15",
  "2047-10-04",
  "2048-09-22",
  "2049-09-11",
  "2050-09-30",
  "2052-09-07",
];

/** Month starts NAOJ prints for 1984-85 and 2014, as `iso year monthCode`. */
const MONTH_STARTS = [
  "1984-08-27 1984 M08",
  "1984-09-25 1984 M09",
  "1984-10-24 1984 M10",
  "1984-11-23 1984 M10L",
  "1984-12-22 1984 M11",
  "1985-01-21 1984 M12",
  "1985-02-20 1985 M01",
  "1985-03-21 1985 M02",
  "2014-01-01 2013 M12",
  "2014-01-31 2014 M01",
  "2014-03-01 2014 M02",
  "2014-03-31 2014 M03",
  "2014-04-29 2014 M04",
  "2014-05-29 2014 M05",
  "2014-06-27 2014 M06",
  "2014-07-27 2014 M07",
  "2014-08-25 2014 M08",
  "2014-09-24 2014 M09",
  "2014-10-24 2014 M09L",
  "2014-11-22 2014 M10",
  "2014-12-22 2014 M11",
  "2015-01-20 2014 M12",
];

/** A new moon close to midnight: NAOJ's yearly table prints the instant, not the lunar date. */
const newMoon = (time: string): OracleSource => ({
  cite: `first day of the month whose new moon NAOJ's yearly table (https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/cande/phenomena_py.cgi) prints at ${time} UTC+9; the lunar date follows from the month rule`,
  kind: "formula",
  agrees: true,
});

/** The paper prints the rokuyō of these days, not the lunar date. */
const YUASA_ROKUYO: OracleSource = {
  cite: `${YUASA}: the lunar date follows from month 2 day 1 on 2017-02-26, which the paper prints, and the rokuyō it prints for this day`,
  kind: "formula",
  agrees: true,
};

/** The dates every resolution names alike. */
const SHARED_ROWS: readonly Row[] = [
  ...MOON_DATES.map((iso) =>
    row(iso, Number(iso.slice(0, 4)), "M08", 15, published(MOON_PAGE)),
  ),
  row("1995-10-09", 1995, "M08L", 15, published(MOON_PAGE)),
  ...MONTH_STARTS.map((entry) => {
    const [iso, year, monthCode] = entry.split(" ");

    return row(iso, Number(year), monthCode, 1, published(NAOJ_2014));
  }),
  row("2017-02-26", 2017, "M02", 1, published(YUASA)),
  row("2017-02-27", 2017, "M02", 2, YUASA_ROKUYO),
  row("2017-03-27", 2017, "M02", 30, YUASA_ROKUYO),
  row("2017-03-28", 2017, "M03", 1, YUASA_ROKUYO),
  row("1888-02-12", 1888, "M01", 1, newMoon("08:53")),
  row("1908-08-27", 1908, "M08", 1, published(ALMANAC_1908)),
  row("1908-09-24", 1908, "M08", 29, published(ALMANAC_1908)),
  row("1908-09-25", 1908, "M09", 1, published(ALMANAC_1908)),
  row("1908-09-26", 1908, "M09", 2, published(ALMANAC_1908)),
  row("1908-10-25", 1908, "M10", 1, published(ALMANAC_1908)),
  row("1908-11-24", 1908, "M11", 1, published(ALMANAC_1908)),
  row("1908-12-23", 1908, "M12", 1, published(ALMANAC_1908)),
  row("2005-12-02", 2005, "M11", 1, newMoon("00:01")),
  row("2051-11-03", 2051, "M10", 1, newMoon("23:59")),
  row("2074-08-23", 2074, "M07", 1, newMoon("00:00")),
];

/**
 * The seven months the calendar's rule cannot name, as `iso year monthCode` under leap months 11,
 * 7 and 1.
 */
const WINTER_2033: readonly Record<JapaneseLunisolarResolution, string>[] = [
  ["2033-08-25", "2033 M08", "2033 M07L", "2033 M08"],
  ["2033-09-23", "2033 M09", "2033 M08", "2033 M09"],
  ["2033-10-23", "2033 M10", "2033 M09", "2033 M10"],
  ["2033-11-22", "2033 M11", "2033 M10", "2033 M11"],
  ["2033-12-22", "2033 M11L", "2033 M11", "2033 M12"],
  ["2034-01-20", "2033 M12", "2033 M12", "2034 M01"],
  ["2034-02-19", "2034 M01", "2034 M01", "2034 M01L"],
].map(([iso, eleven, seven, one]) => ({
  "leap-month-11": `${iso} ${eleven}`,
  "leap-month-7": `${iso} ${seven}`,
  "leap-month-1": `${iso} ${one}`,
}));

/** Month 8 day 15 of lunar 2033, from the NAOJ page. */
const MOON_2033: Record<JapaneseLunisolarResolution, string> = {
  "leap-month-11": "2033-09-08",
  "leap-month-7": "2033-10-07",
  "leap-month-1": "2033-09-08",
};

/**
 * The Japanese lunisolar rows under one resolution. `published` only where a source prints the date
 * pair.
 */
export function japaneseLunisolarRows(
  resolution: JapaneseLunisolarResolution,
): readonly Row[] {
  return [
    ...SHARED_ROWS,
    row(
      MOON_2033[resolution],
      2033,
      "M08",
      15,
      published(MOON_PAGE),
      MOON_2033[resolution] === MOON_2033["leap-month-11"],
    ),
    ...WINTER_2033.map((month) => {
      const [iso, year, monthCode] = month[resolution].split(" ");

      return row(
        iso,
        Number(year),
        monthCode,
        1,
        published(NAOJ_2033),
        month[resolution] === month["leap-month-11"],
      );
    }),
  ];
}
