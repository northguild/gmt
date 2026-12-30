import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateTimeRange } from "../plain/format/formatDateTimeRange";
import { formatZonedRange } from "../zoned/format/formatZonedRange";
import {
  hostDateText,
  hostPlainRangeText,
  hostPart,
  hostRangeText,
  hostText,
} from "../test/hostIntl";

/*
 * CORE-112, D29: a range that drops, repeats or garbles a field of one date.
 *
 * ECMA-402 PartitionDateTimeRangePattern formats a range with the range pattern, and UTS #35 Part 4
 * (Interval Formats) builds that pattern so that each date's part holds every field its single
 * `format` prints. Where the CLDR interval data or ICU breaks that, the range is the locale's
 * fallback: `P + format(start) + J + format(end) + S` (UTS #35 `intervalFormatFallback`, `{0} – {1}`
 * in root), with the library's dashes written as ASCII. Every expected text below is written out
 * from the single texts and range texts Node 26.12.1 (ICU 78) prints, never from a library
 * function. The rows of the first two groups hold on an engine that has the defect and on one that
 * does not, as a fixed engine prints a range that already holds every field.
 */

/*
 * The dates, the years and the calendar are values and stay written out; the
 * wording of a locale (its weekday names, its day-period words, its digits) is the host's, so the
 * rows below that depend on it take it from the host's own `Intl.DateTimeFormat`. A host without
 * the data for a locale prints its fallback wording (English on a Chromium build that lacks `yo`),
 * which is the same dates in other words.
 */
const utc = (iso: string): string => `${iso}T00:00:00+00:00[UTC]`;
const utcTime = (wallClock: string): string => `${wallClock}+00:00[UTC]`;
/** The host's two singles joined by the locale fallback's ASCII dash (UTS #35 `{0} - {1}`). */
const joinedDates = (
  locale: string,
  options: Intl.DateTimeFormatOptions,
  from: string,
  to: string,
): string =>
  `${hostDateText(locale, options, from)} - ${hostDateText(locale, options, to)}`;
const joinedTimes = (
  locale: string,
  options: Intl.DateTimeFormatOptions,
  from: string,
  to: string,
): string =>
  `${hostText(locale, options, utcTime(from))} - ${hostText(locale, options, utcTime(to))}`;
/** A range with the dash's spacing taken out: whether the dash has spaces is the host's wording. */
const tight = (text: string): string => text.replace(/\s*-\s*/g, "-");

/**
 * The range a day period keeps its width in: the host's own, or the two single texts where the
 * host's range writes the period in another width than a single date does (Safari's `hi` range has
 * `दोप॰` beside the single's `दोपहर`).
 */
const rangeInSingleWidth = (
  locale: string,
  options: Intl.DateTimeFormatOptions,
  from: string,
  to: string,
): string => {
  const range = hostRangeText(locale, options, from, to);
  const words = [from, to].map((zoned) =>
    hostPart(locale, options, zoned, "dayPeriod"),
  );
  return words.every((word) => range.includes(word))
    ? range
    : `${hostText(locale, options, from)} - ${hostText(locale, options, to)}`;
};

