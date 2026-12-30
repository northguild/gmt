import { afterEach, describe, expect, it, vi } from "vitest";
import { formatDate } from "../plain/format/formatDate";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateToParts } from "../plain/format/formatDateToParts";
import { parseDateWithPattern } from "../plain/parse/parseDateWithPattern";
import { formatZonedDateTime } from "../zoned/format/formatZonedDateTime";
import { formatZonedRange } from "../zoned/format/formatZonedRange";

/*
 * D37. Every expected month, day and weekday is the ISO calendar's, which the Intl era/monthCode
 * proposal gives the buddhist, roc and japanese calendars: they differ only in year numbering
 * (buddhist = ISO year + 543; roc = ISO year - 1911, and 1912 - ISO year before the Republic).
 * 1549-12-29 is a Thursday, 1500-02-28 a Wednesday, 1500-03-01 a Thursday (Gregorian rules).
 */

const long = (calendar: "buddhist" | "roc") =>
  ({ calendar, dateStyle: "long" }) as const;

describe("formatDate before the ICU change date", () => {
  it.each`
    value              | calendar      | expected
    ${"1549-12-29"}    | ${"buddhist"} | ${"December 29, 2092 BE"}
    ${"1549-12-29"}    | ${"roc"}      | ${"December 29, 363 B.R.O.C."}
    ${"1582-10-04"}    | ${"buddhist"} | ${"October 4, 2125 BE"}
    ${"1582-10-05"}    | ${"buddhist"} | ${"October 5, 2125 BE"}
    ${"1582-10-14"}    | ${"buddhist"} | ${"October 14, 2125 BE"}
    ${"1582-10-14"}    | ${"roc"}      | ${"October 14, 330 B.R.O.C."}
    ${"1582-10-15"}    | ${"buddhist"} | ${"October 15, 2125 BE"}
    ${"1500-02-28"}    | ${"buddhist"} | ${"February 28, 2043 BE"}
    ${"1500-03-01"}    | ${"buddhist"} | ${"March 1, 2043 BE"}
    ${"1500-01-01"}    | ${"buddhist"} | ${"January 1, 2043 BE"}
    ${"1500-01-01"}    | ${"roc"}      | ${"January 1, 412 B.R.O.C."}
    ${"0001-06-15"}    | ${"buddhist"} | ${"June 15, 544 BE"}
    ${"0001-06-15"}    | ${"roc"}      | ${"June 15, 1911 B.R.O.C."}
    ${"-005000-06-15"} | ${"buddhist"} | ${"June 15, -4457 BE"}
    ${"-005000-06-15"} | ${"roc"}      | ${"June 15, 6912 B.R.O.C."}
  `(
    "prints '$value' in $calendar as '$expected'",
    ({ value, calendar, expected }) => {
      expect(formatDate(value, "en", long(calendar))).toBe(expected);
    },
  );

  it.each`
    locale     | calendar      | options                                                                | expected
    ${"en"}    | ${"buddhist"} | ${{ weekday: "long" }}                                                 | ${"Thursday"}
    ${"en"}    | ${"japanese"} | ${{ weekday: "long" }}                                                 | ${"Thursday"}
    ${"en"}    | ${"japanese"} | ${{ month: "long", day: "numeric" }}                                   | ${"December 29"}
    ${"en"}    | ${"buddhist"} | ${{ month: "long" }}                                                   | ${"December"}
    ${"en"}    | ${"buddhist"} | ${{ year: "2-digit", month: "2-digit", day: "2-digit" }}               | ${"12/29/92 BE"}
    ${"en"}    | ${"roc"}      | ${{ year: "numeric", month: "numeric", day: "numeric" }}               | ${"12/29/363 B.R.O.C."}
    ${"th"}    | ${"buddhist"} | ${{ dateStyle: "long" }}                                               | ${"29 ธันวาคม 2092"}
    ${"zh-TW"} | ${"roc"}      | ${{ dateStyle: "long" }}                                               | ${"民國前363年12月29日"}
    ${"af"}    | ${"buddhist"} | ${{ year: "numeric", month: "numeric", day: "numeric", era: "short" }} | ${"12/29/2092 BE"}
    ${"my"}    | ${"buddhist"} | ${{ year: "numeric", month: "numeric", day: "numeric", era: "short" }} | ${"BE ၂၀၉၂/၁၂/၂၉"}
  `(
    "$locale $calendar prints 1549-12-29 as '$expected'",
    ({ locale, calendar, options, expected }) => {
      expect(formatDate("1549-12-29", locale, { ...options, calendar })).toBe(
        expected,
      );
    },
  );

  it.each`
    value              | calendar
    ${"1549-12-29"}    | ${"buddhist"}
    ${"1582-10-10"}    | ${"roc"}
    ${"1500-01-01"}    | ${"buddhist"}
    ${"-005000-06-15"} | ${"roc"}
  `(
    "reads back the printed $calendar text of '$value'",
    ({ value, calendar }) => {
      const text = formatDate(value, "en", long(calendar));
      expect(
        parseDateWithPattern(text, "MMMM d, yyyy GG", `en-u-ca-${calendar}`),
      ).toBe(value);
    },
  );

  it("gives formatToParts the ISO month and day", () => {
    expect(
      formatDateToParts("1549-12-29", "en", long("buddhist"))
        .filter((part) => part.type !== "literal")
        .map((part) => `${part.type}=${part.value}`),
    ).toEqual(["month=December", "day=29", "year=2092", "era=BE"]);
  });
});

