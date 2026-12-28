/*
 * The Mongolian (New Genden) rows.
 *
 * What these rows cannot show. No printed day-by-day Mongolian almanac was found. The published
 * evidence is the New Years of 1989 to 2026 and a few dated days; the rest is Janson's formulas
 * and tables. Nothing printed before 1989 was compared.
 *
 * The two values of the Moon's anomaly step, 1/28 and 3781/105840, give the same result on every
 * row here, so the rows do not test which one is used. From 1989 to 2030 they part only in month
 * 2 of 1990 and of 2006, month 6 of 2013 and month 8 of 2024.
 *
 * Every value marked "Janson's formulas" was computed by separate code written from sections 5 to
 * 7 and A.3 of the paper.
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
const formula = (cite: string): OracleSource => ({
  cite,
  kind: "formula",
  agrees: true,
});

const CHECK = formula(`${JANSON}, formulas of sections 5 to 7 and A.3`);
/** New Years 2000 to 2030. */
const TABLE_9 = formula(`${JANSON}, section A.13, Table 9`);
/** The leap months of 2000 to 2020: the month number, not the date of its first day. */
const TABLE_7 = formula(`${JANSON}, section A.13, Table 7`);
/**
 * Article 70(2) prints both the Gregorian date, 12 February 1992, and the ninth day of the first
 * spring month.
 */
const CONSTITUTION = published(
  "Constitution of Mongolia (1992), Article 70(2), in Mongolian and English (https://legalinfo.mn/mn/detail?lawId=367)",
);

const WIKIPEDIA =
  "Mongolian Wikipedia, «Цагаан сар», list of Tsagaan Sar dates from 1989 (https://mn.wikipedia.org/wiki/Цагаан_сар)";
const listed = published(WIKIPEDIA);
const NEWS_2025 = published("https://news.mn/r/2777871/");
const MONTSAME_2025 = published("https://montsame.mn/mn/read/360128");
const MEDEE_2026 = published(
  "https://medee.news/czagaan-sar-2026-ond-hoyordugaar-saryn-18-nd-tohiono/",
);
const UBN_2024 = published("https://ubn.mn/p/68150");
const NEWS_2025_WINTER = published("https://news.mn/r/2831716/");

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

export const MONGOLIAN_ROWS: readonly OracleRow<KalacakraOracleFields>[] = [
  // New Years.
  row("1989-02-07", 1989, "M01", 1, null, [listed]),
  row("2000-02-06", 2000, "M01", 1, null, [listed, TABLE_9]),
  row("2003-02-02", 2003, "M01", 1, null, [listed, TABLE_9]),
  row("2006-01-30", 2006, "M00L", 1, null, [listed, TABLE_9]),
  row("2014-01-31", 2014, "M01", 1, null, [listed, TABLE_9]),
  row("2022-02-02", 2022, "M01", 1, null, [listed, TABLE_9]),
  // Day 1 is skipped, so the year opens on day 2.
  row("2025-03-01", 2025, "M01", 2, null, [
    listed,
    NEWS_2025,
    MONTSAME_2025,
    TABLE_9,
  ]),
  row(
    "2026-02-18",
    2026,
    "M01",
    1,
    null,
    [published(WIKIPEDIA, false), MEDEE_2026, TABLE_9],
    "Mongolian Wikipedia lists 17 February; the news report and Janson give 18 February.",
  ),
  // Dated days.
  row("1992-02-12", 1992, "M01", 9, null, [CONSTITUTION]),
  row("2024-11-02", 2024, "M10", 1, null, [UBN_2024]),
  row("2025-11-21", 2025, "M10", 1, null, [NEWS_2025_WINTER]),
  // A repeated day.
  row("2025-02-22", 2024, "M12", 24, "second", [CHECK]),
  // The first day of a leap month `MnnL`. Almanacs print it under the number of the month after it.
  row("2000-08-30", 2000, "M07L", 1, null, [TABLE_7]),
  row("2003-05-02", 2003, "M03L", 1, null, [TABLE_7]),
  row("2008-09-30", 2008, "M08L", 1, null, [TABLE_7]),
  row("2011-07-02", 2011, "M05L", 1, null, [TABLE_7]),
  row("2016-11-30", 2016, "M10L", 1, null, [TABLE_7]),
  row("2019-08-02", 2019, "M06L", 1, null, [TABLE_7]),
  row("2022-05-01", 2022, "M03L", 1, null, [CHECK]),
  row("2024-12-31", 2024, "M11L", 1, null, [CHECK]),
];
