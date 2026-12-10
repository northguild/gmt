import { clearFormatterCache } from "../src/internal/formatterCache";
import { formatDate, getLocaleMonthNames } from "../src/plain";
import { bench } from "./fixtures";

// One locale, repeated: the formatter is the cost.
describe("formatDate and getLocaleMonthNames", () => {
  bench(
    "formatDate, de-DE",
    () => {
      formatDate("2024-03-15", "de-DE", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    },
    { time: 500 },
  );
  bench(
    "getLocaleMonthNames, de-DE",
    () => {
      getLocaleMonthNames("de-DE", "long");
    },
    { time: 500 },
  );
});

// CORE-112: the week-year guard. `en` is the dormant path (the native formatter, unchanged); `gd`
// prints the week-year in CLDR 48, so its formatter is a guarded stand-in whose `format` repairs
// the year. The first call pays the verdict once per pattern; a repeat call pays the repair only.
describe("formatDate, week-year guard", () => {
  const options = { year: "numeric", month: "short" } as const;
  bench(
    "formatDate gd first call",
    () => {
      clearFormatterCache();
      formatDate("2024-12-30", "gd", options);
    },
    { time: 500 },
  );
  bench(
    "formatDate gd cached",
    () => {
      formatDate("2024-12-30", "gd", options);
    },
    { time: 500 },
  );
  bench(
    "formatDate en cached",
    () => {
      formatDate("2024-12-30", "en", options);
    },
    { time: 500 },
  );
});

// CORE-117: chinese text from the host's own words. The agreeing date takes the fast path (the
// host's text, one reading per call); a differing date prints through a whole twin, cold on the
// first call (a host scan, memoised) and warm after; a date with no whole twin prints from three
// host dates. Each loop is bounded: the whole-twin scan is at most 425 days; a leap month is
// searched once a year outward from 2000 (at most 3000 years each way, about 1500 reads for the
// worst code, M01L, whose first host month is 2148); the year twin 150 probes; the day twin 400.
// Every search is memoised, so the cold rows clear the cache. Measured (Node 26, ICU 78): agreeing
// 26 us; whole twin warm 40 us; three-twin warm 62 us; cold whole twin 1.3 ms; cold M01L 36 ms
// chinese and 33 ms dangi (the dearest first use; the other 23 codes are under 5 ms).
describe("formatDate, chinese text", () => {
  const options = { dateStyle: "full" } as const;
  bench(
    "formatDate chinese agreeing date (2024-07-10)",
    () => {
      formatDate("2024-07-10", "en-u-ca-chinese", options);
    },
    { time: 500 },
  );
  bench(
    "formatDate chinese differing date, cold (2027-02-06)",
    () => {
      clearFormatterCache();
      formatDate("2027-02-06", "en-u-ca-chinese", options);
    },
    { time: 500 },
  );
  bench(
    "formatDate chinese differing date, warm (2027-02-06)",
    () => {
      formatDate("2027-02-06", "en-u-ca-chinese", options);
    },
    { time: 500 },
  );
  bench(
    "formatDate chinese three-twin date, warm (1898-02-23, M01L)",
    () => {
      formatDate("1898-02-23", "en-u-ca-chinese", options);
    },
    { time: 500 },
  );
  bench(
    "formatDate chinese leap first month, cold (1898-02-23, M01L)",
    () => {
      clearFormatterCache();
      formatDate("1898-02-23", "en-u-ca-chinese", options);
    },
    { time: 500 },
  );
  bench(
    "formatDate dangi leap first month, cold (1898-02-23, M01L)",
    () => {
      clearFormatterCache();
      formatDate("1898-02-23", "en-u-ca-dangi", options);
    },
    { time: 500 },
  );
});
