import { describe, expect, it, vi } from "vitest";
import { mayaEpochDayOf } from "../../../internal/computedCalendar/maya";
import {
  epochDayOfDate,
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { plainDateOf } from "../../../internal/inputChecks";
import { NON_STRINGS } from "../../../test/nonStrings";
import { convertDateToMayaHaab } from "./convertDateToMayaHaab";

vi.mock("../../../internal/computedCalendar/maya", { spy: true });

function plusDays(iso: string, days: number): string {
  return isoDateString(epochDayOfDate(plainDateOf(iso)!) + days);
}

describe("convertDateToMayaHaab", () => {
  it.each`
    iso                | correlation | month | day
    ${"2012-12-21"}    | ${584283}   | ${14} | ${3}
    ${"2012-12-23"}    | ${584285}   | ${14} | ${3}
    ${"2026-12-22"}    | ${584283}   | ${14} | ${7}
    ${"2026-12-22"}    | ${584285}   | ${14} | ${5}
    ${"-003113-08-11"} | ${584283}   | ${18} | ${8}
    ${"1970-01-01"}    | ${584283}   | ${14} | ${3}
    ${"-271821-04-19"} | ${584283}   | ${3}  | ${2}
    ${"-271821-04-19"} | ${584285}   | ${3}  | ${0}
    ${"+275760-09-13"} | ${584283}   | ${6}  | ${18}
    ${"2026-03-29"}    | ${584283}   | ${19} | ${4}
    ${"2026-03-30"}    | ${584283}   | ${1}  | ${0}
    ${"2026-03-24"}    | ${584283}   | ${18} | ${19}
    ${"2026-03-25"}    | ${584283}   | ${19} | ${0}
  `(
    "reads $iso with correlation $correlation as month $month day $day",
    ({ iso, correlation, month, day }) => {
      expect(convertDateToMayaHaab(iso, correlation)).toEqual({ month, day });
    },
  );

  it.each`
    value                 | correlation
    ${"2024-02-30"}       | ${584283}
    ${"2024-01-07[UTC]"}  | ${584283}
    ${"2024-01-07T00:00"} | ${584283}
    ${"2012-12-21"}       | ${NaN}
    ${"2012-12-21"}       | ${584283.5}
    ${"2012-12-21"}       | ${102440589}
    ${"2012-12-21"}       | ${-97559414}
    ${"2012-12-21"}       | ${"584283"}
  `(
    "returns null for '$value' with correlation $correlation",
    ({ value, correlation }) => {
      expect(convertDateToMayaHaab(value, correlation)).toBeNull();
    },
  );

  it("returns null for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToMayaHaab(make() as never, 584283), kind).toBeNull();
    }
  });

  it("repeats every 365 days and every 18,980 days for 500 seeded dates", () => {
    let state = 125;
    const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1 - 18_980;
    for (let i = 0; i < 500; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const iso = isoDateString(
        MIN_EPOCH_DAY + Math.floor((state / 2 ** 32) * span),
      );
      const here = convertDateToMayaHaab(iso, 584283);
      expect(here).not.toBeNull();
      expect(convertDateToMayaHaab(plusDays(iso, 365), 584283)).toEqual(here);
      expect(convertDateToMayaHaab(plusDays(iso, 18_980), 584283)).toEqual(
        here,
      );
    }
  });

  it("steps the day by one, rolling month 18 day 19 to 19 day 0 and 19 day 4 to 1 day 0", () => {
    let prev = convertDateToMayaHaab("2012-12-21", 584283)!;
    for (let d = 1; d <= 400; d++) {
      const next = convertDateToMayaHaab(plusDays("2012-12-21", d), 584283)!;
      const lastDay = prev.month === 19 ? 4 : 19;
      if (prev.day < lastDay) {
        expect(next).toEqual({ month: prev.month, day: prev.day + 1 });
      } else {
        expect(next).toEqual({
          month: prev.month === 19 ? 1 : prev.month + 1,
          day: 0,
        });
      }
      prev = next;
    }
  });

  it.each`
    iso             | correlation | longCount           | month | day
    ${"2012-12-20"} | ${584283}   | ${"12.19.19.17.19"} | ${14} | ${2}
    ${"2012-12-21"} | ${584283}   | ${"13.0.0.0.0"}     | ${14} | ${3}
    ${"2012-12-22"} | ${584283}   | ${"13.0.0.0.1"}     | ${14} | ${4}
  `(
    "agrees with Long Count $longCount on $iso: month $month day $day",
    ({ iso, correlation, month, day }) => {
      expect(convertDateToMayaHaab(iso, correlation)).toEqual({ month, day });
    },
  );

  it("returns a fresh object each call", () => {
    const first = convertDateToMayaHaab("2012-12-21", 584283)!;
    first.month = 99;
    expect(convertDateToMayaHaab("2012-12-21", 584283)).toEqual({
      month: 14,
      day: 3,
    });
  });

  it("returns the failure value when the internal count throws", () => {
    const spy = vi.mocked(mayaEpochDayOf).mockImplementation(() => {
      throw new Error("forced");
    });
    try {
      expect(convertDateToMayaHaab("2012-12-21", 584283)).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });
});
