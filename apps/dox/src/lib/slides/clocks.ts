/**
 * The clock pins the ice wall leaves on the Earth: which zones get a shard, and what the card over
 * a pin reads. The times come from gmt (`getZonedNow`), imported after first paint like every
 * other clock on the deck.
 */
import { arcDegrees, resolvePlace, type PlacePoint } from "./places";

/** How many shards become pins. */
export const WALL_PINS = 12;

export type ZonedNow = (
  zone: string,
  options?: { smallestUnit?: "minute" },
) => string;

/** The `count` zones nearest a point on the Earth, nearest first. Ties keep the list's order. */
export function nearestZones(
  zones: readonly string[],
  from: PlacePoint,
  count: number,
): string[] {
  return zones
    .map((zone, index) => {
      const place = resolvePlace(zone);
      const at: PlacePoint =
        place.kind === "zone" || place.kind === "point"
          ? [place.lng, place.lat]
          : from;
      return { zone, index, arc: arcDegrees(from, at) };
    })
    .sort((a, b) => a.arc - b.arc || a.index - b.index)
    .slice(0, count)
    .map((z) => z.zone);
}

/** What the card over a pin reads: the local time to the minute, the date, and the offset if known. */
export interface ZoneClock {
  time: string;
  date: string;
  /** Such as `+05:45`; `null` for a time-lapse's stamp, which has none. */
  offset: string | null;
}

const ZONED = /^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)([+-]\d\d:\d\d)\[/;

/** A zone's clock now, from gmt's `2024-02-29T23:30+09:00[Asia/Tokyo]`; `null` if it cannot be read. */
export function zoneClock(zone: string, zonedNow: ZonedNow): ZoneClock | null {
  const m = ZONED.exec(zonedNow(zone, { smallestUnit: "minute" }));
  return m ? { date: m[1]!, time: m[2]!, offset: m[3]! } : null;
}

/** A time-lapse's stamp, `2026-11-19T00:12`, as a clock with no offset; `null` if it is not one. */
export function stampClock(stamp: string): ZoneClock | null {
  const m = /^(\d{4}-\d\d-\d\d)T(\d\d:\d\d)$/.exec(stamp);
  return m ? { date: m[1]!, time: m[2]!, offset: null } : null;
}
