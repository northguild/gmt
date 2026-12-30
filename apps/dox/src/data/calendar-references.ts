/**
 * What each calendar's dates were compared with, as the library's own documentation states it. A
 * source with no link is a book or a notice read off the web; it is named and left unlinked.
 */
import { OFFICIAL_SOURCES } from "./nepal-evidence";

export interface CalendarReference {
  readonly title: string;
  readonly href?: string;
  /** What was compared. */
  readonly checked: string;
}

const source = (
  title: string,
  checked: string,
  href?: string,
): CalendarReference => ({ title, checked, ...(href && { href }) });

const DEFINED_YEARS = [
  source(
    "Intl Era and Month Code proposal",
    "Table 1, the years it defines this calendar for",
    "https://tc39.es/proposal-intl-era-monthcode/",
  ),
];

const NEPAL_ALMANACS = (checked: string) =>
  OFFICIAL_SOURCES.almanacs.map(({ title, href }) =>
    source(title, checked, href),
  );

const DERSHOWITZ = [
  source(
    "Reingold and Dershowitz, Calendrical Calculations, Appendix C",
    "33 sample dates",
  ),
];

const PANCHANG = (checked: string) => [
  source("Rashtriya Panchang", checked, "https://packolkata.imd.gov.in/"),
];

const JANSON = (checked: string) =>
  source(
    "Janson, Tibetan calendar mathematics",
    checked,
    "https://arxiv.org/abs/1401.6285",
  );

