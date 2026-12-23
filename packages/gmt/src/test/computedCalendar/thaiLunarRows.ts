// Sources: the Bank of Thailand's holiday lists for financial institutions, 1992-2027, each opened.
// They give the three holy days of the year on day 15 of months 3, 6 and 8, or 4, 7 and 8 in a year
// with the extra month. Up to 2006 a list gives the day after the third one.
//
// For eleven rows the list prints only the day off that replaces a weekend day, so a second document
// is also cited: it does not transcribe these dates, it works them out from the other holy days of
// the year. The formula source is the general rule as Dupertuis states it, with the leap day due
// below 137 (below 126 in a 366-day solar year).
//
// The range starts on 7 December 1991, the first day of the first lunar year a list covers.

import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Thai lunar read gives to the harness. */
export interface ThaiLunarOracleFields {
  year: number;
  monthCode: string;
  day: number;
  buddhistYear: number;
}

const WORKED_OUT =
  "Date worked out from the other holy days of the year, not transcribed from the list: https://raw.githubusercontent.com/kitsuyui/hyper-calendar/main/docs/systems/thai-lunar.md";
const DUPERTUIS =
  'Dupertuis, "Le calcul du calendrier laotien", Péninsule 2(3), 1981, pp. 32-33, https://www.revue-peninsule.fr/wa_files/P%C3%A9ninsule%202-3%20-%20article%203.pdf';
const PUBLISHED_START =
  "In 1995, 1996 and 1997 the published Thai calendar starts the lunar year one day before the general rule, and GMT follows the published calendar.";

/** The archived list of a year, by the time of the capture. */
function archived(year: number, stamp: string): string {
  return `https://web.archive.org/web/${stamp}/https://www.bot.or.th/Thai/FinancialInstitutions/FIholiday/Pages/${year}.aspx`;
}

/** The list of a year as the Bank of Thailand's site serves it, by Buddhist year. */
function served(year: number): string {
  return `https://www.bot.or.th/content/bot/th/financial-institutions-holiday/jcr:content/root/container/holidaycalendar_copy.model.${year + 543}.json`;
}

/** The three holy days of each year, as month and day, with the address of its list. */
const LISTS: readonly (readonly [number, boolean, string, string])[] = [
  [1992, false, "02-18 05-16 07-14", archived(1992, "20220131052956")],
  [1993, true, "03-07 06-04 08-02", archived(1993, "20220131052949")],
  [1994, false, "02-25 05-24 07-22", archived(1994, "20230207170427")],
  [1995, false, "02-14 05-13 07-11", archived(1995, "20220131041336")],
  [1996, true, "03-03 05-31 07-29", archived(1996, "20220131024208")],
  [1997, false, "02-21 05-20 07-19", archived(1997, "20210802011944")],
  [1998, false, "02-11 05-10 07-08", archived(1998, "20220131024155")],
  [1999, true, "03-01 05-29 07-27", archived(1999, "20220131024148")],
  [2000, false, "02-19 05-17 07-16", archived(2000, "20220131024135")],
  [2001, false, "02-08 05-07 07-05", archived(2001, "20220131024128")],
  [2002, true, "02-26 05-26 07-24", archived(2002, "20220131024121")],
  [2003, false, "02-16 05-15 07-13", archived(2003, "20220131024113")],
  [2004, true, "03-05 06-02 07-31", archived(2004, "20220131024106")],
  [2005, false, "02-23 05-22 07-21", archived(2005, "20220131004742")],
  [2006, false, "02-13 05-12 07-10", archived(2006, "20220131004734")],
  [2007, true, "03-03 05-31 07-29", archived(2007, "20220131004726")],
  [2008, false, "02-21 05-19 07-17", archived(2008, "20220131004719")],
  [2009, false, "02-09 05-08 07-07", archived(2009, "20220130230107")],
  [2010, true, "02-28 05-28 07-26", archived(2010, "20220130230101")],
  [2011, false, "02-18 05-17 07-15", archived(2011, "20220130230052")],
  [2012, true, "03-07 06-04 08-02", archived(2012, "20220130213733")],
  [2013, false, "02-25 05-24 07-22", archived(2013, "20220130213726")],
  [2014, false, "02-14 05-13 07-11", archived(2014, "20220130213717")],
  [2015, true, "03-04 06-01 07-30", archived(2015, "20220130213710")],
  [2016, false, "02-22 05-20 07-19", archived(2016, "20220130200358")],
  [2017, false, "02-11 05-10 07-08", archived(2017, "20221129043453")],
  [2018, true, "03-01 05-29 07-27", archived(2018, "20230404071418")],
  [2019, false, "02-19 05-18 07-16", archived(2019, "20221202125213")],
  [2020, false, "02-08 05-06 07-05", archived(2020, "20220130200336")],
  [2021, true, "02-26 05-26 07-24", archived(2021, "20211202094118")],
  [2022, false, "02-16 05-15 07-13", archived(2022, "20220130172059")],
  [2023, true, "03-06 06-03 08-01", served(2023)],
  [2024, false, "02-24 05-22 07-20", served(2024)],
  [2025, false, "02-12 05-11 07-10", served(2025)],
  [2026, true, "03-03 05-31 07-29", served(2026)],
  [2027, false, "02-21 05-20 07-18", served(2027)],
];

