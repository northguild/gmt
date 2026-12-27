import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Javanese read gives: `year` is Anno Javanico. */
export interface JavaneseOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

/*
 * Printed dates that do not follow the fixed rule. They are not rows, and the rule is never bent to
 * them.
 *
 * - Surakarta, Fikrah thesis tables 3.1 to 3.8: seven of 41 dates. Printed date, then the rule's
 *   day of the month: 2017-09-01 10 Besar 1950 (9); 2017-09-21 1 Sura 1951 (the rule's is 09-22);
 *   2018-04-12 25 Rejeb 1951 (26); 2018-06-13 28 Pasa 1951 (29); 2018-11-20 12 Mulud 1952 (11);
 *   2019-08-11 10 Besar 1952 (9); 2019-11-09 12 Mulud 1953 (11). Six equal the government's Islamic
 *   date printed beside them; the seventh contradicts the thesis's own 20 Pasa. 21 September 2017
 *   was the eve, by the palace's notice (merdeka.com, "Malam 1 Suro Keraton Surakarta gelar
 *   kirab"). The 2018 Surakarta procession was on the government's date (Republika) and
 *   Yogyakarta's a day later, on the rule's.
 * - 1937-04-13, printed 1 Sapar 1868 (Kota Jogjakarta 200 Tahun, 1956): the rule gives 2 Sapar.
 * - 1940-03-18, printed 8 Sapar 1871 (JUSPI,
 *   https://jurnal.uinsu.ac.id/index.php/juspi/article/download/5601/3013): the rule gives 9 Sapar.
 *   Proudfoot gives for Solo and Yogyakarta "Selasiah (Dal type 2) 1867, 24 March 1936": Besar of
 *   the Je year before Dal gets 30 days, then Sapar of Dal 30, Mulud 29 and Jumadilawal 29. GMT
 *   does not apply it: the palace's article states no such exception, and dates published for the
 *   Dal years of 2010, 2017 and 2025 follow the plain rule. Both dates above equal the "aboge"
 *   result, and 1940-03-18 also fits the Dal change.
 * - 1812-06-22 (before 1747 AJ), 1856-04-09 and 1902-06-09 in the 1956 book: the printed weekday
 *   and pasaran do not match the printed date.
 * - Not found: a printed Javanese date from the Dal years 1948 to 2002, or a record of when the palace
 *   moved to the plain rule for Dal years.
 */
const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});

const PALACE = published(
  "Kraton Yogyakarta, Kalender Jawa Sultan Agungan, https://www.kratonjogja.id/ragam/21-kalender-jawa-sultan-agungan/",
);
const PROUDFOOT = published(
  "I. Proudfoot, ANU, https://mcp.anu.edu.au/proudfoot/calendars.html",
);
const BOOK_1956 = published(
  "Kota Jogjakarta 200 Tahun, 1956, pp. 194-195, https://id.wikisource.org/wiki/Halaman:Kota_Jogjakarta_200_Tahun_(1956).pdf/194",
);
const ANTARA_2010 = published(
  "Antara, https://www.antaranews.com/berita/175518",
);
const JAKARTA_POST = published(
  "Jakarta Post, https://www.thejakartapost.com/multimedia/2017/12/15/the-eight-yearly-dal-festivities-in-yogyakarta.html",
);
const SUARA = published(
  "Suara, https://www.suara.com/foto/2018/11/21/190000/grebeg-maulud-keraton-yogyakarta",
);
const RRI = published(
  "RRI, https://rri.co.id/en/art-and-culture/1816601/yogyakarta-s-garebeg-mulud-2025-features-once-in-eight-year-rituals",
);
const CNN = published(
  "CNN Indonesia, https://www.cnnindonesia.com/nasional/20260617095452-20-1369876/cerita-dari-dualisme-prosesi-1-suro-gegara-konflik-takhta-keraton-solo",
);
const FIKRAH = published(
  "Atina Zahiratul Fikrah, thesis, UIN Walisongo, tables 3.1-3.8, pp. 109-122, https://eprints.walisongo.ac.id/29616/1/Tesis_2002048011_Atina_Zahiratul_Fikrah.pdf",
);
const MUBAROK = published(
  "Rizki Mubarok, thesis, UIN Walisongo, table 4.1, p. 92, https://eprints.walisongo.ac.id/id/eprint/30103/1/2102046055%20-%20Rizki%20Mubarok.pdf",
);
const ANTARA_2022 = published(
  "Antara Jateng, https://jateng.antaranews.com/berita/446925/polisi-jaga-pelaksanaan-shalat-id-penganut-islam-aboge-banyumas",
);
const GNFI = published(
  "Good News From Indonesia, https://www.goodnewsfromindonesia.id/2023/04/23/penganut-islam-aboge-dan-kejawen-di-banyumas-rayakan-idulfitri-hari-ini",
);

function row(
  iso: string,
  year: number,
  month: number,
  day: number,
  source: OracleSource,
): OracleRow<JavaneseOracleFields> {
  return {
    iso,
    fields: { year, monthCode: `M${String(month).padStart(2, "0")}`, day },
    sources: [source],
    checkedAgainst: [],
    note: "",
  };
}

