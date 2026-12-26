import type { KalacakraOracleFields } from "./kalacakraCore";
import type { OracleRow, OracleSource } from "./oracle";

/*
 * No row may name a source for a date after 2027-04-13: those days are predictions until the
 * committee publishes them.
 */

/**
 * The fields a Nepal Sambat read gives the harness: `day` is the lunar day of the month, 1 to 30.
 * The committee prints the `thva` half as 1 to 15 and the `ga` half as 1 to 14 and then 30, so a
 * `day` of 16 to 29 here is 15 plus the printed number.
 */
export type NepalSambatOracleFields = KalacakraOracleFields;

const NPNS = "https://npns.gov.np/pages/";
const COMMITTEE = "Nepal Panchanga Nirnayak Vikas Samiti";

/** The Newar months of a Bikram Sambat year, one row a day. */
const MONTHS_2082 = `${COMMITTEE}, Newar months of 2082 BS, ${NPNS}newari-months-of-the-year-2082/`;
const MONTHS_2083 = `${COMMITTEE}, Newar months of 2083 BS, ${NPNS}newari-months-of-the-year-2083`;
const ALMANAC_2083 = `${COMMITTEE}, National Panchanga 2083 BS, ${NPNS}panchanga-of-the-year-2083-5`;

const REBUILT_RULE: OracleSource = {
  cite: "the rule rebuilt with separate code from the generator's: all 730 day numbers matched",
  kind: "formula",
  agrees: true,
};

const published = (cite: string, agrees = true): OracleSource => ({
  cite,
  kind: "published",
  agrees,
});

/** 2083 BS starts on 2026-04-14. */
const sourcesOf = (iso: string): OracleSource[] => [
  published(iso < "2026-04-14" ? MONTHS_2082 : MONTHS_2083),
];

function row(
  iso: string,
  year: number,
  monthCode: string,
  day: number,
  repeatedDay: "first" | "second" | null,
): OracleRow<NepalSambatOracleFields> {
  const fields = { year, monthCode, day, repeatedDay };
  if (iso === "2026-05-01") {
    return {
      iso,
      fields,
      sources: [published(MONTHS_2083, false), published(ALMANAC_2083)],
      checkedAgainst: [REBUILT_RULE],
      note: 'The month table prints this full-moon day as "Vachhala-ga" 15. The almanac heads the same fortnight "Vachhala-thva", and the table puts day 15 in thva in every other month.',
    };
  }

  return {
    iso,
    fields,
    sources: sourcesOf(iso),
    checkedAgainst: [REBUILT_RULE],
    note: "",
  };
}

