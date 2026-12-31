/**
 * The Bikram Sambat Date Check's chart: the evidence bands on one line of years, their key, and the
 * page behind each band. Kit builders only; no library call.
 */
import {
  BIKRAM_BANDS,
  COURT_DATED_MONTHS,
  EVIDENCE_TEXT,
  OFFICIAL_SOURCES,
  PUBLISHED_STARTS,
} from "~/data/nepal-evidence";
import { BIKRAM_SAMBAT_MONTHS } from "~/data/nepal-calendars";
import { html, sourceLink, type SafeHtml } from "~/widgets/builders";
import { disclosure } from "~/widgets/builders/disclosure";
import {
  laneChart,
  tickedAxis,
  type LanesPagerContent,
  type LaneSpec,
  type PageSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import { yearTable } from "~/widgets/families/yearly/year-rows";
import styles from "~/widgets/tools/bikram-sambat-date-check.module.css";
import { YEAR_BOUNDS } from "./bikram-sambat-date-check";
import {
  bandOfYear,
  COURT_TOTAL,
  MONTHS_IN_TEN_YEARS,
  RULE_LINE,
  type BikramBand,
} from "./bikram-sambat-date-check-evidence";

/** The pattern that stands for each kind of evidence, beside its words and on its lane. */
export const PATTERNS = {
  rule: "outline",
  partly: "hatch",
  official: "solid",
  prediction: "dotted",
} as const;

export const bandRow = (band: BikramBand): string => `band-${band.evidence}`;

const YEARS = YEAR_BOUNDS.max - YEAR_BOUNDS.min + 1;
const along = (year: number): number => (year - YEAR_BOUNDS.min) / YEARS;
const AXIS_YEARS = [YEAR_BOUNDS.min, 2040, 2080, 2120, YEAR_BOUNDS.max];

const BAND_WORDS = {
  rule: "rests on the rule and the unofficial tables",
  partly: "partly confirmed",
  official: "official",
  prediction: "prediction",
} as const;

function bandLane(band: BikramBand, chosen: number | null): LaneSpec {
  const own = chosen !== null && bandOfYear(chosen) === band;
  return {
    row: bandRow(band),
    label: band.label,
    marks: [
      {
        label: `${band.label}, ${BAND_WORDS[band.evidence]}`,
        at: along(band.from),
        span: along(band.to + 1) - along(band.from),
        pattern: PATTERNS[band.evidence],
      },
      ...(chosen === null
        ? []
        : [
            {
              label: `The chosen year, ${chosen}`,
              at: along(chosen + 0.5),
              ...(own ? { emphasis: true } : { shape: "link" as const }),
            },
          ]),
    ],
    values: [],
  };
}

const paragraphs = (...texts: readonly string[]): SafeHtml =>
  html`<div class="${styles.page}">${texts.map((text) => html`<p>${text}</p>`)}</div>`;

const RULE_PAGE = paragraphs(
  RULE_LINE,
  "No official text that states the rule the library follows was found.",
);

/** The counts are drawn on a scale of 120 months, with room after a full bar for its count. */
const BAR_END = 0.55;

const DECADE_LANES: readonly LaneSpec[] = COURT_DATED_MONTHS.map(
  ({ decade, months }) => {
    const share = (months / MONTHS_IN_TEN_YEARS) * BAR_END;
    return {
      row: `decade-${decade}`,
      label: `${decade} to ${decade + 9}`,
      marks: [
        {
          label: `${decade} to ${decade + 9} BS, ${months} of ${MONTHS_IN_TEN_YEARS} months`,
          at: 0,
          span: share,
          pattern: "hatch",
        },
      ],
      values: [
        {
          text: `${months} of ${MONTHS_IN_TEN_YEARS}`,
          at: share + 0.01,
          from: true,
          keep: true,
        },
      ],
    };
  },
);

const DECADE_AXIS = tickedAxis(
  [0, 60, MONTHS_IN_TEN_YEARS].map((months) => ({
    at: (months / MONTHS_IN_TEN_YEARS) * BAR_END,
    label: String(months),
  })),
);

/** A court's decision by its number, which is all a link says of it. */
const decisionOf = (href: string): SafeHtml =>
  sourceLink({
    href,
    body: html`Decision ${href.slice(href.lastIndexOf("/") + 1)}`,
  });

function startsTable(): SafeHtml {
  return yearTable<"month" | "sources">({
    caption: "Published starts beside the rule",
    columns: [
      {
        key: "month",
        header: "Month and its two starts",
        align: "start",
        numeric: true,
      },
      { key: "sources", header: "Decisions", align: "start", numeric: false },
    ],
    rows: PUBLISHED_STARTS.map((start) => ({
      month: html`<span class="${styles.stack}"
        ><span>${start.year} ${BIKRAM_SAMBAT_MONTHS.nameOf(start.monthCode)}</span
        ><span>Published <span class="${styles.whole}">${start.published}</span></span
        ><span>Rule <span class="${styles.whole}">${start.byRule}</span></span></span
      >`,
      sources: html`<span class="${styles.stack}"
        >${start.sources.map((href) => html`<span>${decisionOf(href)}</span>`)}</span
      >`,
    })),
    rowHeader: "month",
    widths: ["55%", null],
  });
}

/** The published starts, under the pager: a list opened by its own button, never a scroll box. */
export const startsDisclosure = (id: string): SafeHtml =>
  disclosure({
    id,
    label: "Months that start a day from the rule",
    children: startsTable(),
    flow: true,
  });

function partlyPage(id: string): SafeHtml {
  return html`<div class="${styles.page}">${laneChart({ id: `${id}-decades`, lanes: DECADE_LANES, axis: DECADE_AXIS, compact: true })}
    <p>${`${COURT_TOTAL.months} of ${COURT_TOTAL.of} months fit a date printed in a court judgment.`}</p>
    <p>The count is for ten years at a time. It does not say which months.</p>
    <p>A month with one fitting date is supported, not proved.</p></div>`;
}

function officialPage(): SafeHtml {
  const sources = [...OFFICIAL_SOURCES.notices, ...OFFICIAL_SOURCES.almanacs];
  return html`<div class="${styles.page}"><p>The months of these years match official notices and almanacs.</p>
    <ul>${sources.map((s) => html`<li>${sourceLink({ href: s.href, body: s.title })}</li>`)}</ul></div>`;
}

const PREDICTION_PAGE = paragraphs(
  EVIDENCE_TEXT[1]!,
  "Compare it with the official calendar when that year is published.",
);

function pageOf(band: BikramBand, id: string): PageSpec {
  const body = {
    rule: () => RULE_PAGE,
    partly: () => partlyPage(id),
    official: officialPage,
    prediction: () => PREDICTION_PAGE,
  }[band.evidence]();
  return { row: bandRow(band), label: band.label, body };
}

/** The lanes and pages; `chosen` is the BS year marked across them, `null` before one is read. */
export function lanesContent(
  chosen: number | null,
  id: string,
): LanesPagerContent {
  return {
    axis: tickedAxis(
      AXIS_YEARS.map((year) => ({ at: along(year), label: String(year) })),
    ),
    lanes: BIKRAM_BANDS.map((band) => bandLane(band, chosen)),
    pages: BIKRAM_BANDS.map((band) => pageOf(band, id)),
  };
}

export const KEY_ITEMS = [
  { series: 1, pattern: "outline", words: "Rule and unofficial tables" },
  { series: 1, pattern: "hatch", words: "Partly confirmed" },
  { series: 1, pattern: "solid", words: "Official" },
  { series: 1, pattern: "dotted", words: "Prediction" },
] as const;