export const asaponRows: readonly OracleRow<JavaneseOracleFields>[] = [
  row("1936-03-24", 1867, 1, 1, PALACE),
  row("1937-02-16", 1867, 12, 5, BOOK_1956),
  row("2010-02-26", 1943, 3, 12, ANTARA_2010),
  row("2017-12-01", 1951, 3, 12, JAKARTA_POST),
  row("2018-11-21", 1952, 3, 12, SUARA),
  row("2025-09-05", 1959, 3, 12, RRI),
  row("2026-06-17", 1960, 1, 1, CNN),
  row("2016-10-03", 1950, 1, 1, FIKRAH),
  row("2016-10-19", 1950, 1, 17, FIKRAH),
  row("2016-12-12", 1950, 3, 12, FIKRAH),
  row("2017-01-26", 1950, 4, 27, FIKRAH),
  row("2017-04-22", 1950, 7, 25, FIKRAH),
  row("2017-05-27", 1950, 9, 1, FIKRAH),
  row("2017-06-15", 1950, 9, 20, FIKRAH),
  row("2017-06-23", 1950, 9, 28, FIKRAH),
  row("2017-06-26", 1950, 10, 1, FIKRAH),
  row("2017-06-27", 1950, 10, 2, FIKRAH),
  row("2017-10-08", 1951, 1, 17, FIKRAH),
  row("2018-05-16", 1951, 9, 1, FIKRAH),
  row("2018-06-04", 1951, 9, 20, FIKRAH),
  row("2018-06-15", 1951, 10, 1, FIKRAH),
  row("2018-06-16", 1951, 10, 2, FIKRAH),
  row("2018-08-22", 1951, 12, 10, FIKRAH),
  row("2018-09-12", 1952, 1, 1, FIKRAH),
  row("2018-09-28", 1952, 1, 17, FIKRAH),
  row("2019-04-01", 1952, 7, 25, FIKRAH),
  row("2019-05-06", 1952, 9, 1, FIKRAH),
  row("2019-05-25", 1952, 9, 20, FIKRAH),
  row("2019-06-02", 1952, 9, 28, FIKRAH),
  row("2019-06-05", 1952, 10, 1, FIKRAH),
  row("2019-06-06", 1952, 10, 2, FIKRAH),
  row("2019-09-01", 1953, 1, 1, FIKRAH),
  row("2019-09-17", 1953, 1, 17, FIKRAH),
  row("2020-03-20", 1953, 7, 25, FIKRAH),
  row("2020-04-24", 1953, 9, 1, FIKRAH),
  row("2020-05-13", 1953, 9, 20, FIKRAH),
  row("2020-05-21", 1953, 9, 28, FIKRAH),
  row("2020-05-24", 1953, 10, 1, FIKRAH),
  row("2020-05-25", 1953, 10, 2, FIKRAH),
  row("2020-07-31", 1953, 12, 10, FIKRAH),
];

export const abogeRows: readonly OracleRow<JavaneseOracleFields>[] = [
  row("1827-12-20", 1755, 6, 1, BOOK_1956),
  row("1829-12-19", 1757, 6, 22, BOOK_1956),
  row("1830-01-04", 1757, 7, 9, BOOK_1956),
  row("1833-06-23", 1761, 2, 5, BOOK_1956),
  row("1841-10-25", 1769, 9, 10, BOOK_1956),
  row("1858-07-23", 1786, 12, 12, BOOK_1956),
  row("1858-12-19", 1787, 5, 13, BOOK_1956),
  row("1864-10-17", 1793, 5, 16, BOOK_1956),
  row("1864-12-01", 1793, 7, 2, BOOK_1956),
  row("1878-09-24", 1807, 9, 27, BOOK_1956),
  row("1878-10-10", 1807, 10, 13, BOOK_1956),
  row("1882-12-09", 1812, 1, 28, BOOK_1956),
  row("1900-11-06", 1830, 7, 13, BOOK_1956),
  row("1901-04-11", 1830, 12, 21, BOOK_1956),
  row("1906-12-17", 1836, 11, 1, BOOK_1956),
  row("1910-04-10", 1840, 3, 29, BOOK_1956),
  row("1821-09-28", 1749, 1, 1, PROUDFOOT),
  row("2022-05-04", 1955, 10, 1, ANTARA_2022),
  row("2023-04-23", 1956, 10, 1, GNFI),
  row("2024-06-19", 1957, 12, 10, MUBAROK),
  row("2024-07-09", 1958, 1, 1, MUBAROK),
  row("2024-07-13", 1958, 1, 5, MUBAROK),
  row("2024-07-18", 1958, 1, 10, MUBAROK),
  row("2024-08-12", 1958, 2, 5, MUBAROK),
  row("2024-08-22", 1958, 2, 15, MUBAROK),
  row("2024-09-06", 1958, 3, 1, MUBAROK),
  row("2024-09-10", 1958, 3, 5, MUBAROK),
  row("2024-09-13", 1958, 3, 8, MUBAROK),
  row("2024-09-17", 1958, 3, 12, MUBAROK),
];
