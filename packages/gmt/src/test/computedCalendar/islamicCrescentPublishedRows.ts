/**
 * Published first days of months for the Islamic calendar by crescent visibility, one list per
 * authority, written out from the pages that `islamicCrescentRows.ts` cites. Test data only.
 */

/**
 * The ISO dates of day 1 of consecutive months of one year, from month `firstMonth`. A date with no
 * ISO year takes the year of the date before it.
 */
export type PublishedYear = readonly [
  year: number,
  firstMonth: number,
  starts: string,
];

/** A month whose published first day is not the one the criterion gives. */
export interface Miss {
  year: number;
  month: number;
  /** ISO date the criterion gives. */
  computed: string;
  /** The margin, and the cause. */
  note: string;
}

export const MALAYSIA_STARTS: readonly PublishedYear[] = [
  [
    1443,
    1,
    "2021-08-10 09-08 10-08 11-06 12-06 2022-01-04 02-03 03-04 04-03 05-02 06-01 07-01",
  ],
  [
    1444,
    1,
    "2022-07-30 08-29 09-28 10-27 11-26 12-25 2023-01-23 02-22 03-23 04-22 05-21 06-20",
  ],
  [
    1445,
    1,
    "2023-07-19 08-18 09-17 10-16 11-15 12-14 2024-01-13 02-11 03-12 04-10 05-10 06-08",
  ],
  [
    1446,
    1,
    "2024-07-07 08-06 09-05 10-04 11-03 12-03 2025-01-01 01-31 03-02 03-31 04-29 05-29",
  ],
  [
    1447,
    1,
    "2025-06-27 07-26 08-25 09-23 10-23 11-22 12-22 2026-01-20 02-19 03-21 04-19 05-18",
  ],
  [
    1448,
    1,
    "2026-06-17 07-16 08-14 09-13 10-12 11-11 12-11 2027-01-10 02-08 03-10 04-09 05-08",
  ],
  [1449, 1, "2027-06-06 07-06 08-04 09-02 10-02 10-31 11-30 12-29"],
];

export const TURKIYE_STARTS: readonly PublishedYear[] = [
  [1443, 6, "2022-01-04 02-02 03-04 04-02 05-02 05-31 06-30"],
  [
    1444,
    1,
    "2022-07-30 08-28 09-27 10-27 11-25 12-24 2023-01-23 02-21 03-23 04-21 05-21 06-19",
  ],
  [
    1445,
    1,
    "2023-07-19 08-17 09-16 10-16 11-14 12-14 2024-01-12 02-11 03-11 04-10 05-09 06-07",
  ],
  [
    1446,
    1,
    "2024-07-07 08-05 09-04 10-04 11-03 12-02 2025-01-01 01-31 03-01 03-30 04-29 05-28",
  ],
  [
    1447,
    1,
    "2025-06-26 07-26 08-24 09-23 10-23 11-21 12-21 2026-01-20 02-19 03-20 04-18 05-18",
  ],
  [
    1448,
    1,
    "2026-06-16 07-15 08-14 09-12 10-12 11-10 12-10 2027-01-09 02-08 03-09 04-08 05-07",
  ],
  [
    1449,
    1,
    "2027-06-06 07-05 08-03 09-02 10-01 10-31 11-29 12-29 2028-01-28 02-26 03-27 04-26",
  ],
  [
    1450,
    1,
    "2028-05-25 06-24 07-23 08-21 09-20 10-19 11-18 12-17 2029-01-16 02-14 03-16 04-15",
  ],
  [
    1451,
    1,
    "2029-05-14 06-13 07-13 08-11 09-09 10-09 11-07 12-07 2030-01-05 02-04 03-05 04-04",
  ],
  [
    1452,
    1,
    "2030-05-03 06-02 07-02 08-01 08-30 09-28 10-28 11-26 12-26 2031-01-24 02-22 03-24",
  ],
  [
    1453,
    1,
    "2031-04-23 05-22 06-21 07-21 08-19 09-18 10-17 11-16 12-15 2032-01-14 02-12 03-13",
  ],
  [
    1454,
    1,
    "2032-04-11 05-11 06-09 07-09 08-07 09-06 10-06 11-04 12-04 2033-01-02 02-01 03-02",
  ],
  [
    1455,
    1,
    "2033-04-01 04-30 05-30 06-28 07-27 08-26 09-25 10-24 11-23 12-23 2034-01-21 02-20",
  ],
  [
    1456,
    1,
    "2034-03-21 04-20 05-19 06-17 07-17 08-15 09-14 10-13 11-12 12-12 2035-01-11 02-09",
  ],
  [
    1457,
    1,
    "2035-03-11 04-09 05-09 06-07 07-06 08-05 09-03 10-03 11-01 12-01 12-31",
  ],
];

