import { formatDate } from "../plain/format/formatDate";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateTimeRange } from "../plain/format/formatDateTimeRange";

// D29, by pair: ranges an engine prints wrong for two dates alone. Every expected value is a date
// arithmetic fact (a year number, a day), so the rows hold on every engine.

describe("a month and day a year apart names both years", () => {
  it.each`
    calendar           | first     | last
    ${"gregory"}       | ${"2024"} | ${"2025"}
    ${"buddhist"}      | ${"2567"} | ${"2568"}
    ${"roc"}           | ${"113"}  | ${"114"}
    ${"japanese"}      | ${"6"}    | ${"7"}
    ${"coptic"}        | ${"1740"} | ${"1741"}
    ${"ethiopic"}      | ${"2016"} | ${"2017"}
    ${"ethioaa"}       | ${"7516"} | ${"7517"}
    ${"indian"}        | ${"1946"} | ${"1947"}
    ${"persian"}       | ${"1403"} | ${"1404"}
    ${"islamic-civil"} | ${"1446"} | ${"1447"}
  `("$calendar: $first and $last", ({ calendar, first, last }) => {
    const text = formatDateRange(
      "2024-07-10",
      "2025-07-10",
      `en-u-ca-${calendar}`,
      { month: "long", day: "numeric" },
    );
    const numbers = text.match(/\d+/g) ?? [];
    expect(numbers).toContain(first);
    expect(numbers).toContain(last);
  });
});

// The eras decide: a month and day in two eras names no year, as in the Gregorian calendar, and a
// calendar with one era names both.
describe("a month and day in two eras names no year", () => {
  it.each`
    calendar      | start              | end             | days
    ${"gregory"}  | ${"-000010-07-10"} | ${"0010-07-10"} | ${["10", "10"]}
    ${"japanese"} | ${"1872-12-31"}    | ${"1873-01-01"} | ${["31", "1"]}
    ${"roc"}      | ${"1911-12-31"}    | ${"1912-01-01"} | ${["31", "1"]}
    ${"ethiopic"} | ${"0005-07-10"}    | ${"2024-07-10"} | ${["18", "3"]}
  `("$calendar $start to $end", ({ calendar, start, end, days }) => {
    for (const weekday of [undefined, "short"] as const) {
      const text = formatDateRange(start, end, `en-u-ca-${calendar}`, {
        weekday,
        month: "long",
        day: "numeric",
      });
      expect(text.match(/\d+/g)).toEqual(days);
    }
  });

  it("names both years of a coptic range across its year 1", () => {
    const text = formatDateRange("0283-08-28", "0284-08-29", "en-u-ca-coptic", {
      month: "long",
      day: "numeric",
    });
    expect(text.match(/-?\d+/g)).toEqual(["5", "-1", "1", "1"]);
  });

  it("writes no negative year across the Hijra", () => {
    for (const weekday of [undefined, "short"] as const) {
      const text = formatDateRange(
        "0621-07-10",
        "0630-07-10",
        "en-u-ca-islamic-civil",
        { weekday, month: "long", day: "numeric" },
      );
      expect(text).not.toMatch(/-\d/);
    }
  });
});

describe("a range back in time to a date before 1582-10-15 keeps both dates", () => {
  it.each`
    locale                | options                                                | wanted
    ${"en"}               | ${{ year: "numeric", month: "short", day: "numeric" }} | ${["30", "1997", "10", "1581"]}
    ${"en"}               | ${{ dateStyle: "full" }}                               | ${["30", "1997", "10", "1581"]}
    ${"de"}               | ${{ dateStyle: "long" }}                               | ${["30", "1997", "10", "1581"]}
    ${"en-u-ca-iso8601"}  | ${{ year: "numeric", month: "short", day: "numeric" }} | ${["1997", "30", "1581", "10"]}
    ${"en-u-ca-buddhist"} | ${{ year: "numeric", month: "short", day: "numeric" }} | ${["30", "2540", "10", "2124"]}
  `("$locale $options", ({ locale, options, wanted }) => {
    const text = formatDateRange("1997-07-30", "1581-09-10", locale, options);
    expect(text.match(/\d+/g)).toEqual(wanted);
  });

  it("leaves a range back in time after 1582 as it is", () => {
    const options = {
      year: "numeric",
      month: "short",
      day: "numeric",
    } as const;
    expect(formatDateRange("1997-07-30", "1996-07-30", "en", options)).toBe(
      "Jul 30, 1997 - Jul 30, 1996",
    );
  });
});

/** What a year before the Hijra must match: `""` where the engine has no name for its era. */
const wantedYear = (): RegExp =>
  formatDate("0600-03-20", "en-u-ca-islamic-civil", { year: "numeric" }) === ""
    ? /^$/
    : /\b24\b/;

describe("a range before the Hijra has no year with a minus sign", () => {
  it.each`
    calendar              | options                                                  | end
    ${"islamic-civil"}    | ${{ year: "numeric", month: "numeric", day: "numeric" }} | ${"0601-03-20"}
    ${"islamic-civil"}    | ${{ year: "numeric" }}                                   | ${"0601-03-20"}
    ${"islamic-civil"}    | ${{ dateStyle: "medium" }}                               | ${"0600-03-21"}
    ${"islamic-civil"}    | ${{ dateStyle: "medium" }}                               | ${"2024-03-20"}
    ${"islamic-tbla"}     | ${{ year: "numeric" }}                                   | ${"0601-03-20"}
    ${"islamic-umalqura"} | ${{ year: "numeric" }}                                   | ${"0601-03-20"}
  `("$calendar $options to $end", ({ calendar, options, end }) => {
    const text = formatDateRange(
      "0600-03-20",
      end,
      `en-u-ca-${calendar}`,
      options,
    );
    expect(text).not.toMatch(/-\d/);
    expect(text).toMatch(wantedYear());
  });

  it("writes the year of the added date by its era", () => {
    const text = formatDateTimeRange(
      "0600-03-20T06:00:00",
      "0600-03-21T06:00:00",
      "en-u-ca-islamic-civil",
      { hour: "numeric" },
    );
    expect(text).not.toMatch(/-\d/);
    expect(text).toMatch(wantedYear());
  });
});
