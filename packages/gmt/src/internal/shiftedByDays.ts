import { Temporal } from "./temporal";

/**
 * The instant `days` days later (earlier when negative) at the same wall-clock time, or `null`
 * when the zone has no such time that day or the date is out of range. The era repairs move a
 * date by whole calendar cycles with it.
 *
 * @example shiftedByDays(0, "UTC", 7) // 604800000
 */
export function shiftedByDays(
  ms: number,
  timeZone: string,
  days: number,
): number | null {
  try {
    const start =
      Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(timeZone);
    const moved = start.add({ days });
    return moved.toPlainTime().equals(start.toPlainTime())
      ? moved.epochMilliseconds
      : null;
  } catch {
    return null;
  }
}
