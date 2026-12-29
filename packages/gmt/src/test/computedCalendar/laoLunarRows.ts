// Sources: printed Lao calendars of 1955, 1956 and 1967, as Dupertuis reproduces them, and dated
// reports of 2015, 2019 and 2022 to 2026, each opened. The sources print the waxing or waning day; the rows use the
// day of the month, so the 7th waning day is day 22.
//
// The formula source is the rule as Dupertuis gives it.
//
// The range starts on 26 November 1954, the first day of the first lunar year a printed calendar
// covers.

import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Lao lunar read gives to the harness. */
export interface LaoLunarOracleFields {
  year: number;
  monthCode: string;
  day: number;
  buddhistYear: number;
}

const DUPERTUIS =
  'Dupertuis, "Le calcul du calendrier laotien", Péninsule 2(3), 1981, https://www.revue-peninsule.fr/wa_files/P%C3%A9ninsule%202-3%20-%20article%203.pdf';
const KPL = "KPL news agency, https://kpl.gov.la/detail.aspx?id=8239";
const KPL_EN = "KPL news agency, https://kpl.gov.la/En/detail.aspx?id=84443";

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});
const PRINTED = published(`${DUPERTUIS}, pp. 60-62, printed calendar`);
const RULE: OracleSource = {
  cite: `${DUPERTUIS}, the rule`,
  kind: "formula",
  agrees: true,
};

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  buddhistYear: number,
  source: OracleSource,
): OracleRow<LaoLunarOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day, buddhistYear },
    sources: [source],
    checkedAgainst: [RULE],
    note: "",
  };
}

export const LAO_LUNAR_ROWS: readonly OracleRow<LaoLunarOracleFields>[] = [
  row("1955-04-14", 2498, "M05", 22, 2497, PRINTED),
  row("1955-04-16", 2498, "M05", 24, 2498, PRINTED),
  row("1956-04-13", 2499, "M06", 4, 2498, PRINTED),
  row("1956-04-15", 2499, "M06", 6, 2499, PRINTED),
  row("1967-04-14", 2510, "M05", 5, 2509, PRINTED),
  row("1967-04-16", 2510, "M05", 7, 2510, PRINTED),
  row("2015-11-18", 2558, "M12", 8, 2558, published(KPL)),
  row("2015-11-23", 2558, "M12", 13, 2558, published(KPL)),
  {
    ...row("2015-11-25", 2558, "M12", 15, 2558, published(KPL)),
    sources: [
      published(KPL),
      {
        cite: "Lao Post, https://laopost.com/archives/41418",
        kind: "published",
        agrees: false,
      },
    ],
    note: "One report puts day 15 of month 12 on 25 November 2015, another on 24 November 2015.",
  },
  // The report dates Ork Phansa, which is the full moon of month 11.
  row(
    "2019-10-13",
    2562,
    "M11",
    15,
    2562,
    published(
      "VNA on People's Army Newspaper, https://en.qdnd.vn/asean-community/asean-news/lao-people-celebrate-end-of-buddhist-lent-510401",
    ),
  ),
  // "Monday this week" in a report of 11 October 2022, which names the lunar day.
  row(
    "2022-10-10",
    2565,
    "M11",
    15,
    2565,
    published(
      "Vientiane Times, https://vientianetimes.org.la/freeContent/FreeConten197_Endof.php",
    ),
  ),
  row(
    "2023-05-04",
    2566,
    "M06",
    15,
    2566,
    published(
      "Vientiane Times, https://vientianetimes.org.la/freeContent/FreeConten2023_VesakDay90.php",
    ),
  ),
  row("2024-07-19", 2567, "M08", 14, 2567, published(KPL_EN)),
  row("2024-07-20", 2567, "M08", 15, 2567, published(KPL_EN)),
  row(
    "2025-10-07",
    2568,
    "M11",
    15,
    2568,
    published(
      "Media Laos, https://medialaos.net/2025/46261/, opened as the web archive copy https://web.archive.org/web/20251114032110/https://medialaos.net/2025/46261/",
    ),
  ),
  row(
    "2026-02-02",
    2569,
    "M03",
    15,
    2568,
    published(
      "Tourism Laos, https://www.tourismlaos.org/2026/02/03/vat-phou-festival-2026-mark-25-years-as-unesco-world-heritage-site/",
    ),
  ),
  row(
    "2026-07-29",
    2569,
    "M08",
    15,
    2569,
    published("Inside Laos, https://insidelaos.com/2026/07/28/49455/"),
  ),
];
