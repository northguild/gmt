import {
  BOUNDED_CHILD_TEST_TIMEOUT_MS,
  runInBoundedChild,
} from "../../test/boundedChild";
import { calendarSystems } from "../calendarSystemIds";
import { MAX_MONTHS_IN_RANGE, assertMonthsInRange } from "./monthRange";

/*
 * The bound is an upper bound derived from the specification (see monthRange.ts); the rows here
 * check it against the real full-range month count of every GMT calendar.
 */

describe("assertMonthsInRange", () => {
  it("MAX_MONTHS_IN_RANGE is the derivation, 13 months × (⌈200,000,001 days / 353⌉ + 1 years)", () => {
    expect(MAX_MONTHS_IN_RANGE).toBe(13 * (Math.ceil(200_000_001 / 353) + 1));
  });

  it.each`
    months
    ${7_365_462}
    ${-7_365_462}
    ${0}
    ${1}
  `("months $months → no throw (at or inside the bound)", ({ months }) => {
    expect(() => {
      assertMonthsInRange(months);
    }).not.toThrow();
  });

  it.each`
    months
    ${7_365_463}
    ${-7_365_463}
    ${4_294_967_295}
    ${-4_294_967_295}
  `("months $months → RangeError (past the bound)", ({ months }) => {
    expect(() => {
      assertMonthsInRange(months);
    }).toThrow(RangeError);
  });
});

/*
 * JavaScriptCore counts Islamic months one at a time (record AJ in
 * `context/domination/polyfill-bugs/ah-aj.md`): the whole range takes about 10 s on the CI runners,
 * and the slowest run seen took over 12 s. The limit is about 4 times the usual cost; the test
 * timeout adds the same cold-load margin as every other bounded-child test. Hebrew, about twelve
 * times slower, keeps the default limit and its tags: 40 s would leave it a margin of 1.2, so a
 * faster runner would pass it by speed and turn its tag stale.
 */
const ISLAMIC_RANGE_CHILD_MS = 40_000;
const ISLAMIC_RANGE_TEST_TIMEOUT_MS =
  ISLAMIC_RANGE_CHILD_MS + BOUNDED_CHILD_TEST_TIMEOUT_MS;
const islamicCalendars = ["islamic-civil", "islamic-tbla", "islamic-umalqura"];

describe(
  "MAX_MONTHS_IN_RANGE covers every calendar",
  { timeout: BOUNDED_CHILD_TEST_TIMEOUT_MS },
  () => {
    const monthsAcrossRange = async (
      calendar: string,
      options?: { timeoutMs: number },
    ) => {
      const run = await runInBoundedChild(
        [
          `gmt.diffDate("-271821-04-19[u-ca=${calendar}]", "+275760-09-13[u-ca=${calendar}]", "months")`,
        ],
        options,
      );
      expect(
        { timedOut: run.timedOut, crashed: run.crashed },
        run.stderr,
      ).toEqual({ timedOut: false, crashed: false });
      return run.calls[0]?.value;
    };

    const defaultRows = calendarSystems
      .filter((calendar) => !islamicCalendars.includes(calendar))
      .map((calendar) => ({ calendar }));
    const islamicRows = islamicCalendars.map((calendar) => ({ calendar }));

    it("the default and Islamic tables together are every calendar", () => {
      expect(
        [...defaultRows, ...islamicRows].map(({ calendar }) => calendar).sort(),
      ).toEqual([...calendarSystems].sort());
    });

    it.each(defaultRows)(
      "$calendar: the whole date range is fewer months than the bound",
      async ({ calendar }) => {
        const months = await monthsAcrossRange(calendar);
        expect(typeof months).toBe("number");
        expect(Math.abs(months as number)).toBeLessThan(MAX_MONTHS_IN_RANGE);
      },
    );

    it.each(islamicRows)(
      "$calendar: the whole date range is fewer months than the bound",
      async ({ calendar }) => {
        const months = await monthsAcrossRange(calendar, {
          timeoutMs: ISLAMIC_RANGE_CHILD_MS,
        });
        expect(typeof months).toBe("number");
        expect(Math.abs(months as number)).toBeLessThan(MAX_MONTHS_IN_RANGE);
      },
      ISLAMIC_RANGE_TEST_TIMEOUT_MS,
    );

    it("hebrew: the whole date range is 6,772,637 months (the largest of any calendar)", async () => {
      expect(await monthsAcrossRange("hebrew")).toBe(6_772_637);
    });
  },
);