describe("D29: a broken range prints as the two single dates joined by the locale's fallback", () => {
  it.each`
    locale               | options                                 | from            | to              | expected               | cause
    ${"fur-u-ca-hebrew"} | ${{ year: "numeric", month: "narrow" }} | ${"2024-07-10"} | ${"2025-07-10"} | ${"11 5784 - 11 5785"} | ${"hebrew prints the end's month with another value"}
  `(
    "formatDateRange of '$locale' with $options holds both dates whole ($cause)",
    ({ locale, options, from, to, expected }) => {
      expect(formatDateRange(from, to, locale, options)).toBe(expected);
    },
  );

  it("formatDateRange of 'yo' holds both dates whole (the end's weekday is printed twice)", () => {
    const options = {
      year: "numeric",
      month: "numeric",
      day: "numeric",
      weekday: "short",
    } as const;
    expect(formatDateRange("2024-07-10", "2024-07-11", "yo", options)).toBe(
      joinedDates("yo", options, "2024-07-10", "2024-07-11"),
    );
  });

  it("formatDateTimeRange of 'hi' keeps the day period of both times", () => {
    const options = {
      hour: "numeric",
      minute: "numeric",
      dayPeriod: "long",
    } as const;
    const from = "2024-05-15T13:25:00";
    const to = "2024-05-15T16:40:00";
    // The two singles, or the host's own range where it already holds both periods (WebKit
    // writes the period in the range in a shorter form than in a single).
    expect([
      joinedTimes("hi", options, from, to),
      hostRangeText("hi", options, utcTime(from), utcTime(to)),
    ]).toContain(formatDateTimeRange(from, to, "hi", options));
  });

  it("formatZonedRange of 'yo' is the same text from the same two dates", () => {
    expect(
      formatZonedRange(
        "2024-07-10T12:00:00+00:00[UTC]",
        "2024-07-11T12:00:00+00:00[UTC]",
        "yo",
        { year: "numeric", month: "numeric", day: "numeric", weekday: "short" },
      ),
    ).toBe(
      joinedDates(
        "yo",
        { year: "numeric", month: "numeric", day: "numeric", weekday: "short" },
        "2024-07-10",
        "2024-07-11",
      ),
    );
  });

  it("formatZonedRange of 'yo' with a zone name and a day period is that text too", () => {
    // ICU 77 (CLDR 47) writes the hour of 'yo' as `12h`, ICU 78 as `12`: the single's own text.
    const options = {
      weekday: "short",
      day: "numeric",
      month: "numeric",
      year: "numeric",
      hour: "numeric",
      dayPeriod: "long",
      timeZoneName: "long",
    } as const;
    expect(
      formatZonedRange(
        "2024-07-10T12:00:00+00:00[UTC]",
        "2024-07-11T12:00:00+00:00[UTC]",
        "yo",
        options,
      ),
    ).toBe(
      joinedTimes("yo", options, "2024-07-10T12:00:00", "2024-07-11T12:00:00"),
    );
  });

  // The same pattern, a month apart: the range drops the related year of both dates on every
  // engine (native `Sixth Month jia-chen – Seventh Month jia-chen`), the class `M`, not `y`. The
  // rows read the public range functions.
  it("formatRangeRepaired of chinese months apart holds the related year of both dates", () => {
    expect(
      formatDateRange("2024-07-10", "2024-08-10", "en-u-ca-chinese", {
        year: "numeric",
        month: "long",
      }),
    ).toBe("Sixth Month 2024(jia-chen) - Seventh Month 2024(jia-chen)");
  });

  it("formatRangeRepaired of chinese a year apart holds the related year of both dates", () => {
    expect(
      formatDateRange("2024-07-10", "2025-07-10", "en-u-ca-chinese", {
        year: "numeric",
        month: "long",
      }),
    ).toBe("Sixth Month 2024(jia-chen) - Sixth Month 2025(yi-si)");
  });

  it("formatRangeRepaired of chinese inside one month is the one single (the dates print alike)", () => {
    expect(
      formatDateRange("2024-07-10", "2024-07-12", "en-u-ca-chinese", {
        year: "numeric",
        month: "long",
      }),
    ).toBe("Sixth Month 2024(jia-chen)");
  });

  it("formatDateRange of fur-hebrew months apart keeps the year written once", () => {
    // The two dates share the year, which the engine writes once after both months (UTS #35 Part 4).
    // The separators are the host's: a host with no `fur` data falls back to its default locale
    // (ECMA-402 ResolveLocale) and joins the year with a space, not a slash.
    const options = { year: "numeric", month: "narrow" } as const;
    const text = formatDateRange(
      "2024-07-10",
      "2024-08-20",
      "fur-u-ca-hebrew",
      options,
    );
    expect(text).toBe(
      hostPlainRangeText(
        "fur-u-ca-hebrew",
        options,
        "2024-07-10",
        "2024-08-20",
      ),
    );
    expect(text.match(/\d+/g)).toEqual(["11", "12", "5784"]);
  });
});

/*
 * A pattern the detector flags is wrong for some classes of range only: an engine's interval data is
 * per greatest differing field. A range of another class, or one whose two dates print alike, is the
 * engine's own text and is never replaced by the two singles (UTS #35 Part 4: each class has its own
 * interval pattern; ECMA-402 PartitionDateTimeRangePattern: dates that print alike are one single).
 * Each expected text is the engine's range on Node 26.12.1 with the library's dash and space rules.
 */
