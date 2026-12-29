import { bundledRanges } from "../test/bundledRanges";

/*
 * A range pattern can hold the week-year letter `Y` where the single pattern does not, and V8 then
 * aborts the process in `formatRangeToParts` (nodejs/node#67076). An abort cannot be caught, so
 * each row runs in a child process. The years are the true dates': buddhist = ISO year + 543, roc
 * = 1912 - ISO year before the Republic, japanese before 1873 the Gregorian year.
 */

const zoned = (date: string) => `${date}T10:00:00+00:00[UTC]`;
const time = (calendar: string) => ({ calendar, timeStyle: "short" });

describe("ranges whose engine pattern holds the week-year letter", () => {
  const run = bundledRanges("cutover");

  it.each`
    name                     | args                                                                             | expected
    ${"formatZonedRange"}    | ${[zoned("1549-12-29"), zoned("1549-12-31"), "my", time("buddhist")]}            | ${["BE ၂၉/၁၂/၂၀၉၂", "BE ၃၁/၁၂/၂၀၉၂"]}
    ${"formatZonedRange"}    | ${[zoned("1549-12-29"), zoned("1549-12-31"), "my", time("roc")]}                 | ${["BROC ၂၉/၁၂/၃၆၃", "BROC ၃၁/၁၂/၃၆၃"]}
    ${"formatZonedRange"}    | ${[zoned("1549-12-29"), zoned("1549-12-31"), "my", time("japanese")]}            | ${["၁၅၄၉", "၂၉", "၃၁"]}
    ${"formatDateTimeRange"} | ${["1549-12-29T10:00", "1549-12-31T10:00", "my", time("buddhist")]}              | ${["BE ၂၉/၁၂/၂၀၉၂", "BE ၃၁/၁၂/၂၀၉၂"]}
    ${"formatDateTimeRange"} | ${["1549-12-29T10:00", "1549-12-31T10:00", "my", time("roc")]}                   | ${["BROC ၂၉/၁၂/၃၆၃", "BROC ၃၁/၁၂/၃၆၃"]}
    ${"formatDateTimeRange"} | ${["1549-12-29T10:00", "1549-12-31T10:00", "my", time("japanese")]}              | ${["၁၅၄၉", "၂၉", "၃၁"]}
    ${"formatZonedRange"}    | ${[zoned("1700-12-31"), zoned("1701-01-01"), "my", time("japanese")]}            | ${["၁၇၀၀", "၁၇၀၁"]}
    ${"formatZonedRange"}    | ${[zoned("1860-01-01"), zoned("1860-01-02"), "my", time("japanese")]}            | ${["၁၈၆၀"]}
    ${"formatDateRange"}     | ${["1582-10-17", "1600-02-29", "kok", { calendar: "japanese", day: "numeric" }]} | ${["1582", "1600", "17", "29"]}
    ${"formatDateRange"}     | ${["1582-10-17", "1600-02-29", "kok", { calendar: "japanese", day: "2-digit" }]} | ${["1582", "1600", "17", "29"]}
  `(
    "$name prints $args.0 to $args.1 in $args.2 with calendar $args.3.calendar and day $args.3.day",
    ({ name, args, expected }) => {
      const text = run(name as string, args as unknown[]);
      for (const piece of expected as string[]) {
        expect(text).toContain(piece);
      }
    },
  );
});
