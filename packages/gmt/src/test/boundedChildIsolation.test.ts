import {
  BOUNDED_CHILD_TEST_TIMEOUT_MS,
  runInBoundedChild,
} from "./boundedChild";
import { totalDuration } from "../duration/calculate/totalDuration";

describe(
  "runInBoundedChild isolation",
  { timeout: BOUNDED_CHILD_TEST_TIMEOUT_MS },
  () => {
    // Slower than 1 s wherever the child runs to its limit: it has to be stopped inside the count.
    // WebKit's `terminate()` does not stop a worker inside that native loop, which holds the
    // process's lock on the Hebrew calendar (context/domination/polyfill-bugs/am.md, § AM).
    it("stops a child without holding up the next Hebrew call", async () => {
      const run = await runInBoundedChild(
        [
          'gmt.diffDate("-271821-04-19[u-ca=hebrew]", "+275760-09-13[u-ca=hebrew]", "months")',
        ],
        { timeoutMs: 1_000 },
      );

      const started = performance.now();
      const days = totalDuration("P1Y", "days", {
        relativeTo: "2024-02-24[u-ca=hebrew]",
      });
      const ms = performance.now() - started;

      expect(days).toBe(385);
      expect(ms).toBeLessThan(5_000);
      expect(run.crashed).toBe(false);
      // An engine that counts fast enough finishes, and that is right too. Any other value means
      // the child never ran the count that this test is about.
      if (!run.timedOut) expect(run.calls[0]?.value).toBe(6_772_637);
    });

    it("reports the calls before an error, and the error", async () => {
      const run = await runInBoundedChild([
        'gmt.diffDate("2024-01-01", "2024-01-03", "days")',
        '(() => { throw new Error("boom") })()',
      ]);

      expect(run.calls.map((call) => call.value)).toStrictEqual([2]);
      expect(run.timedOut).toBe(false);
      expect(run.crashed).toBe(true);
      expect(run.stderr).toContain("boom");
    });
  },
);
