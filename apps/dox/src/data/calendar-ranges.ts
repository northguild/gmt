/**
 * The ranges the library reads, one home for all of them. No value import from the library, so a
 * server template can read them before the library loads.
 */
import type { CalendarRange as LunarRange } from "~/lib/lunar-year-bounds";
import type { PublishedLimit } from "~/lib/published-limit";
import type { HinduSolarRule } from "@northguild/gmt";
import type { CalendarRange } from "./hindu-calendars";

/** The one number a source's table ends at. Extending the table is an edit of this alone. */
const LAST_PUBLISHED_YEAR = 221;

export const BAHAI_PUBLISHED = {
  lastYear: LAST_PUBLISHED_YEAR,
  yearLabel: `${LAST_PUBLISHED_YEAR} BE`,
  publisher: "the Baháʼí World Centre",
  table: {
    title: `Copy of the table of Badíʿ dates, 172 to ${LAST_PUBLISHED_YEAR} BE`,
    href: "https://bahai-library.com/pdf/uhj/uhj_bahai_dates_172-221.pdf",
  },
  rule: {
    title: "Message of 10 July 2014",
    href: "https://www.bahai.org/library/authoritative-texts/the-universal-house-of-justice/messages/20140710_001/20140710_001.pdf",
  },
} satisfies PublishedLimit;

/** The ends of the range the library reads, as ISO dates and as Badíʿ years. */
export const BAHAI_RANGE = {
  first: "2015-03-21",
  last: "2205-03-20",
  firstYear: 172,
  lastYear: 361,
  /** The rows of a year drawn as one row per month: 19 months and the extra days. */
  rows: 20,
  longestMonth: 19,
} as const;

/** The ends of the year slider: the years the library reads. */
export const BAHAI_YEAR_BOUNDS = {
  min: BAHAI_RANGE.firstYear,
  max: BAHAI_RANGE.lastYear,
};

/** The range the library reads: case B (1217 ME), recorded in the library's oracle rows. */
export const BURMESE_RANGE = {
  first: "1855-04-15",
  last: "+275760-09-13",
  /** The lunar year of `first`, the last day of Tagu. */
  firstYear: 1217,
  /** The first lunar year whose 1 Tagu is in range. */
  firstWholeYear: 1218,
  /** The year of `last`, minus 1. */
  lastWholeYear: 275109,
  /** The days of the longest month: 30 (M02 and every other even month; M01 has 29). */
  longestMonth: 30,
} as const;

export const KHMER_LUNAR_RANGE = {
  first: "1912-12-10",
  last: "+275760-09-13",
  /** The first lunar year whose first day is in range. */
  firstWholeYear: 2457,
  /** The last lunar year read to its last day. */
  lastWholeYear: 276291,
  /** The days of the longest month. */
  longestMonth: 30,
} as const;

export const LAO_LUNAR_RANGE = {
  first: "1954-11-26",
  last: "+275760-09-13",
  firstWholeYear: 2498,
  lastWholeYear: 276290,
  longestMonth: 30,
} as const;

export const THAI_LUNAR_RANGE = {
  first: "1991-12-07",
  last: "+275760-09-13",
  firstWholeYear: 2535,
  lastWholeYear: 276290,
  longestMonth: 30,
} as const;

export const JAPANESE_RANGE = {
  first: "1888-02-12",
  last: "2103-02-06",
  /** The ISO year of `first`, and the first lunar year. */
  firstYear: 1888,
  /** The ISO year of `last`. The last lunar year is the one before, and ends there. */
  lastYear: 2103,
} as const;

export const VIETNAMESE_RANGE = {
  first: "1900-01-31",
  last: "2103-02-06",
  /** The lunar years: day 1 of the first is `first`, and the last day of the last is `last`. */
  firstYear: 1900,
  lastYear: 2102,
} as const;

const LAST = "+275760-09-13";

export const KALACAKRA_RANGE = {
  tibetan: {
    first: "1447-01-26",
    last: LAST,
    firstWholeYear: 1447,
    /** The year of `last`, minus 1. */
    lastWholeYear: 275738,
    /** The civil days of the longest month. */
    longestMonth: 30,
  },
  mongolian: {
    first: "1747-02-10",
    last: LAST,
    firstWholeYear: 1747,
    lastWholeYear: 275738,
    longestMonth: 30,
  },
} as const satisfies Record<"tibetan" | "mongolian", LunarRange>;

export const BIKRAM_SAMBAT_RANGE: CalendarRange = {
  first: "1943-04-14",
  last: "2123-04-15",
};

export const NEPAL_SAMBAT_RANGE: CalendarRange = {
  first: "2025-04-14",
  last: "2028-10-18",
};

/** The dates and years each count reads. Aboge has no last date. */
export const KURUP_RANGE = {
  asapon: {
    first: "1936-03-24",
    last: "2052-08-25",
    firstYear: 1867,
    lastYear: 1986,
  },
  aboge: { first: "1819-10-20", firstYear: 1747 },
} as const;

/** The years the calendar reads, needed at build time for a year slider. */
export const CRESCENT_RANGE = { firstYear: 1438, lastYear: 1631 } as const;

/**
 * The last year for which `islamic-umalqura` reads its own table. After it, Temporal's Umm al-Qura
 * calendar is the tabular civil one (https://tc39.es/proposal-intl-era-monthcode/).
 */
export const UMALQURA_LAST_YEAR = 1600;

/** The years whose `islamic-umalqura` months all start on the printed Saudi dates. */
export const UMALQURA_PRINTED = { firstYear: 1420, lastYear: 1450 } as const;

/** The three reckonings read the same days. */
export const HINDU_LUNISOLAR_RANGE: CalendarRange = {
  first: "1983-04-14",
  last: "2123-03-27",
};

export const HINDU_SOLAR_RANGES: Record<HinduSolarRule, CalendarRange> = {
  bengali: { first: "1983-04-15", last: "2123-04-16" },
  malayalam: { first: "1983-08-17", last: "2123-08-18" },
  odia: { first: "1983-04-14", last: "2123-04-15" },
  tamil: { first: "1983-04-14", last: "2123-04-15" },
};
