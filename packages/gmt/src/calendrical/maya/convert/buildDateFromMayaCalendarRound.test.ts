import { describe, expect, it, vi } from "vitest";
import * as mayaInternals from "../../../internal/computedCalendar/maya";
import {
  mayaEpochDayOf,
  mayaHaabAt,
  mayaTzolkinAt,
} from "../../../internal/computedCalendar/maya";
import {
  epochDayOf,
  epochDayOfDate,
  isoDateString,
} from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import { buildDateFromMayaCalendarRound } from "./buildDateFromMayaCalendarRound";

const CORRELATIONS = [584_283, 584_285];

describe("buildDateFromMayaCalendarRound", () => {
  it.each`
    tn   | tName | month | day  | onOrBefore         | correlation | expected
    ${4} | ${20} | ${14} | ${3} | ${"2012-12-21"}    | ${584_283}  | ${"2012-12-21"}
    ${4} | ${20} | ${14} | ${3} | ${"2064-12-07"}    | ${584_283}  | ${"2012-12-21"}
    ${4} | ${20} | ${14} | ${3} | ${"2064-12-08"}    | ${584_283}  | ${"2064-12-08"}
    ${4} | ${20} | ${14} | ${3} | ${"2012-12-20"}    | ${584_283}  | ${"1961-01-03"}
    ${4} | ${20} | ${18} | ${8} | ${"2026-12-22"}    | ${584_283}  | ${"1980-03-24"}
    ${4} | ${20} | ${18} | ${8} | ${"2026-12-22"}    | ${584_285}  | ${"1980-03-26"}
    ${1} | ${1}  | ${19} | ${4} | ${"2026-12-22"}    | ${584_283}  | ${"2013-04-01"}
    ${4} | ${20} | ${18} | ${9} | ${"2026-12-22"}    | ${584_283}  | ${""}
    ${4} | ${20} | ${18} | ${9} | ${"2026-12-22"}    | ${584_285}  | ${""}
    ${3} | ${4}  | ${3}  | ${2} | ${"-271821-04-19"} | ${584_283}  | ${"-271821-04-19"}
    ${2} | ${3}  | ${3}  | ${1} | ${"-271821-04-19"} | ${584_283}  | ${""}
  `(
    "finds $tn/$tName with $month/$day on or before $onOrBefore at correlation $correlation as '$expected'",
    ({ tn, tName, month, day, onOrBefore, correlation, expected }) => {
      expect(
        buildDateFromMayaCalendarRound(
          { number: tn, name: tName },
          { month, day },
          onOrBefore,
          correlation,
        ),
      ).toBe(expected);
    },
  );

  it("accepts functions carrying the properties", () => {
    const tzolkin = Object.defineProperties(() => 0, {
      number: { value: 4 },
      name: { value: 20 },
    });
    const haab = Object.assign(() => 0, { month: 14, day: 3 });
    expect(
      buildDateFromMayaCalendarRound(
        tzolkin as never,
        haab as never,
        "2012-12-21",
        584_283,
      ),
    ).toBe("2012-12-21");
  });

  it("ignores extra properties", () => {
    expect(
      buildDateFromMayaCalendarRound(
        { number: 4, name: 20, extra: 1 } as never,
        { month: 14, day: 3, extra: 1 } as never,
        "2012-12-21",
        584_283,
      ),
    ).toBe("2012-12-21");
  });

  it("reads each property once", () => {
    const reads: string[] = [];
    const tzolkin = {
      get number() {
        reads.push("number");
        return 4;
      },
      get name() {
        reads.push("name");
        return 20;
      },
    };
    const haab = {
      get month() {
        reads.push("month");
        return 14;
      },
      get day() {
        reads.push("day");
        return 3;
      },
    };
    buildDateFromMayaCalendarRound(tzolkin, haab, "2012-12-21", 584_283);
    expect(reads).toStrictEqual(["number", "name", "month", "day"]);
  });

  it("returns '' when a property getter throws", () => {
    const haab = {
      get month(): number {
        throw new Error("boom");
      },
      day: 3,
    };
    expect(
      buildDateFromMayaCalendarRound(
        { number: 4, name: 20 },
        haab,
        "2012-12-21",
        584_283,
      ),
    ).toBe("");
  });

  it.each`
    tzolkin                      | haab                      | why
    ${{ number: 14, name: 20 }}  | ${{ month: 14, day: 3 }}  | ${"Tzolkin number above 13"}
    ${{ number: 0, name: 20 }}   | ${{ month: 14, day: 3 }}  | ${"Tzolkin number 0"}
    ${{ number: 4, name: 21 }}   | ${{ month: 14, day: 3 }}  | ${"Tzolkin name above 20"}
    ${{ number: 4, name: 0 }}    | ${{ month: 14, day: 3 }}  | ${"Tzolkin name 0"}
    ${{ number: 4.5, name: 20 }} | ${{ month: 14, day: 3 }}  | ${"fractional Tzolkin number"}
    ${{ number: "4", name: 20 }} | ${{ month: 14, day: 3 }}  | ${"string Tzolkin number"}
    ${null}                      | ${{ month: 14, day: 3 }}  | ${"null Tzolkin"}
    ${{ number: 4, name: 20 }}   | ${{ month: 20, day: 0 }}  | ${"Haab month above 19"}
    ${{ number: 4, name: 20 }}   | ${{ month: 0, day: 0 }}   | ${"Haab month 0"}
    ${{ number: 4, name: 20 }}   | ${{ month: 18, day: 20 }} | ${"Haab day above 19"}
    ${{ number: 4, name: 20 }}   | ${{ month: 18, day: -1 }} | ${"Haab negative day"}
    ${{ number: 4, name: 20 }}   | ${{ month: 19, day: 5 }}  | ${"Wayeb has days 0 to 4"}
    ${{ number: 4, name: 20 }}   | ${null}                   | ${"null Haab"}
  `("returns '' for $tzolkin with $haab ($why)", ({ tzolkin, haab }) => {
    expect(
      buildDateFromMayaCalendarRound(
        tzolkin as never,
        haab as never,
        "2012-12-21",
        584_283,
      ),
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
      buildDateFromMayaCalendarRound(
        { number: 4, name: 20 },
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
      buildDateFromMayaCalendarRound(
        { number: 4, name: 20 },
        { month: 14, day: 3 },
        "2012-12-21",
        correlation as never,
      ),
    ).toBe("");
  });

  describe.each(CORRELATIONS)("correlation %i", (correlation) => {
    const epoch = mayaEpochDayOf(correlation) as number;

    it("round-trips 1,000 seeded dates and steps back one cycle", () => {
      let seed = 99_991;
      for (let i = 0; i < 1000; i += 1) {
        seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
        const day = (seed % 4_000_000) - 2_000_000;
        const tzolkin = mayaTzolkinAt(day - epoch);
        const haab = mayaHaabAt(day - epoch);
        const at = (d: number) =>
          buildDateFromMayaCalendarRound(
            tzolkin,
            haab,
            isoDateString(d),
            correlation,
          );
        expect(at(day)).toBe(isoDateString(day));
        expect(at(day + 18_979)).toBe(isoDateString(day));
        expect(at(day - 1)).toBe(isoDateString(day - 18_980));
      }
    });

    it("gives a date for exactly 18,980 of the 94,900 pairs, each reading back to its pair", () => {
      const onOrBefore = isoDateString(epochDayOf(2026, 12, 22));
      const onOrBeforeDay = epochDayOf(2026, 12, 22);
      const seen = new Set<string>();
      let pairs = 0;
      let mismatches = 0;
      for (let number = 1; number <= 13; number += 1) {
        for (let name = 1; name <= 20; name += 1) {
          for (let month = 1; month <= 19; month += 1) {
            const days = month === 19 ? 5 : 20;
            for (let day = 0; day < days; day += 1) {
              pairs += 1;
              const result = buildDateFromMayaCalendarRound(
                { number, name },
                { month, day },
                onOrBefore,
                correlation,
              );
              if (result === "") {
                continue;
              }
              seen.add(result);
              const resultDay = epochDayOfDate(plainDateOf(result)!);
              const n = resultDay - epoch;
              const t = mayaTzolkinAt(n);
              const h = mayaHaabAt(n);
              if (
                t.number !== number ||
                t.name !== name ||
                h.month !== month ||
                h.day !== day ||
                resultDay > onOrBeforeDay
              ) {
                mismatches += 1;
              }
            }
          }
        }
      }
      expect(pairs).toBe(94_900);
      expect(seen.size).toBe(18_980);
      expect(mismatches).toBe(0);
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
        buildDateFromMayaCalendarRound(
          { number: 4, name: 20 },
          { month: 14, day: 3 },
          "2012-12-21",
          584283,
        ),
      ).toBe("");
    } finally {
      spy.mockRestore();
    }
  });
});