export const CALENDAR_REFERENCES = {
  chinese: DEFINED_YEARS,
  dangi: DEFINED_YEARS,
  "islamic-umalqura": [
    ...DEFINED_YEARS,
    source(
      "R.H. van Gent, The Umm al-Qura Calendar of Saudi Arabia",
      "the 1,740 month starts of 1356 to 1500 AH",
      "https://webspace.science.uu.nl/~gent0113/islam/ummalqura.htm",
    ),
  ],
  persian: DEFINED_YEARS,
  armenian: DERSHOWITZ,
  maya: DERSHOWITZ,
  bahai: [
    source(
      "Baháʼí World Centre, table of Badíʿ dates",
      "Tables A and B, 172 to 221 BE. From 222 BE the dates are computed",
      "https://bahai-library.com/pdf/uhj/uhj_bahai_dates_172-221.pdf",
    ),
  ],
  "balinese-pawukon": [
    source(
      "Kalender Bali",
      "month pages of 2026, from January",
      "https://kalenderbali.com/?bl=1&th=2026",
    ),
  ],
  bangla: [
    source("Bangladesh Gazette", "notices that print both dates, 1988 to 2024"),
  ],
  "bikram-sambat": [
    ...OFFICIAL_SOURCES.notices.map(({ title, href }) =>
      source(title, "Nepal's holiday notice for the year", href),
    ),
    ...NEPAL_ALMANACS("the year's months in the National Panchanga"),
  ],
  "nepal-sambat": NEPAL_ALMANACS(
    "with the other almanac, 730 published days, 2025-04-14 to 2027-04-13",
  ),
  burmese: [
    source("Irwin, The Burmese & Arakanese Calendars (1909)", "1855 to 1909"),
    source(
      "Yan Naing Aye, mmcal",
      "the program's tables for the years after 1909",
      "https://github.com/yan9a/mmcal",
    ),
    source(
      "The Global New Light of Myanmar",
      "mastheads to 2026; the link is the issue of 20 April 2026, at a mirror",
      "https://uzo.sakura.ne.jp/burma/nlm/nlm_data/gnlm_2026/gnlm_04_2026/gnlm_20_04_2026.pdf",
    ),
  ],
  "hindu-lunisolar": PANCHANG(
    "22 March 1984 to 21 March 1985, 21 March 1992 to 21 March 1993 and 22 March 2017 to 20 April 2027. All agree but six days on which the almanac contradicts itself",
  ),
  "hindu-solar": [
    ...PANCHANG(
      "576 month starts of April 1984 to March 1985, April 1992 to March 1993 and April 2017 to March 2027; 563 agree",
    ),
    source(
      "Kerala Gazette Extraordinary, 12 February 2018",
      "its date, 29 Makaram 1193",
      "https://prsindia.org/files/bills_acts/bills_states/kerala/2018/No.12-18.pdf",
    ),
  ],
  "islamic-crescent": [
    source(
      "Malaysia's published calendar",
      "80 month starts, 1443 to 1449 AH; 78 agree",
      "https://www.e-solat.gov.my/",
    ),
    source(
      "Türkiye's published calendar",
      "174 month starts, 1443 to 1457 AH; 173 agree",
      "https://vakithesaplama.diyanet.gov.tr/dini_gunler.php",
    ),
    source(
      "Muhammadiyah's calendar",
      "240 month starts, 1447 to 1466 AH; 218 agree",
    ),
    source(
      "Month starts published in Indonesia",
      "12, all of 1448 AH; all agree",
    ),
    source("Month starts published in Singapore", "2, of 1447 AH; both agree"),
  ],
  "japanese-lunisolar": [
    source(
      "National Astronomical Observatory of Japan, 中秋の名月とは",
      "month 8 day 15 of the years it lists, 2011 to 2050",
      "https://eco.mtk.nao.ac.jp/koyomi/wiki/C3E6BDA9A4CECCBEB7EEA4C8A4CF.html",
    ),
    source(
      "National Astronomical Observatory of Japan, 旧暦2033年問題について",
      "month starts of 1984-85 and 2014-15",
      "https://eco.mtk.nao.ac.jp/koyomi/topics/html/topics2014.html",
    ),
    source("明治四十一年略本暦", "the almanac of 1908"),
  ],
  javanese: [
    source("Kota Jogjakarta 200 Tahun (1956)", "1827 to 1937"),
    source(
      "Yogyakarta palace, Kalender Jawa Sultan Agungan",
      "the current count; some printed dates differ by a day",
      "https://www.kratonjogja.id/ragam/21-kalender-jawa-sultan-agungan/",
    ),
    source(
      "Fikrah (2024), thesis at UIN Walisongo",
      "the Surakarta palace's use of the current count",
      "https://eprints.walisongo.ac.id/29616/1/Tesis_2002048011_Atina_Zahiratul_Fikrah.pdf",
    ),
    source(
      "Mubarok (2024), thesis at UIN Walisongo",
      "the Aboge count; some printed dates differ by a day",
      "https://eprints.walisongo.ac.id/id/eprint/30103/1/2102046055%20-%20Rizki%20Mubarok.pdf",
    ),
  ],
  julian: [
    source(
      "Meeus, Astronomical Algorithms (1998)",
      "Table 7.a and Example 7.b",
    ),
  ],
  "khmer-lunar": [
    source(
      "Tum, Khmer Chhankitek Calendar",
      "the Data Verification table, 1913 to 2005",
    ),
  ],
  "lao-lunar": [
    source("Dupertuis, Le calcul du calendrier laotien", "1955, 1956 and 1967"),
    source(
      "Dated reports, among them the KPL news agency's",
      "2015, 2019 and 2022 to 2026",
      "https://kpl.gov.la/En/detail.aspx?id=84443",
    ),
  ],
  "thai-lunar": [
    source(
      "Bank of Thailand holidays for financial institutions",
      "1992 to 2027",
      "https://www.bot.or.th/th/financial-institutions-holiday.html",
    ),
  ],
  mongolian: [
    source(
      "Mongolian Wikipedia, Цагаан сар",
      "New Years, 1989 to 2025; its date for 2026 is a day early",
      "https://mn.wikipedia.org/wiki/%D0%A6%D0%B0%D0%B3%D0%B0%D0%B0%D0%BD_%D1%81%D0%B0%D1%80",
    ),
    JANSON("Table 9. Single days are less tested"),
  ],
  tibetan: [
    source(
      "FPMT Tibetan calendar",
      "2022 to 2026",
      "https://fpmt.org/media/resources/dharma-dates/",
    ),
    JANSON("Tables 1 and 9"),
    source("A printed almanac of 2003", "one page"),
  ],
  nanakshahi: [
    source(
      "Purewal, Gurbani and Nanakshahi Calendar",
      "the twelve fixed month starts",
      "https://web.archive.org/web/20161123081826/http://www.purewal.biz/Gurbani_and_Nanakshahi_Calendar.pdf",
    ),
    source("American Sikh Council calendar", "555 NS"),
  ],
  vietnamese: [
    source(
      "Ho Ngoc Duc, amlich-hnd.js",
      "its table of lunar 1900 to 2102: 2,506 of 2,511 months start on the same day",
      "https://web.archive.org/web/20161127224010/https://www.informatik.uni-leipzig.de/~duc/amlich/JavaScript/amlich-hnd.js",
    ),
    source(
      "Ho Ngoc Duc, Âm lịch Việt Nam qua các thời kỳ lịch sử",
      "1968 to 1975",
      "https://web.archive.org/web/2016/http://www.informatik.uni-leipzig.de/~duc/amlich/histcal.html",
    ),
    source(
      "Aslaksen, The Mathematics of the Chinese Calendar",
      "Tết 1968",
      "https://web.archive.org/web/20190828014234/https://www.math.nus.edu.sg/aslaksen/calendar/cal.pdf",
    ),
  ],
  zoroastrian: [
    source(
      "avesta.org, Zoroastrian calendar",
      "New Years, 2016 to 2021, and Surat in 1746",
      "https://www.avesta.org/zcal.html",
    ),
    source(
      "Kadva, Compendium of Zoroastrian monthly calendars",
      "pages 3 and 4: Surat in 1745, Yazd, and Fasli from 1906",
      "https://www.zoroastrian.ru/files/users/user5/bastani-3758-3768-zre.pdf",
    ),
  ],
} as const;
