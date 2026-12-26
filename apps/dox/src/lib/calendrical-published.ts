/**
 * Which year of a calendar is published and which the library computes, as data a tool can
 * return. The pages draw the same fact with `publishedNote`; both call `isComputed` in `published-limit.ts`, so one edit
 * of a calendar's limit moves them together.
 */
import {
  CALENDRICAL_CALENDARS,
  type CalendricalId,
} from "./calendrical-calendars";
import { isComputed, type PublishedLimit } from "./published-limit";
import type { CalendricalAdapter, FieldReading } from "./calendrical-lib";

/** A date's year in a calendar, read from its fields; `null` when there is none. */
export function yearOfFields(fields: readonly FieldReading[]): number | null {
  const year = Number(fields.find((f) => f.key === "year")?.value);
  return Number.isFinite(year) ? year : null;
}

type PublishedStatus =
  | { status: "published" }
  | { status: "computed"; source: string };

/**
 * What a tool says of `year` in calendar `id`: `{}` for a calendar with no published limit or a
 * date with no year, else its status, with the rule's address when the library computed it.
 */
export function publishedStatus(
  id: CalendricalId,
  year: number | null,
): PublishedStatus | Record<string, never> {
  const limit =
    CALENDRICAL_CALENDARS.find((c) => c.id === id)?.published ?? null;
  if (limit === null || year === null) return {};
  return isComputed(limit, year)
    ? { status: "computed", source: limit.rule.href }
    : { status: "published" };
}

/**
 * The year of two ISO dates that a calendar's published note reads: one outside the published years
 * where either is, else the later; `null` when either date has no year in it.
 */
export function noteYearIn(
  adapter: CalendricalAdapter,
  dates: readonly [string, string],
  limit: PublishedLimit,
): number | null {
  const years = dates.map((iso) => {
    const reading = adapter.read(iso);
    return reading.kind === "refused" ? null : yearOfFields(reading.fields);
  });
  if (years.includes(null)) return null;
  const known = years as number[];
  return known.find((year) => isComputed(limit, year)) ?? Math.max(...known);
}