describe("ranges before the ICU change date", () => {
  // The layout is the one a modern range has: GMT writes the dash as "-" and a shared era once.
  it.each`
    start           | end             | calendar      | expected
    ${"1549-12-29"} | ${"1549-12-31"} | ${"buddhist"} | ${"December 29 - 31, 2092 BE"}
    ${"1582-10-14"} | ${"1582-10-15"} | ${"buddhist"} | ${"October 14 - 15, 2125 BE"}
    ${"1582-10-04"} | ${"1600-03-01"} | ${"roc"}      | ${"October 4, 330 - March 1, 312 B.R.O.C."}
    ${"1500-12-31"} | ${"1501-01-01"} | ${"buddhist"} | ${"December 31, 2043 - January 1, 2044 BE"}
    ${"1549-12-29"} | ${"1920-01-02"} | ${"roc"}      | ${"December 29, 363 B.R.O.C. - January 2, 9 Minguo"}
  `(
    "prints $calendar '$start' to '$end' as '$expected'",
    ({ start, end, calendar, expected }) => {
      expect(formatDateRange(start, end, "en", long(calendar))).toBe(expected);
    },
  );
});

describe("zoned values before the ICU change date", () => {
  // Local mean time: New York was -04:56:02 and Kolkata +05:53:28.
  it.each`
    value                                               | expected
    ${"1549-12-29T23:30:00-04:56:02[America/New_York]"} | ${"December 29, 2092 BE at 11:30 PM"}
    ${"1549-12-29T00:30:00+05:53:28[Asia/Kolkata]"}     | ${"December 29, 2092 BE at 12:30 AM"}
    ${"1582-10-14T23:59:00+00:00[UTC]"}                 | ${"October 14, 2125 BE at 11:59 PM"}
    ${"1582-10-15T00:00:00+05:53:28[Asia/Kolkata]"}     | ${"October 15, 2125 BE at 12:00 AM"}
  `("prints '$value' as '$expected'", ({ value, expected }) => {
    expect(
      formatZonedDateTime(value, "en", {
        calendar: "buddhist",
        dateStyle: "long",
        timeStyle: "short",
      }).replace(/\u202f/g, " "),
    ).toBe(expected);
  });

  it("prints a zoned range across the change date", () => {
    expect(
      formatZonedRange(
        "1582-10-14T10:00:00+00:00[UTC]",
        "1582-10-15T10:00:00+00:00[UTC]",
        "en",
        { calendar: "buddhist", month: "long", day: "numeric" },
      ),
    ).toBe("October 14 - 15");
  });
});

/*
 * A range can print fields neither single date does: the years of a month-and-day range across a
 * year, and the date of a time-only range across a day (ECMA-402
 * PartitionDateTimeRangePattern). Those are the true dates' too.
 */
describe("fields a range adds", () => {
  it.each`
    start           | end             | calendar      | expected
    ${"1500-12-31"} | ${"1501-01-01"} | ${"buddhist"} | ${"Dec 31, 2043 - Jan 1, 2044 BE"}
    ${"1500-03-01"} | ${"2024-02-29"} | ${"roc"}      | ${"Mar 1 - Feb 29"}
    ${"1500-03-01"} | ${"2024-02-29"} | ${"japanese"} | ${"Mar 1, 1500 AD - Feb 29, 6 Reiwa"}
  `(
    "prints a $calendar month-and-day range '$start' to '$end' as '$expected'",
    ({ start, end, calendar, expected }) => {
      expect(
        formatDateRange(start, end, "en", {
          calendar,
          month: "short",
          day: "numeric",
        }),
      ).toBe(expected);
    },
  );

  it.each`
    calendar      | expected
    ${"buddhist"} | ${"12/29/2092 BE, 10:00 AM - 12/31/2092 BE, 10:00 AM"}
    ${"japanese"} | ${"12/29/1549 AD, 10:00 AM - 12/31/1549 AD, 10:00 AM"}
  `(
    "dates a $calendar time-only range with the true days: '$expected'",
    ({ calendar, expected }) => {
      expect(
        formatZonedRange(
          "1549-12-29T10:00:00+00:00[UTC]",
          "1549-12-31T10:00:00+00:00[UTC]",
          "en",
          { calendar, timeStyle: "short" },
        ),
      ).toBe(expected);
    },
  );
});