export const MUHAMMADIYAH_STARTS: readonly PublishedYear[] = [
  [
    1447,
    1,
    "2025-06-26 07-26 08-24 09-23 10-23 11-21 12-21 2026-01-20 02-18 03-20 04-18 05-18",
  ],
  [
    1448,
    1,
    "2026-06-16 07-15 08-14 09-12 10-12 11-10 12-10 2027-01-09 02-08 03-09 04-08 05-07",
  ],
  [
    1449,
    1,
    "2027-06-06 07-05 08-03 09-02 10-01 10-31 11-29 12-29 2028-01-28 02-26 03-27 04-26",
  ],
  [
    1450,
    1,
    "2028-05-25 06-24 07-23 08-21 09-20 10-19 11-17 12-17 2029-01-16 02-14 03-16 04-15",
  ],
  [
    1451,
    1,
    "2029-05-15 06-13 07-13 08-11 09-09 10-09 11-07 12-06 2030-01-05 02-04 03-05 04-04",
  ],
  [
    1452,
    1,
    "2030-05-04 06-02 07-02 07-31 08-30 09-28 10-28 11-26 12-26 2031-01-24 02-22 03-24",
  ],
  [
    1453,
    1,
    "2031-04-23 05-22 06-21 07-21 08-19 09-18 10-17 11-16 12-15 2032-01-14 02-12 03-13",
  ],
  [
    1454,
    1,
    "2032-04-11 05-10 06-09 07-09 08-07 09-06 10-06 11-04 12-04 2033-01-02 02-01 03-02",
  ],
  [
    1455,
    1,
    "2033-04-01 04-30 05-29 06-28 07-27 08-26 09-25 10-24 11-23 12-23 2034-01-21 02-20",
  ],
  [
    1456,
    1,
    "2034-03-21 04-20 05-19 06-17 07-17 08-15 09-14 10-13 11-12 12-12 2035-01-11 02-09",
  ],
  [
    1457,
    1,
    "2035-03-11 04-09 05-09 06-07 07-06 08-05 09-03 10-02 11-01 12-01 12-31 2036-01-29",
  ],
  [
    1458,
    1,
    "2036-02-28 03-29 04-27 05-27 06-25 07-24 08-23 09-21 10-20 11-19 12-19 2037-01-17",
  ],
  [
    1459,
    1,
    "2037-02-16 03-18 04-16 05-16 06-15 07-14 08-12 09-11 10-10 11-08 12-08 2038-01-06",
  ],
  [
    1460,
    1,
    "2038-02-05 03-07 04-06 05-05 06-04 07-03 08-02 08-31 09-30 10-29 11-27 12-27",
  ],
  [
    1461,
    1,
    "2039-01-25 02-24 03-26 04-24 05-24 06-23 07-22 08-21 09-19 10-19 11-17 12-16",
  ],
  [
    1462,
    1,
    "2040-01-15 02-13 03-14 04-12 05-12 06-11 07-10 08-09 09-07 10-07 11-06 12-05",
  ],
  [
    1463,
    1,
    "2041-01-04 02-02 03-03 04-02 05-01 05-31 06-29 07-29 08-28 09-26 10-26 11-25",
  ],
  [
    1464,
    1,
    "2041-12-24 2042-01-23 02-21 03-23 04-21 05-20 06-19 07-18 08-17 09-15 10-15 11-14",
  ],
  [
    1465,
    1,
    "2042-12-13 2043-01-12 02-11 03-12 04-11 05-10 06-08 07-07 08-06 09-04 10-04 11-03",
  ],
  [
    1466,
    1,
    "2043-12-03 2044-01-01 01-31 03-01 03-30 04-29 05-28 06-26 07-26 08-24 09-22 10-22",
  ],
];

export const INDONESIA_STARTS: readonly PublishedYear[] = [
  [
    1448,
    1,
    "2026-06-16 07-16 08-14 09-13 10-12 11-11 12-10 2027-01-09 02-08 03-10 04-08 05-08",
  ],
];

export const SINGAPORE_STARTS: readonly PublishedYear[] = [
  [1447, 9, "2026-02-19 2026-03-21"],
];

