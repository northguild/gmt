import type { IsoWeekday } from "../../types";
import type { BalinesePawukonDate } from "../../types/balinese-pawukon-date";
import type { OracleRow, OracleSource, ScanFields } from "./oracle";

/**
 * A Pawukon read mapped onto the harness's `year`, `monthCode` and `day`, in test code only: `year`
 * counts cycles (`floor((epochDay + 32) / 210)`), `monthCode` is `M01` to `M30` for the wuku, and
 * `day` is the place in the wuku, `(dayOfWeek % 7) + 1`, so Sunday is 1. `pawukon` is the whole read.
 */
export interface PawukonOracleFields extends ScanFields {
  pawukon: BalinesePawukonDate;
}

const CC =
  'Reingold & Dershowitz, the code for Calendrical Calculations 4th ed., calendar.l, section "Balinese Calendar" (bali-pawukon-from-fixed, bali-week-from-fixed)';
const WALK =
  "Wariga Siddhi (Yayasan Puri Kauhan Ubud, 2023), p. 14-16 and p. 39-40: each week stepped a day at a time from 2026-04-05, with the two held days and the 9-day week's four, and the 1-, 2- and 10-day weeks from the urip sum by the rules of calendar.l; written for the test (the walk in pawukon.test.ts), at that day of the cycle";
/** The range-limit rows: no publication prints them, so the published code's forms are the source. */
const CC_DERIVED = `${CC}, its forms transcribed to Python (the Lisp was not run) and evaluated at this date`;

const published = (cite: string): OracleSource => ({
  cite,
  kind: "published",
  agrees: true,
});
const formula = (cite: string): OracleSource => ({
  cite,
  kind: "formula",
  agrees: true,
});

/**
 * A month page of the published calendar, which prints all ten weeks of each day. The site grants no
 * licence to copy it, so the rows cite single dates and never a month table. kalenderbali.org may be
 * run by the same person: never count the two sites as two witnesses.
 */
const kbd = (month: number, year: number): OracleSource =>
  published(
    `Kalender Bali, https://kalenderbali.com/?bl=${month}&th=${year}, month page`,
  );
/** A second publication of a 2026 holy day; a row holds the date, never the day's name. */
const DETIK = published(
  "detikBali, https://www.detik.com/bali/berita/d-8293016/jadwal-lengkap-hari-raya-hindu-sepanjang-tahun-2026-menurut-kalender-bali, holy days of 2026",
);

/** The ten weeks in order, 1-day to 10-day; the 7-day week is its ISO number. */
type Weeks = [
  ekawara: 1 | null,
  dwiwara: number,
  triwara: number,
  caturwara: number,
  pancawara: number,
  sadwara: number,
  dayOfWeek: IsoWeekday,
  astawara: number,
  sangawara: number,
  dasawara: number,
];

/*
 * What was compared when these rows were written, on 2026-12-26; the throwaway scripts and the
 * fetched pages are not kept in the repo:
 * - kalenderbali.com, the month pages April to October 2026, with the shipped
 *   `convertDateToBalinesePawukon`: the whole cycle 2026-04-05 to 2026-10-31, 210 days of ten weeks
 *   each (2,100 values), no difference; the 8 days of the neighbouring cycle those pages also show
 *   (80 values), no difference.
 * With the arithmetic of the same rules, before the function was written:
 * - kalenderbali.com, the months November 2025, December 2026, January 1950 and December 2999,
 *   144 days: no difference.
 * - The CC code, transcribed to Python (the Lisp was not run), twelve values each at 1,601 days at
 *   1970 and at both range limits: no difference.
 * - The 210-day table of Wikipedia, "Pawukon calendar" (tertiary): no difference.
 */
function row(
  iso: string,
  year: number,
  day: number,
  wuku: number,
  weeks: Weeks,
  sources: OracleSource[],
  checkedAgainst: OracleSource[] = [formula(CC)],
): OracleRow<PawukonOracleFields> {
  const [
    ekawara,
    dwiwara,
    triwara,
    caturwara,
    pancawara,
    sadwara,
    dayOfWeek,
    astawara,
    sangawara,
    dasawara,
  ] = weeks;

  return {
    iso,
    fields: {
      year,
      monthCode: `M${String(wuku).padStart(2, "0")}`,
      day: (dayOfWeek % 7) + 1,
      pawukon: {
        day,
        wuku,
        ekawara,
        dwiwara,
        triwara,
        caturwara,
        pancawara,
        sadwara,
        dayOfWeek,
        astawara,
        sangawara,
        dasawara,
      },
    },
    sources,
    checkedAgainst,
    note: "",
  };
}

// prettier-ignore
export const pawukonRows: readonly OracleRow<PawukonOracleFields>[] = [
  row("1950-01-01", -35, 78, 12, [1, 2, 3, 4, 4, 6, 7, 4, 3, 10], [kbd(1, 1950)]),
  row("2025-11-19", 97, 74, 11, [1, 2, 2, 4, 5, 2, 3, 8, 8, 6], [kbd(11, 2025)]),
  row("2026-04-05", 98, 1, 1, [null, 1, 1, 1, 2, 1, 7, 1, 1, 5], [kbd(4, 2026)]),
  row("2026-04-08", 98, 4, 1, [1, 2, 1, 4, 5, 4, 3, 4, 1, 6], [kbd(4, 2026), DETIK]),
  row("2026-06-14", 98, 71, 11, [null, 1, 2, 3, 2, 5, 7, 7, 5, 5], [kbd(6, 2026)]),
  row("2026-06-15", 98, 72, 11, [1, 2, 3, 3, 3, 6, 1, 7, 6, 2], [kbd(6, 2026)]),
  row("2026-06-16", 98, 73, 11, [1, 2, 1, 3, 4, 1, 2, 7, 7, 8], [kbd(6, 2026)]),
  row("2026-06-17", 98, 74, 11, [1, 2, 2, 4, 5, 2, 3, 8, 8, 6], [kbd(6, 2026), DETIK]),
  row("2026-06-27", 98, 84, 12, [1, 2, 3, 2, 5, 6, 6, 2, 9, 8], [kbd(6, 2026), DETIK]),
  row("2026-10-31", 98, 210, 30, [null, 1, 3, 4, 1, 6, 6, 8, 9, 5], [kbd(10, 2026), DETIK]),
  row("2026-12-26", 99, 56, 8, [null, 1, 2, 4, 2, 2, 6, 8, 8, 9], [kbd(12, 2026)]),
  row("2999-12-31", 1791, 122, 18, [null, 1, 2, 4, 3, 2, 2, 8, 2, 1], [kbd(12, 2999)]),
  // The first and last dates TC39 ISODateWithinLimits holds; no publication reaches them.
  row("-271821-04-19", -476191, 142, 21, [1, 2, 1, 4, 3, 4, 1, 4, 4, 2], [formula(CC_DERIVED)], [formula(WALK)]),
  row("+275760-09-13", 476190, 133, 19, [1, 2, 1, 3, 4, 1, 6, 3, 4, 4], [formula(CC_DERIVED)], [formula(WALK)]),
];