describe("D29: a flagged pattern keeps the engine's range for a class it prints right", () => {
  const yo = {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  } as const;
  const hi = { hour: "numeric", minute: "numeric", dayPeriod: "long" } as const;

  it.each`
    from            | to              | shape
    ${"2024-07-10"} | ${"2025-07-10"} | ${"years apart"}
    ${"2024-07-10"} | ${"2024-08-10"} | ${"months apart"}
  `(
    "formatDateRange of 'yo' $shape ($from to $to) is the host's range",
    ({ from, to }) => {
      expect(formatDateRange(from, to, "yo", yo)).toBe(
        hostRangeText("yo", yo, utc(from), utc(to)),
      );
    },
  );

  // ECMA-402 PartitionDateTimeRangePattern: equal dates are one single text. Safari on macOS 26 writes
  // the `hi` range as `1:25-1:25`, so the expected text is the host's single date, not its range.
  it("formatDateRange of 'yo' prints one date twice as the host's single date", () => {
    expect(formatDateRange("2024-07-10", "2024-07-10", "yo", yo)).toBe(
      hostText("yo", yo, utc("2024-07-10")),
    );
  });

  it("formatDateTimeRange of 'hi' prints one time twice as the host's single time", () => {
    const time = "2024-05-15T13:25:00";
    expect(formatDateTimeRange(time, time, "hi", hi)).toBe(
      hostText("hi", hi, utcTime(time)),
    );
  });

  // Whether the dash of `1:25-1:40` has spaces, and the word for the period, are the host's.
  it.each`
    from                     | to                       | shape
    ${"2024-05-15T13:25:00"} | ${"2024-05-15T13:40:00"} | ${"minutes apart"}
    ${"2024-05-15T09:25:00"} | ${"2024-05-15T16:40:00"} | ${"day periods apart"}
  `(
    "formatDateTimeRange of 'hi' $shape ($from to $to) is the host's range",
    ({ from, to }) => {
      expect(tight(formatDateTimeRange(from, to, "hi", hi))).toBe(
        tight(rangeInSingleWidth("hi", hi, utcTime(from), utcTime(to))),
      );
    },
  );
});

/*
 * The flexible day period is its own field class between AM/PM and the hour (ECMA-402 Table 6:
 * [[AmPm]], [[DayPeriod]], [[Hour]]). Two times inside one AM/PM half whose day periods differ are
 * a DayPeriod-class range; two that print the same day period are an Hour-class range. Each
 * expected text is the engine's own on Node 22.22.2, 24.21.0 and 26.12.1 (same on all three) with
 * the library's dash and space rules.
 */
describe("D29: the flexible day period is its own class of range", () => {
  const long = {
    hour: "numeric",
    minute: "numeric",
    dayPeriod: "long",
  } as const;
  const short = {
    hour: "numeric",
    minute: "numeric",
    dayPeriod: "short",
  } as const;

  it.each`
    locale  | options  | from                     | to                       | expected                                         | shape
    ${"en"} | ${short} | ${"2024-05-15T13:25:00"} | ${"2024-05-15T14:40:00"} | ${"1:25 - 2:40 in the afternoon"}                | ${"one day period, Hour pattern kept"}
    ${"en"} | ${short} | ${"2024-05-15T13:25:00"} | ${"2024-05-15T18:40:00"} | ${"1:25 in the afternoon - 6:40 in the evening"} | ${"afternoon to evening in one PM half drops the start's period natively"}
    ${"am"} | ${long}  | ${"2024-05-15T12:10:00"} | ${"2024-05-15T18:45:00"} | ${"ከሰዓት 12:10 - በምሽት 6:45"}                      | ${"two periods in one PM half"}
    ${"am"} | ${short} | ${"2024-05-15T00:10:00"} | ${"2024-05-15T06:45:00"} | ${"በሌሊት 12:10 - ጥዋት 6:45"}                       | ${"two periods in one AM half"}
  `(
    "formatDateTimeRange of '$locale' with $options from '$from' to '$to' has $shape",
    ({ locale, options, from, to, expected }) => {
      expect(formatDateTimeRange(from, to, locale, options)).toBe(expected);
    },
  );

  // One day period, the Hour pattern kept (native `दोपहर 1:25–2:40`). The period's word, the digits
  // and the dash's spacing are the host's wording.
  it("formatDateTimeRange of 'hi' with one day period keeps the Hour pattern, in the host's wording", () => {
    const from = "2024-05-15T13:25:00";
    const to = "2024-05-15T14:40:00";
    expect(tight(formatDateTimeRange(from, to, "hi", long))).toBe(
      tight(rangeInSingleWidth("hi", long, utcTime(from), utcTime(to))),
    );
  });

  // The engine's `bn` range writes the period in a narrower width than a single date does
  // (`১:২৫–২:৪০ দুপুর` beside `দুপুরে`), so the two single texts are joined.
  it("formatDateTimeRange of 'bn' writes the period in the width a single date does", () => {
    const from = "2024-05-15T13:25:00";
    const to = "2024-05-15T14:40:00";
    expect(formatDateTimeRange(from, to, "bn", long)).toBe(
      `${hostText("bn", long, utcTime(from))} - ${hostText("bn", long, utcTime(to))}`,
    );
  });
});

