import type { OracleRow, OracleSource } from "./oracle";

/*
 * No row may name a source for a date after 2027-04-13: those months are predictions until the
 * committee publishes them. One printed date for 1 Falgun 2046 is left out, because its weekday
 * contradicts ten other printed dates of that month.
 */

/** The fields a Bikram Sambat read gives the harness. */
export interface BikramSambatOracleFields {
  year: number;
  monthCode: string;
  day: number;
}

const MOHA = "https://moha.gov.np/page/";
const NPNS = "https://npns.gov.np/pages/";

/**
 * The Government of Nepal's public holiday notice of each year. A notice lists every Saturday by
 * month, which fixes each month's length; the length of Chaitra needs the next year's notice too.
 * The last month of 2083 comes from the committee's almanac.
 */
const NOTICES: Readonly<Record<number, string>> = {
  2080: `public holidays for 2080 BS, Nepal Gazette, ${MOHA}public-holidays-for-2080`,
  2081: `public holidays for 2081 BS, Nepal Gazette, ${MOHA}government-and-public-holidays-in-2081`,
  2082: `public holidays for 2082 BS, Nepal Gazette, ${MOHA}government-and-public-holidays-in-2082`,
  2083: `public holidays for 2083 BS, Nepal Gazette, ${MOHA}government-and-public-holidays-in-2083`,
};

/** The national almanac of the Nepal Panchanga Nirnayak Vikas Samiti. */
const ALMANACS: Readonly<Record<number, string>> = {
  2082: `National Panchanga 2082 BS, ${NPNS}the-year-of-2082-bs-3/`,
  2083: `National Panchanga 2083 BS, ${NPNS}panchanga-of-the-year-2083-5`,
};

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});

const REBUILT_RULE: OracleSource = {
  cite: "the rule rebuilt with separate code from the generator's: all 48 month lengths of 2080 to 2083 matched",
  kind: "formula",
  agrees: true,
};

/** The first or last day of an official month. */
function official(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
): OracleRow<BikramSambatOracleFields> {
  const almanac = ALMANACS[year];

  const endsChaitra = monthCode === "M12" && day > 1;
  // No notice of 2084 is out: page 27 of the 2083 almanac prints Chaitra 30 = 13 April 2027.
  const sources =
    year === 2083 && endsChaitra
      ? [published(`${almanac}, page 27`)]
      : [
          published(NOTICES[year]),
          ...(endsChaitra ? [published(NOTICES[year + 1])] : []),
          ...(almanac === undefined ? [] : [published(almanac)]),
        ];

  return {
    iso,
    fields: { year, monthCode, day },
    sources,
    checkedAgainst: [REBUILT_RULE],
    note: "",
  };
}

/** Weekdays in the order the judgments number them, from 1. */
const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** The closing date of one or more judgments, which print the Bikram Sambat date and weekday. */
export interface JudgmentRow extends OracleRow<BikramSambatOracleFields> {
  weekday: string;
}

function judgment(
  iso: string,
  weekday: string,
  year: number,
  monthCode: string,
  day: number,
  numbers: readonly number[],
): JudgmentRow {
  const printed = `${year}-${monthCode.slice(1)}-${String(day).padStart(2, "0")} BS, weekday ${WEEKDAYS.indexOf(weekday) + 1} (${weekday})`;

  return {
    iso,
    weekday,
    fields: { year, monthCode, day },
    sources: numbers.map((number) =>
      published(
        `Supreme Court of Nepal, law reports, https://nkp.gov.np/full_detail/${number}: prints ${printed}`,
      ),
    ),
    checkedAgainst: [],
    note: "",
  };
}