// D25: japanese dates before 1873-01-01 take the Gregorian eras, also in a year a range adds.
describe("japanese years a range adds before 1873", () => {
  // AD runs on under the eras of Japan, so the range names the year and era of both dates.
  it.each`
    start           | end             | locale  | expected
    ${"1549-12-29"} | ${"2024-03-05"} | ${"en"} | ${"Dec 29, 1549 AD - Mar 5, 6 Reiwa"}
    ${"1549-12-29"} | ${"2024-03-05"} | ${"de"} | ${"n. Chr. 1549 Dez. 29 - Reiwa 6 März 5"}
    ${"1549-12-29"} | ${"2024-03-05"} | ${"fr"} | ${"29 déc. 1549 ap. J.-C. à 5 mars 6 Reiwa"}
    ${"1700-12-29"} | ${"2024-03-05"} | ${"en"} | ${"Dec 29, 1700 AD - Mar 5, 6 Reiwa"}
    ${"1872-12-31"} | ${"1873-01-01"} | ${"en"} | ${"Dec 31, 1872 AD - Jan 1, 6 Meiji"}
  `(
    "prints a $locale month-and-day range '$start' to '$end' as '$expected'",
    ({ start, end, locale, expected }) => {
      expect(
        formatDateRange(start, end, locale, {
          calendar: "japanese",
          month: "short",
          day: "numeric",
        }),
      ).toBe(expected);
    },
  );

  it("prints a month-and-day range across 1701 with Gregorian eras", () => {
    expect(
      formatDateRange("1700-12-31", "1701-01-01", "en", {
        calendar: "japanese",
        month: "short",
        day: "numeric",
      }),
    ).toBe("Dec 31, 1700 - Jan 1, 1701 AD");
  });

  it("dates a time-only range across 1700 days with Gregorian eras", () => {
    expect(
      formatZonedRange(
        "1700-03-01T10:00:00+00:00[UTC]",
        "1700-03-03T10:00:00+00:00[UTC]",
        "en",
        { calendar: "japanese", timeStyle: "short" },
      ),
    ).toBe("3/1/1700 AD, 10:00 AM - 3/3/1700 AD, 10:00 AM");
  });
});

// A range that adds only an era keeps the engine's own layout and the year width asked for.
describe("ranges with a two-digit year", () => {
  it.each`
    locale   | expected
    ${"ast"} | ${"29/12/92 - 31/12/92 era budista"}
    ${"da"}  | ${"29.12.92-31.12.92 BE"}
  `("prints $locale buddhist as $expected", ({ locale, expected }) => {
    expect(
      formatDateRange("1549-12-29", "1549-12-31", locale, {
        calendar: "buddhist",
        year: "2-digit",
        month: "2-digit",
        day: "2-digit",
      }),
    ).toBe(expected);
  });
});

// Both dates before the Republic: the engine's layout for one era, with that era's name.
describe("roc ranges that add a year and era within one era", () => {
  it.each`
    start           | end             | options                               | expected
    ${"1500-12-31"} | ${"1501-01-01"} | ${{ month: "short", day: "numeric" }} | ${"Dec 31, 412 - Jan 1, 411 B.R.O.C."}
  `(
    "prints $start to $end as $expected",
    ({ start, end, options, expected }) => {
      expect(
        formatDateRange(start, end, "en", { calendar: "roc", ...options }),
      ).toBe(expected);
    },
  );

  it("prints a fi month-and-day range in the engine's own layout", () => {
    expect(
      formatDateRange("1500-12-31", "1501-01-01", "fi", {
        calendar: "roc",
        month: "short",
        day: "numeric",
      }),
    ).toBe("31. joulukuuta 412 - 1. tammikuuta 411 e. Kiinan tasav.");
  });
});

/*
 * A range that asks for a day, a weekday or a time and adds the date adds both the month and the
 * day, in the layout the engine gives roc 1911-12-31 to 1912-01-01, which it prints correctly.
 */
