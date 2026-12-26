/**
 * The short lines that say how sure the Bikram Sambat Date Check's answer is, each a shorter form
 * of `EVIDENCE_TEXT`. Every number in them comes from `data/nepal-evidence.ts`. No DOM.
 */
import {
  BIKRAM_BANDS,
  COURT_DATED_MONTHS,
  PUBLISHED_STARTS,
} from "~/data/nepal-evidence";

export type BikramBand = (typeof BIKRAM_BANDS)[number];

/** The months of ten years, which a count of dated months is out of. */
export const MONTHS_IN_TEN_YEARS = 12 * 10;

export const bandOfYear = (year: number): BikramBand | undefined =>
  BIKRAM_BANDS.find((band) => year >= band.from && year <= band.to);

/** The dated months of the ten years `year` is in; `undefined` outside the counted years. */
const countOfYear = (year: number) =>
  COURT_DATED_MONTHS.find(({ decade }) => year >= decade && year < decade + 10);

/** The dated months of every counted decade, and how many months they have. */
export const COURT_TOTAL = {
  months: COURT_DATED_MONTHS.reduce((sum, { months }) => sum + months, 0),
  of: COURT_DATED_MONTHS.length * MONTHS_IN_TEN_YEARS,
};

export const RULE_LINE =
  "Rests on the rule and on the unofficial tables that agree with it.";
const OFFICIAL_LINE =
  "Official: the months of this year match official notices and almanacs.";
const PREDICTION_LINE =
  "Prediction: no official calendar for this year is in the library.";

const partlyLine = (decade: number, months: number): string =>
  `Partly confirmed: in ${decade} to ${decade + 9} BS, ${months} of ${MONTHS_IN_TEN_YEARS} months fit a date printed in a court judgment.`;

/** The evidence line of a BS year; `""` for a year in no band. */
export function bandLine(year: number): string {
  const band = bandOfYear(year);
  switch (band?.evidence) {
    case undefined:
      return "";
    case "rule":
      return RULE_LINE;
    case "official":
      return OFFICIAL_LINE;
    case "prediction":
      return PREDICTION_LINE;
    case "partly": {
      const { decade, months } = countOfYear(year)!;
      return partlyLine(decade, months);
    }
  }
}

/** The month whose start follows a published date, or `undefined`. */
export const publishedStartOf = (year: number, monthCode: string) =>
  PUBLISHED_STARTS.find(
    (start) => start.year === year && start.monthCode === monthCode,
  );

export const publishedLine = (start: {
  published: string;
  byRule: string;
}): string =>
  `This month starts on its published date, ${start.published}. The rule gives ${start.byRule}.`;

/** What the second line says where the shown month is not one of the published starts. */
export const PUBLISHED_STARTS_LINE = `${PUBLISHED_STARTS.length} months from ${PUBLISHED_STARTS[0]!.year} to ${PUBLISHED_STARTS.at(-1)!.year} BS start on a published date that is a day from the rule's.`;

/** Every evidence line, for a slot that holds the longest. */
export const BAND_LINE_SAMPLES: readonly string[] = [
  RULE_LINE,
  OFFICIAL_LINE,
  PREDICTION_LINE,
  ...COURT_DATED_MONTHS.map(({ decade, months }) => partlyLine(decade, months)),
];

export const PUBLISHED_LINE_SAMPLES: readonly string[] = [
  PUBLISHED_STARTS_LINE,
  ...PUBLISHED_STARTS.map(publishedLine),
];
