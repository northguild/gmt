/**
 * What The Days Before New Year says beside its lanes: the three plates, the sentence on
 * projected dates and the status sentence. Kit builders only.
 */
import {
  CALENDAR_NAMES,
  WIDEST_PROJECTION_LINE,
} from "~/data/zoroastrian-calendar";
import { type SafeHtml } from "~/widgets/builders";
import { hold } from "~/widgets/builders/hold";
import { SIGNAL_TEXT } from "~/widgets/families/holiday/signal-plates";
import { isoPlates } from "~/widgets/families/zoroastrian/variant-plates";
import { NO_DATE } from "./calendrical-text";
import {
  ALL_LINE,
  EMPTY_YEAR_LINE,
  LEAP_LINE,
  NOWHERE_LINE,
  TWICE_LINE,
  type DaysFacts,
} from "./days-before-new-year";
import { WIDEST_DATE } from "./widest-date";
import { lines, VARIANTS } from "./zoroastrian-reader";

/** The longest year the library reads, for the slots that say a year. */
const WIDEST_YEAR = -272634;

const LINE_SAMPLES = [
  ...VARIANTS.flatMap((v) => [
    LEAP_LINE(CALENDAR_NAMES[v], WIDEST_YEAR, WIDEST_DATE),
    TWICE_LINE(CALENDAR_NAMES[v], WIDEST_YEAR),
  ]),
  ALL_LINE(WIDEST_YEAR),
  NOWHERE_LINE(WIDEST_YEAR),
  EMPTY_YEAR_LINE,
  ...lines("ISO date"),
];

type Frame = Parameters<typeof isoPlates.frame>[0];

const countText = (count: number): string => `${count} days`;

/** The plates once there are rows to show. */
function answered(facts: DaysFacts): Frame {
  const counts = facts.rows.flatMap((row) =>
    row.gatha.length === 0 ? [] : [row.gatha.length],
  );
  return {
    plates: facts.rows.map((row) =>
      row.gatha.length === 0
        ? { top: NO_DATE, bottom: NO_DATE, state: "muted" as const }
        : {
            top: row.gatha[0]!.iso,
            bottom: countText(row.gatha.length),
            state: "live" as const,
          },
    ),
    ...(new Set(counts).size > 1 ? { differs: "bottom" as const } : {}),
    line: facts.line,
  };
}

/** The plates for a reading; `null` before the library has read anything. */
export function platesOf(facts: DaysFacts | null): Frame {
  const frame = isoPlates.unanswered(facts, SIGNAL_TEXT) ?? answered(facts!);
  return { ...frame, lineSamples: LINE_SAMPLES };
}

/** The held sentence on projected dates. */
export const projectionSlot = (text: string): SafeHtml =>
  hold(text, [WIDEST_PROJECTION_LINE]);

/** The status sentence: the year, each calendar's Gatha days and new year, and the line. */
export function summaryOf(facts: DaysFacts): string {
  if (facts.kind === "empty") return facts.line;
  if (facts.kind === "refused") {
    return "No signal. The library cannot read this year.";
  }
  const answers = facts.rows.map((row) => {
    const name = CALENDAR_NAMES[row.variant];
    return row.gatha.length === 0
      ? `${name}: ${NO_DATE}.`
      : `${name}: ${row.gatha.length} Gatha days from ${row.gatha[0]!.iso}, new year ${row.newYear}.`;
  });
  return `${facts.year}. ${answers.join(" ")} ${facts.line}`;
}
