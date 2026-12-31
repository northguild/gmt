/**
 * What is confirmed about the Bikram Sambat dates the library returns, and where that stops. This
 * is the only home of these facts: the tools and the guide read them from here.
 */
import type { PublishedLimit } from "../lib/published-limit";

/** The last ISO day of the last published year. Every later date is a prediction. */
export const NEPAL_LAST_PUBLISHED = "2027-04-13";

/** True when `iso` is past the last published year. `isAfterDate` is the library's. */
export const isPrediction = (
  isAfterDate: (date1: string, date2: string) => boolean,
  iso: string,
): boolean => isAfterDate(iso, NEPAL_LAST_PUBLISHED);

/** What a span of Bikram Sambat years rests on. */
type BikramEvidence = "rule" | "partly" | "official" | "prediction";

interface BikramBand {
  readonly from: number;
  readonly to: number;
  readonly evidence: BikramEvidence;
  /** The span in words, always in BS. */
  readonly label: string;
}

const band = (
  from: number,
  to: number,
  evidence: BikramEvidence,
): BikramBand => ({ from, to, evidence, label: `${from} to ${to} BS` });

export const BIKRAM_BANDS: readonly BikramBand[] = [
  band(2000, 2009, "rule"),
  band(2010, 2079, "partly"),
  band(2080, 2083, "official"),
  band(2084, 2179, "prediction"),
];

/** The months of each ten BS years, out of 120, that a date printed in a court judgment fits. */
export const COURT_DATED_MONTHS: readonly {
  readonly decade: number;
  readonly months: number;
}[] = [
  { decade: 2010, months: 112 },
  { decade: 2020, months: 120 },
  { decade: 2030, months: 120 },
  { decade: 2040, months: 90 },
  { decade: 2050, months: 52 },
  { decade: 2060, months: 53 },
  { decade: 2070, months: 54 },
];

/** A month whose published first day differs by one from the rebuilt rule's. */
interface PublishedStart {
  readonly year: number;
  readonly monthCode: string;
  /** The day the rebuilt rule alone gives. No library call returns it. */
  readonly byRule: string;
  readonly published: string;
  /** Court judgments that print it. */
  readonly sources: readonly string[];
}

const judgments = (...ids: number[]): string[] =>
  ids.map((id) => `https://nkp.gov.np/full_detail/${id}`);

export const PUBLISHED_STARTS: readonly PublishedStart[] = [
  {
    year: 2024,
    monthCode: "M04",
    byRule: "1967-07-17",
    published: "1967-07-16",
    sources: judgments(4452, 6531),
  },
  {
    year: 2035,
    monthCode: "M02",
    byRule: "1978-05-15",
    published: "1978-05-14",
    sources: judgments(6442, 5823, 6315),
  },
  {
    year: 2035,
    monthCode: "M10",
    byRule: "1979-01-14",
    published: "1979-01-15",
    sources: judgments(6500, 6503, 6492),
  },
  {
    year: 2046,
    monthCode: "M11",
    byRule: "1990-02-13",
    published: "1990-02-12",
    sources: judgments(2096, 6458, 2210),
  },
  {
    year: 2051,
    monthCode: "M04",
    byRule: "1994-07-17",
    published: "1994-07-16",
    sources: judgments(1568, 6830, 8152),
  },
  {
    year: 2066,
    monthCode: "M12",
    byRule: "2010-03-15",
    published: "2010-03-14",
    sources: judgments(3423, 3513, 131),
  },
  {
    year: 2073,
    monthCode: "M11",
    byRule: "2017-02-13",
    published: "2017-02-12",
    sources: judgments(8876, 9244, 9082),
  },
];

const holidays = (path: string, title: string) => ({
  title,
  href: `https://moha.gov.np/page/${path}`,
});

/** The notices and almanacs the months of 2080 to 2083 BS match. */
export const OFFICIAL_SOURCES = {
  notices: [
    holidays("public-holidays-for-2080", "Public holidays for 2080 BS"),
    holidays(
      "government-and-public-holidays-in-2081",
      "Public holidays in 2081 BS",
    ),
    holidays(
      "government-and-public-holidays-in-2082",
      "Public holidays in 2082 BS",
    ),
    holidays(
      "government-and-public-holidays-in-2083",
      "Public holidays in 2083 BS",
    ),
  ],
  almanacs: [
    {
      title: "Almanac of 2082 BS",
      href: "https://web.archive.org/web/20261019192106/https://npns.gov.np/pages/the-year-of-2082-bs-3/",
    },
    {
      title: "Almanac of 2083 BS",
      href: "https://web.archive.org/web/20261019130315/https://npns.gov.np/pages/panchanga-of-the-year-2083-5/",
    },
  ],
} as const;

/** The years a published calendar confirms; a page says a year outside them is computed. */
export const BIKRAM_SAMBAT_PUBLISHED: PublishedLimit = {
  firstYear: 2080,
  lastYear: 2083,
  yearLabel: "2083 BS",
  table: OFFICIAL_SOURCES.notices[3],
  rule: OFFICIAL_SOURCES.almanacs[1],
};

/** What is confirmed, and what is a prediction, as a page prints it. */
export const EVIDENCE_TEXT: readonly string[] = [
  "What is confirmed. The months of 2080 to 2083 match official notices and almanacs. For 2010 to 2079, dates printed in court judgments fit 601 of 840 months. The other 239 have no such date and rest on the rule and the unofficial tables that agree with it. So do most months before 2010.",
  "From 2027-04-14 every date is a prediction. Most unofficial tables give other month lengths for 2084. A published year that differs arrives in a new release of the library.",
];
