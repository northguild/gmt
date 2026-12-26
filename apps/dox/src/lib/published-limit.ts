/**
 * Which years of a calendar rest on a published source, and which are the library's own
 * computation alone. A calendar's data states its limit in this shape.
 */

interface Source {
  readonly title: string;
  readonly href: string;
}

export type PublishedLimit = {
  readonly lastYear: number;
  readonly yearLabel: string;
  readonly table: Source;
  readonly rule: Source;
} & (
  | {
      /** A source publishes every year up to the limit. */
      readonly publisher: string;
      readonly firstYear?: never;
    }
  | {
      /** Only the years from here to the limit are checked against a published calendar. */
      readonly firstYear: number;
      readonly publisher?: never;
    }
);

/** True when `year` is outside the published years. */
export function isComputed(limit: PublishedLimit, year: number): boolean {
  return year > limit.lastYear || year < (limit.firstYear ?? -Infinity);
}
