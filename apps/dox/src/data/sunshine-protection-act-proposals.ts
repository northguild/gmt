import { diffDate } from "@northguild/gmt/plain/calculate";
import { formatDate } from "@northguild/gmt/plain/format";
import type { KeyPart } from "./clock-change-text";
import { cite, type SourceId } from "./sunshine-protection-act-sources";

export type Position =
  | "standard-all-year"
  | "daylight-if-allowed"
  | "standard-proposed";

/**
 * The states a daylight row waits on: at least `need` of `among` (postal codes) must do the same.
 * `among` is empty when the state's text names no list (Colorado: "other Mountain-time states").
 */
interface WaitsOn {
  need: number;
  among: readonly string[];
}

/** A state law for daylight time all year, if federal law allows it. */
interface DaylightRow {
  kind: "adopted";
  /** The state's postal code, as in `state-boundaries-us.json`. */
  postal: string;
  position: "daylight-if-allowed";
  measure: "law";
  /** The year the law was adopted. */
  year: number;
  /** What else must happen first, as effects; null when federal law alone is the premise. */
  condition: string | null;
  /** The states the law waits on; null when it waits on no other state. */
  waitsOn: WaitsOn | null;
  source: SourceId;
}

/** A state on standard time all year already, or one that proposed it. */
interface StandardRow {
  kind: "adopted";
  postal: string;
  position: "standard-all-year" | "standard-proposed";
  measure: "law" | "resolution";
  year: number;
  /** A fact about the place the pin states beside the position; null when there is none. */
  note: string | null;
  source: SourceId;
}

interface TerritoryRow {
  kind: "territory";
  postal: string;
  position: "standard-all-year";
  source: SourceId;
}

export type StateRow = DaylightRow | StandardRow | TerritoryRow;

/** The day the facts below were checked (a PlainDate string). */
export const PROPOSALS_CHECKED = "2026-11-13";

/** The day the national session these facts describe ends (a PlainDate string). */
export const SESSION_ENDS = "2027-01-03";

