import { Temporal } from "../src/internal/temporal";
import { describe } from "vitest";
import { dwellTime } from "../src/transport";
import {
  intervalCountZoned,
  intervalOverlappingDaysZoned,
  intervalSplitAtZoned,
  roundZoned,
} from "../src/zoned";
import { bench } from "./fixtures";

const ZONE = "Europe/London";
// The string carries the zone's real offset for that date: a wrong one is invalid input.
const zoned = (date: string) =>
  Temporal.PlainDate.from(date).toZonedDateTime(ZONE).toString();
const START = zoned("2024-01-01");
const years: Array<[string, number]> = [
  ["1 year", 1],
  ["10 years", 10],
  ["100 years", 100],
];

describe("intervalCountZoned", () => {
  for (const unit of ["day", "hour", "month"]) {
    for (const [name, n] of years) {
      // An hour count over 100 years is the slowest row; the library caps it.
      const end = zoned(
        Temporal.PlainDate.from("2024-01-01").add({ years: n }).toString(),
      );
      bench(
        `${unit}, ${name}`,
        () => {
          intervalCountZoned(START, end, unit);
        },
        { time: 500 },
      );
    }
  }
});

describe("intervalOverlappingDaysZoned", () => {
  for (const [name, n] of years) {
    const end = zoned(
      Temporal.PlainDate.from("2024-01-01").add({ years: n }).toString(),
    );
    bench(
      name,
      () => {
        intervalOverlappingDaysZoned(START, end, START, end);
      },
      { time: 500 },
    );
  }
});

describe("dwellTime", () => {
  for (const [name, n] of years) {
    const exit = `${Temporal.PlainDate.from("2024-01-01").add({ years: n }).toString()}T00:00:00Z`;
    bench(
      name,
      () => {
        dwellTime("2024-01-01T00:00:00Z", exit, ZONE);
      },
      { time: 500 },
    );
  }
});

describe("intervalSplitAtZoned", () => {
  const end = zoned("2124-01-01");
  for (const count of [100, 1000]) {
    // Points spread over the 100 years, in reverse so the sort has work.
    const step = Math.floor((100 * 365) / count);
    const points = Array.from({ length: count }, (_, i) =>
      zoned(
        Temporal.PlainDate.from("2024-01-01")
          .add({ days: (count - i) * step - 1 })
          .toString(),
      ),
    );
    bench(
      `${count} points`,
      () => {
        intervalSplitAtZoned(START, end, points);
      },
      { time: 500 },
    );
  }
});

// Every run asks the runtime for each transition again.
describe("cold, 100 years", () => {
  const end = zoned("2124-01-01");
  const options = { time: 500 };

  for (const unit of ["day", "hour", "month"]) {
    bench(
      `intervalCountZoned, ${unit}`,
      () => {
        intervalCountZoned(START, end, unit);
      },
      options,
    );
  }

  bench(
    "intervalOverlappingDaysZoned",
    () => {
      intervalOverlappingDaysZoned(START, end, START, end);
    },
    options,
  );

  bench(
    "dwellTime",
    () => {
      dwellTime("2024-01-01T00:00:00Z", "2124-01-01T00:00:00Z", ZONE);
    },
    options,
  );
});

describe("roundZoned", () => {
  const value = "2024-06-15T16:34:56-04:00[America/New_York]";

  bench(
    "to the day, America/New_York",
    () => {
      roundZoned(value, { smallestUnit: "day" });
    },
    { time: 500 },
  );
});

describe("lunisolar month buckets", () => {
  // Loop bound: the walk steps once per zone transition inside each month it measures, and the
  // zone has none after 1949, so about one step per chinese month: 2 474 between these ends.
  // Shanghai kept local mean time (+08:05:43) in 1900, so the strings come from the zone, not
  // from a typed offset the zone would refuse.
  const chinese = (date: string) =>
    Temporal.PlainDate.from(date)
      .toZonedDateTime("Asia/Shanghai")
      .withCalendar("chinese")
      .toString();
  const from = chinese("1900-02-01");
  const to = chinese("2100-02-01");
  if (intervalCountZoned(from, to, "month") !== 2474) {
    throw new Error("the lunisolar bench input no longer counts 2474 months");
  }
  bench(
    "lunisolar month buckets, 200 years",
    () => {
      intervalCountZoned(from, to, "month");
    },
    { time: 500 },
  );
});
