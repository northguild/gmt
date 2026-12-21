/**
 * The strip's scan and the jump buttons' answer for Lunar Calendars Compared: which years the
 * calendars disagree in, read once from the library and kept in the shared `KnownYears`.
 */
import { yearKinds, type KnownYears } from "./lunar-calendars-compared";
import type { LunarLib } from "./lunar-lib";
import { lunarReader } from "./lunar-reader";
import { scanLunarYears, type Kinds } from "./lunar-scan";
import type { LunarPair } from "./lunar-calendars";

export interface NearYear {
  year: number;
  kind: "newYear" | "leap";
}

/** A year the jump buttons stop at: the New Year or a leap month differs. */
const jumpKind = (kinds: Kinds): NearYear["kind"] | null =>
  kinds.newYear ? "newYear" : kinds.leap ? "leap" : null;

/**
 * The nearest year each way, inside `range`, whose New Year or leap month differs; `null` for a
 * direction with none.
 */
export function nearestDiffering(
  known: KnownYears,
  pair: LunarPair,
  year: number,
  lib: LunarLib,
  range: { min: number; max: number },
): { previous: NearYear | null; next: NearYear | null } {
  const look = (step: 1 | -1): NearYear | null => {
    for (let y = year + step; y >= range.min && y <= range.max; y += step) {
      const kind = jumpKind(yearKinds(known, pair, y, lib));
      if (kind !== null) return { year: y, kind };
    }
    return null;
  };
  return { previous: look(-1), next: look(1) };
}

/** The thing that hands the thread back; `createSlicer()` is the page's, a test steps its own. */
interface Slicer {
  turn(): Promise<void>;
}

/** The years between two turns of the slicer while the kinds are read. */
const KINDS_PER_TURN = 10;

/**
 * Reads every lunar year the strip's ISO years need, then the kinds of each. A stopped `signal`
 * ends the scan with what it has read: `true` means it ran to the end.
 */
export async function scanCompared(
  lib: LunarLib,
  pair: LunarPair,
  range: { min: number; max: number },
  known: KnownYears,
  slicer: Slicer,
  signal?: AbortSignal,
): Promise<boolean> {
  await scanLunarYears(
    pair.map((id) => lunarReader(lib, id)),
    { from: range.min - 1, to: range.max },
    known.lunar,
    slicer,
    signal,
  );
  for (let y = range.min; y <= range.max; y += 1) {
    if (signal?.aborted === true) return false;
    yearKinds(known, pair, y, lib);
    if ((y - range.min) % KINDS_PER_TURN === KINDS_PER_TURN - 1) {
      await slicer.turn();
    }
  }
  return signal?.aborted !== true;
}
