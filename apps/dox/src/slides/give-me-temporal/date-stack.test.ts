import { comparisonByProbeId } from "~/data/library-comparison";
import { DATE_DAY, DATE_HOUR } from "./content";
import { dateStack, stackedLibraries } from "./date-stack";
import { WALL_PAGES } from "./wall";

describe("the date-stack drawing", () => {
  const { pillars, slab } = dateStack();

  it("puts every wall library on exactly one pillar", () => {
    expect(pillars.map((p) => p.name).toSorted()).toEqual(
      WALL_PAGES.map((p) => p.name).toSorted(),
    );
  });

  it("shares the Date slab under exactly the libraries that wrap one", () => {
    const wraps = WALL_PAGES.filter(
      (p) => comparisonByProbeId(p.id).kind === "wraps",
    );
    expect(pillars.filter((p) => p.group === "shared")).toHaveLength(
      wraps.length,
    );
    expect(slab.label).toBe(
      `Date, inside ${wraps.length} of ${WALL_PAGES.length}`,
    );
    expect(stackedLibraries().filter((l) => l.onDate)).toHaveLength(
      wraps.length,
    );
  });

  it("sets the Date libraries first, so the slab sits under them together", () => {
    const flags = stackedLibraries().map((l) => l.onDate);
    expect(flags).toEqual(flags.toSorted((a, b) => Number(b) - Number(a)));
  });

  it("marks every library off the Date slab with the warning tone", () => {
    for (const p of pillars)
      expect(p.tone).toBe(p.group === "own" ? "warning" : undefined);
  });

  it("notes the two mistakes the slides before it showed, from their data", () => {
    expect(slab.faults).toHaveLength(2);
    expect(slab.faults[0]).toContain(DATE_HOUR.result);
    expect(slab.faults[1]).toContain(DATE_DAY.result);
  });
});

describe("comparisonByProbeId", () => {
  it("throws for an id the comparison does not know", () => {
    expect(() => comparisonByProbeId("no-such-library")).toThrow();
  });
});