/** Each official month's first and last day and the days round its skips and repeats. */
export const nepalSambatRows: readonly OracleRow<NepalSambatOracleFields>[] = [
  // The source starts on this day: it shows a plain 1 (of `ga`) and nothing about the day before.
  // "second" alone comes from the rule.
  row("2025-04-14", 1145, "M06", 16, "second"),
  row("2025-04-26", 1145, "M06", 28, null),
  row("2025-04-27", 1145, "M06", 30, null),
  row("2025-04-28", 1145, "M07", 1, null),
  row("2025-05-27", 1145, "M07", 30, null),
  row("2025-05-28", 1145, "M08", 1, null),
  row("2025-05-29", 1145, "M08", 3, null),
  row("2025-06-06", 1145, "M08", 11, "first"),
  row("2025-06-07", 1145, "M08", 11, "second"),
  row("2025-06-20", 1145, "M08", 24, null),
  row("2025-06-21", 1145, "M08", 26, null),
  row("2025-06-25", 1145, "M08", 30, null),
  row("2025-06-26", 1145, "M09", 1, null),
  row("2025-07-22", 1145, "M09", 27, null),
  row("2025-07-23", 1145, "M09", 29, null),
  row("2025-07-24", 1145, "M09", 30, null),
  row("2025-07-25", 1145, "M10", 1, null),
  row("2025-08-01", 1145, "M10", 8, "first"),
  row("2025-08-02", 1145, "M10", 8, "second"),
  row("2025-08-14", 1145, "M10", 20, null),
  row("2025-08-15", 1145, "M10", 22, null),
  row("2025-08-23", 1145, "M10", 30, null),
  row("2025-08-24", 1145, "M11", 1, null),
  row("2025-09-15", 1145, "M11", 23, null),
  row("2025-09-16", 1145, "M11", 25, null),
  row("2025-09-21", 1145, "M11", 30, null),
  row("2025-09-22", 1145, "M12", 1, null),
  row("2025-09-25", 1145, "M12", 4, "first"),
  row("2025-09-26", 1145, "M12", 4, "second"),
  row("2025-10-08", 1145, "M12", 16, null),
  row("2025-10-09", 1145, "M12", 18, null),
  row("2025-10-21", 1145, "M12", 30, null),
  row("2025-10-22", 1146, "M01", 1, null),
  row("2025-11-11", 1146, "M01", 21, null),
  row("2025-11-12", 1146, "M01", 23, null),
  row("2025-11-17", 1146, "M01", 28, "first"),
  row("2025-11-18", 1146, "M01", 28, "second"),
  row("2025-11-20", 1146, "M01", 30, null),
  row("2025-11-21", 1146, "M02", 1, null),
  row("2025-12-04", 1146, "M02", 14, null),
  row("2025-12-05", 1146, "M02", 16, null),
  row("2025-12-19", 1146, "M02", 30, null),
  row("2025-12-20", 1146, "M03", 1, "first"),
  row("2025-12-21", 1146, "M03", 1, "second"),
  row("2025-12-28", 1146, "M03", 8, null),
  row("2025-12-29", 1146, "M03", 10, null),
  row("2026-01-18", 1146, "M03", 30, null),
  row("2026-01-19", 1146, "M04", 1, null),
  row("2026-01-31", 1146, "M04", 13, null),
  row("2026-02-01", 1146, "M04", 15, null),
  row("2026-02-09", 1146, "M04", 23, "first"),
  row("2026-02-10", 1146, "M04", 23, "second"),
  row("2026-02-17", 1146, "M04", 30, null),
  row("2026-02-18", 1146, "M05", 1, null),
  row("2026-02-24", 1146, "M05", 7, null),
  row("2026-02-25", 1146, "M05", 9, null),
  row("2026-03-13", 1146, "M05", 25, "first"),
  row("2026-03-14", 1146, "M05", 25, "second"),
  row("2026-03-19", 1146, "M05", 30, null),
  row("2026-03-20", 1146, "M06", 2, null),
  row("2026-04-17", 1146, "M06", 30, null),
  row("2026-04-18", 1146, "M07", 1, null),
  row("2026-04-22", 1146, "M07", 5, null),
  row("2026-04-23", 1146, "M07", 7, null),
  row("2026-05-01", 1146, "M07", 15, null),
  row("2026-05-05", 1146, "M07", 19, "first"),
  row("2026-05-06", 1146, "M07", 19, "second"),
  row("2026-05-15", 1146, "M07", 28, null),
  row("2026-05-16", 1146, "M07", 30, null),
  row("2026-05-17", 1146, "M08L", 1, null),
  row("2026-06-15", 1146, "M08L", 30, null),
  row("2026-06-16", 1146, "M08", 1, null),
  row("2026-06-17", 1146, "M08", 3, null),
  row("2026-06-30", 1146, "M08", 16, "first"),
  row("2026-07-01", 1146, "M08", 16, "second"),
  row("2026-07-09", 1146, "M08", 24, null),
  row("2026-07-10", 1146, "M08", 26, null),
  row("2026-07-14", 1146, "M08", 30, null),
  row("2026-07-15", 1146, "M09", 1, null),
  row("2026-08-10", 1146, "M09", 27, null),
  row("2026-08-11", 1146, "M09", 29, null),
  row("2026-08-12", 1146, "M09", 30, null),
  row("2026-08-13", 1146, "M10", 1, null),
  row("2026-08-24", 1146, "M10", 12, "first"),
  row("2026-08-25", 1146, "M10", 12, "second"),
  row("2026-09-01", 1146, "M10", 19, null),
  row("2026-09-02", 1146, "M10", 21, null),
  row("2026-09-11", 1146, "M10", 30, null),
  row("2026-09-12", 1146, "M11", 1, null),
  row("2026-10-04", 1146, "M11", 23, null),
  row("2026-10-05", 1146, "M11", 25, null),
  row("2026-10-10", 1146, "M11", 30, null),
  row("2026-10-11", 1146, "M12", 1, null),
  row("2026-10-18", 1146, "M12", 8, "first"),
  row("2026-10-19", 1146, "M12", 8, "second"),
  row("2026-10-28", 1146, "M12", 17, null),
  row("2026-10-29", 1146, "M12", 19, null),
  row("2026-11-09", 1146, "M12", 30, null),
  row("2026-11-10", 1147, "M01", 1, null),
  row("2026-11-30", 1147, "M01", 21, null),
  row("2026-12-01", 1147, "M01", 23, null),
  row("2026-12-08", 1147, "M01", 30, null),
  row("2026-12-09", 1147, "M02", 1, "first"),
  row("2026-12-10", 1147, "M02", 1, "second"),
  row("2026-12-24", 1147, "M02", 15, null),
  row("2026-12-25", 1147, "M02", 17, null),
  row("2027-01-07", 1147, "M02", 30, null),
  row("2027-01-08", 1147, "M03", 1, null),
  row("2027-01-10", 1147, "M03", 3, "first"),
  row("2027-01-11", 1147, "M03", 3, "second"),
  row("2027-01-17", 1147, "M03", 9, null),
  row("2027-01-18", 1147, "M03", 11, null),
  row("2027-02-06", 1147, "M03", 30, null),
  row("2027-02-07", 1147, "M04", 1, null),
  row("2027-02-20", 1147, "M04", 14, null),
  row("2027-02-21", 1147, "M04", 16, null),
  row("2027-03-03", 1147, "M04", 26, "first"),
  row("2027-03-04", 1147, "M04", 26, "second"),
  row("2027-03-08", 1147, "M04", 30, null),
  row("2027-03-09", 1147, "M05", 1, null),
  row("2027-03-16", 1147, "M05", 8, null),
  row("2027-03-17", 1147, "M05", 10, null),
  row("2027-04-06", 1147, "M05", 30, null),
  row("2027-04-07", 1147, "M06", 1, null),
  row("2027-04-13", 1147, "M06", 7, null),
];
