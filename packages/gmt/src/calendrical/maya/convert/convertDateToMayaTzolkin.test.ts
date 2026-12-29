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
import { convertDateToMayaTzolkin } from "./convertDateToMayaTzolkin";

vi.mock("../../../internal/computedCalendar/maya", { spy: true });

function plusDays(iso: string, days: number): string {
  return isoDateString(epochDayOfDate(plainDateOf(iso)!) + days);
}

describe("convertDateToMayaTzolkin", () => {
  it.each`
    iso                | correlation | number | name
    ${"2012-12-21"}    | ${584283}   | ${4}   | ${20}
    ${"2012-12-23"}    | ${584285}   | ${4}   | ${20}
    ${"2012-12-21"}    | ${584285}   | ${2}   | ${18}
    ${"2026-12-22"}    | ${584283}   | ${9}   | ${14}
    ${"2026-12-22"}    | ${584285}   | ${7}   | ${12}
    ${"-003113-08-11"} | ${584283}   | ${4}   | ${20}
    ${"-271821-04-19"} | ${584283}   | ${3}   | ${4}
    ${"+275760-09-13"} | ${584283}   | ${9}   | ${5}
  `(
    "reads $iso with correlation $correlation as $number / $name",
    ({ iso, correlation, number, name }) => {
      expect(convertDateToMayaTzolkin(iso, correlation)).toEqual({
        number,
        name,
      });
    },
  );

  it.each`
    value                 | correlation
    ${"2024-02-30"}       | ${584283}
    ${"2024-01-07T00:00"} | ${584283}
    ${"2024-01-07[UTC]"}  | ${584283}
    ${"2012-12-21"}       | ${584283.5}
    ${"2012-12-21"}       | ${102440589}
    ${"2012-12-21"}       | ${-97559414}
    ${"2012-12-21"}       | ${NaN}
    ${"2012-12-21"}       | ${"584283"}
  `(
    "returns null for '$value' with correlation $correlation",
    ({ value, correlation }) => {
      expect(convertDateToMayaTzolkin(value, correlation)).toBeNull();
    },
  );

  it("returns null for a value that is not a string", () => {
    for (const [kind, make] of NON_STRINGS) {
      expect(
        convertDateToMayaTzolkin(make() as never, 584283),
        kind,
      ).toBeNull();
    }
  });

  it("repeats every 260 days and both counts' product 18,980 days for 500 seeded dates", () => {
    let state = 125;
    const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1 - 18_980;
    for (let i = 0; i < 500; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const iso = isoDateString(
        MIN_EPOCH_DAY + Math.floor((state / 2 ** 32) * span),
      );
      const here = convertDateToMayaTzolkin(iso, 584283);
      expect(here).not.toBeNull();
      expect(convertDateToMayaTzolkin(plusDays(iso, 260), 584283)).toEqual(
        here,
      );
      expect(convertDateToMayaTzolkin(plusDays(iso, 18_980), 584283)).toEqual(
        here,
      );
    }
  });

  it("steps number and name by one each day, wrapping 13 to 1 and 20 to 1", () => {
    let prev = convertDateToMayaTzolkin("2012-12-21", 584283)!;
    for (let d = 1; d <= 300; d++) {
      const next = convertDateToMayaTzolkin(plusDays("2012-12-21", d), 584283)!;
      expect(next.number).toBe(prev.number === 13 ? 1 : prev.number + 1);
      expect(next.name).toBe(prev.name === 20 ? 1 : prev.name + 1);
      prev = next;
    }
  });

  it.each`
    iso             | correlation | longCount           | number | name
    ${"2012-12-20"} | ${584283}   | ${"12.19.19.17.19"} | ${3}   | ${19}
    ${"2012-12-21"} | ${584283}   | ${"13.0.0.0.0"}     | ${4}   | ${20}
    ${"2012-12-22"} | ${584283}   | ${"13.0.0.0.1"}     | ${5}   | ${1}
  `(
    "agrees with Long Count $longCount on $iso: $number / $name",
    ({ iso, correlation, number, name }) => {
      expect(convertDateToMayaTzolkin(iso, correlation)).toEqual({
        number,
        name,
      });
    },
  );

  it("returns a fresh object each call", () => {
    const first = convertDateToMayaTzolkin("2012-12-21", 584283)!;
    first.number = 99;
    expect(convertDateToMayaTzolkin("2012-12-21", 584283)).toEqual({
      number: 4,
      name: 20,
    });
  });

  it("returns the failure value when the internal count throws", () => {
    const spy = vi.mocked(mayaEpochDayOf).mockImplementation(() => {
      throw new Error("forced");
    });
    try {
      expect(convertDateToMayaTzolkin("2012-12-21", 584283)).toBeNull();
    } finally {
      spy.mockRestore();
    }
  });
});
