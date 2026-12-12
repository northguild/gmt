/**
 * The research on the clock changes that the Sunshine Protection Act page reports: one row for
 * each source, as that source words it, and the position it takes (`stance`, read from its
 * finding, never worked out at draw time). The research card counts the sources by position
 * (`researchBlocks`); the research figure (`researchFigure`) hands every row to the stance chart,
 * which shows all of them at once, so a printed page loses none; the Markdown twin prints the same
 * rows as a table with a Position column. Each position keeps one series colour on the card's
 * plates and the table's markers, so the plates key the table. Every claim links its source (`paper`, and `more`).
 */
import type { FigureVisual, ImplicationFigure } from "./clock-change-figure";
import { captionParts } from "./clock-change-implication-text";
import type { KeyBlock, KeyPart } from "./clock-change-text";
import { cite, SOURCE, type SourceId } from "./sunshine-protection-act-sources";

/** The positions a source can take, left to right in the chart. */
export const STANCES = [
  "Standard time all year",
  "Stop the changes",
  "Daylight time all year",
  "Mixed or limited evidence",
] as const;

type Stance = (typeof STANCES)[number];

/** Each position's place in `STANCES`, which is also its series colour on the card and the table. */
const STANCE_INDEX: Readonly<Record<Stance, 0 | 1 | 2 | 3>> = {
  "Standard time all year": 0,
  "Stop the changes": 1,
  "Daylight time all year": 2,
  "Mixed or limited evidence": 3,
};

interface Study {
  source: string;
  what: string;
  finding: string;
  /** The paper or page the source's name links. */
  paper: SourceId;
  /** Links after the finding, for a source with more than one. */
  more?: KeyPart[];
  stance: Stance;
}

export const STUDIES: readonly Study[] = [
  {
    source: "Society for Research on Biological Rhythms",
    what: "An international body of scientists",
    finding:
      "Prefers standard time all year to either switching or daylight time all year.",
    paper: "srbr",
    stance: "Standard time all year",
  },
  {
    source: "2026 review",
    what: "157 studies from 36 countries",
    finding:
      "Linked the spring change to harm and daylight time in summer to fewer deaths and crashes. It called the evidence limited.",
    paper: "review2026",
    stance: "Mixed or limited evidence",
  },
  {
    source: "European Commission",
    what: "A 2018 public consultation, around 4.6 million replies",
    finding:
      "84% wanted the changes to end. EU member states have not agreed a position, so the changes continue.",
    paper: "ecSummertime",
    more: [" See ", cite("euPosition"), "."],
    stance: "Stop the changes",
  },
  {
    source: "Three European and international sleep and rhythm societies",
    what: "A joint letter to the European Commission, 2019",
    finding:
      "Said standard time all year is the best option for public health.",
    paper: "esrsLetter",
    more: [" Also at ", cite("esrsLetterArchive"), "."],
    stance: "Standard time all year",
  },
  {
    source: "American Academy of Sleep Medicine",
    what: "A United States medical academy",
    finding: "Calls for standard time all year.",
    paper: "aasm",
    stance: "Standard time all year",
  },
  {
    source: "Crash study",
    what: "732,835 fatal US crashes, 1996 to 2017",
    finding:
      "Fatal crashes rose 6% after the spring change. The rise was larger in the morning and in the west of each zone.",
    paper: "crashStudy",
    stance: "Mixed or limited evidence",
  },
];

/** The research as a table: every source at once, its position named beside a coloured marker. */
function healthStances(): FigureVisual {
  return {
    kind: "stances",
    caption: "Sleep and safety research on the clock changes, by position",
    stances: STANCES,
    rows: STUDIES.map((study) => ({
      name: { link: study.source, href: SOURCE[study.paper].href },
      what: study.what,
      finding: [study.finding, ...(study.more ?? [])],
      stance: STANCE_INDEX[study.stance],
    })),
  };
}

/** How many of the sources take each position, in the order of `STANCES`. */
export const stanceCounts = (): number[] =>
  STANCES.map(
    (stance) => STUDIES.filter((study) => study.stance === stance).length,
  );

const sources = (n: number): string => (n === 1 ? "1 source" : `${n} sources`);

/** The series colour of each position's plate: the table's marker for that position matches. */
const PLATE_SERIES = [1, 2, 3, 4] as const;

/** The research card: how many sources take each position, and the review that finds both ways. */
export function researchBlocks(): KeyBlock[] {
  const counts = stanceCounts();
  return [
    {
      kind: "visual",
      visual: {
        kind: "plates",
        label: "The sources in the table below, by position",
        plates: STANCES.map((stance, i) => ({
          caption: stance,
          value: String(counts[i] ?? 0),
          lines: [],
          series: PLATE_SERIES[STANCE_INDEX[stance]],
        })),
      },
    },
    {
      kind: "p",
      parts: [
        `The table below gives the finding of each of the ${sources(STUDIES.length)}. A 2026 review of 157 studies from 36 countries found effects in both directions by season, on limited evidence (see `,
        cite("review2026"),
        ").",
      ],
    },
  ];
}

/** The research figure: every source in one table, under the position it takes. */
export function researchFigure(): ImplicationFigure {
  const counts = stanceCounts();
  const standard = counts[STANCES.indexOf("Standard time all year")] ?? 0;
  const daylight = counts[STANCES.indexOf("Daylight time all year")] ?? 0;
  return {
    id: "sunshine-research",
    heading: "Research, source by source",
    takeaway: [
      {
        strong: `${standard} of ${sources(STUDIES.length)} favour standard time all year.`,
      },
      daylight === 0
        ? " None favours daylight time all year."
        : ` ${sources(daylight)} ${daylight === 1 ? "favours" : "favour"} daylight time all year.`,
    ],
    visuals: [healthStances()],
    details: [],
    sources: ["Each source’s name links its paper or page."],
    caption: captionParts(
      "Each position is read from the source’s own finding.",
      [],
    ),
  };
}
