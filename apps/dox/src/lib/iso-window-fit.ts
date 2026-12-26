/**
 * Windows of several years on one axis of ISO months: each row is a year, each span a stretch of
 * days in it. A date's place is the library's own count of whole months from the start of an ISO
 * year plus the library's count of days into its month, over the month's days; dividing two
 * library counts is the only arithmetic the site does.
 *
 * A row is counted from the ISO year its first span starts in, so a span that runs past December
 * stays whole.
 *
 * No DOM.
 */

/** The years a window is read for. */
export const YEAR_COUNT = 8;

/** A stretch of days; a span with no `from` has no place. */
export interface Span {
  from: string;
  to: string;
  /** Counted from the ISO year it starts in, not from its row's. */
  own?: true;
}

/** A stretch along the axis: where it starts and how long it is, each from 0 to 1. */
export interface Bar {
  at: number;
  span: number;
}

/** A labelled month start on the axis. */
export interface FitTick {
  at: number;
  label: string;
}

/** The part of the library a fit reads. */
interface FitPlain {
  addDate(iso: string, duration: { months: number }): string;
  diffDate(a: string, b: string, unit: "months" | "days"): unknown;
  formatDate(iso: string, locale: string, options: { month: "short" }): string;
  startOfDate(iso: string, unit: "month" | "year"): string;
}

/** A place on the axis: whole months from the start of a year, and the part of the month gone. */
interface Place {
  month: number;
  part: number;
}

/**
 * Where `iso` stands from `base`, the first day of a month: the library's whole months from it, and
 * the part of its own month gone.
 */
export function monthPlace(
  plain: Pick<FitPlain, "addDate" | "diffDate" | "startOfDate">,
  base: string,
  iso: string,
): Place | null {
  const monthStart = plain.startOfDate(iso, "month");
  const month = plain.diffDate(base, monthStart, "months");
  const gone = plain.diffDate(monthStart, iso, "days");
  const length = plain.diffDate(
    monthStart,
    plain.addDate(monthStart, { months: 1 }),
    "days",
  );
  if (
    typeof month !== "number" ||
    typeof gone !== "number" ||
    typeof length !== "number" ||
    length === 0
  ) {
    return null;
  }
  return { month, part: gone / length };
}

const unit = (p: Place): number => p.month + p.part;

/**
 * The bar of each span, `null` where an end is missing, on the one axis that holds them all, and
 * the axis's months.
 */
export function fitWindows(
  plain: FitPlain,
  rows: readonly (readonly Span[])[],
): { bars: (Bar | null)[][]; ticks: FitTick[] } {
  const places = rows.map((spans) => {
    const first = spans[0]?.from ?? "";
    const base = first === "" ? null : plain.startOfDate(first, "year");
    return spans.map(({ from, to, own }) => {
      const anchor =
        from === "" ? null : own ? plain.startOfDate(from, "year") : base;
      const at = (iso: string): Place | null =>
        anchor === null || iso === "" ? null : monthPlace(plain, anchor, iso);
      return { from: at(from), to: at(to) };
    });
  });
  const all = places
    .flat()
    .flatMap((p) => [p.from, p.to])
    .filter((p): p is Place => p !== null);
  const low = Math.min(...all.map((p) => p.month));
  const high = Math.max(...all.map((p) => p.month)) + 1;
  const width = high - low;
  const bars = places.map((spans) =>
    spans.map(({ from, to }): Bar | null =>
      from === null || to === null || !(width > 0)
        ? null
        : {
            at: (unit(from) - low) / width,
            span: (unit(to) - unit(from)) / width,
          },
    ),
  );
  const anchor = rows.find((spans) => spans[0]?.from)?.[0]?.from;
  const ticks: FitTick[] = [];
  if (anchor !== undefined && all.length > 0 && width > 0) {
    const yearStart = plain.startOfDate(anchor, "year");
    for (let k = Math.floor(low); k <= high; k += 1) {
      const date = plain.addDate(yearStart, { months: k });
      ticks.push({
        at: (k - low) / width,
        label: plain.formatDate(date, "en", { month: "short" }),
      });
    }
  }
  return { bars, ticks };
}
