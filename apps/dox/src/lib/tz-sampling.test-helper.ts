/**
 * The tests' independent view of the tz data: `Intl` and `Temporal` only, never gmt's functions, so a figure
 * gmt computes is checked against a second reader of the same data. Imported by tests only.
 */

import { Temporal } from "@northguild/gmt";

const DAY_MS = 86_400_000;

/** The epoch milliseconds of an ISO instant such as `2027-01-15T12:00:00Z`. */
export const epochOf = (iso: string): number =>
  Temporal.Instant.from(iso).epochMilliseconds;

const isoOf = (epochMs: number): string =>
  Temporal.Instant.fromEpochMilliseconds(epochMs).toString();

const formatters = new Map<string, Intl.DateTimeFormat>();

/** One formatter per zone and name style: building one per sample makes a year of every zone slow. */
function formatter(
  zone: string,
  timeZoneName: "longOffset" | "long" | "short",
): Intl.DateTimeFormat {
  const key = `${zone} ${timeZoneName}`;
  let format = formatters.get(key);
  if (format === undefined) {
    format = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName });
    formatters.set(key, format);
  }
  return format;
}

const partOf = (
  zone: string,
  epochMs: number,
  timeZoneName: "longOffset" | "long" | "short",
): string =>
  formatter(zone, timeZoneName)
    .formatToParts(epochMs)
    .find((part) => part.type === "timeZoneName")?.value ?? "";

/** The offset of `zone` at `epochMs`, in minutes east of UTC. */
export function offsetAt(zone: string, epochMs: number): number {
  const text = partOf(zone, epochMs, "longOffset");
  const match = /^GMT(?:([+−-])(\d{2}):(\d{2}))?$/.exec(text);
  if (!match) throw new Error(`no offset in ${text} for ${zone}`);
  if (match[1] === undefined) return 0;
  const minutes = Number(match[2]) * 60 + Number(match[3]);
  return match[1] === "+" ? minutes : -minutes;
}

/**
 * The ISO dates of `year` on which the offset of `zone` differs from the day before, sampling
 * 12:00 UTC each day.
 */
export function changeDays(zone: string, year: number): string[] {
  const start = epochOf(`${year}-01-01T12:00:00Z`);
  const end = epochOf(`${year + 1}-01-01T12:00:00Z`);
  const days: string[] = [];
  let before = offsetAt(zone, start - DAY_MS);
  for (let epoch = start; epoch < end; epoch += DAY_MS) {
    const offset = offsetAt(zone, epoch);
    if (offset !== before) days.push(isoOf(epoch).slice(0, 10));
    before = offset;
  }
  return days;
}

/** The long name of `zone` at `epochMs`, such as `Pacific Standard Time`. */
export const longName = (zone: string, epochMs: number): string =>
  partOf(zone, epochMs, "long");
