import { epochDayOf, isoFieldsOf } from "../src/internal/epochDay";
import {
  lunisolarDateAdd,
  lunisolarDateUntil,
  lunisolarFieldsOf,
} from "../src/internal/lunisolar";
import { bench } from "./fixtures";

const FIRST_DAY = epochDayOf(1900, 1, 1);
const LAST_DAY = epochDayOf(2102, 12, 31);
const ZERO = { years: 0, months: 0, weeks: 0, days: 0 };

/** Every day of 1900-2102 as ISO dates, built once. */
const days = Array.from({ length: LAST_DAY - FIRST_DAY + 1 }, (_, i) => {
  const [year, month, day] = isoFieldsOf(FIRST_DAY + i);
  return { year, month, day };
});

describe("lunisolar engine", () => {
  // Loop bound: one pass over 74 000 days, O(1) amortized each.
  // "Cold" reads each day once; the year-data memo is warm after the first pass, so a cold row is
  // the first iteration only. Both run the same sweep.
  bench(
    "lunisolarFieldsOf, every day of 1900-2102, chinese",
    () => {
      for (const iso of days) {
        lunisolarFieldsOf(iso, "chinese");
      }
    },
    { time: 500, warmupIterations: 0, iterations: 1 },
  );
  bench(
    "lunisolarFieldsOf, every day of 1900-2102, chinese, warm",
    () => {
      for (const iso of days) {
        lunisolarFieldsOf(iso, "chinese");
      }
    },
    { time: 500 },
  );

  // Loop bound: the year count is read off the two years; the month count off the ordinal
  // distance, which sums one year-data read per year between (203 here).
  bench(
    "lunisolarDateUntil, months, 1900-01-31 to 2102-12-31 (203 years)",
    () => {
      lunisolarDateUntil(
        { year: 1900, month: 1, day: 31 },
        { year: 2102, month: 12, day: 31 },
        "chinese",
        "month",
      );
    },
    { time: 500 },
  );
  bench(
    "lunisolarDateUntil, months, 2000-01-31 to 2020-12-31 (21 years)",
    () => {
      lunisolarDateUntil(
        { year: 2000, month: 1, day: 31 },
        { year: 2020, month: 12, day: 31 },
        "chinese",
        "month",
      );
    },
    { time: 500 },
  );
  bench(
    "lunisolarDateUntil, years, 1900-01-31 to 2102-12-31 (203 years)",
    () => {
      lunisolarDateUntil(
        { year: 1900, month: 1, day: 31 },
        { year: 2102, month: 12, day: 31 },
        "chinese",
        "year",
      );
    },
    { time: 500 },
  );
  bench(
    "lunisolarDateUntil, years, 2000-01-31 to 2020-12-31 (21 years)",
    () => {
      lunisolarDateUntil(
        { year: 2000, month: 1, day: 31 },
        { year: 2020, month: 12, day: 31 },
        "chinese",
        "year",
      );
    },
    { time: 500 },
  );

  // Mean-motion path: 10 000 years are year reads outside the table.
  bench(
    "lunisolarDateUntil, years, 10 000 years on the mean-motion path",
    () => {
      lunisolarDateUntil(
        { year: 3000, month: 1, day: 1 },
        { year: 13000, month: 1, day: 1 },
        "dangi",
        "year",
      );
    },
    { time: 500 },
  );
  bench(
    "lunisolarDateAdd, 10 000 years on the mean-motion path",
    () => {
      lunisolarDateAdd(
        { year: 3000, month: 1, day: 1 },
        "dangi",
        { ...ZERO, years: 10_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
});
