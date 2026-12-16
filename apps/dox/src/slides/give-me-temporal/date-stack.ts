/**
 * The `date-stack` slide's layers: what the libraries people use stand on. Top to bottom: the
 * reader's code, the wall's libraries (names from `WALL_PAGES`), the base under each (`Date` under
 * every library that keeps one, its own types under the others) and the computer's clock and time
 * zone under all of it. Which base a library has is read from the comparison data's `kind`
 * (`"wraps"` sits on `Date`); a library with no entry or no kind throws.
 */
import type { Layer } from "~/components/slides/LayerStack.astro";
import { comparisonByProbeId } from "~/data/library-comparison";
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
  const onDate = libraries.filter((l) => l.onDate);
  const own = libraries.filter((l) => !l.onDate);
  const layers: Layer[][] = [
    [{ label: "Your code", span: libraries.length }],
    libraries.map((l) => ({ label: l.name, span: 1 })),
    [
      { label: "Date", span: onDate.length, tone: "danger" },
      ...own.map(() => ({ label: "Its own types", span: 1 })),
    ],
    [{ label: "This computer's clock and time zone", span: libraries.length }],
  ];
  return {
    layers,
    onDate: onDate.map((l) => l.name),
    own: own.map((l) => l.name),
  };
}
