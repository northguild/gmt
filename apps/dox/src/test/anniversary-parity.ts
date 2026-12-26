/**
 * The facts an anniversary tool returns, recorded from the page's own reading for a parity test.
 * The test hands this to `vi.mock` of its facts module.
 */
import type { YearsFacts } from "~/lib/anniversary-dates";

export function recordingYearsFacts<
  M extends { yearsFacts(...args: never[]): YearsFacts | null },
>(real: M, record: (reading: unknown) => unknown): M {
  return {
    ...real,
    yearsFacts: (...args: Parameters<M["yearsFacts"]>) => {
      const facts = real.yearsFacts(...args);
      record(
        facts && {
          years: facts.years,
          isoDates: facts.isos[0],
          weekdays: facts.weekdays[0],
        },
      );
      return facts;
    },
  };
}