describe("D29: a range the engine prints whole is left as it is", () => {
  it.each`
    locale  | options                               | from            | to              | expected
    ${"en"} | ${{ dateStyle: "medium" }}            | ${"2024-07-10"} | ${"2024-07-12"} | ${"Jul 10 - 12, 2024"}
    ${"en"} | ${{ year: "numeric", month: "long" }} | ${"2024-07-10"} | ${"2025-07-10"} | ${"July 2024 - July 2025"}
    ${"de"} | ${{ dateStyle: "medium" }}            | ${"2024-07-10"} | ${"2024-07-12"} | ${"10. - 12.07.2024"}
  `(
    "formatDateRange of '$locale' with $options is '$expected'",
    ({ locale, options, from, to, expected }) => {
      expect(formatDateRange(from, to, locale, options)).toBe(expected);
    },
  );

  it("keeps a shared day period written once: zh-TW 下午2:30-4:46 is not rebuilt from its singles", () => {
    // UTS #35 Part 4: an interval pattern writes a field both dates share once.
    expect(
      formatDateTimeRange(
        "2024-02-03T14:30:00",
        "2024-02-03T16:46:00",
        "zh-TW",
        { dateStyle: "short", timeStyle: "short" },
      ),
    ).toBe("2024/2/3 下午2:30-4:46");
  });
});

/*
 * The run-together flags: the engine fuses two adjacent numeric fields of one date into one digit
 * run (ja chinese `5月10日` printed `510日`, brx `15/6/2025` printed `15/62025`, zh `6月15日` printed
 * `615日`), so the date reads as another number. The range pattern's separator holds the field
 * boundary the single format keeps (UTS #35 Part 4, interval formats: each side is the date's own
 * pattern). The two dates are a year apart, so a correct range has nothing to merge and is the two
 * single dates around the fallback joiner.
 */
describe("D29: a range that runs two fields of one date together is the two singles", () => {
  const dateOptions = {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  } as const;
  const from = "2024-06-15";
  const to = "2025-06-15";

  it.each`
    locale                    | options                                                                    | expected
    ${"zh-u-ca-iso8601"}      | ${{ weekday: "narrow", year: "numeric", month: "narrow", day: "numeric" }} | ${"2024 6 15, 六 - 2025 6 15, 日"}
    ${"zh-Hans-u-ca-iso8601"} | ${{ weekday: "narrow", year: "numeric", month: "narrow", day: "numeric" }} | ${"2024 6 15, 六 - 2025 6 15, 日"}
  `(
    "formatDateRange of '$locale' with $options is '$expected'",
    ({ locale, options, expected }) => {
      expect(formatDateRange(from, to, locale, options)).toBe(expected);
    },
  );

  it("formatDateRange of 'brx' with an era is the two singles in the host's wording", () => {
    const options = { ...dateOptions, era: "short" } as const;
    // The singles, or the host's own range where it already prints both dates whole.
    expect([
      joinedDates("brx", options, from, to),
      hostRangeText("brx", options, utc(from), utc(to)),
    ]).toContain(formatDateRange(from, to, "brx", options));
  });
});

// These rows read the public range functions.
describe("D29: a chinese or dangi range that runs two fields together is the two singles", () => {
  const dateOptions = {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  } as const;

  it.each`
    locale               | options                                | expected
    ${"ja-u-ca-chinese"} | ${dateOptions}                         | ${"甲辰年5月10日(土)～乙巳年5月20日(日)"}
    ${"ja-u-ca-dangi"}   | ${dateOptions}                         | ${"甲辰年5月10日(土)～乙巳年5月20日(日)"}
    ${"ja-u-ca-chinese"} | ${{ ...dateOptions, year: "2-digit" }} | ${"甲辰年5月10日(土)～乙巳年5月20日(日)"}
  `(
    "formatRangeRepaired of '$locale' with $options is '$expected'",
    ({ locale, options, expected }) => {
      expect(formatDateRange("2024-06-15", "2025-06-15", locale, options)).toBe(
        expected,
      );
    },
  );
});