describe("ranges that add the whole date", () => {
  it.each`
    start           | end             | calendar      | options               | expected
    ${"1700-12-31"} | ${"1701-01-01"} | ${"japanese"} | ${{ day: "numeric" }} | ${"12/31/1700 - 1/1/1701 AD"}
    ${"1549-12-29"} | ${"1912-01-01"} | ${"roc"}      | ${{ day: "numeric" }} | ${"12/29/363 B.R.O.C. - 1/1/1 Minguo"}
  `(
    "prints $calendar '$start' to '$end' as '$expected'",
    ({ start, end, calendar, options, expected }) => {
      expect(formatDateRange(start, end, "en", { calendar, ...options })).toBe(
        expected,
      );
    },
  );

  it.each`
    options                                  | expected
    ${{ weekday: "short", hour: "numeric" }} | ${"Thu, 12/29/363 B.R.O.C., 10 AM - Mon, 1/1/1 Minguo, 11 AM"}
    ${{ day: "numeric", hour: "numeric" }}   | ${"12/29/363 B.R.O.C., 10 AM - 1/1/1 Minguo, 11 AM"}
  `("prints a zoned roc range as '$expected'", ({ options, expected }) => {
    expect(
      formatZonedRange(
        "1549-12-29T10:00:00+00:00[UTC]",
        "1912-01-01T11:00:00+00:00[UTC]",
        "en",
        { calendar: "roc", ...options },
      ).replace(/\u202f/g, " "),
    ).toBe(expected);
  });

  it("dates a time-only range across two eras with both years", () => {
    expect(
      formatZonedRange(
        "1549-12-29T10:00:00+00:00[UTC]",
        "2024-03-05T10:00:00+00:00[UTC]",
        "en",
        { calendar: "roc", timeStyle: "short" },
      ).replace(/\u202f/g, " "),
    ).toBe("12/29/363 B.R.O.C., 10:00 AM - 3/5/113 Minguo, 10:00 AM");
  });
});

// A month and day across two eras prints no year, as the engine writes roc.
describe("month-and-day ranges across two eras", () => {
  it.each`
    start           | end             | calendar | locale  | expected
    ${"1549-12-29"} | ${"2024-03-05"} | ${"roc"} | ${"en"} | ${"Dec 29 - Mar 5"}
    ${"1549-12-29"} | ${"2024-03-05"} | ${"roc"} | ${"de"} | ${"29. Dez. - 5. März"}
    ${"1549-12-29"} | ${"2024-03-05"} | ${"roc"} | ${"fr"} | ${"29 déc. - 5 mars"}
    ${"1549-12-29"} | ${"2024-03-05"} | ${"roc"} | ${"ja"} | ${"12/29～3/5"}
  `(
    "prints $locale $calendar '$start' to '$end' as '$expected'",
    ({ start, end, calendar, locale, expected }) => {
      expect(
        formatDateRange(start, end, locale, {
          calendar,
          month: "short",
          day: "numeric",
        }),
      ).toBe(expected);
    },
  );
});

describe("ranges across two eras without a year", () => {
  // 2024-02-29 is a Thursday, 1548-02-29 a Sunday.
  it.each`
    start           | end             | options                                                 | expected
    ${"1548-02-29"} | ${"2024-02-29"} | ${{ weekday: "short" }}                                 | ${"Sun - Thu"}
    ${"1548-02-29"} | ${"2024-02-29"} | ${{ weekday: "short", month: "short", day: "numeric" }} | ${"Sun, Feb 29 - Thu, Feb 29"}
    ${"1549-12-29"} | ${"2024-03-05"} | ${{ month: "long" }}                                    | ${"December - March"}
  `(
    "prints roc '$start' to '$end' with $options as '$expected'",
    ({ start, end, options, expected }) => {
      expect(
        formatDateRange(start, end, "en", { calendar: "roc", ...options }),
      ).toBe(expected);
    },
  );

  it("writes the true zone name once", () => {
    expect(
      formatZonedRange(
        "1549-12-29T10:00:00-04:56:02[America/New_York]",
        "2024-03-05T10:00:00-05:00[America/New_York]",
        "en",
        {
          calendar: "roc",
          month: "short",
          day: "numeric",
          timeZoneName: "long",
        },
      ),
    ).toBe("Dec 29, GMT-04:56:02 - Mar 5, Eastern Standard Time");
  });
});

/*
 * WebKit types the week-year field of a range part `unknown`, and V8 can abort in
 * `formatRangeToParts`, so the repair reads range text alone.
 */
describe("ranges with range parts unavailable", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each`
    start           | end             | calendar      | expected
    ${"1549-12-29"} | ${"1549-12-31"} | ${"buddhist"} | ${"Dec 29 - 31, 2092 BE"}
    ${"1500-12-31"} | ${"1501-01-01"} | ${"roc"}      | ${"Dec 31, 412 - Jan 1, 411 B.R.O.C."}
  `(
    "prints $calendar '$start' to '$end' as '$expected' without them",
    ({ start, end, calendar, expected }) => {
      const parts = vi
        .spyOn(Intl.DateTimeFormat.prototype, "formatRangeToParts")
        .mockReturnValue([
          { type: "unknown", value: "3149", source: "shared" },
        ] as unknown as Intl.DateTimeRangeFormatPart[]);
      expect(
        formatDateRange(start, end, "en", {
          calendar,
          year: "numeric",
          month: "short",
          day: "numeric",
        }),
      ).toBe(expected);
      expect(parts).not.toHaveBeenCalled();
    },
  );
});
