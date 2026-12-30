import { convertUtcToUnix } from "../utc/convert/convertUtcToUnix";
import { formatDate } from "../plain/format/formatDate";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateTimeRange } from "../plain/format/formatDateTimeRange";
import { formatZonedRange } from "../zoned/format/formatZonedRange";
import { cachedFormatter } from "./formatterCache";
import { losesField } from "./rangeLoss";
import type { DateTimeFormatOptions } from "../types";

// D29, by pair: ranges an engine prints wrong for two dates alone. Every expected value is a date
// arithmetic fact (a year number, a day), so the rows hold on every engine.

/** The same two dates as printed by the date, the date-time and the zoned range function. */
const threeRanges = (
  start: string,
  end: string,
  locale: string,
  options: DateTimeFormatOptions,
): string[] => [
  formatDateRange(start, end, locale, options),
  formatDateTimeRange(`${start}T00:00`, `${end}T00:00`, locale, options),
  formatZonedRange(
    `${start}T00:00+00:00[UTC]`,
    `${end}T00:00+00:00[UTC]`,
    locale,
    options,
  ),
];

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

describe("the three range functions print one text for the same dates", () => {
  it.each`
    locale                | years
    ${"fa-u-ca-gregory"}  | ${["2018", "2020"]}
    ${"fa"}               | ${["1396", "1398"]}
    ${"fa-u-ca-buddhist"} | ${["2561", "2563"]}
    ${"en"}               | ${["2018", "2020"]}
  `("$locale names $years", ({ locale, years }) => {
    const options = {
      month: "long",
      day: "numeric",
      numberingSystem: "latn",
    } as const;
    const texts = threeRanges("2018-03-05", "2020-03-05", locale, options);
    expect(new Set(texts).size).toBe(1);
    expect(texts[0]!.match(/\d{4}/g)).toEqual(years);
  });
});

