/**
 * The Baháʼí calendar's facts the tools share: the range the library reads and the last year a
 * source has published. No value import from the library, so a server template can read it before
 * the library loads.
 */

/** The last year a source has published, and where. Dates after it are the library's computation. */
export interface PublishedLimit {
  readonly lastYear: number;
  readonly yearLabel: string;
  readonly publisher: string;
  readonly table: { readonly title: string; readonly href: string };
  readonly rule: { readonly title: string; readonly href: string };
}

/** True when `year` is past the last published year. */
export function isComputed(limit: PublishedLimit, year: number): boolean {
  return year > limit.lastYear;
}

/** The one number a source's table ends at. Extending the table is an edit of this alone. */
const LAST_PUBLISHED_YEAR = 221;

export const BAHAI_PUBLISHED: PublishedLimit = {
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
};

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
