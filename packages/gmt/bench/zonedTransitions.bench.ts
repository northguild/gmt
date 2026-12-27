import { Temporal } from "../src/internal/temporal";
import { describe } from "vitest";
import { zonedNextTransition } from "../src/internal/zonedWallClockOperations";
import { getDstTransitions } from "../src/zoned";
import { bench } from "./fixtures";

const OPTIONS = { time: 500 };

// These rows are warm: the polyfill remembers the offsets it has read, and GMT the last span it found
// without a change. What a first search reads is counted in
// `src/internal/zonedTransitionCost.test.ts`.
describe("getDstTransitions, one year", () => {
  for (const zone of ["Europe/London", "America/Fortaleza", "Asia/Tokyo"]) {
    bench(
      zone,
      () => {
        getDstTransitions(zone, 2024);
      },
      OPTIONS,
    );
  }
});

// Loop bound: one offset read each 5 days, up to three years, and none in a span remembered as
// having no change. 10 years goes to Temporal whole. Tokyo has no change after 1951, so each search
// runs to its limit.
describe("zonedNextTransition with a limit, no change to find", () => {
  const start =
    Temporal.PlainDate.from("2024-01-01").toZonedDateTime("Asia/Tokyo");
  for (const [name, span] of [
    ["30 days", { days: 30 }],
    ["1 year", { years: 1 }],
    ["10 years", { years: 10 }],
  ] as const) {
    const until = start.add(span).epochNanoseconds;
    bench(
      name,
      () => {
        zonedNextTransition(start, until);
      },
      OPTIONS,
    );
  }
});