/** The margin is the smaller of (altitude - 5) and (elongation - 8), both geocentric. */
export const MUHAMMADIYAH_MISSES: readonly Miss[] = [
  {
    year: 1450,
    month: 7,
    computed: "2028-11-18",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Cape Froward, 6.07°, 7.17° (margin -0.83°). No published reason found.",
  },
  {
    year: 1451,
    month: 1,
    computed: "2029-05-14",
    note: "Published a day late. Best of the four places: Cape Romanzof, 6.30°, 8.87° (margin +0.87°). Among the places tried, the criterion is met only in Alaska and north-west Canada. No published reason found.",
  },
  {
    year: 1451,
    month: 8,
    computed: "2029-12-07",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Cape Froward, 2.95°, 5.90° (margin -2.10°). The conjunction also comes after dawn in Wellington. No published reason found.",
  },
  {
    year: 1452,
    month: 1,
    computed: "2030-05-03",
    note: "Published a day late. Best of the four places: Cape Romanzof, 5.94°, 8.06° (margin +0.06°). Among the places tried, the criterion is met only in Alaska. No published reason found.",
  },
  {
    year: 1452,
    month: 4,
    computed: "2030-08-01",
    note: "Published a day before the criterion is met on the American mainland. Best of the places whose sunset is at or after 24:00 UT: Punta Eugenia, 1.36°, 8.72° (margin -3.64°). No published reason found.",
  },
  {
    year: 1454,
    month: 2,
    computed: "2032-05-11",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Alaska Peninsula, 4.24°, 9.00° (margin -0.76°). No published reason found.",
  },
  {
    year: 1457,
    month: 8,
    computed: "2035-10-03",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 5.75°, 7.16° (margin -0.84°). No published reason found.",
  },
  {
    year: 1457,
    month: 12,
    computed: "2036-01-30",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Alaska Peninsula, 5.36°, 7.78° (margin -0.22°). No published reason found.",
  },
  {
    year: 1458,
    month: 12,
    computed: "2037-01-18",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Alaska Peninsula, 4.56°, 7.98° (margin -0.44°). No published reason found.",
  },
  {
    year: 1459,
    month: 3,
    computed: "2037-04-17",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 3.21°, 6.87° (margin -1.79°). No published reason found.",
  },
  {
    year: 1459,
    month: 12,
    computed: "2038-01-07",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 4.37°, 5.74° (margin -2.26°). No published reason found.",
  },
  {
    year: 1460,
    month: 6,
    computed: "2038-07-04",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 4.88°, 6.58° (margin -1.42°). No published reason found.",
  },
  {
    year: 1460,
    month: 11,
    computed: "2038-11-28",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 5.26°, 6.70° (margin -1.30°). No published reason found.",
  },
  {
    year: 1461,
    month: 1,
    computed: "2039-01-26",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 4.31°, 7.11° (margin -0.89°). No published reason found.",
  },
  {
    year: 1461,
    month: 12,
    computed: "2039-12-17",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Cape Froward, 3.03°, 5.35° (margin -2.65°). The conjunction also comes after dawn in Wellington. No published reason found.",
  },
  {
    year: 1462,
    month: 2,
    computed: "2040-02-14",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 4.59°, 8.02° (margin -0.41°). No published reason found.",
  },
  {
    year: 1462,
    month: 4,
    computed: "2040-04-13",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Alaska Peninsula, 4.13°, 8.48° (margin -0.87°). No published reason found.",
  },
  {
    year: 1463,
    month: 3,
    computed: "2041-03-04",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 4.64°, 7.32° (margin -0.68°). No published reason found.",
  },
  {
    year: 1464,
    month: 10,
    computed: "2042-09-16",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 5.27°, 7.90° (margin -0.10°). No published reason found.",
  },
  {
    year: 1465,
    month: 1,
    computed: "2042-12-14",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Cape Froward, 5.89°, 6.97° (margin -1.03°). No published reason found.",
  },
  {
    year: 1465,
    month: 10,
    computed: "2043-09-05",
    note: "Published a day before the criterion is met on the American mainland. Best of the four places: Punta Eugenia, 4.04°, 6.46° (margin -1.54°). No published reason found.",
  },
  {
    year: 1466,
    month: 11,
    computed: "2044-09-23",
    note: "Published a day before the criterion is met on the American mainland. Best of the places whose sunset is at or after 24:00 UT: Punta Eugenia, 2.17°, 8.08° (margin -2.83°). No published reason found.",
  },
];