describe("D29: the day period is read at the formatter's own hour and minute", () => {
  // Noon is the period of 12:00 exactly. A pattern with minutes prints `12:25 in the afternoon`,
  // so 12:00 to 12:25 are two periods (the engine's `12:00 – 12:25 in the afternoon` drops the
  // first), and 12:25 to 13:25 are one (the engine's text is right). Native Node 26.12.1 `format`.
  const time = { hour: "numeric", minute: "numeric" } as const;

  it.each`
    dayPeriod   | hourCycle    | from                     | to                       | expected
    ${"long"}   | ${undefined} | ${"2024-07-10T12:00:00"} | ${"2024-07-10T12:25:00"} | ${"12:00 noon - 12:25 in the afternoon"}
    ${"short"}  | ${undefined} | ${"2024-07-10T12:00:00"} | ${"2024-07-10T12:25:00"} | ${"12:00 noon - 12:25 in the afternoon"}
    ${"narrow"} | ${undefined} | ${"2024-07-10T12:00:00"} | ${"2024-07-10T12:25:00"} | ${"12:00 n - 12:25 in the afternoon"}
    ${"long"}   | ${"h12"}     | ${"2024-07-10T12:00:00"} | ${"2024-07-10T12:25:00"} | ${"12:00 noon - 12:25 in the afternoon"}
    ${"narrow"} | ${"h12"}     | ${"2024-07-10T12:00:00"} | ${"2024-07-10T12:25:00"} | ${"12:00 n - 12:25 in the afternoon"}
    ${"long"}   | ${undefined} | ${"2024-07-10T12:25:00"} | ${"2024-07-10T13:25:00"} | ${"12:25 - 1:25 in the afternoon"}
    ${"short"}  | ${"h12"}     | ${"2024-07-10T12:25:00"} | ${"2024-07-10T13:25:00"} | ${"12:25 - 1:25 in the afternoon"}
    ${"narrow"} | ${undefined} | ${"2024-07-10T12:25:00"} | ${"2024-07-10T13:25:00"} | ${"12:25 - 1:25 in the afternoon"}
  `(
    "formatDateTimeRange and formatZonedRange of 'en' dayPeriod '$dayPeriod' hourCycle $hourCycle from '$from' to '$to' is '$expected'",
    ({ dayPeriod, hourCycle, from, to, expected }) => {
      const options = {
        ...time,
        dayPeriod,
        ...(hourCycle === undefined ? {} : { hourCycle }),
      };
      expect(formatDateTimeRange(from, to, "en", options)).toBe(expected);
      expect(
        formatZonedRange(
          `${from}+00:00[UTC]`,
          `${to}+00:00[UTC]`,
          "en",
          options,
        ),
      ).toBe(expected);
    },
  );
});

describe("a range collapses on equal field values, never on equal printed text (ECMA-402 PartitionDateTimeRangePattern)", () => {
  const twoDigit = {
    year: "2-digit",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    dayPeriod: "long",
  } as const;

  it("formatDateTimeRange keeps both ends of two dates a century apart that print the same two-digit year", () => {
    // 1924 and 2024 print `24`; the years differ, so the range is not the single (native `7/10/24, 1:25 in the afternoon – 7/10/24, 1:25 in the afternoon`).
    expect(
      formatDateTimeRange(
        "1924-07-10T13:25:00",
        "2024-07-10T13:25:00",
        "en",
        twoDigit,
      ),
    ).toBe("7/10/24, 1:25 in the afternoon - 7/10/24, 1:25 in the afternoon");
  });

  it("formatDateRange keeps both ends of two months that print the same narrow letter", () => {
    expect(
      formatDateRange("2024-01-10", "2024-06-10", "en", { month: "narrow" }),
    ).toBe("J - J");
  });

  it("formatDateRange of one instant is the single date", () => {
    expect(
      formatDateRange("2024-01-10", "2024-01-10", "en", { month: "narrow" }),
    ).toBe("J");
  });

  it("formatDateRange of japanese-calendar years before 1873 that print the same short year keeps both ends", () => {
    // The Gregorian twin prints `1/1/00 AD` for 1600 and for 1700: the years differ.
    expect(
      formatDateRange("1600-01-01", "1700-01-01", "en-u-ca-japanese", {
        year: "2-digit",
        month: "numeric",
        day: "numeric",
      }),
    ).toBe("1/1/00 - 1/1/00 AD");
  });
});

describe("D29: a range whose pattern drops the day period both singles print", () => {
  // Node 26.12.1: af-NA narrow prints `12:00 in die middag` and `12:25 in die middag`, and its
  // range `12:00–12:25`, with no period at all. A pattern that prints the period once for both
  // times (en `1:25 – 1:40 in the afternoon`) holds it.
  const narrow = {
    hour: "numeric",
    minute: "numeric",
    dayPeriod: "narrow",
  } as const;

  it("formatDateTimeRange and formatZonedRange of 'af-NA' keep the period of both times", () => {
    const expected = "12:00 in die middag - 12:25 in die middag";
    expect(
      formatDateTimeRange(
        "2024-07-10T12:00:00",
        "2024-07-10T12:25:00",
        "af-NA",
        narrow,
      ),
    ).toBe(expected);
    expect(
      formatZonedRange(
        "2024-07-10T12:00:00+00:00[UTC]",
        "2024-07-10T12:25:00+00:00[UTC]",
        "af-NA",
        narrow,
      ),
    ).toBe(expected);
  });

  it("formatDateTimeRange of 'en' keeps the one period an en range prints for both times", () => {
    expect(
      formatDateTimeRange(
        "2024-07-10T13:25:00",
        "2024-07-10T13:40:00",
        "en",
        narrow,
      ),
    ).toBe("1:25 - 1:40 in the afternoon");
  });
});

