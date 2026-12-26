/**
 * Birthday by Sunrise's figure: two civil days as eight quarter days, a lane of ISO dates that turn
 * at midnight over a lane of Zoroastrian days that turn at sunrise, and the birth in the part the
 * reader picked. The earlier date is always on the left, so the choice moves only the mark and the
 * run that holds it. A sketch: no time of sunrise is worked out. No library call.
 */
import {
  tickedAxis,
  type LaneSpec,
} from "~/widgets/families/calendrical/lanes-pager";
import {
  along,
  monthLane,
  type LaneRun,
} from "~/widgets/families/calendrical/month-lane";
import type { BirthdayFacts, Sunrise } from "./birthday-by-sunrise";
import { NO_DATE } from "./calendrical-text";

/** Quarter days across the two civil days; midnight falls at 0, 4 and 8, sunrise at 2 and 6. */
const QUARTERS = 8;

const BIRTH_WORDS = "Your birth";
const HELD_WORDS = "holds your birth";

/** The quarter the birth is drawn in, and the run of the Zoroastrian lane that holds it. */
const BIRTH: Record<Sunrise, { quarter: number; run: number }> = {
  before: { quarter: 4, run: 1 },
  after: { quarter: 6, run: 2 },
};

/** `MM-DD` of an ISO date, short enough to stand on its run. */
const monthDayOf = (iso: string): string =>
  iso === "" ? "" : iso.slice(-"MM-DD".length);

interface Run extends LaneRun {
  label: string;
}

const run = (from: number, to: number, text: string, label: string): Run => ({
  from,
  to,
  text,
  label,
});

function isoRuns(before: string, typed: string): Run[] {
  const nameOf = (iso: string): string => `ISO date ${iso || NO_DATE}`;
  return [run(0, 3, before, nameOf(before)), run(4, 7, typed, nameOf(typed))];
}

function zoroastrianRuns(before: string, typed: string): Run[] {
  const begun = (iso: string): string =>
    iso === ""
      ? `the day before, ${NO_DATE}`
      : `the day that began at sunrise on ${iso}`;
  return [
    run(0, 1, "", "the end of the day before that"),
    run(2, 5, monthDayOf(before), begun(before)),
    run(6, 7, monthDayOf(typed), begun(typed)),
  ];
}

/** The two lanes of a reading; runs with no dates until the library has read one. */
export function figureLanes(facts: BirthdayFacts | null): LaneSpec[] {
  const read = facts?.kind === "read" ? facts : null;
  const before = read?.before ?? "";
  const typed = read?.state.date ?? "";
  const birth = read === null ? null : BIRTH[read.state.sunrise];
  const blank = (runs: Run[]): Run[] =>
    runs.map((r) => (read === null ? { ...r, text: "", label: "no date" } : r));
  const shared = { days: QUARTERS, under: true } as const;
  return [
    monthLane<Run>({
      ...shared,
      row: "iso",
      label: "ISO date",
      runs: blank(isoRuns(before, typed)),
      at: null,
      markOf: (r, i) => ({ label: r.label, series: i === 0 ? 1 : 3 }),
    }),
    monthLane<Run>({
      ...shared,
      row: "zoroastrian",
      label: "Zoroastrian day",
      runs: blank(zoroastrianRuns(before, typed)),
      at: birth?.quarter ?? null,
      atLabel: BIRTH_WORDS,
      markOf: (r, i) =>
        i === birth?.run
          ? { label: `${r.label}, ${HELD_WORDS}`, series: 2 }
          : { label: r.label, series: 4, pattern: "outline" },
    }),
  ];
}

/** The scale under the lanes: no clock time. A narrow panel thins "Midnight" first. */
export const FIGURE_AXIS = tickedAxis(
  ["Midnight", "Sunrise", "Midnight", "Sunrise", "Midnight"].map(
    (label, i) => ({
      at: along(2 * i, QUARTERS),
      label,
      ...(label === "Sunrise" ? { fixed: true as const } : {}),
    }),
  ),
);
