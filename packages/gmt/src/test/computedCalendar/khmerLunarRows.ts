// Sources: New Year announcements of 2022-2026 and holiday lists of 2021 and 2024-2027; the dates
// of the Data Verification table on Tum's page, which it takes from other sites; and 1 January of
// printed calendars of 1996-2005, as Tum tabulates them. Each page cited was opened.
// The rows use the day of the month (the 4th waning day is 19); lunar fields are derived where a source prints none.
//
// `year` is the lunar year. `buddhistYear` is one less up to and including day 15 of month 6.
//
// The formula source is the rule published by Tum. Its page tests for a Gregorian leap year where
// GMT tests for a 366-day solar year. The two give different year types only after 2200, past
// every row here.
//
// The range starts on 10 December 1912, the first day of the lunar year of the first date in that table.

import type { OracleRow, OracleSource } from "./oracle";

/** The fields a Khmer lunar read gives to the harness. */
export interface KhmerLunarOracleFields {
  year: number;
  monthCode: string;
  day: number;
  buddhistYear: number;
}

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});
const RULE =
  'Tum, "Khmer Chhankitek Calendar", the leap month and leap day rule, https://web.archive.org/web/20120306004700id_/http://www.cam-cc.org/calendar/algorithm.php';

/** A New Year announcement of Fresh News. */
function announced(path: string): OracleSource {
  return published(`Fresh News, https://m.freshnews.com.kh/localnews/${path}`);
}

/** The same announcement's change of the Buddhist year, which gives a weekday and no date. */
function changed(path: string): OracleSource {
  return published(
    `Fresh News, https://m.freshnews.com.kh/localnews/${path}; it gives the weekday and the lunar day of the change, and the date is counted from the New Year dates on the same page`,
  );
}

const NEW_YEAR_2022 = "238018-2022-04-12-00-24-38.html";
const NEW_YEAR_2023 = "286394-2023-04-12-03-52-31.html";
const NEW_YEAR_2024 = "336196-2024-04-11-23-31-00.html";
const NEW_YEAR_2025 = "384066-2025-04-13-08-41-56.html";
const NEW_YEAR_2026 = "424583-2026-04-14-06-48-09";

const LIST_2021 = published(
  "Holiday calendar for 2021, https://pressocm.gov.kh/archives/67153 (scanned pages; the dates are read from the images)",
);
// This page prints the lists of both years.
const LIST_2024_2025 = published(
  "Holiday lists for 2024 and 2025, https://ibccambodia.com/new/list-of-public-holidays-in-2024/",
);
const LIST_2026 = published(
  "Holiday list for 2026, https://kh.andersen.com/publications/cambodia-sets-official-2026-public-holiday-schedule/",
);
const LIST_2027 = published(
  "Holiday list for 2027, https://cambodianess.com/article/cambodia-has-22-public-holidays-in-2027",
);

const CHECKED = published(
  'Tum, "Khmer Chhankitek Calendar", the Data Verification table, https://web.archive.org/web/20120306004904id_/http://www.cam-cc.org/calendar/computer-method.php',
);
const PRINTED = published(
  'Printed calendars tabulated in Tum, "Uncovering Khmer Chhankitek Calendar", table 2, https://web.archive.org/web/20090205042308id_/http://cam-cc.org:80/calendar/kcalendar_v1_2.pdf',
);

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  buddhistYear: number,
  source: OracleSource,
): OracleRow<KhmerLunarOracleFields> {
  return {
    iso,
    fields: { year, monthCode, day, buddhistYear },
    sources: [source],
    checkedAgainst: [{ cite: RULE, kind: "formula", agrees: true }],
    note: "",
  };
}

/** A row whose sources write the same day differently, with how they write it. */
function writtenApart(
  base: OracleRow<KhmerLunarOracleFields>,
  note: string,
): OracleRow<KhmerLunarOracleFields> {
  return {
    ...base,
    sources: base.sources.map((source) => ({ ...source, agrees: false })),
    note,
  };
}

/**
 * A 1 January whose printed calendar is one day apart from the rule. The row holds the rule's day,
 * and the printed source is marked as writing the date differently.
 */
function printedApart(
  base: OracleRow<KhmerLunarOracleFields>,
  printedDay: number,
): OracleRow<KhmerLunarOracleFields> {
  return writtenApart(
    base,
    `The printed calendar gives day ${printedDay} of the month; the rule gives day ${base.fields.day}.`,
  );
}

/** The days of a New Year announcement, all in month 5, before the Buddhist year changes. */
function newYear(
  year: number,
  path: string,
  days: readonly (readonly [string, number])[],
): OracleRow<KhmerLunarOracleFields>[] {
  return days.map(([monthDay, day]) =>
    row(
      `${year}-${monthDay}`,
      year + 544,
      "M05",
      day,
      year + 543,
      announced(path),
    ),
  );
}

/** Three consecutive days off, which a holiday list gives in order. */
function threeDays(
  dates: readonly [string, string, string],
  days: readonly (readonly [string, number])[],
  source: OracleSource,
): OracleRow<KhmerLunarOracleFields>[] {
  return dates.map((iso, index) => {
    const [monthCode, day] = days[index];
    const year = Number(iso.slice(0, 4)) + 544;

    return row(iso, year, monthCode, day, year, source);
  });
}

const MONTH_10_DAYS = [
  ["M10", 29],
  ["M10", 30],
  ["M11", 1],
] as const;
const MONTH_12_DAYS = [
  ["M12", 14],
  ["M12", 15],
  ["M12", 16],
] as const;

