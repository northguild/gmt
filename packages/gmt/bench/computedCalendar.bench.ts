import {
  type ComputedCalendar,
  computedDateAdd,
  computedDateUntil,
} from "../src/internal/computedCalendar";
import { MAX_EPOCH_DAY, MIN_EPOCH_DAY } from "../src/internal/epochDay";
import {
  ARMENIAN_CALENDAR,
  armenianFieldsAt,
} from "../src/internal/computedCalendar/armenian";
import { JULIAN_CALENDAR } from "../src/internal/computedCalendar/julian";
import {
  REVISED_JULIAN_CALENDAR,
  revisedJulianFieldsAt,
} from "../src/internal/computedCalendar/revisedJulian";
import {
  VIETNAMESE_CALENDAR,
  vietnameseFieldsAt,
} from "../src/internal/computedCalendar/vietnamese";
import { bench } from "./fixtures";

/* Every Julian contract member is O(1), so every row below must be flat. */
const JULIAN: ComputedCalendar = JULIAN_CALENDAR;

const ZERO = { years: 0, months: 0, weeks: 0, days: 0 };
const START = JULIAN.epochDayOf(2000, 1, 15);

describe("computed calendar core", () => {
  // Loop bound: none; every contract member is O(1).
  bench(
    "computedDateAdd, 1 month",
    () => {
      computedDateAdd(JULIAN, START, { ...ZERO, months: 1 }, "constrain");
    },
    { time: 500 },
  );
  bench(
    "computedDateAdd, 10 years",
    () => {
      computedDateAdd(JULIAN, START, { ...ZERO, years: 10 }, "constrain");
    },
    { time: 500 },
  );
  for (const [label, from, to] of [
    ["1 day", START, START + 1],
    ["1 year", START, START + 365],
    ["10 years", START, START + 3650],
    // Temporal's whole range, about 547 000 years.
    ["full range", MIN_EPOCH_DAY, MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `computedDateUntil, year, ${label}`,
      () => {
        computedDateUntil(JULIAN, from, to, "year");
      },
      { time: 500 },
    );
  }
});

/* Revised Julian members are all O(1) too: flat rows only. */
const REVISED: ComputedCalendar = REVISED_JULIAN_CALENDAR;
const REVISED_START = REVISED.epochDayOf(2000, 1, 15);

describe("Revised Julian core", () => {
  // Loop bound: none; the estimate needs at most one correction.
  for (const [label, day] of [
    ["2024", REVISED.epochDayOf(2024, 6, 1)],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `revisedJulianFieldsAt, ${label}`,
      () => {
        revisedJulianFieldsAt(day);
      },
      { time: 500 },
    );
  }
  for (const [label, from, to] of [
    ["1 day", REVISED_START, REVISED_START + 1],
    ["full range", MIN_EPOCH_DAY, MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `Revised Julian computedDateUntil, year, ${label}`,
      () => {
        computedDateUntil(REVISED, from, to, "year");
      },
      { time: 500 },
    );
  }
});

/* Armenian members are closed formulas: every row below must be flat. */
const ARMENIAN: ComputedCalendar = ARMENIAN_CALENDAR;
const ARMENIAN_START = ARMENIAN.epochDayOf(1476, 6, 1);

describe("Armenian core", () => {
  // Loop bound: none; every member is O(1).
  for (const [label, day] of [
    ["1970", 0],
    ["-271821", MIN_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `armenianFieldsAt, ${label}`,
      () => {
        armenianFieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Armenian computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        ARMENIAN,
        ARMENIAN_START,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Armenian computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        ARMENIAN,
        ARMENIAN_START,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Armenian computedDateUntil, month, full range",
    () => {
      computedDateUntil(ARMENIAN, MIN_EPOCH_DAY, MAX_EPOCH_DAY, "month");
    },
    { time: 500 },
  );
});

/*
 * Vietnamese years come from a table or from mean motion. The three field rows and the year row are
 * flat. The two month rows grow with the years crossed, as they do for `chinese`.
 */
const VIETNAMESE: ComputedCalendar = VIETNAMESE_CALENDAR;
const VIETNAMESE_START = VIETNAMESE.epochDayOf(2026, 11, 12);

describe("Vietnamese core", () => {
  // Loop bound: the month rows read each year between the two dates once.
  for (const [label, day] of [
    ["1970", 0],
    ["-271821", MIN_EPOCH_DAY],
    ["+275760", MAX_EPOCH_DAY],
  ] as const) {
    bench(
      `vietnameseFieldsAt, ${label}`,
      () => {
        vietnameseFieldsAt(day);
      },
      { time: 500 },
    );
  }
  bench(
    "Vietnamese computedDateAdd, 200000 years",
    () => {
      computedDateAdd(
        VIETNAMESE,
        VIETNAMESE_START,
        { ...ZERO, years: 200_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Vietnamese computedDateAdd, 2000000 months",
    () => {
      computedDateAdd(
        VIETNAMESE,
        VIETNAMESE_START,
        { ...ZERO, months: 2_000_000 },
        "constrain",
      );
    },
    { time: 500 },
  );
  bench(
    "Vietnamese computedDateUntil, month, full range",
    () => {
      computedDateUntil(VIETNAMESE, MIN_EPOCH_DAY, MAX_EPOCH_DAY, "month");
    },
    { time: 500 },
  );
});
