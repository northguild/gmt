import { comparisonByProbeId } from "~/data/library-comparison";
import { dateStack, stackedLibraries } from "./date-stack";
import { WALL_PAGES } from "./wall";

describe("the date-stack layers", () => {
  const { layers } = dateStack();

  it("puts every wall library on exactly one base", () => {
    const libraries = layers[1]!.map((b) => b.label);
    expect(libraries.toSorted()).toEqual(
      WALL_PAGES.map((p) => p.name).toSorted(),
    );
    const bases = layers[2]!.reduce((sum, b) => sum + b.span, 0);
    expect(bases).toBe(libraries.length);
  });

  it("spans Date under exactly the libraries that wrap one", () => {
    const wraps = WALL_PAGES.filter(
      (p) => comparisonByProbeId(p.id).kind === "wraps",
    );
    const date = layers[2]!.find((b) => b.label === "Date")!;
    expect(date.span).toBe(wraps.length);
    expect(stackedLibraries().filter((l) => l.onDate)).toHaveLength(
      wraps.length,
    );
  });

  it("sets the Date libraries first, so Date sits under them together", () => {
    const flags = stackedLibraries().map((l) => l.onDate);
    expect(flags).toEqual(flags.toSorted((a, b) => Number(b) - Number(a)));
  });

  it("covers the full width with the top and bottom layers", () => {
    const width = layers[1]!.length;
    expect(layers[0]![0]!.span).toBe(width);
    expect(layers.at(-1)![0]!.span).toBe(width);
  });
});

describe("comparisonByProbeId", () => {
  it("throws for an id the comparison does not know", () => {
    expect(() => comparisonByProbeId("no-such-library")).toThrow();
  });
});