/** `2026-11-13` as `13 November 2026`, written by the library. */
export function longDate(plainDate: string): string {
  return formatDate(plainDate, "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const daylight = (
  postal: string,
  year: number,
  condition: string | null = null,
  waitsOn: WaitsOn | null = null,
): StateRow => ({
  kind: "adopted",
  postal,
  position: "daylight-if-allowed",
  measure: "law",
  year,
  condition,
  waitsOn,
  source: "lawStates",
});

const territory = (postal: string): StateRow => ({
  kind: "territory",
  postal,
  position: "standard-all-year",
  source: "lawStandard",
});

const WEST_UT = ["AZ", "CA", "CO", "ID", "MT", "NV", "NM", "OR", "WA", "WY"];
const WEST_WY = ["CO", "ID", "MT", "NE", "ND", "SD", "UT", "WY"];
const WEST_MT = ["ID", "MT", "ND", "SD", "UT", "WY"];

export const STATES: readonly StateRow[] = [
  // Daylight time all year, if federal law allows it. A row with no condition waits on federal
  // law alone. A row with a condition states its own route, which is not always a change in
  // federal law (Delaware: a move to Atlantic time; Montana: either).
  daylight("FL", 2018),
  daylight(
    "DE",
    2019,
    "only if New York, Pennsylvania, New Jersey and Maryland do the same, and only if the state is moved to Atlantic time",
    { need: 4, among: ["NY", "PA", "NJ", "MD"] },
  ),
  daylight("ME", 2019),
  daylight(
    "OR",
    2019,
    "only if California and Washington both do the same. Not the part of the state on Mountain time. Lapses if not in force by 1 December 2029",
    { need: 2, among: ["CA", "WA"] },
  ),
  daylight(
    "TN",
    2019,
    "only after the state certifies the change and confirms it by a further vote",
  ),
  daylight("WA", 2019),
  daylight(
    "ID",
    2020,
    "only the part of the state on Pacific time, and only once Washington changes",
    { need: 1, among: ["WA"] },
  ),
  daylight("LA", 2020),
  daylight("SC", 2020),
  daylight(
    "UT",
    2020,
    "only if at least four other western states do the same",
    { need: 4, among: WEST_UT },
  ),
  daylight(
    "WY",
    2020,
    "only if at least four western states, Wyoming included, do the same",
    { need: 4, among: WEST_WY },
  ),
  daylight("AL", 2021),
  daylight("GA", 2021),
  daylight("MN", 2021),
  daylight("MS", 2021),
  daylight(
    "MT",
    2021,
    "only if at least four western states, Montana included, do the same, and either federal law changes or the state is moved to Central time",
    { need: 4, among: WEST_MT },
  ),
  daylight(
    "CO",
    2022,
    "only if at least four other Mountain-time states do the same",
    { need: 4, among: [] },
  ),
  daylight("OK", 2024),
  daylight("TX", 2025),

  // Standard time all year already, by the tz data.
  {
    kind: "adopted",
    postal: "AZ",
    position: "standard-all-year",
    measure: "law",
    year: 1968,
    note: "The Navajo Nation, in the north-east, keeps daylight time.",
    source: "lawStandard",
  },
  {
    kind: "adopted",
    postal: "HI",
    position: "standard-all-year",
    measure: "law",
    year: 1967,
    note: null,
    source: "lawStandard",
  },
  territory("PR"),
  territory("VI"),
  territory("GU"),
  territory("MP"),
  territory("AS"),

  // Standard time all year proposed.
  {
    kind: "adopted",
    postal: "CA",
    position: "standard-proposed",
    measure: "resolution",
    year: 2026,
    note: "A resolution states the health case for standard time all year. Proposals to make it law passed neither chamber. In 2018 voters let the state change its daylight time by a two-thirds vote once federal law allows it, such as by keeping daylight time all year.",
    source: "lawCalifornia",
  },
];

/** A line of effects and the research notes it rests on. */
const effect = (text: string, source: SourceId): KeyPart[] => [
  `${text} (see `,
  cite(source),
  ")",
];

/** The national proposal, in effects only. */
export const NATIONAL: { effects: readonly (readonly KeyPart[])[] } = {
  effects: [
    effect(
      "End the twice-yearly change and keep every zone one hour later than its standard time today, all year.",
      "lawNational",
    ),
    effect(
      "Start on the day it becomes law. It sets no later start date.",
      "lawNational",
    ),
    effect(
      "A state or area that was already on standard time all year before the day it becomes law could keep its current time.",
      "lawNational",
    ),
    effect(
      `As of ${longDate(PROPOSALS_CHECKED)} it had passed one chamber and was waiting in a committee of the other.`,
      "lawNational",
    ),
  ],
};

/** The heading of the other national proposals, on the page and in its Markdown twin. */
export const OTHER_NATIONAL_HEADING = "Other national proposals";

/** The other national proposals of the same session, one paragraph each, in effects only. */
export const OTHER_NATIONAL: readonly (readonly KeyPart[])[] = [
  effect(
    `Let each state choose, by its own law, to keep the time one hour later all year, for the whole state or for its part in one time zone. Everywhere else the twice-yearly change goes on. Two proposals say this. As of ${longDate(PROPOSALS_CHECKED)} both were waiting in a committee of the chamber they were put to.`,
    "lawOther",
  ),
  effect(
    `End the twice-yearly change and keep standard time all year, from the first Sunday of November after the day it becomes law. A state could choose, by its own law, to keep the time one hour later, all year or for part of it, for the whole state or for its part in one time zone. As of ${longDate(PROPOSALS_CHECKED)} it was waiting in a committee of the chamber it was put to.`,
    "lawOther",
  ),
];

/** The 56 postal codes of the places the map draws: the 50 states, DC and five territories. */
export const STATE_CODES: readonly string[] = [
  "AK",
  "AL",
  "AR",
  "AS",
  "AZ",
  "CA",
  "CO",
  "CT",
  "DC",
  "DE",
  "FL",
  "GA",
  "GU",
  "HI",
  "IA",
  "ID",
  "IL",
  "IN",
  "KS",
  "KY",
  "LA",
  "MA",
  "MD",
  "ME",
  "MI",
  "MN",
  "MO",
  "MP",
  "MS",
  "MT",
  "NC",
  "ND",
  "NE",
  "NH",
  "NJ",
  "NM",
  "NV",
  "NY",
  "OH",
  "OK",
  "OR",
  "PA",
  "PR",
  "RI",
  "SC",
  "SD",
  "TN",
  "TX",
  "UT",
  "VA",
  "VI",
  "VT",
  "WA",
  "WI",
  "WV",
  "WY",
];

/** Whole days from `PROPOSALS_CHECKED` to `SESSION_ENDS`: from that age on, the session has ended. */
const DAYS_TO_SESSION_END = diffDate(PROPOSALS_CHECKED, SESSION_ENDS, "days");

/** The age words for an age of `days`. */
function ageText(days: number): string {
  const age =
    days === 0 ? "today" : `${days} ${days === 1 ? "day" : "days"} ago`;
  return typeof DAYS_TO_SESSION_END === "number" && days >= DAYS_TO_SESSION_END
    ? `${age}. The national session this describes ended on ${longDate(SESSION_ENDS)}. Positions may have changed since.`
    : age;
}

/**
 * How old the data is, as words that follow "Last checked on 13 November 2026,": "today" or
 * "30 days ago". On or after `SESSION_ENDS` it adds a sentence saying the session ended.
 * `today` is a PlainDate string, so a test fixes it.
 */
export function ageWords(today: string): string {
  const raw = diffDate(PROPOSALS_CHECKED, today, "days");
  return ageText(typeof raw === "number" && raw > 0 ? raw : 0);
}

/**
 * The widest texts `ageWords` gives: on the last day of the session, and after it with five
 * digits of days (figures are tabular, so any five-digit count is as wide). A line that shows the
 * age stacks these, hidden, in its own cell, so the age arriving or the session ending never grows
 * it.
 */
export const AGE_WORDS_HELD: readonly string[] =
  typeof DAYS_TO_SESSION_END === "number"
    ? [ageText(DAYS_TO_SESSION_END - 1), ageText(99_999)]
    : [];

/** The legend class of a state or territory, as the Proposals map groups them. */
export type ProposalKind =
  | "standard-all-year"
  | "daylight-if-allowed"
  | "daylight-conditional"
  | "standard-proposed"
  | "no-position";

/** The words of each Proposals legend class: the legend, the pin and the sources line. */
export const PROPOSAL_WORDS: Readonly<Record<ProposalKind, string>> = {
  "standard-all-year": "Already on standard time all year",
  "daylight-if-allowed": "Daylight time all year if federal law changes",
  "daylight-conditional":
    "Daylight time all year, only if the state's conditions are met",
  "standard-proposed": "Standard time all year proposed",
  "no-position": "No adopted position",
};