/** The first and last day of the 48 months of 2080 to 2083 BS. */
export const bikramSambatOfficialRows: readonly OracleRow<BikramSambatOracleFields>[] =
  [
    official("2023-04-14", 2080, "M01", 1),
    official("2023-05-14", 2080, "M01", 31),
    official("2023-05-15", 2080, "M02", 1),
    official("2023-06-15", 2080, "M02", 32),
    official("2023-06-16", 2080, "M03", 1),
    official("2023-07-16", 2080, "M03", 31),
    official("2023-07-17", 2080, "M04", 1),
    official("2023-08-17", 2080, "M04", 32),
    official("2023-08-18", 2080, "M05", 1),
    official("2023-09-17", 2080, "M05", 31),
    official("2023-09-18", 2080, "M06", 1),
    official("2023-10-17", 2080, "M06", 30),
    official("2023-10-18", 2080, "M07", 1),
    official("2023-11-16", 2080, "M07", 30),
    official("2023-11-17", 2080, "M08", 1),
    official("2023-12-16", 2080, "M08", 30),
    official("2023-12-17", 2080, "M09", 1),
    official("2024-01-14", 2080, "M09", 29),
    official("2024-01-15", 2080, "M10", 1),
    official("2024-02-12", 2080, "M10", 29),
    official("2024-02-13", 2080, "M11", 1),
    official("2024-03-13", 2080, "M11", 30),
    official("2024-03-14", 2080, "M12", 1),
    official("2024-04-12", 2080, "M12", 30),
    official("2024-04-13", 2081, "M01", 1),
    official("2024-05-13", 2081, "M01", 31),
    official("2024-05-14", 2081, "M02", 1),
    official("2024-06-14", 2081, "M02", 32),
    official("2024-06-15", 2081, "M03", 1),
    official("2024-07-15", 2081, "M03", 31),
    official("2024-07-16", 2081, "M04", 1),
    official("2024-08-16", 2081, "M04", 32),
    official("2024-08-17", 2081, "M05", 1),
    official("2024-09-16", 2081, "M05", 31),
    official("2024-09-17", 2081, "M06", 1),
    official("2024-10-16", 2081, "M06", 30),
    official("2024-10-17", 2081, "M07", 1),
    official("2024-11-15", 2081, "M07", 30),
    official("2024-11-16", 2081, "M08", 1),
    official("2024-12-15", 2081, "M08", 30),
    official("2024-12-16", 2081, "M09", 1),
    official("2025-01-13", 2081, "M09", 29),
    official("2025-01-14", 2081, "M10", 1),
    official("2025-02-12", 2081, "M10", 30),
    official("2025-02-13", 2081, "M11", 1),
    official("2025-03-13", 2081, "M11", 29),
    official("2025-03-14", 2081, "M12", 1),
    official("2025-04-13", 2081, "M12", 31),
    official("2025-04-14", 2082, "M01", 1),
    official("2025-05-14", 2082, "M01", 31),
    official("2025-05-15", 2082, "M02", 1),
    official("2025-06-14", 2082, "M02", 31),
    official("2025-06-15", 2082, "M03", 1),
    official("2025-07-16", 2082, "M03", 32),
    official("2025-07-17", 2082, "M04", 1),
    official("2025-08-16", 2082, "M04", 31),
    official("2025-08-17", 2082, "M05", 1),
    official("2025-09-16", 2082, "M05", 31),
    official("2025-09-17", 2082, "M06", 1),
    official("2025-10-17", 2082, "M06", 31),
    official("2025-10-18", 2082, "M07", 1),
    official("2025-11-16", 2082, "M07", 30),
    official("2025-11-17", 2082, "M08", 1),
    official("2025-12-15", 2082, "M08", 29),
    official("2025-12-16", 2082, "M09", 1),
    official("2026-01-14", 2082, "M09", 30),
    official("2026-01-15", 2082, "M10", 1),
    official("2026-02-12", 2082, "M10", 29),
    official("2026-02-13", 2082, "M11", 1),
    official("2026-03-14", 2082, "M11", 30),
    official("2026-03-15", 2082, "M12", 1),
    official("2026-04-13", 2082, "M12", 30),
    official("2026-04-14", 2083, "M01", 1),
    official("2026-05-14", 2083, "M01", 31),
    official("2026-05-15", 2083, "M02", 1),
    official("2026-06-14", 2083, "M02", 31),
    official("2026-06-15", 2083, "M03", 1),
    official("2026-07-16", 2083, "M03", 32),
    official("2026-07-17", 2083, "M04", 1),
    official("2026-08-16", 2083, "M04", 31),
    official("2026-08-17", 2083, "M05", 1),
    official("2026-09-16", 2083, "M05", 31),
    official("2026-09-17", 2083, "M06", 1),
    official("2026-10-17", 2083, "M06", 31),
    official("2026-10-18", 2083, "M07", 1),
    official("2026-11-16", 2083, "M07", 30),
    official("2026-11-17", 2083, "M08", 1),
    official("2026-12-15", 2083, "M08", 29),
    official("2026-12-16", 2083, "M09", 1),
    official("2027-01-14", 2083, "M09", 30),
    official("2027-01-15", 2083, "M10", 1),
    official("2027-02-12", 2083, "M10", 29),
    official("2027-02-13", 2083, "M11", 1),
    official("2027-03-14", 2083, "M11", 30),
    official("2027-03-15", 2083, "M12", 1),
    official("2027-04-13", 2083, "M12", 30),
  ];

export const bikramSambatJudgmentRows: readonly JudgmentRow[] = [
  judgment("1967-08-01", "Tuesday", 2024, "M04", 17, [4452]),
  judgment("1967-08-11", "Friday", 2024, "M04", 27, [6531]),
  judgment("1978-05-18", "Thursday", 2035, "M02", 5, [6442]),
  judgment("1978-05-21", "Sunday", 2035, "M02", 8, [5823]),
  judgment("1978-05-23", "Tuesday", 2035, "M02", 10, [6315]),
  judgment("1979-01-18", "Thursday", 2035, "M10", 4, [6500, 6503]),
  judgment("1979-01-19", "Friday", 2035, "M10", 5, [6492]),
  judgment("1990-02-14", "Wednesday", 2046, "M11", 3, [2096, 6458]),
  judgment("1990-02-19", "Monday", 2046, "M11", 8, [2210]),
  judgment("1994-07-21", "Thursday", 2051, "M04", 6, [1568]),
  judgment("1994-07-25", "Monday", 2051, "M04", 10, [6830]),
  judgment("1994-07-26", "Tuesday", 2051, "M04", 11, [8152]),
  judgment("2005-05-25", "Wednesday", 2062, "M02", 11, [2432]),
  judgment("2005-06-01", "Wednesday", 2062, "M02", 18, [2168]),
  judgment("2005-06-06", "Monday", 2062, "M02", 23, [2410]),
  judgment("2010-03-18", "Thursday", 2066, "M12", 5, [3423, 3513]),
  judgment("2010-03-23", "Tuesday", 2066, "M12", 10, [131]),
  judgment("2017-02-12", "Sunday", 2073, "M11", 1, [8876]),
  judgment("2017-02-13", "Monday", 2073, "M11", 2, [9244]),
  judgment("2017-02-20", "Monday", 2073, "M11", 9, [9082]),
];
