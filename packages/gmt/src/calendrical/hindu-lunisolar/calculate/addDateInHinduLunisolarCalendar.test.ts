import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";
import { convertDateToHinduLunisolarCalendar } from "../convert/convertDateToHinduLunisolarCalendar";
import { addDateInHinduLunisolarCalendar } from "./addDateInHinduLunisolarCalendar";

describe("addDateInHinduLunisolarCalendar", () => {
  it.each`
    value           | units                    | constrained     | rejected        | why
    ${"2025-10-22"} | ${{ years: 1 }}          | ${"2026-11-10"} | ${"2026-11-10"} | ${"the same month and tithi"}
    ${"2025-10-22"} | ${{ months: 12 }}        | ${"2026-10-11"} | ${"2026-10-11"} | ${"an adhika month counts"}
    ${"2025-10-22"} | ${{ months: 13 }}        | ${"2026-11-10"} | ${"2026-11-10"} | ${"thirteen months"}
    ${"2026-05-02"} | ${{ months: 1 }}         | ${"2026-06-01"} | ${"2026-06-01"} | ${"into an adhika month"}
    ${"2026-05-17"} | ${{ years: 1 }}          | ${"2027-06-05"} | ${""}           | ${"no adhika month that year"}
    ${"2026-05-17"} | ${{ months: 1 }}         | ${"2026-06-16"} | ${""}           | ${"a skipped tithi, adhika to common"}
    ${"2026-04-23"} | ${{ months: 1 }}         | ${"2026-05-22"} | ${""}           | ${"a skipped tithi"}
    ${"2026-05-05"} | ${{ months: 1 }}         | ${"2026-06-03"} | ${""}           | ${"a second day whose target tithi has one day"}
    ${"2025-03-30"} | ${{ years: 1 }}          | ${"2026-03-20"} | ${""}           | ${"the month's first tithi is skipped"}
    ${"2026-05-02"} | ${{ years: -1 }}         | ${"2025-05-13"} | ${"2025-05-13"} | ${"a negative amount"}
    ${"1983-04-14"} | ${{ years: 1 }}          | ${"1984-04-02"} | ${"1984-04-02"} | ${"from the first date"}
    ${"1983-04-14"} | ${{ years: 139 }}        | ${"2122-04-08"} | ${""}           | ${"the target month's first tithi is skipped"}
    ${"1983-04-14"} | ${{ years: 140 }}        | ${""}           | ${""}           | ${"past the last date"}
    ${"1983-04-14"} | ${{ days: -1 }}          | ${""}           | ${""}           | ${"before the first date"}
    ${"2026-03-20"} | ${{ weeks: 1, days: 1 }} | ${"2026-03-28"} | ${"2026-03-28"} | ${"weeks and days"}
  `(
    "adds $units to $value, giving '$constrained' and under reject '$rejected' ($why)",
    ({ value, units, constrained, rejected }) => {
      expect(addDateInHinduLunisolarCalendar(value, units)).toBe(constrained);
      expect(
        addDateInHinduLunisolarCalendar(value, units, { overflow: "reject" }),
      ).toBe(rejected);
    },
  );

  it.each`
    reckoning
    ${"shaka-amanta"}
    ${"vikram-kartikadi"}
    ${"vikram-purnimanta"}
  `(
    "moves the $reckoning year on by one wherever adding a year keeps month, fortnight and day",
    ({ reckoning }: { reckoning: HinduLunisolarReckoning }) => {
      const problems: string[] = [];
      let kept = 0;
      for (
        let day = epochDayOf(2026, 1, 1);
        day <= epochDayOf(2027, 12, 31);
        day++
      ) {
        const iso = isoDateString(day);
        const from = convertDateToHinduLunisolarCalendar(iso, reckoning);
        const to = convertDateToHinduLunisolarCalendar(
          addDateInHinduLunisolarCalendar(iso, { years: 1 }),
          reckoning,
        );
        if (from === null || to === null) {
          problems.push(iso);
        } else if (
          from.monthCode === to.monthCode &&
          from.fortnight === to.fortnight &&
          from.day === to.day &&
          from.repeatedDay === to.repeatedDay
        ) {
          kept++;
          if (to.year !== from.year + 1) problems.push(iso);
        }
      }
      expect(problems).toEqual([]);
      expect(kept).toBeGreaterThan(500);
    },
  );

  it.each`
    value                        | units                      | options                 | label
    ${"2026-03-20T00:00"}        | ${{ days: 1 }}             | ${undefined}            | ${"a date-time"}
    ${"2026-02-30"}              | ${{ days: 1 }}             | ${undefined}            | ${"an impossible date"}
    ${"2026-03-20[u-ca=indian]"} | ${{ days: 1 }}             | ${undefined}            | ${"a calendar annotation"}
    ${"2123-03-28"}              | ${{ days: -1 }}            | ${undefined}            | ${"a date after the range"}
    ${null}                      | ${{ days: 1 }}             | ${undefined}            | ${"a null date"}
    ${"2026-03-20"}              | ${null}                    | ${undefined}            | ${"null units"}
    ${"2026-03-20"}              | ${1}                       | ${undefined}            | ${"units as a number"}
    ${"2026-03-20"}              | ${{}}                      | ${undefined}            | ${"no amounts"}
    ${"2026-03-20"}              | ${{ hours: 1 }}            | ${undefined}            | ${"a time unit"}
    ${"2026-03-20"}              | ${{ days: 1.5 }}           | ${undefined}            | ${"a fraction"}
    ${"2026-03-20"}              | ${{ months: 1, days: -1 }} | ${undefined}            | ${"mixed signs"}
    ${"2026-03-20"}              | ${{ days: 1 }}             | ${{ overflow: "wrap" }} | ${"an unknown overflow"}
  `("returns '' for $label", ({ value, units, options }) => {
    expect(addDateInHinduLunisolarCalendar(value, units, options)).toBe("");
  });
});