// The eras decide: a month and day in two eras names no year, as in the Gregorian calendar, and a
// calendar with one era names both.
describe("a month and day in two eras names no year", () => {
  it.each`
    calendar      | start              | end             | days
    ${"gregory"}  | ${"-000010-07-10"} | ${"0010-07-10"} | ${["10", "10"]}
    ${"japanese"} | ${"2018-07-10"}    | ${"2020-07-10"} | ${["10", "10"]}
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

  // A japanese date before 1873 is in the Gregorian era AD, which runs on under the eras of Japan.
  it.each`
    start           | end             | numbers
    ${"1872-03-05"} | ${"1873-03-05"} | ${["5", "1872", "5", "6"]}
    ${"1872-12-31"} | ${"1873-01-01"} | ${["31", "1872", "1", "6"]}
    ${"1873-03-05"} | ${"1872-03-05"} | ${["5", "6", "5", "1872"]}
    ${"1000-03-05"} | ${"2020-03-05"} | ${["5", "1000", "5", "2"]}
    ${"1865-03-05"} | ${"1870-03-05"} | ${["5", "1865", "5", "1870"]}
    ${"1868-03-05"} | ${"1868-12-05"} | ${["5", "5"]}
  `(
    "names the years of a japanese range from before 1873: $start to $end",
    ({ start, end, numbers }) => {
      const texts = threeRanges(start, end, "en-u-ca-japanese", {
        month: "long",
        day: "numeric",
      });
      expect(new Set(texts).size).toBe(1);
      expect(texts[0]!.match(/\d+/g)).toEqual(numbers);
      expect(texts[0]!.includes("AD")).toBe(numbers.length > 2);
    },
  );

  // BC and AD are two eras in the japanese calendar as in the Gregorian one, and so are BC and Reiwa.
  it.each`
    start              | end                | numbers
    ${"-000043-03-15"} | ${"0044-03-15"}    | ${["15", "15"]}
    ${"0044-03-15"}    | ${"-000043-03-15"} | ${["15", "15"]}
    ${"-000043-03-15"} | ${"2024-03-05"}    | ${["15", "5"]}
  `(
    "names no year of a japanese range from BC: $start to $end",
    ({ start, end, numbers }) => {
      for (const language of ["en", "de"]) {
        const locale = `${language}-u-ca-japanese`;
        const options = { month: "long", day: "numeric" } as const;
        const texts = threeRanges(start, end, locale, options);
        expect(new Set(texts).size).toBe(1);
        expect(texts[0]!.match(/\d+/g)).toEqual(numbers);
      }
    },
  );

  // An engine starts eras of its own in these years (Meiji in 1868), but they are counted in AD: each
  // is one year, as 1867 is.
  it.each`
    start           | end
    ${"0701-02-05"} | ${"0701-12-05"}
    ${"1716-03-05"} | ${"1716-12-05"}
    ${"1864-02-05"} | ${"1864-12-05"}
    ${"1865-03-05"} | ${"1865-12-05"}
    ${"1865-04-05"} | ${"1865-04-25"}
    ${"1868-03-05"} | ${"1868-12-05"}
    ${"1868-12-05"} | ${"1868-03-05"}
  `(
    "prints a japanese range inside one year before 1873 as in 1867: $start to $end",
    ({ start, end }) => {
      const in1867 = (date: string): string => date.replace(/^\d+/, "1867");
      for (const language of ["ja", "en", "de", "wae"]) {
        const locale = `${language}-u-ca-japanese`;
        for (const options of [
          { day: "numeric" },
          { day: "numeric", hour: "numeric" },
          { month: "long", day: "numeric" },
          { month: "long" },
        ] as const) {
          expect(threeRanges(start, end, locale, options)).toEqual(
            threeRanges(in1867(start), in1867(end), locale, options),
          );
        }
      }
    },
  );

  // The engine takes such a range for one of two eras, whatever the calendar says: in these languages
  // its pattern for two eras drops an era or moves it to the other date.
  it.each`
    language | options                                                  | start           | end
    ${"ko"}  | ${{ year: "numeric", month: "short", day: "numeric" }}   | ${"1868-03-05"} | ${"2024-03-05"}
    ${"ca"}  | ${{ dateStyle: "long" }}                                 | ${"1867-03-05"} | ${"1926-12-26"}
    ${"ca"}  | ${{ dateStyle: "long" }}                                 | ${"1926-12-26"} | ${"1867-03-05"}
    ${"hr"}  | ${{ dateStyle: "medium" }}                               | ${"1867-03-05"} | ${"1926-12-26"}
    ${"tr"}  | ${{ year: "numeric", month: "numeric", day: "numeric" }} | ${"1860-03-05"} | ${"2019-05-01"}
    ${"tr"}  | ${{ year: "numeric", month: "numeric", day: "numeric" }} | ${"1872-12-31"} | ${"1873-01-01"}
    ${"ko"}  | ${{ year: "numeric", month: "short", day: "numeric" }}   | ${"1872-12-31"} | ${"1873-01-01"}
    ${"ca"}  | ${{ dateStyle: "long" }}                                 | ${"1873-01-01"} | ${"1872-12-31"}
    ${"hr"}  | ${{ dateStyle: "medium" }}                               | ${"1873-01-01"} | ${"1872-12-31"}
  `(
    "$language prints both dates of a japanese range from before 1873 in full: $start to $end",
    ({ language, options, start, end }) => {
      const locale = `${language}-u-ca-japanese`;
      const runs = (text: string) => text.match(/[\p{L}\p{M}\p{Nd}]+/gu) ?? [];
      const singles = [start, end].flatMap((date) =>
        runs(formatDate(date, locale, options)),
      );
      expect(singles.length).toBeGreaterThan(6);
      for (const text of threeRanges(start, end, locale, options)) {
        expect(runs(text)).toEqual(singles);
      }
    },
  );

  // The first and the last day of each era of Japan: era year 1 begins inside a Gregorian year.
  describe.each(["1867-03-05", "-000043-03-15"])(
    "a japanese range from %s names the era of its other date",
    (early) => {
      it.each([
        "1873-01-01",
        "1912-07-29",
        "1912-07-30",
        "1926-12-24",
        "1926-12-25",
        "1989-01-07",
        "1989-01-08",
        "2019-04-30",
        "2019-05-01",
      ])("%s", (late) => {
        const options = { dateStyle: "long" } as const;
        const locale = "en-u-ca-japanese";
        const [first, last] = [early, late].map((date) =>
          formatDate(date, locale, options),
        );
        // Some hosts write the era before the year in one date and after it in a range.
        const words = (text: string) =>
          text.match(/[\p{L}\p{N}]+/gu)!.toSorted();
        const dates = (text: string) => text.split(/\s[-–]\s/).map(words);
        for (const text of threeRanges(early, late, locale, options)) {
          expect(dates(text)).toEqual([words(first!), words(last!)]);
        }
        for (const text of threeRanges(late, early, locale, options)) {
          expect(dates(text)).toEqual([words(last!), words(first!)]);
        }
      });
    },
  );

  // The month and year of these languages name no era in this calendar; 44 stands on both sides.
  it.each`
    locale   | options
    ${"te"}  | ${{ year: "numeric", month: "long" }}
    ${"os"}  | ${{ year: "numeric", month: "long" }}
    ${"kea"} | ${{ year: "numeric", month: "long" }}
    ${"gd"}  | ${{ year: "numeric", month: "long" }}
    ${"fur"} | ${{ year: "numeric", month: "long" }}
    ${"yue"} | ${{ year: "numeric", era: "narrow" }}
    ${"yue"} | ${{ year: "numeric", era: "short" }}
  `(
    "a $locale japanese range between 44 BC and a later era names both eras with $options",
    ({ locale, options }) => {
      const eras = (calendar: string, date: string): string[] =>
        (["long", "short", "narrow"] as const).map(
          (era) =>
            cachedFormatter("DateTimeFormat", `${locale}-u-ca-${calendar}`, {
              era,
              timeZone: "UTC",
            })
              .formatToParts(convertUtcToUnix(`${date}T00:00:00Z`)!)
              .find((part) => part.type === "era")!.value,
        );
      const early = "-000043-03-05";
      const bc = eras("gregory", early);
      for (const [calendar, late] of [
        ["gregory", "0044-03-05"],
        ["japanese", "2024-03-05"],
      ] as const) {
        const other = eras(calendar, late);
        const texts = [[early, late] as const, [late, early] as const].flatMap(
          ([start, end]) =>
            threeRanges(start, end, `${locale}-u-ca-japanese`, options),
        );
        for (const text of texts) {
          const rest = bc
            .map((era) => text.replace(era, ""))
            .filter((each) => each !== text);
          expect(rest).not.toEqual([]);
          expect(
            rest.some((each) => other.some((era) => each.includes(era))),
          ).toBe(true);
        }
      }
    },
  );

  // `ms` writes BC as `S.M.`, which holds the narrow name of Shōwa.
  it.each`
    start              | end
    ${"1873-01-01"}    | ${"-000043-03-05"}
    ${"-000043-03-05"} | ${"1873-01-01"}
    ${"-000043-03-05"} | ${"1950-01-01"}
    ${"-000043-03-05"} | ${"0044-03-05"}
  `(
    "a ms japanese range from $start to $end writes BC as the single date does",
    ({ start, end }) => {
      const options = { dateStyle: "medium" } as const;
      const locale = "ms-u-ca-japanese";
      const era = cachedFormatter("DateTimeFormat", "ms-u-ca-gregory", {
        era: "short",
        timeZone: "UTC",
      })
        .formatToParts(convertUtcToUnix("-000043-03-05T00:00:00Z")!)
        .find((part) => part.type === "era")!.value;
      for (const text of threeRanges(start, end, locale, options)) {
        expect(text.split(era)).toHaveLength(2);
        expect(text.replace(era, "")).not.toMatch(/\.\s*\p{L}|\p{L}\./u);
      }
    },
  );

  // Both dates are in one era, which can print once. Some hosts write the later date of such a range
  // as month, year, day.
  it("prints the year, month and day of a ko range of old dates in order", () => {
    for (const options of [
      { dateStyle: "long" },
      { year: "numeric", month: "short", day: "numeric" },
    ] as const) {
      for (const [calendar, start, end, numbers] of [
        [
          "japanese",
          "1868-03-05",
          "1869-03-05",
          ["1868", "3", "5", "1869", "3", "5"],
        ],
        [
          "japanese",
          "1870-03-05",
          "1871-04-07",
          ["1870", "3", "5", "1871", "4", "7"],
        ],
        [
          "japanese",
          "1500-03-05",
          "1501-04-07",
          ["1500", "3", "5", "1501", "4", "7"],
        ],
        [
          "buddhist",
          "1500-03-05",
          "1501-04-07",
          ["2043", "3", "5", "2044", "4", "7"],
        ],
        ["roc", "1500-03-05", "1501-04-07", ["412", "3", "5", "411", "4", "7"]],
      ] as const) {
        for (const text of threeRanges(
          start,
          end,
          `ko-u-ca-${calendar}`,
          options,
        )) {
          expect(text.match(/\d+/g)).toEqual(numbers);
        }
      }
    }
  });

  // `ja` writes a range in numbers, shorter than its single dates.
  it.each`
    start           | end             | numbers
    ${"1872-03-05"} | ${"1873-03-05"} | ${[1872, 3, 5, 6, 3, 5]}
    ${"1872-12-31"} | ${"1873-01-01"} | ${[1872, 12, 31, 6, 1, 1]}
    ${"1000-03-05"} | ${"2020-03-05"} | ${[1000, 3, 5, 2, 3, 5]}
  `(
    "names the years of a ja japanese range from before 1873: $start to $end",
    ({ start, end, numbers }) => {
      const texts = threeRanges(start, end, "ja-u-ca-japanese", {
        month: "long",
        day: "numeric",
      });
      expect(new Set(texts).size).toBe(1);
      expect(texts[0]!.match(/\d+/g)?.map(Number)).toEqual(numbers);
      expect(texts[0]).toContain("西暦");
    },
  );

  // `ja` writes the year in a range of months. Where the era has no name that text is refused, and
  // the two months are left, as every other language writes them.
  it.each(["ja", "ko", "en"])(
    "gives one answer for a month alone across the Hijra: %s",
    (language) => {
      const texts = threeRanges(
        "0600-07-18",
        "0623-07-08",
        `${language}-u-ca-islamic-civil`,
        { month: "long" },
      );
      expect(new Set(texts).size).toBe(1);
      expect(texts[0]).not.toBe("");
      expect(texts[0]).not.toMatch(/-\d/);
    },
  );

  it("names both years of a coptic range across its year 1", () => {
    const text = formatDateRange("0283-08-28", "0284-08-29", "en-u-ca-coptic", {
      month: "long",
      day: "numeric",
    });
    expect(text.match(/-?\d+/g)).toEqual(["5", "-1", "1", "1"]);
  });

  it.each(["islamic-civil", "islamic-tbla", "islamic-umalqura"])(
    "names both years of a month and day across the Hijra, or prints nothing: %s",
    (calendar) => {
      const named =
        formatDate("0600-07-18", `de-u-ca-${calendar}`, { year: "numeric" }) !==
        "";
      for (const language of ["en", "de", "ar", "ja"]) {
        const locale = `${language}-u-ca-${calendar}-nu-latn`;
        const options = { month: "long", day: "numeric" } as const;
        const texts = threeRanges("0600-07-18", "0623-07-08", locale, options);
        expect(new Set(texts).size).toBe(1);
        expect(texts[0]).toMatch(
          named ? /(?<!\d)23(?!\d).*(?<!\d)2(?!\d)/ : /^$/,
        );
      }
    },
  );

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
    ${"en-u-ca-roc"}      | ${{ year: "numeric", month: "short", day: "numeric" }} | ${["30", "86", "10", "331"]}
  `("$locale $options", ({ locale, options, wanted }) => {
    const text = formatDateRange("1997-07-30", "1581-09-10", locale, options);
    expect(text.match(/\d+/g)).toEqual(wanted);
  });

  it.each`
    locale               | numbers
    ${"en"}              | ${["1582"]}
    ${"en-u-ca-iso8601"} | ${["1582"]}
  `("one month of 1582 is that month: $locale", ({ locale, numbers }) => {
    const options = { year: "numeric", month: "long" } as const;
    const text = formatDateRange("1582-10-20", "1582-10-01", locale, options);
    expect(text).toBe(formatDate("1582-10-01", locale, options));
    expect(text.match(/\d+/g)).toEqual(numbers);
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

// A buddhist and a roc single is right on an engine whose backward range is not, so the text such an
// engine prints is judged here on every engine.
describe("losesField reads a backward range by its forward one", () => {
  const options = {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  } as const;
  const start = convertUtcToUnix("1997-07-30T00:00:00Z", {
    epochUnit: "milliseconds",
  }) as number;
  const end = convertUtcToUnix("1581-09-10T00:00:00Z", {
    epochUnit: "milliseconds",
  }) as number;

  it.each(["gregory", "iso8601", "buddhist", "roc", "japanese"])(
    "%s",
    (calendar) => {
      const formatter = cachedFormatter(
        "DateTimeFormat",
        `en-u-ca-${calendar}`,
        options,
      );
      const judge = (text: string): boolean =>
        losesField(
          {
            text,
            formatter,
            options,
            resolved: formatter.resolvedOptions(),
            differs: "y",
            singles: formatter,
          },
          start,
          end,
        );
      // Two dates in one era name it once.
      const right =
        `${formatter.format(start)} – ${formatter.format(end)}`.replace(
          " BE –",
          " –",
        );
      expect(right).toContain("Sep 10");
      expect(judge(right.replace("Sep 10", "Aug 31"))).toBe(true);
      expect(judge(right)).toBe(false);
    },
  );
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