describe("D29: a 12-hour range prints the hour value the single prints", () => {
  // Node 26.12.1: ja with hourCycle h12 prints `午前12:10` and `午前2:40`, and its range
  // `午前0時10分～2時40分`: hour 0 where the single has 12 (the range pattern is a 0-11 hour).
  it.each`
    options                                                                        | from                     | to                       | expected
    ${{ hour: "numeric", minute: "numeric", hourCycle: "h12" }}                    | ${"2024-07-10T00:10:00"} | ${"2024-07-10T02:40:00"} | ${"午前12:10～午前2:40"}
    ${{ hour: "numeric", minute: "numeric", hourCycle: "h12" }}                    | ${"2024-07-10T12:10:00"} | ${"2024-07-10T14:40:00"} | ${"午後12:10～午後2:40"}
    ${{ hour: "numeric", minute: "numeric", dayPeriod: "long", hourCycle: "h12" }} | ${"2024-07-10T00:10:00"} | ${"2024-07-10T02:40:00"} | ${"夜中12:10～夜中2:40"}
  `(
    "formatDateTimeRange of 'ja' $options from '$from' to '$to' is '$expected'",
    ({ options, from, to, expected }) => {
      expect(formatDateTimeRange(from, to, "ja", options)).toBe(expected);
    },
  );
});

describe("D29: the engine's range stays when no end is at the hour a 12-hour cycle wraps", () => {
  // ja builds the range hours on a 0-11 pattern, so only an end at hour 0 or 12 comes out wrong.
  const options = {
    era: "short",
    year: "numeric",
    month: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  } as const;
  it.each`
    from                     | to                       | expected                                       | label
    ${"1990-04-02T06:05:00"} | ${"1990-04-02T09:05:00"} | ${"西暦1990/4 午前6時05分～9時05分"}           | ${"no end at the wrap"}
    ${"1990-04-02T00:05:00"} | ${"1990-04-02T02:05:00"} | ${"西暦1990/4 午前12:05～西暦1990/4 午前2:05"} | ${"the start at midnight"}
  `(
    "formatDateTimeRange of 'ja' with era, year, month and time from '$from' is '$expected' ($label)",
    ({ from, to, expected }) => {
      expect(formatDateTimeRange(from, to, "ja", options)).toBe(expected);
    },
  );
});

describe("D29: a broken time-only range across two days keeps both dates", () => {
  // A range of times whose dates differ holds the dates: the locale's range patterns for a differing
  // date carry them (ECMA-402 PartitionDateTimeRangePattern, UTS #35 Interval Formats). The repair
  // asks for them as a numeric year, month and day. Each expected date is the ISO date in the
  // calendar (BE is ISO + 543), in the layout the engine's own single format of those fields prints.
  const long = { dayPeriod: "long", hour: "numeric" } as const;
  const minutes = { ...long, minute: "2-digit" } as const;

  it.each`
    locale                 | options    | from                     | to                       | expected                                             | label
    ${"bgc"}               | ${long}    | ${"2024-07-10T06:00:00"} | ${"2024-07-12T06:30:00"} | ${"२०२४-०७-१० ६ तडके - २०२४-०७-१२ ६ तडके"}             | ${"bgc day period and hour"}
    ${"sa"}                | ${long}    | ${"2024-07-10T06:00:00"} | ${"2024-07-12T06:30:00"} | ${"१०/७/२०२४, पूर्वाह्न ६ - १२/७/२०२४, पूर्वाह्न ६"}       | ${"sa day period and hour"}
    ${"doi"}               | ${long}    | ${"2024-07-10T06:00:00"} | ${"2024-07-12T06:30:00"} | ${"10/7/2024, 6 सवेर - 12/7/2024, 6 सवेर"}             | ${"doi day period and hour"}
    ${"ur"}                | ${long}    | ${"2024-07-10T06:00:00"} | ${"2024-07-12T06:30:00"} | ${"10/7/2024، 6 صبح میں - 12/7/2024، 6 صبح میں"}     | ${"ur day period and hour"}
    ${"bgc-u-ca-buddhist"} | ${minutes} | ${"2024-12-31T06:00:00"} | ${"2025-01-02T06:30:00"} | ${"BE २५६७-१२-३१ ६:०० तडके - BE २५६८-०१-०२ ६:३० तडके"} | ${"bgc buddhist across a year"}
  `(
    "formatDateTimeRange and formatZonedRange print both dates ($label)",
    ({ locale, options, from, to, expected }) => {
      expect(formatDateTimeRange(from, to, locale, options)).toBe(expected);
      expect(
        formatZonedRange(utcTime(from), utcTime(to), locale, options),
      ).toBe(expected);
    },
  );
});

