import { describe, expect, it } from "vitest";
import { epochDayOf, isoDateString } from "../../../internal/epochDay";
import type { HinduLunisolarReckoning } from "../../../types/hindu-lunisolar-calendar-date";
import { buildDateFromHinduLunisolarCalendarYear } from "../convert/buildDateFromHinduLunisolarCalendarYear";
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
    ${"2026-03-20"} | ${{ days: 0 }}           | ${"2026-03-20"} | ${"2026-03-20"} | ${"zero days"}
    ${"2026-05-17"} | ${{ years: 0 }}          | ${"2026-05-17"} | ${"2026-05-17"} | ${"zero years, from an adhika month"}
  `(
    "adds $units to $value in new-moon months, giving '$constrained' and under reject '$rejected' ($why)",
    ({ value, units, constrained, rejected }) => {
      for (const reckoning of ["shaka-amanta", "vikram-kartikadi"] as const) {
        expect(addDateInHinduLunisolarCalendar(value, units, reckoning)).toBe(
          constrained,
        );
        expect(
          addDateInHinduLunisolarCalendar(value, units, reckoning, {
            overflow: "reject",
          }),
        ).toBe(rejected);
      }
    },
  );

  // A dark half is in the month after the one it has in new-moon months, so where the target lacks
  // the month or the tithi, the day moves by the full-moon month's own bounds.
  it.each`
    value           | units                    | constrained     | rejected        | why
    ${"1985-08-01"} | ${{ years: 1 }}          | ${"1986-07-22"} | ${""}           | ${"a leap dark half becomes the common month's"}
    ${"1984-01-19"} | ${{ years: 1 }}          | ${"1985-01-08"} | ${""}           | ${"a skipped krishna 1 stays in its month"}
    ${"1983-10-07"} | ${{ years: 1 }}          | ${"1984-09-25"} | ${""}           | ${"a skipped shukla 1 moves into the dark half"}
    ${"1986-01-11"} | ${{ years: 1 }}          | ${"1986-12-31"} | ${""}           | ${"a skipped shukla 1 at the turn of the year"}
    ${"1987-03-30"} | ${{ years: 1 }}          | ${"1988-03-18"} | ${""}           | ${"a skipped shukla 1 of Chaitra"}
    ${"2002-05-13"} | ${{ months: 1 }}         | ${"2002-06-11"} | ${""}           | ${"a skipped shukla 1 after two days of krishna 15"}
    ${"2003-06-01"} | ${{ years: -1 }}         | ${"2002-06-11"} | ${""}           | ${"the same, a year back"}
    ${"2029-03-31"} | ${{ years: 1 }}          | ${"2030-03-21"} | ${""}           | ${"the leap dark half before Chaitra"}
    ${"2026-05-17"} | ${{ years: 1 }}          | ${"2027-06-05"} | ${""}           | ${"a leap bright half"}
    ${"2025-10-22"} | ${{ years: 1 }}          | ${"2026-11-10"} | ${"2026-11-10"} | ${"the same month and tithi"}
    ${"2025-10-22"} | ${{ months: 12 }}        | ${"2026-10-11"} | ${"2026-10-11"} | ${"an adhika month counts"}
    ${"2026-04-23"} | ${{ months: 1 }}         | ${"2026-05-22"} | ${""}           | ${"a skipped tithi"}
    ${"1983-07-03"} | ${{ years: 1 }}          | ${"1984-06-21"} | ${"1984-06-21"} | ${"the first of two days, to the first"}
    ${"1983-07-04"} | ${{ years: 1 }}          | ${"1984-06-22"} | ${"1984-06-22"} | ${"the second of two days, to the second"}
    ${"1983-04-14"} | ${{ days: -1 }}          | ${""}           | ${""}           | ${"before the first date"}
    ${"1983-04-14"} | ${{ days: 1 }}           | ${"1983-04-15"} | ${"1983-04-15"} | ${"after the first date"}
    ${"2123-03-27"} | ${{ days: 1 }}           | ${""}           | ${""}           | ${"after the last date"}
    ${"2123-03-27"} | ${{ days: -1 }}          | ${"2123-03-26"} | ${"2123-03-26"} | ${"before the last date"}
    ${"2123-03-27"} | ${{ days: 0 }}           | ${"2123-03-27"} | ${"2123-03-27"} | ${"zero days, on the last date"}
    ${"1985-08-01"} | ${{ years: 0 }}          | ${"1985-08-01"} | ${"1985-08-01"} | ${"zero years, from a leap dark half"}
    ${"2026-03-20"} | ${{ weeks: 1, days: 1 }} | ${"2026-03-28"} | ${"2026-03-28"} | ${"weeks and days"}
  `(
    "adds $units to $value in full-moon months, giving '$constrained' and under reject '$rejected' ($why)",
    ({ value, units, constrained, rejected }) => {
      expect(
        addDateInHinduLunisolarCalendar(value, units, "vikram-purnimanta"),
      ).toBe(constrained);
      expect(
        addDateInHinduLunisolarCalendar(value, units, "vikram-purnimanta", {
          overflow: "reject",
        }),
      ).toBe(rejected);
    },
  );

  it.each`
    value           | purnimanta      | amanta
    ${"1984-01-19"} | ${"1985-01-08"} | ${"1985-01-07"}
    ${"1983-10-07"} | ${"1984-09-25"} | ${"1984-09-26"}
    ${"1986-01-11"} | ${"1986-12-31"} | ${"1987-01-01"}
    ${"1987-03-30"} | ${"1988-03-18"} | ${"1988-03-19"}
    ${"2026-05-17"} | ${"2027-06-05"} | ${"2027-06-05"}
  `(
    "puts one year after $value on $purnimanta in full-moon months and $amanta in new-moon months",
    ({ value, purnimanta, amanta }) => {
      const oneYearOn = (reckoning: HinduLunisolarReckoning) =>
        addDateInHinduLunisolarCalendar(value, { years: 1 }, reckoning);
      expect(oneYearOn("vikram-purnimanta")).toBe(purnimanta);
      expect(oneYearOn("shaka-amanta")).toBe(amanta);
      expect(oneYearOn("vikram-kartikadi")).toBe(amanta);
    },
  );

  it.each`
    reckoning
    ${"shaka-amanta"}
    ${"vikram-kartikadi"}
    ${"vikram-purnimanta"}
  `(
    "lands a rejecting year on the day $reckoning prints with the same label, or nowhere",
    ({ reckoning }: { reckoning: HinduLunisolarReckoning }) => {
      const problems: string[] = [];
      const kinds = new Set<string>();
      for (
        let day = epochDayOf(2026, 3, 1);
        day <= epochDayOf(2027, 4, 30);
        day++
      ) {
        const iso = isoDateString(day);
        const from = convertDateToHinduLunisolarCalendar(iso, reckoning)!;
        // The labels alone give the answer: the printed year moves by one, and nothing else.
        const expected = buildDateFromHinduLunisolarCalendarYear(
          from.year + 1,
          from.monthCode,
          from.fortnight,
          from.day,
          reckoning,
          { repeatedDay: from.repeatedDay },
        );
        const actual = addDateInHinduLunisolarCalendar(
          iso,
          { years: 1 },
          reckoning,
          { overflow: "reject" },
        );
        // A first of two days has its tithi in the target whether or not the target repeats it.
        if (actual !== expected) problems.push(iso);
        kinds.add(`${from.repeatedDay} ${expected === "" ? "none" : "found"}`);
      }
      expect(problems).toEqual([]);
      expect([...kinds].sort()).toEqual(
        expect.arrayContaining(["first found", "null found", "second none"]),
      );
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
          addDateInHinduLunisolarCalendar(iso, { years: 1 }, reckoning),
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
    for (const reckoning of ["shaka-amanta", "vikram-purnimanta"] as const) {
      expect(
        addDateInHinduLunisolarCalendar(value, units, reckoning, options),
      ).toBe("");
    }
  });

  it.each`
    reckoning                    | label
    ${undefined}                 | ${"undefined"}
    ${null}                      | ${"null"}
    ${"amanta"}                  | ${"'amanta'"}
    ${"Shaka-amanta"}            | ${"'Shaka-amanta'"}
    ${{ overflow: "constrain" }} | ${"options in its place"}
  `("returns '' for the reckoning $label", ({ reckoning }) => {
    expect(
      addDateInHinduLunisolarCalendar("2026-03-20", { days: 1 }, reckoning),
    ).toBe("");
  });

  it("returns '' for a missing reckoning", () => {
    expect(
      (addDateInHinduLunisolarCalendar as (...args: unknown[]) => string)(
        "2026-03-20",
        { days: 1 },
      ),
    ).toBe("");
  });

  it("returns '' for options that throw when read", () => {
    const options = {
      get overflow(): "constrain" {
        throw new Error("no");
      },
    };
    expect(
      addDateInHinduLunisolarCalendar(
        "2026-03-20",
        { days: 1 },
        "vikram-purnimanta",
        options,
      ),
    ).toBe("");
  });
});