export const KHMER_LUNAR_ROWS: readonly OracleRow<KhmerLunarOracleFields>[] = [
  // The dates of Tum's Data Verification table. Its 2005 line prints no Buddhist year.
  row("1913-10-02", 2457, "M11", 2, 2457, CHECKED),
  writtenApart(
    row("1945-01-11", 2489, "M02", 28, 2488, CHECKED),
    "The page prints 11 January 1944 and remarks that 1945 would match.",
  ),
  row("1947-11-20", 2491, "M12", 8, 2491, CHECKED),
  writtenApart(
    row("1951-02-18", 2495, "M03", 12, 2494, CHECKED),
    "The page prints Buddhist year 2493 for this day; the rule gives 2494.",
  ),
  row("1969-09-23", 2513, "M10", 12, 2513, CHECKED),
  row("1969-09-24", 2513, "M10", 13, 2513, CHECKED),
  row("1969-09-25", 2513, "M10", 14, 2513, CHECKED),
  writtenApart(
    row("1988-10-31", 2532, "M11", 21, 2532, CHECKED),
    "The page prints 31 October 1987 and remarks that 1988 would match.",
  ),
  row("2005-05-26", 2549, "M06", 19, 2549, CHECKED),
  row("2008-09-29", 2552, "M10", 30, 2552, CHECKED),

  // 1 January of printed calendars. 2001 is left out because Tum interpolates it, and 2002 because
  // it does not follow from that interpolated start.
  printedApart(row("1996-01-01", 2540, "M02", 11, 2539, PRINTED), 12),
  printedApart(row("1997-01-01", 2541, "M01", 22, 2540, PRINTED), 23),
  row("1998-01-01", 2542, "M02", 4, 2541, PRINTED),
  row("1999-01-01", 2543, "M02", 15, 2542, PRINTED),
  row("2000-01-01", 2544, "M01", 25, 2543, PRINTED),
  row("2003-01-01", 2547, "M01", 28, 2546, PRINTED),
  row("2004-01-01", 2548, "M02", 10, 2547, PRINTED),
  row("2005-01-01", 2549, "M01", 21, 2548, PRINTED),

  // New Year announcements.
  ...newYear(2022, NEW_YEAR_2022, [
    ["04-14", 13],
    ["04-15", 14],
    ["04-16", 15],
  ]),
  ...newYear(2023, NEW_YEAR_2023, [
    ["04-14", 24],
    ["04-15", 25],
    ["04-16", 26],
  ]),
  ...newYear(2024, NEW_YEAR_2024, [
    ["04-13", 5],
    ["04-14", 6],
    ["04-15", 7],
    ["04-16", 8],
  ]),
  ...newYear(2025, NEW_YEAR_2025, [
    ["04-14", 17],
    ["04-15", 18],
    ["04-16", 19],
  ]),
  ...newYear(2026, NEW_YEAR_2026, [
    ["04-14", 27],
    ["04-15", 28],
    ["04-16", 29],
  ]),

  // The day the Buddhist year changes.
  row("2022-05-16", 2566, "M06", 16, 2566, changed(NEW_YEAR_2022)),
  row("2023-05-05", 2567, "M06", 16, 2567, changed(NEW_YEAR_2023)),
  row("2024-05-23", 2568, "M06", 16, 2568, changed(NEW_YEAR_2024)),
  row("2025-05-12", 2569, "M06", 16, 2569, changed(NEW_YEAR_2025)),
  row("2026-05-02", 2570, "M06", 16, 2570, changed(NEW_YEAR_2026)),

  // Holiday lists: day 15 and day 19 of month 6.
  row("2021-04-26", 2565, "M06", 15, 2564, LIST_2021),
  row("2021-04-30", 2565, "M06", 19, 2565, LIST_2021),
  row("2024-05-22", 2568, "M06", 15, 2567, LIST_2024_2025),
  row("2024-05-26", 2568, "M06", 19, 2568, LIST_2024_2025),
  row("2025-05-11", 2569, "M06", 15, 2568, LIST_2024_2025),
  row("2025-05-15", 2569, "M06", 19, 2569, LIST_2024_2025),
  row("2026-05-01", 2570, "M06", 15, 2569, LIST_2026),
  row("2026-05-05", 2570, "M06", 19, 2570, LIST_2026),

  // Holiday lists: two runs of three days.
  ...threeDays(
    ["2021-10-05", "2021-10-06", "2021-10-07"],
    MONTH_10_DAYS,
    LIST_2021,
  ),
  ...threeDays(
    ["2024-10-01", "2024-10-02", "2024-10-03"],
    MONTH_10_DAYS,
    LIST_2024_2025,
  ),
  ...threeDays(
    ["2025-09-21", "2025-09-22", "2025-09-23"],
    MONTH_10_DAYS,
    LIST_2024_2025,
  ),
  ...threeDays(
    ["2026-10-10", "2026-10-11", "2026-10-12"],
    MONTH_10_DAYS,
    LIST_2026,
  ),
  ...threeDays(
    ["2027-09-29", "2027-09-30", "2027-10-01"],
    MONTH_10_DAYS,
    LIST_2027,
  ),
  ...threeDays(
    ["2021-11-18", "2021-11-19", "2021-11-20"],
    MONTH_12_DAYS,
    LIST_2021,
  ),
  ...threeDays(
    ["2024-11-14", "2024-11-15", "2024-11-16"],
    MONTH_12_DAYS,
    LIST_2024_2025,
  ),
  ...threeDays(
    ["2025-11-04", "2025-11-05", "2025-11-06"],
    MONTH_12_DAYS,
    LIST_2024_2025,
  ),
  ...threeDays(
    ["2026-11-23", "2026-11-24", "2026-11-25"],
    MONTH_12_DAYS,
    LIST_2026,
  ),
  ...threeDays(
    ["2027-11-12", "2027-11-13", "2027-11-14"],
    MONTH_12_DAYS,
    LIST_2027,
  ),
];