/** Rows whose list prints only the day off, by the date printed. */
const DAY_OFF_ONLY: Readonly<Record<string, string>> = {
  "1992-05-16": "1992-05-18",
  "1993-03-07": "1993-03-08",
  "1995-05-13": "1995-05-15",
  "1996-03-03": "1996-02-29",
  "1998-05-10": "1998-05-11",
  "1999-05-29": "1999-05-31",
  "2000-02-19": "2000-02-21",
  "2002-05-26": "2002-05-27",
  "2003-02-16": "2003-02-17",
  // For the next two, the day off replaces the day after the row's date.
  "1994-07-22": "1994-07-25",
  "1997-07-19": "1997-07-21",
};

/** Rows that are one day before the general rule. */
const BEFORE_THE_RULE: ReadonlySet<string> = new Set([
  "1994-07-22",
  "1995-02-14",
  "1995-05-13",
  "1995-07-11",
  "1996-03-03",
  "1996-05-31",
  "1996-07-29",
  "1997-02-21",
  "1997-05-20",
]);

/** The published sources of one row. `dayAfter` marks a third day read from the day that follows. */
function publishedSources(
  iso: string,
  year: number,
  address: string,
  dayAfter: boolean,
): OracleSource[] {
  const list = `Bank of Thailand, financial-institution holiday list for ${year}, ${address}`;
  const after = dayAfter
    ? "; the list is read from the day after this one"
    : "";
  const off = DAY_OFF_ONLY[iso];

  if (off === undefined) {
    return [{ cite: `${list}${after}`, kind: "published", agrees: true }];
  }

  const replaced = dayAfter
    ? "; the day off replaces the day after this one"
    : "";

  return [
    { cite: WORKED_OUT, kind: "published", agrees: true },
    {
      cite: `${list}; it prints only the day off, ${off}${replaced}`,
      kind: "published",
      agrees: true,
    },
  ];
}

export const THAI_LUNAR_ROWS: readonly OracleRow<ThaiLunarOracleFields>[] =
  LISTS.flatMap(([year, extraMonth, days, address]) => {
    const monthCodes = extraMonth
      ? ["M04", "M07", "M08"]
      : ["M03", "M06", "M08"];

    return days.split(" ").map((monthDay, index) => {
      const iso = `${year}-${monthDay}`;
      const agrees = !BEFORE_THE_RULE.has(iso);

      return {
        iso,
        fields: {
          year: year + 543,
          monthCode: monthCodes[index],
          day: 15,
          buddhistYear: year + 543,
        },
        sources: publishedSources(
          iso,
          year,
          address,
          index === 2 && year <= 2006,
        ),
        checkedAgainst: [{ cite: DUPERTUIS, kind: "formula", agrees }],
        note: agrees ? "" : PUBLISHED_START,
      };
    });
  });
