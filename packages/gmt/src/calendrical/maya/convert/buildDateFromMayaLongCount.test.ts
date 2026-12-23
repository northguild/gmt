import { describe, expect, it, vi } from "vitest";
import { mayaEpochDayOf } from "../../../internal/computedCalendar/maya";
import { NON_STRINGS } from "../../../test/nonStrings";
import { buildDateFromMayaLongCount } from "./buildDateFromMayaLongCount";

vi.mock("../../../internal/computedCalendar/maya", { spy: true });

describe("buildDateFromMayaLongCount", () => {
  it.each`
    longCount           | correlation | iso
    ${"13.0.0.0.0"}     | ${584283}   | ${"2012-12-21"}
    ${"13.0.0.0.0"}     | ${584285}   | ${"2012-12-23"}
    ${"13.0.14.3.14"}   | ${584283}   | ${"2026-12-22"}
    ${"13.0.14.3.14"}   | ${584285}   | ${"2026-12-24"}
    ${"9.12.11.5.18"}   | ${584283}   | ${"0683-08-29"}
    ${"9.12.11.5.18"}   | ${584285}   | ${"0683-08-31"}
    ${"8.19.0.0.0"}     | ${584283}   | ${"0416-03-23"}
    ${"0.0.0.0.0"}      | ${584283}   | ${"-003113-08-11"}
    ${"-1.19.19.17.19"} | ${584283}   | ${"-003113-08-10"}
    ${"707.6.14.3.5"}   | ${584283}   | ${"+275760-09-13"}
    ${"-682.8.18.11.4"} | ${584283}   | ${"-271821-04-19"}
    ${"-682.8.18.11.3"} | ${584285}   | ${"-271821-04-20"}
  `(
    "builds $longCount with $correlation as $iso",
    ({ longCount, correlation, iso }) => {
      expect(buildDateFromMayaLongCount(longCount, correlation)).toBe(iso);
    },
  );

  it.each`
    longCount                      | correlation  | why
    ${"707.6.14.3.6"}              | ${584283}    | ${"one day past the range"}
    ${"-682.8.18.11.3"}            | ${584283}    | ${"one day before the range"}
    ${"707.6.14.3.5"}              | ${584285}    | ${"two days later than the top"}
    ${"9.12.11.18.0"}              | ${584283}    | ${"winal 18"}
    ${"9.12.20.5.18"}              | ${584283}    | ${"tun 20"}
    ${"9.20.11.5.18"}              | ${584283}    | ${"katun 20"}
    ${"9.12.11.5.20"}              | ${584283}    | ${"kin 20"}
    ${"09.12.11.05.18"}            | ${584283}    | ${"padded places"}
    ${"13.0.0.0"}                  | ${584283}    | ${"four places"}
    ${"13.0.0.0.0.0"}              | ${584283}    | ${"six places"}
    ${"+13.0.0.0.0"}               | ${584283}    | ${"a plus sign"}
    ${"-0.0.0.0.0"}                | ${584283}    | ${"negative zero"}
    ${" 13.0.0.0.0"}               | ${584283}    | ${"leading space"}
    ${"13.0.0.0.0 "}               | ${584283}    | ${"trailing space"}
    ${"13.0.0.0.-1"}               | ${584283}    | ${"negative lower place"}
    ${"13.0.0.0.1.5"}              | ${584283}    | ${"a fraction-like extra place"}
    ${"1e3.0.0.0.0"}               | ${584283}    | ${"an exponent"}
    ${""}                          | ${584283}    | ${"empty"}
    ${"13.0.0.0.0"}                | ${NaN}       | ${"NaN correlation"}
    ${"13.0.0.0.0"}                | ${584283.5}  | ${"fractional correlation"}
    ${"13.0.0.0.0"}                | ${102440589} | ${"correlation past the range"}
    ${"13.0.0.0.0"}                | ${-97559414} | ${"correlation before the range"}
    ${"99999999999999999.0.0.0.0"} | ${584283}    | ${"an unsafe day count"}
  `(
    "returns '' for '$longCount' with $correlation ($why)",
    ({ longCount, correlation }) => {
      expect(buildDateFromMayaLongCount(longCount, correlation)).toBe("");
    },
  );

  it("returns '' for a Long Count that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(buildDateFromMayaLongCount(make() as never, 584283), kind).toBe(
        "",
      );
    }
  });

  it("returns '' for a correlation that is not a number", () => {
    for (const [kind, make] of NON_STRINGS) {
      if (kind === "a number") continue; // 20240615 is a valid correlation
      expect(
        buildDateFromMayaLongCount("13.0.0.0.0", make() as never),
        kind,
      ).toBe("");
    }
  });

  it("returns the failure value when the internal count throws", () => {
    const spy = vi.mocked(mayaEpochDayOf).mockImplementation(() => {
      throw new Error("forced");
    });
    try {
      expect(buildDateFromMayaLongCount("13.0.0.0.0", 584283)).toBe("");
    } finally {
      spy.mockRestore();
    }
  });
});
