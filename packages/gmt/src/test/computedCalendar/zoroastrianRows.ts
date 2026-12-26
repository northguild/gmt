import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Zoroastrian read gives: `year` counts from Yazdegerd III. */
export interface ZoroastrianOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

/*
 * Where the year numbers come from: Cristoforetti and Kadva print the year. The avesta.org tables,
 * RE:ONLINE and ZANC print month and day without a year number, so those years come from the count.
 *
 * Not used as rows: Mihragan in the avesta.org 2026 calendar (it prints 1 October, but 16 Mihr is
 * 2 October by the rule and by that site's own day table); the 2026 and 2027 Shahenshahi and Kadmi
 * columns of avesta.org's table (they break the rule and its own 2021 values); RE:ONLINE's "Iranian" dates
 * (two pages print two different days); and Kadva's misprinted lines (15 Bahman, printed 28 January
 * in every year; 2 July 2001 and 8 August 2010 in 1381; 22 April 2003 in 1400).
 */
const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});

const CRISTOFORETTI = published(
  "Cristoforetti 2014, Annali di Ca' Foscari, Serie orientale 50, pp. 144-151, Julian dates converted to ISO, https://edizionicafoscari.it/media/pdf/article/annali-di-ca-foscari-serie-orientale/2014/50/art-10.14277-2385-3042-8p.pdf",
);
const AVESTA_TABLE = published(
  "avesta.org calendar tables, https://www.avesta.org/zcal.html",
);
const AVESTA_1995 = published("avesta.org, https://www.avesta.org/zcal.html");
const AVESTA_2026 = published(
  "avesta.org 2026 calendar, https://avesta.org/zcal2026.pdf",
);
const ZANC = published(
  "Zoroastrian Association of Northern California, https://zanc.org/zcal/zcal.html",
);
const KADVA = published(
  "R. Kadva, Compendium of Fasli Zoroastrian Monthly Calendars, 1379 to 1400 A.Y., 2009, https://www.zoroastrian.ru/files/users/user5/bastani-3758-3768-zre.pdf",
);
const NAVROZE_PAGE =
  "https://www.reonline.org.uk/festivals-calendar/navroze-no-ruz-2/";
const KHORDAD_SAL_PAGE =
  "https://www.reonline.org.uk/festivals-calendar/khordad-sal/";
// The Navroze page prints both 2026 dates but labels both "Kadmi"; the Khordad Sal page names the
// two calendars correctly.
const RE_NAVROZE = published(`RE:ONLINE Navroze, ${NAVROZE_PAGE}`);
const RE_KHORDAD_SAL = published(`RE:ONLINE Khordad Sal, ${KHORDAD_SAL_PAGE}`);
const RE_COUNTED_BACK: OracleSource = {
  cite: `RE:ONLINE Khordad Sal (${KHORDAD_SAL_PAGE}), counted back 5 days`,
  kind: "formula",
  agrees: true,
};

/** The independent check: every row was compared with it on 2026-12-26. */
const CHECK: OracleSource = {
  cite: "independent day count from the variant's year starts, written for the test",
  kind: "formula",
  agrees: true,
};

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  source: OracleSource,
): OracleRow<ZoroastrianOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day },
    sources: [source],
    checkedAgainst: [CHECK],
    note: "",
  };
}

export const kadmiRows: readonly OracleRow<ZoroastrianOracleFields>[] = [
  row("0632-06-19", 1, "M01", 1, CRISTOFORETTI),
  row("1004-03-21", 373, "M01", 1, CRISTOFORETTI),
  row("1007-03-21", 376, "M01", 1, CRISTOFORETTI),
  row("1131-02-19", 500, "M01", 1, CRISTOFORETTI),
  row("1131-03-21", 500, "M02", 1, CRISTOFORETTI),
  row("1132-02-18", 500, "M13", 5, CRISTOFORETTI),
  row("2016-04-29", 1385, "M10", 16, AVESTA_TABLE),
  row("2016-07-13", 1385, "M13", 1, AVESTA_TABLE),
  row("2016-07-18", 1386, "M01", 1, AVESTA_TABLE),
  row("2016-08-27", 1386, "M02", 11, AVESTA_TABLE),
  row("2017-07-18", 1387, "M01", 1, AVESTA_TABLE),
  row("2018-07-18", 1388, "M01", 1, AVESTA_TABLE),
  row("2019-07-18", 1389, "M01", 1, AVESTA_TABLE),
  row("2020-07-17", 1390, "M01", 1, AVESTA_TABLE),
  row("2021-07-17", 1391, "M01", 1, AVESTA_TABLE),
  row("2026-07-16", 1396, "M01", 1, RE_NAVROZE),
  row("2027-07-16", 1397, "M01", 1, RE_COUNTED_BACK),
  row("2027-07-21", 1397, "M01", 6, RE_KHORDAD_SAL),
];

export const shahenshahiRows: readonly OracleRow<ZoroastrianOracleFields>[] = [
  row("1980-07-16", 1349, "M11", 25, ZANC),
  row("1995-08-23", 1365, "M01", 1, AVESTA_1995),
  row("2016-02-09", 1385, "M06", 26, AVESTA_TABLE),
  row("2016-08-12", 1385, "M13", 1, AVESTA_TABLE),
  row("2016-08-17", 1386, "M01", 1, AVESTA_TABLE),
  row("2016-09-26", 1386, "M02", 11, AVESTA_TABLE),
  row("2020-08-11", 1389, "M13", 1, AVESTA_TABLE),
  row("2020-08-16", 1390, "M01", 1, AVESTA_TABLE),
  row("2021-08-16", 1391, "M01", 1, AVESTA_TABLE),
  row("2026-08-15", 1396, "M01", 1, RE_NAVROZE),
  row("2027-08-15", 1397, "M01", 1, RE_COUNTED_BACK),
  row("2027-08-20", 1397, "M01", 6, RE_KHORDAD_SAL),
];

export const fasliRows: readonly OracleRow<ZoroastrianOracleFields>[] = [
  row("2010-03-20", 1379, "M13", 5, KADVA),
  row("2010-03-21", 1380, "M01", 1, KADVA),
  row("2020-03-20", 1389, "M13", 6, KADVA),
  row("2024-03-20", 1393, "M13", 6, KADVA),
  row("2028-03-20", 1397, "M13", 6, KADVA),
  row("2026-01-24", 1395, "M11", 10, AVESTA_2026),
  row("2026-03-16", 1395, "M13", 1, AVESTA_2026),
  row("2026-04-08", 1396, "M01", 19, AVESTA_2026),
  row("2026-04-30", 1396, "M02", 11, AVESTA_2026),
  row("2026-06-29", 1396, "M04", 11, AVESTA_2026),
  row("2026-07-01", 1396, "M04", 13, AVESTA_2026),
  row("2026-09-12", 1396, "M06", 26, AVESTA_2026),
  row("2026-10-12", 1396, "M07", 26, AVESTA_2026),
  row("2026-12-26", 1396, "M10", 11, AVESTA_2026),
  row("2026-12-31", 1396, "M10", 16, AVESTA_2026),
  row("2030-03-21", 1400, "M01", 1, KADVA),
];
