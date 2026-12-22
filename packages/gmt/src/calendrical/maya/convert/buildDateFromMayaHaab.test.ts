import { describe, expect, it, vi } from "vitest";
import * as mayaInternals from "../../../internal/computedCalendar/maya";
import {
  mayaEpochDayOf,
  mayaHaabAt,
} from "../../../internal/computedCalendar/maya";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import { buildDateFromMayaHaab } from "./buildDateFromMayaHaab";

const CORRELATIONS = [584_283, 584_285];

describe("buildDateFromMayaHaab", () => {
  it.each`
    month | day  | onOrBefore         | correlation | expected
    ${1}  | ${0} | ${"2026-12-22"}    | ${584_283}  | ${"2026-03-30"}
    ${1}  | ${0} | ${"2026-12-22"}    | ${584_285}  | ${"2026-04-01"}
    ${19} | ${4} | ${"2026-12-22"}    | ${584_283}  | ${"2026-03-29"}
    ${19} | ${4} | ${"2026-12-22"}    | ${584_285}  | ${"2026-03-31"}
    ${14} | ${3} | ${"2012-12-21"}    | ${584_283}  | ${"2012-12-21"}
    ${14} | ${3} | ${"2013-12-20"}    | ${584_283}  | ${"2012-12-21"}
    ${14} | ${3} | ${"2013-12-21"}    | ${584_283}  | ${"2013-12-21"}
    ${14} | ${3} | ${"2012-12-21"}    | ${584_285}  | ${"2011-12-24"}
    ${14} | ${3} | ${"2012-12-20"}    | ${584_283}  | ${"2011-12-22"}
    ${14} | ${3} | ${"2012-12-20"}    | ${584_285}  | ${"2011-12-24"}
    ${3}  | ${2} | ${"-271821-04-19"} | ${584_283}  | ${"-271821-04-19"}
    ${3}  | ${1} | ${"-271821-04-19"} | ${584_283}  | ${""}
  `(
    "finds $month/$day on or before $onOrBefore at correlation $correlation as '$expected'",
    ({ month, day, onOrBefore, correlation, expected }) => {
      expect(
        buildDateFromMayaHaab({ month, day }, onOrBefore, correlation),
      ).toBe(expected);
    },
  );

  it("accepts a function carrying the properties", () => {
    const haab = Object.assign(() => 0, { month: 1, day: 0 });
    expect(buildDateFromMayaHaab(haab as never, "2026-12-22", 584_283)).toBe(
      "2026-03-30",
    );
  });

  it("ignores extra properties", () => {
    expect(
      buildDateFromMayaHaab(
        { month: 1, day: 0, extra: true } as never,
        "2026-12-22",
        584_283,
      ),
    ).toBe("2026-03-30");
  });

  it("reads each property once", () => {
    const reads: string[] = [];
    const haab = {
      get month() {
        reads.push("month");
        return 1;
      },
      get day() {
        reads.push("day");
        return 0;
      },
    };
    buildDateFromMayaHaab(haab, "2026-12-22", 584_283);
    expect(reads).toStrictEqual(["month", "day"]);
  });

  it("returns '' when a property getter throws", () => {
    const haab = {
      get month(): number {
        throw new Error("boom");
      },
      day: 0,
    };
    expect(buildDateFromMayaHaab(haab, "2026-12-22", 584_283)).toBe("");
  });

  it.each`
    haab                      | why
    ${{ month: 20, day: 0 }}  | ${"month above 19"}
    ${{ month: 0, day: 0 }}   | ${"month 0"}
    ${{ month: 18, day: 20 }} | ${"day above 19"}
    ${{ month: 18, day: -1 }} | ${"negative day"}
    ${{ month: 19, day: 5 }}  | ${"Wayeb has days 0 to 4"}
    ${{ month: 1.5, day: 0 }} | ${"fractional month"}
    ${{ month: 1, day: 0.5 }} | ${"fractional day"}
    ${{ month: "1", day: 0 }} | ${"string month"}
    ${null}                   | ${"null"}
    ${undefined}              | ${"undefined"}
    ${"0 Pop"}                | ${"a string"}
  `("returns '' for $haab ($why)", ({ haab }) => {
    expect(buildDateFromMayaHaab(haab as never, "2012-12-21", 584_283)).toBe(
      "",
    );
  });

  it.each`
    onOrBefore            | why
    ${"2012-12-21T00:00"} | ${"a date-time"}
    ${"2012-12-21[UTC]"}  | ${"a zone bracket"}
    ${"2024-02-30"}       | ${"a day that does not exist"}
    ${20_121_221}         | ${"a number"}
  `("returns '' for onOrBefore $onOrBefore ($why)", ({ onOrBefore }) => {
    expect(
      buildDateFromMayaHaab(
        { month: 14, day: 3 },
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
      buildDateFromMayaHaab(
        { month: 14, day: 3 },
        "2012-12-21",
        correlation as never,
      ),
    ).toBe("");
  });

  describe.each(CORRELATIONS)("correlation %i", (correlation) => {
    const epoch = mayaEpochDayOf(correlation) as number;

    it("round-trips 1,000 seeded dates and steps back one cycle", () => {
      let seed = 54_321;
      for (let i = 0; i < 1000; i += 1) {
        seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
        const day = (seed % 4_000_000) - 2_000_000;
        const haab = mayaHaabAt(day - epoch);
        const at = (d: number) =>
          buildDateFromMayaHaab(haab, isoDateString(d), correlation);
        expect(at(day)).toBe(isoDateString(day));
        expect(at(day + 364)).toBe(isoDateString(day));
        expect(at(day - 1)).toBe(isoDateString(day - 365));
      }
    });

    it("gives a date for each of the 365 positions", () => {
      const onOrBefore = isoDateString(epochDayOf(2026, 12, 22));
      const seen = new Set<string>();
      for (let month = 1; month <= 19; month += 1) {
        const days = month === 19 ? 5 : 20;
        for (let day = 0; day < days; day += 1) {
          const result = buildDateFromMayaHaab(
            { month, day },
            onOrBefore,
            correlation,
          );
          expect(result).not.toBe("");
          seen.add(result);
        }
      }
      expect(seen.size).toBe(365);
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
        buildDateFromMayaHaab({ month: 14, day: 3 }, "2012-12-21", 584283),
      ).toBe("");
    } finally {
      spy.mockRestore();
    }
  });
});
