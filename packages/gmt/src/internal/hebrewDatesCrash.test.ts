import { bundledRanges } from "../test/bundledRanges";

/*
 * A repaired Hebrew range reads the engine's range text, never its range parts: a range pattern can
 * hold the week-year letter where the single pattern does not, and V8 then aborts the process
 * (nodejs/node#67076). Each row runs in a child process. The days are the published Hebrew
 * arithmetic's: ISO -005000-06-15 is 15 Tamuz -1240, Burmese digits \u1041\u1045.
 */

const zoned = (date: string) => `${date}T10:00:00+00:00[UTC]`;
const time = { calendar: "hebrew", timeStyle: "short" };

describe("Hebrew ranges whose engine pattern holds the week-year letter", () => {
  const run = bundledRanges("hebrew");

  it.each`
    name                     | args
    ${"formatZonedRange"}    | ${[zoned("-005000-06-15"), zoned("-005000-06-16"), "my", time]}
    ${"formatDateTimeRange"} | ${["-005000-06-15T10:00", "-005000-06-16T10:00", "my", time]}
  `("$name prints the true days for $args", ({ name, args }) => {
    const text = run(name as string, args as unknown[]);
    expect(text).toContain("၁၅");
    expect(text).toContain("၁၆");
    expect(text).toContain("၁၂၄၀");
  });
});