// ECMA-402 PartitionDateTimeRangePattern takes two dates for one only where no field its range
// pattern holds differs. A pattern of a month and an hour has no day field, yet its range holds the
// day, so a row the single format leaves out must not end the comparison. ISO 2024-07-25 is a
// Thursday and 2024-07-27 a Saturday.
describe("a range whose ends differ in a field a single date does not print", () => {
  const month = {
    month: "long",
    hour: "numeric",
    dayPeriod: "long",
  } as const;
  const from = "2024-07-25T06:00:00";
  const to = "2024-07-27T09:00:00";
  const sameDay = "2024-07-25T09:00:00";
  const sameClock = "2024-07-27T06:00:00";

  it.each`
    options                                                | to           | expected                                                       | label
    ${month}                                               | ${sameDay}   | ${"July, 6 - 9 in the morning"}                                | ${"month and hour, one day"}
    ${month}                                               | ${to}        | ${"July 25 at 6 in the morning - July 27 at 9 in the morning"} | ${"month and hour, two days"}
    ${month}                                               | ${sameClock} | ${"July 25 at 6 in the morning - July 27 at 6 in the morning"} | ${"month and hour, equal clock times"}
    ${{ year: "numeric", ...month }}                       | ${sameDay}   | ${"July 2024, 6 - 9 in the morning"}                           | ${"year, month and hour, one day"}
    ${{ month: "long", hour: "numeric" }}                  | ${sameClock} | ${"July 25 at 6 AM - July 27 at 6 AM"}                         | ${"month and hour without a day period"}
    ${{ year: "numeric", hour: "numeric" }}                | ${sameDay}   | ${"2024, 6 - 9 AM"}                                            | ${"year and hour"}
    ${{ era: "short", hour: "numeric" }}                   | ${sameDay}   | ${"AD, 6 - 9 AM"}                                              | ${"era and hour"}
    ${{ era: "short", day: "numeric", hour: "numeric" }}   | ${sameDay}   | ${"AD (day: 25), 6 - 9 AM"}                                    | ${"era, day and hour"}
    ${{ era: "short", weekday: "short", hour: "numeric" }} | ${sameDay}   | ${"AD Thu, 6 - 9 AM"}                                          | ${"era, weekday and hour"}
  `(
    "formatDateTimeRange and formatZonedRange keep both hours ($label)",
    ({ options, to: end, expected }) => {
      expect(formatDateTimeRange(from, end, "en", options)).toBe(expected);
      expect(formatZonedRange(utcTime(from), utcTime(end), "en", options)).toBe(
        expected,
      );
    },
  );

  it.each`
    options                               | expected
    ${{ month: "long" }}                  | ${"July"}
    ${{ month: "long", year: "numeric" }} | ${"July 2024"}
  `(
    "formatDateRange of 25 to 27 July with $options",
    ({ options, expected }) => {
      expect(formatDateRange("2024-07-25", "2024-07-27", "en", options)).toBe(
        expected,
      );
    },
  );

  it("formatDateRange of 25 to 27 July with a weekday and month writes both dates", () => {
    const text = formatDateRange("2024-07-25", "2024-07-27", "en", {
      weekday: "short",
      month: "long",
    });
    // The place of the month is the engine's: `July Thu`, `July, Thu` or `Thu (month: July)`.
    expect(
      text.split(" - ").map((end) => end.match(/July|Thu|Sat/g)?.sort()),
    ).toEqual([
      ["July", "Thu"],
      ["July", "Sat"],
    ]);
  });
});

/*
 * A locale's time patterns can carry a flexible day period (UTS #35 `B`) that no option names: the
 * zh-Hant `h` skeletons do. A period the range prints once must be true of both ends, so a range
 * that holds only one end's period is the locale's fallback. CLDR's zh-Hant periods: 凌晨
 * 00:00-05:00, 清晨 05:00-08:00, 中午 12:00-13:00, 下午 13:00-19:00, 晚上 19:00-24:00.
 */
