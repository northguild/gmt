/**
 * The research on the clock changes that the Sunshine Protection Act page reports: one row for
 * each source, as that source words it, and the position it takes (`stance`, read from its
 * finding, never worked out at draw time). `healthStances` hands the rows to the stance chart,
 * which shows all of them at once, so a printed page loses none; the Markdown twin prints the same
 * rows as a table with a Stance column. Every claim links its source (`paper`, and `more`).
 */
import type { FigureVisual } from "./clock-change-figure";
import type { KeyPart } from "./clock-change-text";
import { cite, SOURCE, type SourceId } from "./sunshine-protection-act-sources";

/** The positions a source can take, left to right in the chart. */
export const STANCES = [
  "Standard time all year",
  "Stop the changes",
  "Daylight time all year",
  "Mixed or limited evidence",
] as const;

type Stance = (typeof STANCES)[number];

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
    what: "732,835 US crashes, 1996 to 2017",
    finding:
      "Fatal crashes rose 6% after the spring change. The rise was larger in the morning and in the west of each zone.",
    paper: "crashStudy",
    stance: "Mixed or limited evidence",
  },
];

/** The research as a stance chart: every source at once, a marker under its position. */
export function healthStances(): FigureVisual {
  return {
    kind: "stances",
    caption: "Sleep and safety research on the clock changes, by position",
    stances: [...STANCES],
    rows: STUDIES.map((study) => ({
      name: { link: study.source, href: SOURCE[study.paper].href },
      what: study.what,
      finding: [study.finding, ...(study.more ?? [])],
      stance: STANCES.indexOf(study.stance),
    })),
  };
}
