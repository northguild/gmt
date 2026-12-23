import { describe, expect, it } from "vitest";
import { PAIR } from "~/data/losar-and-tsagaan-sar-presets";
import {
  isSeeded,
  permalinkOf,
  readArgs,
  withFrom,
  withYear,
} from "./losar-and-tsagaan-sar-state";

describe("readArgs", () => {
  it("opens on the first preset, its window round the chosen year", () => {
    expect(readArgs({}, PAIR)).toEqual({ from: "2015", year: 2026 });
  });

  it.each([
    [{ preset: "month-apart" }, { from: "2011", year: 2022 }],
    [{ year: 2006 }, { from: "1995", year: 2006 }],
    [{ year: "2006" }, { from: "1995", year: 2006 }],
    [{ year: "1750" }, { from: "1747", year: 1750 }],
    [
      { from: "2000", year: "2003" },
      { from: "2000", year: 2003 },
    ],
  ])("reads %j", (args, state) => {
    expect(readArgs(args, PAIR)).toEqual(state);
  });

  it("keeps typed text that is no year, so the tool refuses it", () => {
    expect(readArgs({ year: "soon" }, PAIR)).toEqual({
      from: "soon",
      year: 2026,
    });
    expect(readArgs({ from: "" }, PAIR)).toEqual({ from: "", year: 2026 });
  });

  it("is seeded only by an argument with a value", () => {
    expect(isSeeded({})).toBe(false);
    expect(isSeeded({ year: 2022 })).toBe(true);
  });
});

describe("moving the window and the chosen year", () => {
  it("keeps the chosen year inside the window the reader slides to", () => {
    const state = { from: "2011", year: 2022 };
    expect(withFrom(state, "2030")).toEqual({ from: "2030", year: 2030 });
    expect(withFrom(state, "1980")).toEqual({ from: "1980", year: 2003 });
    expect(withFrom(state, "2015")).toEqual({ from: "2015", year: 2022 });
  });

  it("leaves the chosen year while the typed year is refused", () => {
    expect(withFrom({ from: "2011", year: 2022 }, "20x")).toEqual({
      from: "20x",
      year: 2022,
    });
  });

  it("moves the window only for a year outside it", () => {
    const state = { from: "2011", year: 2022 };
    expect(withYear(state, 2014, PAIR)).toEqual({ from: "2011", year: 2014 });
    expect(withYear(state, 2050, PAIR)).toEqual({ from: "2039", year: 2050 });
  });
});

describe("permalinkOf", () => {
  it.each([
    [{ from: "2011", year: 2022 }, { preset: "month-apart" }],
    [
      { from: "1995", year: 2003 },
      { from: "1995", year: "2003" },
    ],
    [{ from: "1992", year: 2003 }, { year: "2003" }],
    [{ from: "1747", year: 1750 }, { year: "1750" }],
    [
      { from: "soon", year: 2026 },
      { from: "soon", year: "2026" },
    ],
  ])("writes %j", (state, args) => {
    expect(permalinkOf(state, PAIR)).toEqual(args);
  });
});
