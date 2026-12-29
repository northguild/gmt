import { describe, expect, it, vi } from "vitest";
import { mayaEpochDayOf } from "../../../internal/computedCalendar/maya";
import {
  isoDateString,
  MAX_EPOCH_DAY,
  MIN_EPOCH_DAY,
} from "../../../internal/epochDay";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromMayaLongCount } from "./buildDateFromMayaLongCount";
import { convertDateToMayaLongCount } from "./convertDateToMayaLongCount";

vi.mock("../../../internal/computedCalendar/maya", { spy: true });

describe("convertDateToMayaLongCount", () => {
  it.each`
    iso                | correlation | longCount
    ${"2012-12-21"}    | ${584283}   | ${"13.0.0.0.0"}
    ${"2012-12-21"}    | ${584285}   | ${"12.19.19.17.18"}
    ${"2012-12-23"}    | ${584285}   | ${"13.0.0.0.0"}
    ${"2026-12-22"}    | ${584283}   | ${"13.0.14.3.14"}
    ${"2026-12-22"}    | ${584285}   | ${"13.0.14.3.12"}
    ${"1970-01-01"}    | ${584283}   | ${"12.17.16.7.5"}
    ${"-003113-08-11"} | ${584283}   | ${"0.0.0.0.0"}
    ${"-003113-08-10"} | ${584283}   | ${"-1.19.19.17.19"}
    ${"0683-08-29"}    | ${584283}   | ${"9.12.11.5.18"}
    ${"-271821-04-19"} | ${584283}   | ${"-682.8.18.11.4"}
    ${"+275760-09-13"} | ${584283}   | ${"707.6.14.3.5"}
  `(
    "reads $iso with $correlation as $longCount",
    ({ iso, correlation, longCount }) => {
      expect(convertDateToMayaLongCount(iso, correlation)).toBe(longCount);
    },
  );

  it.each`
    value
    ${"2024-02-30"}
    ${"2024-1-07"}
    ${"2024-01-07T00:00"}
    ${"2024-01-07[UTC]"}
    ${"2024-01-07[u-ca=gregory]"}
    ${""}
  `("returns '' for the value '$value'", ({ value }) => {
    expect(convertDateToMayaLongCount(value, 584283)).toBe("");
  });

  it.each`
    label                      | correlation
    ${"a fraction"}            | ${584283.5}
    ${"NaN"}                   | ${NaN}
    ${"Infinity"}              | ${Infinity}
    ${"a string"}              | ${"584283"}
    ${"null"}                  | ${null}
    ${"one past the top"}      | ${102440589}
    ${"one before the bottom"} | ${-97559414}
  `("returns '' for the correlation $label", ({ correlation }) => {
    expect(convertDateToMayaLongCount("2012-12-21", correlation)).toBe("");
  });

  // Derived by hand: 2012-12-21 is epoch day 15695; the correlation's epoch day is the day count
  // of its JDN from 1970-01-01 (JDN 2440588); Temporal's limits are +-100000000 days.
  it.each`
    label                | correlation  | longCount
    ${"the top edge"}    | ${102440588} | ${"-695.13.5.14.15"}
    ${"the bottom edge"} | ${-97559413} | ${"694.11.1.6.16"}
  `(
    "accepts the correlation at $label and reads $longCount",
    ({ correlation, longCount }) => {
      expect(convertDateToMayaLongCount("2012-12-21", correlation)).toBe(
        longCount,
      );
    },
  );

  it("returns '' when the internal count throws", () => {
    const spy = vi.mocked(mayaEpochDayOf).mockImplementation(() => {
      throw new Error("forced");
    });
    try {
      expect(convertDateToMayaLongCount("2012-12-21", 584283)).toBe("");
    } finally {
      spy.mockRestore();
    }
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(convertDateToMayaLongCount(make() as never, 584283), kind).toBe(
        "",
      );
    }
  });

  it("returns '' for a correlation that is not a number", () => {
    for (const [kind, make] of NON_STRINGS) {
      if (kind === "a number") continue; // 20240615 is a valid correlation
      expect(
        convertDateToMayaLongCount("2012-12-21", make() as never),
        kind,
      ).toBe("");
    }
  });

  it("puts a date 2 days later in the 584285 count than in the 584283 count", () => {
    // 584285 is two days after 584283, so the epoch moves 2 days on and every count drops 2 days.
    expect(convertDateToMayaLongCount("2012-12-21", 584283)).toBe("13.0.0.0.0");
    expect(
      buildDateFromMayaLongCount(
        convertDateToMayaLongCount("2012-12-21", 584285),
        584283,
      ),
    ).toBe("2012-12-19");
  });

  it("round-trips 1000 seeded dates under both correlations", () => {
    let state = 2026;
    let checked = 0;
    const span = MAX_EPOCH_DAY - MIN_EPOCH_DAY + 1;
    for (let i = 0; i < 1000; i++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const iso = isoDateString(
        MIN_EPOCH_DAY + Math.floor((state / 2 ** 32) * span),
      );
      const correlation = i % 2 === 0 ? 584283 : 584285;
      const longCount = convertDateToMayaLongCount(iso, correlation);
      expect(longCount).not.toBe("");
      expect(buildDateFromMayaLongCount(longCount, correlation)).toBe(iso);
      checked++;
    }
    expect(checked).toBe(1000);
  });
});
