/**
 * The Calendar Round Finder's lanes: where a date sits on the window's axis, every match of one
 * cycle inside the window, and the days between the latest two. Pure, no DOM.
 */
import type { CalendricalCall } from "./calendrical-adapter-types";
import type { FinderWindow, LaneMatch, Lookup } from "./calendar-round-finder";
import { printedCall } from "./call-probes";
import { daysBetween } from "./maya-calls";
import type { MayaLib } from "./maya-lib";

/** Where a day sits on the window's axis, 0 at `from` and 1 at `to`. */
export function placeOf(lib: MayaLib, w: FinderWindow, iso: string): number {
  const days = daysBetween(lib, w.from, iso).days;
  return w.days > 0 && Number.isFinite(days) ? days / w.days : 0;
}

/**
 * Every match of one lane inside the window, latest first: the lane's own lookup, then the same
 * lookup asked on the day before each match until a match falls before `from` or the library has
 * none. The first match was found by the lookup, so only the later asks are `calls`.
 */
function sweep(
  lib: MayaLib,
  w: FinderWindow,
  first: string,
  ask: (on: string) => { iso: string; call: CalendricalCall },
): { lane: LaneMatch[]; calls: CalendricalCall[] } {
  const lane: LaneMatch[] = [];
  const calls: CalendricalCall[] = [];
  let iso = first;
  while (iso !== "" && daysBetween(lib, w.from, iso).days >= 0) {
    lane.push({ iso, at: placeOf(lib, w, iso) });
    const eve = lib.plain.subtractDate(iso, { days: 1 });
    if (eve === "") break;
    const next = ask(eve);
    calls.push(next.call);
    iso = next.iso;
  }
  return { lane, calls };
}

/**
 * The lane of one cycle: its matches when its own lookup found one, else none. `ask` is the
 * lookup on a given date and `name` the library function it calls, as printed.
 */
export function laneOf(
  lib: MayaLib,
  window: FinderWindow,
  found: Lookup,
  name: string,
  typed: unknown,
  ask: (on: string) => string,
  correlation: number,
): { lane: LaneMatch[]; calls: CalendricalCall[] } {
  if (found.kind !== "match") return { lane: [], calls: [] };
  return sweep(lib, window, found.iso, (on) => {
    const iso = ask(on);
    return { iso, call: printedCall(name, [typed, on, correlation], iso) };
  });
}

/** Days between the latest two matches of a lane, or `null` with fewer than two. The call is pushed. */
export function gapOf(
  lib: MayaLib,
  matches: readonly LaneMatch[],
  calls: CalendricalCall[],
): number | null {
  const [latest, previous] = matches;
  if (latest === undefined || previous === undefined) return null;
  const between = daysBetween(lib, previous.iso, latest.iso);
  calls.push(between.call);
  return between.days;
}
