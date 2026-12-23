/**
 * Small readers every calendrical tool with its own date reads shares: one field out of a read, a
 * read as a printed call, a printed `addDate` / `subtractDate` and today's fields in a calendar.
 * Kept apart from the loaders so a tool that only reads and prints needs nothing it does not call.
 */
import type {
  CalendricalAdapter,
  CalendricalCall,
  CalendricalLib,
  FieldReading,
} from "./calendrical-lib";
import { literal } from "./literal";
import { readersDate } from "./year-input";

/** The value of a field of a read, or `""` when the read has none. */
export const fieldOf = (fields: readonly FieldReading[], key: string): string =>
  fields.find((f) => f.key === key)?.value ?? "";

/** The month code a calendar reads for `iso`, or `""` where it has no date. */
export function monthCodeOf(
  adapter: Pick<CalendricalAdapter, "read">,
  iso: string,
): string {
  const read = adapter.read(iso);
  return read.kind === "refused" ? "" : fieldOf(read.fields, "monthCode");
}

/** A read of a date, as printed. */
export function readCall(read: {
  call: string;
  fields: readonly FieldReading[];
}): CalendricalCall {
  return {
    call: read.call,
    result: read.fields.map((f) => `${f.key}: ${f.value}`).join(", "),
  };
}

/**
 * As wide as the longest line a read in the three Southeast Asian calendars prints: a code
 * frame's `sizer`, so its sideways scrollbar, and the height it takes, never comes and goes.
 */
export const WIDEST_LUNAR_READ = "0".repeat(240);

/** A call of the plain `addDate` by `days` (negative days call `subtractDate`), as printed and as answered. */
export function addDays(
  lib: Pick<CalendricalLib, "plain">,
  iso: string,
  days: number,
): CalendricalCall {
  if (days < 0) {
    return {
      call: `subtractDate(${literal(iso)}, ${literal({ days: -days })})`,
      result: lib.plain.subtractDate(iso, { days: -days }),
    };
  }
  return {
    call: `addDate(${literal(iso)}, ${literal({ days })})`,
    result: lib.plain.addDate(iso, { days }),
  };
}

/** The fields of today's date in a calendar, or `null` when today is outside the range the library reads. */
export function todaysFields(
  adapter: Pick<CalendricalAdapter, "read">,
): readonly FieldReading[] | null {
  const read = adapter.read(readersDate());
  return read.kind === "refused" ? null : read.fields;
}
