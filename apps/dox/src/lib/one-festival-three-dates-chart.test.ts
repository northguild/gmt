import { FESTIVALS } from "~/data/zoroastrian-calendar";
import {
  chartView,
  festivalSeries,
  linesOf,
  type FestivalSeries,
} from "./one-festival-three-dates-chart";
import { createSlicer } from "./yield-to-main";
import { loadZoroastrianLib, type ZoroastrianLib } from "./zoroastrian-lib";

let lib: ZoroastrianLib;
const all = new Map<string, FestivalSeries>();

beforeAll(async () => {
  lib = await loadZoroastrianLib();
  for (const { id, monthCode, day } of FESTIVALS) {
    const signal = new AbortController().signal;
    all.set(
      id,
      (await festivalSeries(lib, { monthCode, day }, createSlicer(), signal))!,
    );
  }
});

const linesFor = (id: string) => linesOf(all.get(id)!);

describe("where a festival falls from 1800 to 2200", () => {
  it("cuts only Shahenshahi Tirgan in 1876 and Kadmi Mehergan in 2136", () => {
    const cuts = FESTIVALS.flatMap(({ id }) =>
      linesFor(id).flatMap((line) =>
        line.runs
          .filter((run) => run.cutStart)
          .map((run) => `${id} ${line.key} ${run.points[0]!.year}`),
      ),
    );
    expect(cuts).toEqual(["tirgan shahenshahi 1876", "mehergan kadmi 2136"]);
  });

  it("has a date in every year for every calendar", () => {
    for (const { id } of FESTIVALS) {
      for (const line of linesFor(id)) {
        const years = new Set(
          line.runs.flatMap((run) => run.points.map((p) => p.year)),
        );
        expect(years.size).toBe(401);
      }
    }
  });

  it("splits the Fasli line, faint before 1906 and flat", () => {
    const [before, after] = linesFor("navroz")[2]!.runs;
    expect(before).toMatchObject({ faint: true, cutEnd: false });
    expect(before!.points.at(-1)!.year).toBe(1905);
    expect(after!.points[0]!.year).toBe(1906);
    const places = [...before!.points, ...after!.points].map((p) => p.at);
    expect(new Set(places).size).toBe(1);
  });

  it("names where each line starts and ends, and where it passes 1 January", () => {
    const view = chartView(lib, all.get("tirgan")!, "Tirgan", 2026);
    expect(view.label).toContain("Tirgan, 1800 to 2200.");
    expect(view.label).toContain("passing 1 January in 1876");
    expect(view.label).toContain("Fasli: July in 1800 to July in 2200.");
    expect(view.cursor).toBe(2026);
    expect(chartView(lib, null, "Tirgan", 2300).cursor).toBeNull();
  });

  it("stops without an answer once aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      festivalSeries(
        lib,
        { monthCode: "M01", day: 1 },
        createSlicer(),
        controller.signal,
      ),
    ).resolves.toBeNull();
  });
});
