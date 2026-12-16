/**
 * The `date-stack` slide's drawing: what the libraries people use stand on. The reader's code on
 * top, a pillar per library (names from `WALL_PAGES`), the one slab of `Date` under every library
 * that keeps one, its own footing under the others, and the computer's clock and time zone as the
 * ground under all of it. Which base a library has is read from the comparison data's `kind`
 * (`"wraps"` sits on `Date`); a library with no entry or no kind throws. The slab's two fault notes
 * are the two mistakes the `date-hour` and `date-day` slides just showed, worded from their data.
 */
import type { Pillar } from "~/components/slides/DependencyDrawing.astro";
import { comparisonByProbeId } from "~/data/library-comparison";
import { DATE_DAY, DATE_HOUR } from "./content";
import { WALL_PAGES } from "./wall";

interface Stacked {
  name: string;
  /** True when the library keeps a `Date` inside. */
  onDate: boolean;
}

/** The wall's libraries with their base, the ones on `Date` first. */
export function stackedLibraries(): Stacked[] {
  const all = WALL_PAGES.map((page) => {
    const kind = comparisonByProbeId(page.id).kind;
    if (kind === undefined)
      throw new Error(
        `date-stack: "${page.id}" has no kind in library-comparison.ts`,
      );
    return { name: page.name, onDate: kind === "wraps" };
  });
  return [...all.filter((l) => l.onDate), ...all.filter((l) => !l.onDate)];
}

export function dateStack() {
  const libraries = stackedLibraries();
  const pillars: Pillar[] = libraries.map((l) => ({
    name: l.name,
    group: l.onDate ? "shared" : "own",
    // Not on `Date`, but the calendar experiment still catches it out: not safe either.
    ...(l.onDate ? {} : { tone: "warning" as const }),
  }));
  return {
    top: "Your code",
    pillars,
    slab: {
      label: `Date, inside ${libraries.filter((l) => l.onDate).length} of ${libraries.length}`,
      faults: [
        `The skipped hour moved: ${DATE_HOUR.expected} became ${DATE_HOUR.result}`,
        `The day read on the machine's zone: day ${DATE_DAY.expected} became day ${DATE_DAY.result}`,
      ],
    },
    footing: "Its own types",
    ground: "Under all of them: this computer's clock and time zone",
    onDate: libraries.filter((l) => l.onDate).map((l) => l.name),
    own: libraries.filter((l) => !l.onDate).map((l) => l.name),
  };
}
