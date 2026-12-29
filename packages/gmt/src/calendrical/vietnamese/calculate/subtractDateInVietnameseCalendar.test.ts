import { describe, expect, it } from "vitest";
import { NON_STRINGS } from "../../../test/nonStrings";
import { subtractDateInVietnameseCalendar } from "./subtractDateInVietnameseCalendar";

describe("subtractDateInVietnameseCalendar", () => {
  it.each`
    iso             | units            | expected        | vietnamese
    ${"1985-04-20"} | ${{ months: 1 }} | ${"1985-03-21"} | ${"M03 -> M02L"}
    ${"2025-08-23"} | ${{ months: 1 }} | ${"2025-07-25"} | ${"2025 M07 -> M06L"}
    ${"2025-07-25"} | ${{ months: 1 }} | ${"2025-06-25"} | ${"M06L -> M06"}
    ${"2025-07-25"} | ${{ years: 2 }}  | ${"2023-07-18"} | ${"2023 has no M06L, constrained"}
    ${"2026-07-14"} | ${{ years: 1 }}  | ${"2025-06-25"} | ${"2026 M06 1 -> 2025 M06 1, never M06L"}
    ${"2020-06-21"} | ${{ months: 1 }} | ${"2020-05-23"} | ${"M05 -> M04L (polyfill chinese)"}
    ${"2020-05-23"} | ${{ months: 1 }} | ${"2020-04-23"} | ${"M04L -> M04 (polyfill chinese)"}
    ${"2020-05-23"} | ${{ years: 1 }}  | ${"2019-05-05"} | ${"2019 has no M04L, constrained (polyfill chinese)"}
    ${"1968-01-29"} | ${{ months: 1 }} | ${"1967-12-31"} | ${"across the change of offset"}
    ${"2026-12-20"} | ${{ days: 1 }}   | ${"2026-12-19"} | ${"one day"}
    ${"2026-12-20"} | ${{ months: 1 }} | ${"2026-11-20"} | ${"one month"}
    ${"2103-02-06"} | ${{ days: 1 }}   | ${"2103-02-05"} | ${"back from the last date"}
    ${"2103-01-09"} | ${{ months: 1 }} | ${"2102-12-10"} | ${"2102 M12 1 -> M11 1"}
  `(
    "subtracts $units from $iso as $expected ($vietnamese)",
    ({ iso, units, expected }) => {
      expect(subtractDateInVietnameseCalendar(iso, units)).toBe(expected);
    },
  );

  it.each`
    iso             | units
    ${"2025-07-25"} | ${{ years: 2 }}
    ${"2020-05-23"} | ${{ years: 1 }}
  `("returns '' for $units from $iso under reject", ({ iso, units }) => {
    expect(
      subtractDateInVietnameseCalendar(iso, units, { overflow: "reject" }),
    ).toBe("");
  });

  it.each`
    iso             | units                     | label
    ${"1900-01-31"} | ${{ days: 1 }}            | ${"before the first date"}
    ${"1900-01-30"} | ${{ days: -1 }}           | ${"a start before the table"}
    ${"2103-02-07"} | ${{ days: 1 }}            | ${"a start after the table"}
    ${"2103-02-06"} | ${{ days: -1 }}           | ${"past the last date"}
    ${"2102-02-17"} | ${{ years: -1 }}          | ${"a year past the last"}
    ${"2026-12-20"} | ${{ years: 1, days: -1 }} | ${"mixed signs"}
    ${"2026-12-20"} | ${{ hours: 1 }}           | ${"a time key"}
    ${"2024-02-30"} | ${{ days: 1 }}            | ${"a date that does not exist"}
    ${"2026-12-20"} | ${{}}                     | ${"no amounts"}
    ${"2026-12-20"} | ${null}                   | ${"null units"}
    ${"2026-12-20"} | ${{ months: 1.5 }}        | ${"a fractional amount"}
    ${"2026-12-20"} | ${{ months: "1" }}        | ${"a string amount"}
  `("returns '' for $label", ({ iso, units }) => {
    expect(subtractDateInVietnameseCalendar(iso, units)).toBe("");
  });

  it("returns '' for null options", () => {
    expect(
      subtractDateInVietnameseCalendar(
        "2026-12-20",
        { months: 1 },
        null as never,
      ),
    ).toBe("");
  });

  it("returns '' for overflow x", () => {
    expect(
      subtractDateInVietnameseCalendar(
        "2026-12-20",
        { months: 1 },
        { overflow: "x" as never },
      ),
    ).toBe("");
  });

  it("returns '' for a value that is not a string", () => {
    expect(NON_STRINGS.length).toBeGreaterThan(0);
    for (const [kind, make] of NON_STRINGS) {
      expect(
        subtractDateInVietnameseCalendar(make() as string, { days: 1 }),
        kind,
      ).toBe("");
    }
  });
});