describe("a flexible day period from a style or hour pattern is true of both ends", () => {
  const style = { timeStyle: "short" } as const;
  const hour = { hour: "numeric", hourCycle: "h12" } as const;
  it.each`
    locale       | options                                       | from       | to         | expected
    ${"zh-TW"}   | ${style}                                      | ${"13:00"} | ${"19:00"} | ${"下午1:00 - 晚上7:00"}
    ${"zh-Hant"} | ${style}                                      | ${"13:00"} | ${"19:00"} | ${"下午1:00 - 晚上7:00"}
    ${"zh-TW"}   | ${style}                                      | ${"12:00"} | ${"19:00"} | ${"中午12:00 - 晚上7:00"}
    ${"zh-TW"}   | ${style}                                      | ${"00:00"} | ${"07:00"} | ${"凌晨12:00 - 清晨7:00"}
    ${"zh-TW"}   | ${hour}                                       | ${"12:00"} | ${"19:00"} | ${"下午12時 - 下午7時"}
    ${"zh-TW"}   | ${{ dateStyle: "short", timeStyle: "short" }} | ${"13:00"} | ${"19:00"} | ${"2024/5/15 下午1:00 - 2024/5/15 晚上7:00"}
  `(
    "formatDateTimeRange and formatZonedRange of '$locale' with $options from '$from' to '$to' is '$expected'",
    ({ locale, options, from, to, expected }) => {
      const start = `2024-05-15T${from}:00`;
      const end = `2024-05-15T${to}:00`;
      expect(formatDateTimeRange(start, end, locale, options)).toBe(expected);
      expect(
        formatZonedRange(utcTime(start), utcTime(end), locale, options),
      ).toBe(expected);
    },
  );

  it("formatDateTimeRange of 'zh-TW' keeps one period where both ends share it", () => {
    const text = formatDateTimeRange(
      "2024-05-15T13:00:00",
      "2024-05-15T18:00:00",
      "zh-TW",
      style,
    );
    expect(text.match(/下午/g)).toHaveLength(1);
  });
});

/*
 * A range of dates tells its two ends apart: a month and day a year apart print both years, and a
 * month and hour on two days print both days, as the engine does where its interval data is right.
 * The text is then the locale's single dates with the added field, joined.
 */
describe("a rebuilt range prints the field that tells its two dates apart", () => {
  it.each`
    locale              | options                                                | label
    ${"en"}             | ${{ weekday: "short", month: "long", day: "numeric" }} | ${"weekday, month and day"}
    ${"as"}             | ${{ weekday: "short", month: "long", day: "numeric" }} | ${"weekday, month and day"}
    ${"yo"}             | ${{ weekday: "short", month: "long", day: "numeric" }} | ${"weekday, month and day"}
    ${"mn-u-ca-hebrew"} | ${{ month: "long", day: "numeric" }}                   | ${"month and day"}
  `(
    "formatDateRange of '$locale' with $label prints the year of dates a year apart",
    ({ locale, options }) => {
      expect(formatDateRange("2023-03-05", "2024-03-05", locale, options)).toBe(
        joinedDates(
          locale,
          { ...options, year: "numeric" },
          "2023-03-05",
          "2024-03-05",
        ),
      );
    },
  );

  // The host orders these ranges in its own way, so only the two years are pinned.
  it.each`
    locale                       | from      | to
    ${"zh-u-ca-iso8601"}         | ${"2023"} | ${"2024"}
    ${"zh-Hans-SG-u-ca-iso8601"} | ${"2023"} | ${"2024"}
    ${"lt-u-ca-hebrew"}          | ${"5783"} | ${"5784"}
  `(
    "the date, date-time and zoned ranges of '$locale' print $from and $to",
    ({ locale, from, to }) => {
      const options = { month: "long", day: "numeric" } as const;
      const start = "2023-03-05T06:00:00";
      const end = "2024-03-05T06:00:00";
      const years = new RegExp(`${from}.* - .*${to}`, "u");

      expect(
        formatDateRange("2023-03-05", "2024-03-05", locale, options),
      ).toMatch(years);
      expect(formatDateTimeRange(start, end, locale, options)).toMatch(years);
      expect(
        formatZonedRange(utcTime(start), utcTime(end), locale, options),
      ).toMatch(years);
    },
  );

  it.each`
    locale               | end
    ${"ia"}              | ${"2024-04-11T06:00:00"}
    ${"ps-u-ca-gregory"} | ${"2024-04-11T06:00:00"}
  `(
    "formatDateTimeRange of '$locale' with a month and hour prints the day of both ends",
    ({ locale, end }) => {
      const options = { month: "narrow", hour: "numeric" } as const;
      const start = "2024-04-10T06:00:00";

      expect(formatDateTimeRange(start, end, locale, options)).toBe(
        joinedTimes(locale, { ...options, day: "numeric" }, start, end),
      );
    },
  );
});
