import {
  alongOf,
  cutRuns,
  endLevels,
  placesIn,
  runsGeometry,
  type DatePoint,
} from "./date-lines-geometry";

const YEARS = { from: 2000, to: 2010 };
const at = (year: number, place: number): DatePoint => ({ year, at: place });

const years = (runs: ReturnType<typeof cutRuns>) =>
  runs.map((run) => run.points.map((p) => p.year));

describe("cutRuns", () => {
  it("joins the dates of years that follow, whatever order they come in", () => {
    const runs = cutRuns([at(2002, 0.48), at(2000, 0.5), at(2001, 0.49)]);
    expect(years(runs)).toEqual([[2000, 2001, 2002]]);
    expect(runs[0]).toMatchObject({ cutStart: false, cutEnd: false });
  });

  it("cuts where a year holds two dates, at its start and its end", () => {
    const runs = cutRuns([
      at(2000, 0.002),
      at(2001, 0),
      at(2001, 0.997),
      at(2002, 0.995),
    ]);
    expect(years(runs)).toEqual([
      [2000, 2001],
      [2001, 2002],
    ]);
    expect(runs[0]).toMatchObject({ cutStart: false, cutEnd: true });
    expect(runs[1]).toMatchObject({ cutStart: true, cutEnd: false });
  });

  it("leaves a gap of years unjoined and uncut, so each date is a run of one", () => {
    const runs = cutRuns([at(2000, 0.22), at(2004, 0.22)]);
    expect(years(runs)).toEqual([[2000], [2004]]);
    expect(runs.some((run) => run.cutStart || run.cutEnd)).toBe(false);
  });
});

describe("runsGeometry", () => {
  it("draws years left to right and the start of the year at the top", () => {
    const { paths } = runsGeometry(
      YEARS,
      cutRuns([at(2000, 0.5), at(2001, 0.25)]),
    );
    expect(paths).toEqual([{ d: "M0 50L10 25", faint: false }]);
  });

  it("draws a run of one as a dot", () => {
    const { paths, dots } = runsGeometry(YEARS, cutRuns([at(2005, 0.22)]));
    expect(paths).toEqual([]);
    expect(dots).toEqual([{ x: 50, y: 22 }]);
  });

  it("puts an arrow at each cut end, pointing at its edge", () => {
    const { arrows } = runsGeometry(
      YEARS,
      cutRuns([at(2000, 0.002), at(2001, 0), at(2001, 0.997), at(2002, 0.99)]),
    );
    expect(arrows.map((a) => [a.x, a.up])).toEqual([
      [10, true],
      [10, false],
    ]);
  });

  it("keeps a faint run faint", () => {
    const [run] = cutRuns([at(2000, 0.2), at(2001, 0.2)]);
    expect(
      runsGeometry(YEARS, [{ ...run!, faint: true }]).paths[0]!.faint,
    ).toBe(true);
  });
});

describe("endLevels", () => {
  it("moves labels that meet apart and leaves a line with no date unlabelled", () => {
    const [a, b, c] = endLevels([
      cutRuns([at(2000, 0.5)]),
      [],
      cutRuns([at(2000, 0.51)]),
    ]);
    expect(b).toBeNull();
    expect(Math.abs(a! - c!)).toBeGreaterThanOrEqual(9);
  });
});

describe("placesIn and alongOf", () => {
  it("answers both dates of a year, and none for a year with no date", () => {
    const runs = cutRuns([at(2001, 0), at(2001, 0.997)]);
    expect(placesIn(runs, 2001)).toEqual([0, 99.7]);
    expect(placesIn(runs, 2002)).toEqual([]);
    expect(alongOf(YEARS, 2010)).toBe(100);
  });
});
