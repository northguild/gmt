/**
 * Oracle rows of the Islamic calendar by crescent visibility: the published first days of months.
 * A row's `iso` is the date the criterion gives. Where an authority publishes another date, the
 * source has `agrees: false` and the note names that date.
 */
import type { OracleRow } from "./oracle";
import {
  INDONESIA_STARTS,
  MALAYSIA_STARTS,
  MUHAMMADIYAH_MISSES,
  MUHAMMADIYAH_STARTS,
  SINGAPORE_STARTS,
  TURKIYE_STARTS,
  type Miss,
  type PublishedYear,
} from "./islamicCrescentPublishedRows";

/** The fields a read of this calendar gives the harness. */
export interface IslamicCrescentOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

export type IslamicCrescentRow = OracleRow<IslamicCrescentOracleFields>;

const JAKIM =
  "Department of Islamic Development Malaysia, e-Solat calendar, https://www.e-solat.gov.my/index.php?r=esolatApi/takwimsolat&period=duration&zone=WLY01";
const DIYANET =
  "Presidency of Religious Affairs, Türkiye, religious-days list, https://vakithesaplama.diyanet.gov.tr/";
const KHGT =
  "Muhammadiyah, Kalender Hijriah Global Tunggal, https://khgt.muhammadiyah.or.id/kalendar-hijriah";
const DJAMALUDDIN =
  "T. Djamaluddin (BRIN), analysis of 19 June 2026, https://tdjamaluddin.wordpress.com/2026/06/19/analisis-astronomi-kalender-1448-h/";
const MUIS_RAMADAN =
  "Office of the Mufti, Singapore, start of Ramadan 1447, https://isomer-user-content.by.gov.sg/48/e719a67e-b28d-43b7-974a-26576e82ff9e/Penetapan%20Permulaan%20Ramadan%20Bagi%20Tahun%201447H%20&%20Nota%20Penjelasan%20Hukum.pdf";
const MUIS_SYAWAL =
  "Office of the Mufti, Singapore, start of Syawal 1447, https://isomer-user-content.by.gov.sg/48/26d139c7-6e18-4f34-8877-b5a6b0a65d64/Penetapan%20Permulaan%20Syawal%20Bagi%20Tahun%201447H%20&%20Nota%20Penjelasan%20Hukum.pdf";

/** The page of Türkiye's list that holds an ISO year: one page to 2026, then one for each year. */
function diyanetPage(isoYear: number): string {
  if (isoYear <= 2026) return `${DIYANET}dinigunler.php?yil=${isoYear}`;
  const page = isoYear === 2027 ? 154 : 185 + (isoYear - 2028);

  return `${DIYANET}icerik.php?icerik=${page}`;
}

/** The rows of one authority, with the months that differ taken from `misses`. */
function rowsOf(
  starts: readonly PublishedYear[],
  misses: readonly Miss[],
  cite: (published: string, month: number) => string,
): IslamicCrescentRow[] {
  return starts.flatMap(([year, firstMonth, dates]) => {
    let isoYear = "";

    return dates.split(" ").map((date, index): IslamicCrescentRow => {
      if (date.length === 10) isoYear = date.slice(0, 4);
      const published = date.length === 10 ? date : `${isoYear}-${date}`;
      const month = firstMonth + index;
      const miss = misses.find((m) => m.year === year && m.month === month);

      return {
        iso: miss?.computed ?? published,
        fields: {
          year,
          monthCode: `M${String(month).padStart(2, "0")}`,
          day: 1,
        },
        sources: [
          {
            cite: cite(published, month),
            kind: "published",
            agrees: miss === undefined,
          },
        ],
        checkedAgainst: [],
        note: miss ? `Published ${published}. ${miss.note}` : "",
      };
    });
  });
}

const MALAYSIA_MISSES: readonly Miss[] = [
  {
    year: 1443,
    month: 10,
    computed: "2022-05-03",
    note: "At Kuala Lumpur the values of the evening before are 5.14° and 6.13°, short by 0.27°. No published reason found.",
  },
  {
    year: 1449,
    month: 8,
    computed: "2027-12-30",
    note: "At Kuala Lumpur the values of the evening before are 5.26° and 6.34°, short by 0.06°. No published reason found.",
  },
];

/** Malaysia, 1443 to 1449-08. */
export const malaysiaRows = rowsOf(
  MALAYSIA_STARTS,
  MALAYSIA_MISSES,
  () => JAKIM,
);

/** Türkiye, 1443-06 to 1457-11. */
export const turkiyeRows = rowsOf(
  TURKIYE_STARTS,
  [
    {
      year: 1444,
      month: 11,
      computed: "2023-05-20",
      note: "The criterion is met on the west coast and the peninsula of Alaska only: 5.34° and 8.06° at the peninsula point, over by 0.06°. A likely cause is reported, not confirmed: Muhammadiyah writes that Türkiye does not count this part of Alaska, https://majelistablighpwmjateng.com/tuntunan/organisasi/maklumat-majelis-tarjih-dan-tajdid-pp-muhammadiyah-mengenai-penyesuaian-penetapan-1-ramadan-1447-hijriah/",
    },
  ],
  (published) => diyanetPage(Number(published.slice(0, 4))),
);

/** Muhammadiyah, 1447 to 1466. */
export const muhammadiyahRows = rowsOf(
  MUHAMMADIYAH_STARTS,
  MUHAMMADIYAH_MISSES,
  () => KHGT,
);

/** Indonesia, 1448, read as 3° seen: 2.76° true, after about 0.24° of refraction. */
export const indonesiaRows = rowsOf(INDONESIA_STARTS, [], () => DJAMALUDDIN);

/** Indonesia, 1448, with 3° taken as the true altitude. */
export const indonesiaThreeDegreeRows = rowsOf(
  INDONESIA_STARTS,
  [
    {
      year: 1448,
      month: 11,
      computed: "2027-04-09",
      note: "With 3° as the true altitude the Moon stands at 2.80° at Sabang, short by 0.20°. With 2.76°, 3° as seen, all 12 months match; the source does not say that it means the altitude as seen.",
    },
  ],
  () => DJAMALUDDIN,
);

/** Singapore, Ramadan and Syawal 1447. */
export const singaporeRows = rowsOf(
  SINGAPORE_STARTS,
  [],
  (_published, month) => (month === 9 ? MUIS_RAMADAN : MUIS_SYAWAL),
);
