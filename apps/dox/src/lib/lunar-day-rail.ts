/**
 * One calendar's lunar days as a rail: each lunar day in turn with the civil days that carry it,
 * and a node with none for each number the calendar skips. No DOM and no date is worked out here.
 */
import type { nepalSambatReading } from "./lunisolar-reading";

export type LunarDay = NonNullable<ReturnType<typeof nepalSambatReading>>;

/** A civil day with both readings of it. */
export interface RailDay {
  readonly iso: string;
  readonly india: LunarDay;
  readonly nepal: LunarDay;
  readonly prediction: boolean;
}

/** One lunar day on a rail, with the civil days that carry it: none where it is skipped. */
export interface RailNode {
  readonly half: LunarDay["half"];
  readonly day: number;
  readonly feet: readonly string[];
  readonly prediction: boolean;
}

/** A half holds fifteen lunar days, so the two halves are places 0 to 29. */
const HALF_DAYS = 15;
const PLACES = 2 * HALF_DAYS;
const placeOf = (d: LunarDay): number =>
  (d.half === "bright" ? 0 : HALF_DAYS) + d.day - 1;

const nodeAt = (
  place: number,
  feet: readonly string[],
  prediction: boolean,
): RailNode => ({
  half: place < HALF_DAYS ? "bright" : "dark",
  day: (place % HALF_DAYS) + 1,
  feet,
  prediction,
});

/**
 * One calendar's lunar days over the civil `days`, in order, with a node of no civil day for each
 * number it skips. `before` and `after` are its readings of the civil days either side, so a
 * number skipped at the start or the end of a month is on the rail too.
 */
export function railOf(
  days: readonly RailDay[],
  side: "india" | "nepal",
  before: LunarDay | null,
  after: LunarDay | null,
): RailNode[] {
  const predicted = (d: RailDay) => side === "nepal" && d.prediction;
  const groups: { place: number; feet: string[]; prediction: boolean }[] = [];
  for (const day of days) {
    const place = placeOf(day[side]);
    const last = groups.at(-1);
    if (last?.place === place) last.feet.push(day.iso);
    else {
      groups.push({ place, feet: [day.iso], prediction: predicted(day) });
    }
  }
  const rail: RailNode[] = [];
  const skipped = (from: number, to: number, prediction: boolean): void => {
    for (let p = from; p !== to; p = (p + 1) % PLACES) {
      rail.push(nodeAt(p, [], prediction));
    }
  };
  const first = groups[0]!;
  if (before !== null && placeOf(before) !== first.place) {
    // Only from the new month's first day: what is missing before it closed the month before.
    const from = placeOf(before) > first.place ? 0 : placeOf(before) + 1;
    skipped(from, first.place, first.prediction);
  }
  groups.forEach((group, i) => {
    rail.push(nodeAt(group.place, group.feet, group.prediction));
    const next = groups[i + 1];
    if (next !== undefined) {
      skipped((group.place + 1) % PLACES, next.place, group.prediction);
    }
  });
  const end = groups.at(-1)!;
  if (after !== null && placeOf(after) !== end.place) {
    const to = placeOf(after) < end.place ? 0 : placeOf(after);
    skipped((end.place + 1) % PLACES, to, end.prediction);
  }
  return rail;
}
