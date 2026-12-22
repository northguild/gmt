import { describe, expect, it, vi } from "vitest";
import * as mayaInternals from "../../../internal/computedCalendar/maya";
import {
  mayaEpochDayOf,
  mayaTzolkinAt,
} from "../../../internal/computedCalendar/maya";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { buildDateFromMayaTzolkin } from "./buildDateFromMayaTzolkin";

const CORRELATIONS = [584_283, 584_285];

describe("buildDateFromMayaTzolkin", () => {
  it.each`
    number | name  | onOrBefore         | correlation | expected
    ${8}   | ${11} | ${"2026-12-22"}    | ${584_283}  | ${"2026-06-22"}
    ${8}   | ${11} | ${"2026-12-22"}    | ${584_285}  | ${"2026-06-24"}
    ${4}   | ${20} | ${"2012-12-21"}    | ${584_283}  | ${"2012-12-21"}
    ${4}   | ${20} | ${"2013-09-06"}    | ${584_283}  | ${"2012-12-21"}
    ${4}   | ${20} | ${"2013-09-07"}    | ${584_283}  | ${"2013-09-07"}
    ${4}   | ${20} | ${"2012-12-21"}    | ${584_285}  | ${"2012-04-07"}
    ${4}   | ${20} | ${"2012-12-20"}    | ${584_283}  | ${"2012-04-05"}
    ${4}   | ${20} | ${"2012-12-20"}    | ${584_285}  | ${"2012-04-07"}
    ${3}   | ${4}  | ${"-271821-04-19"} | ${584_283}  | ${"-271821-04-19"}
    ${3}   | ${3}  | ${"-271821-04-19"} | ${584_283}  | ${""}
  `(
    "finds $number/$name on or before $onOrBefore at correlation $correlation as '$expected'",
    ({ number, name, onOrBefore, correlation, expected }) => {
      expect(
        buildDateFromMayaTzolkin({ number, name }, onOrBefore, correlation),
      ).toBe(expected);
    },
  );

  it("accepts a function carrying the properties", () => {
    const tzolkin = Object.defineProperties(() => 0, {
      number: { value: 8 },
      name: { value: 11 },
    });
    expect(
      buildDateFromMayaTzolkin(tzolkin as never, "2026-12-22", 584_283),
    ).toBe("2026-06-22");
  });

  it("ignores extra properties", () => {
    expect(
      buildDateFromMayaTzolkin(
        { number: 8, name: 11, extra: true } as never,
        "2026-12-22",
        584_283,
      ),
    ).toBe("2026-06-22");
  });

  it("reads each property once", () => {
    const reads: string[] = [];
    const tzolkin = {
      get number() {
        reads.push("number");
        return 8;
      },
      get name() {
        reads.push("name");
        return 11;
      },
    };
    buildDateFromMayaTzolkin(tzolkin, "2026-12-22", 584_283);
    expect(reads).toStrictEqual(["number", "name"]);
  });

  it("returns '' when a property getter throws", () => {
    const tzolkin = {
      get number(): number {
        throw new Error("boom");
      },
      name: 11,
    };
    expect(buildDateFromMayaTzolkin(tzolkin, "2026-12-22", 584_283)).toBe("");
  });

  it.each`
    tzolkin                      | why
    ${{ number: 14, name: 20 }}  | ${"number above 13"}
    ${{ number: 0, name: 20 }}   | ${"number 0"}
    ${{ number: 4, name: 21 }}   | ${"name above 20"}
    ${{ number: 4, name: 0 }}    | ${"name 0"}
    ${{ number: 4.5, name: 20 }} | ${"fractional number"}
    ${{ number: "4", name: 20 }} | ${"string number"}
    ${null}                      | ${"null"}
    ${undefined}                 | ${"undefined"}
    ${"4 Ajaw"}                  | ${"a string"}
  `("returns '' for $tzolkin ($why)", ({ tzolkin }) => {
    expect(
      buildDateFromMayaTzolkin(tzolkin as never, "2012-12-21", 584_283),
    ).toBe("");
  });

  it.each`
    onOrBefore            | why
    ${"2012-12-21T00:00"} | ${"a date-time"}
    ${"2012-12-21[UTC]"}  | ${"a zone bracket"}
    ${"2024-02-30"}       | ${"a day that does not exist"}
    ${20_121_221}         | ${"a number"}
  `("returns '' for onOrBefore $onOrBefore ($why)", ({ onOrBefore }) => {
    expect(
      buildDateFromMayaTzolkin(
        { number: 4, name: 20 },
        onOrBefore as never,
        584_283,
      ),
    ).toBe("");
  });

  it.each`
    correlation
    ${584_283.5}
    ${Number.NaN}
    ${102_440_589}
    ${"584283"}
  `("returns '' for correlation $correlation", ({ correlation }) => {
    expect(
      buildDateFromMayaTzolkin(
        { number: 4, name: 20 },
        "2012-12-21",
        correlation as never,
      ),
    ).toBe("");
  });

  describe.each(CORRELATIONS)("correlation %i", (correlation) => {
    const epoch = mayaEpochDayOf(correlation) as number;

    it("round-trips 1,000 seeded dates and steps back one cycle", () => {
      let seed = 12_345;
      for (let i = 0; i < 1000; i += 1) {
        seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
        const day = (seed % 4_000_000) - 2_000_000;
        const tzolkin = mayaTzolkinAt(day - epoch);
        const at = (d: number) =>
          buildDateFromMayaTzolkin(tzolkin, isoDateString(d), correlation);
        expect(at(day)).toBe(isoDateString(day));
        expect(at(day + 259)).toBe(isoDateString(day));
        expect(at(day - 1)).toBe(isoDateString(day - 260));
      }
    });

    it("gives a date for each of the 260 positions", () => {
      const onOrBefore = isoDateString(epochDayOf(2026, 12, 22));
      const seen = new Set<string>();
      for (let number = 1; number <= 13; number += 1) {
        for (let name = 1; name <= 20; name += 1) {
          const result = buildDateFromMayaTzolkin(
            { number, name },
            onOrBefore,
            correlation,
          );
          if (result !== "") {
            seen.add(result);
          }
        }
      }
      // 13 and 20 share no factor, so every pair occurs once per 260 days.
      expect(seen.size).toBe(260);
    });
  });

  it("returns the failure value when the internal count throws", () => {
    const spy = vi
      .spyOn(mayaInternals, "mayaEpochDayOf")
      .mockImplementation(() => {
        throw new Error("forced");
      });
    try {
      expect(
        buildDateFromMayaTzolkin({ number: 4, name: 20 }, "2012-12-21", 584283),
      ).toBe("");
    } finally {
      spy.mockRestore();
    }
  });
});
