/**
 * The words and calls Javanese Month Starts shares with its page tool: what the third row is
 * called, how many months agree, what a typed start moves and the calls behind a month.
 */
import { MONTHS } from "~/data/javanese-names";
import type { Call } from "./calendrical-text";
import type { CrescentState } from "./crescent-fields";
import { exampleOf, isChanged } from "./crescent-state";
import {
  agreement,
  MONTH_CODES,
  type JavaneseStartsFacts,
  type Move,
} from "./javanese-month-starts";

const OWN_RULE = "Yours, typed by you, computed";

/** What the third row is called: the example, or the reader's own values once one differs. */
export const ruleLabel = (criterion: CrescentState): string =>
  isChanged(criterion) ? OWN_RULE : `${exampleOf(criterion).label}, computed`;

const NO_PAIR =
  "No month has both an Asapon date and a date from the Islamic rule.";

export function agreementText(facts: JavaneseStartsFacts): string {
  const { same, both } = agreement(facts);
  if (both === 0) return NO_PAIR;
  const dated = both < MONTH_CODES.length ? " with both dates" : "";
  return `Asapon and the Islamic rule begin the same day in ${same} of ${both} months${dated}.`;
}

export const AGREEMENT_SIZERS = [
  NO_PAIR,
  "Asapon and the Islamic rule begin the same day in 11 of 11 months with both dates.",
];

const COMPUTED_SAME =
  "The start you typed is the computed one, so nothing moves.";
const NOTHING = {
  refused: "Not accepted, so nothing moves.",
  "not-a-date": "The text typed is no date, so nothing moves.",
  unread: "The typed start was not read, so nothing moves.",
} as const;

/** The changes named in full; the rest are counted. */
const NAMED = 3;

function moveText(
  facts: JavaneseStartsFacts,
  move: Move,
  typedMonth: string,
): string[] {
  const own = move.year === facts.year;
  const name = `${MONTHS.nameOf(move.code)}${own ? "" : ` ${move.year}`}`;
  /* The typed month's new first day is what the reader typed. */
  if (move.start !== null && !(own && move.code === typedMonth)) {
    return [`${name} moves to ${move.start}`];
  }
  return move.days === null ? [] : [`${name} then has ${move.days} days`];
}

/** What the typed start changes, `""` while nothing is typed. */
export function movesText(facts: JavaneseStartsFacts): string {
  const { typed } = facts;
  if (typed === null) return "";
  const { status } = typed.verdict;
  if (status === "computed") return COMPUTED_SAME;
  if (status !== "accepted") return status === "blank" ? "" : NOTHING[status];
  const all = facts.moves.flatMap((m) => moveText(facts, m, typed.month));
  if (all.length === 0) return "No other month moves.";
  const rest = all.length - NAMED;
  const parts =
    rest > 0
      ? [
          ...all.slice(0, NAMED),
          `${rest} more ${rest === 1 ? "month changes" : "months change"}`,
        ]
      : all;
  const last = parts.pop()!;
  return `${parts.length === 0 ? "" : `${parts.join(", ")}, and `}${last}.`;
}

export const MOVES_SIZERS = [
  COMPUTED_SAME,
  ...Object.values(NOTHING),
  "Dulkangidah 0000 moves to 0000-00-00, Dulkangidah 0000 moves to 0000-00-00, Jumadilakir then has 30 days, and 10 more months change.",
];

/** The calls behind the month shown: its own, and those that judged a date typed for it. */
export function monthCalls(
  facts: JavaneseStartsFacts | null,
  code: string,
): Call[] {
  if (facts === null) return [];
  const own = facts.months.find((m) => m.code === code)?.calls ?? [];
  const judged = facts.typed?.month === code ? facts.typed.calls : [];
  const all = [...own, ...judged, ...facts.problemCalls];
  return [...new Map(all.map((c) => [JSON.stringify(c), c])).values()];
}
