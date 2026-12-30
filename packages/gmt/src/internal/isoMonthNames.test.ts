import { formatDate } from "../plain/format/formatDate";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateTime } from "../plain/format/formatDateTime";
import { formatDateTimeRange } from "../plain/format/formatDateTimeRange";
import { formatDateTimeToParts } from "../plain/format/formatDateTimeToParts";
import { formatDateToParts } from "../plain/format/formatDateToParts";
import { formatMonthDay } from "../plain/format/formatMonthDay";
import { parseDateWithPattern } from "../plain/parse/parseDateWithPattern";
import { formatZonedDateTime } from "../zoned/format/formatZonedDateTime";
import { formatZonedRange } from "../zoned/format/formatZonedRange";
import { formatZonedToParts } from "../zoned/format/formatZonedToParts";
import { expectOneOfIcu } from "../test/icuVariants";
import { cachedFormatter } from "./formatterCache";
import { rangeVerdict } from "./rangeDetector";

/*
 * The ISO 8601 calendar has the Gregorian months, so a month written as a name is the locale's own
 * month name in every text GMT returns.
 */

const EN = "en-US-u-ca-iso8601";
const DE = "de-DE-u-ca-iso8601";
const JA = "ja-JP-u-ca-iso8601";
const ES = "es-ES-u-ca-iso8601";
const FR = "fr-FR-u-ca-iso8601";

const full = { dateStyle: "full" } as const;
const long = { dateStyle: "long" } as const;
const medium = { dateStyle: "medium" } as const;
const month = { month: "long" } as const;
const monthDay = { month: "long", day: "numeric" } as const;
const yearMonth = { year: "numeric", month: "short" } as const;

const zoned = (dateTime: string) => `${dateTime}:00+00:00[UTC]`;

describe("a month name in the ISO 8601 calendar", () => {
  it.each`
    locale | options      | label           | expected
    ${EN}  | ${long}      | ${"long"}       | ${"2024 February 24"}
    ${EN}  | ${full}      | ${"full"}       | ${"2024 February 24, Saturday"}
    ${EN}  | ${medium}    | ${"medium"}     | ${"2024 Feb 24"}
    ${DE}  | ${long}      | ${"long"}       | ${"2024 Februar 24"}
    ${DE}  | ${medium}    | ${"medium"}     | ${"2024 Feb. 24"}
    ${JA}  | ${full}      | ${"full"}       | ${"2024 2月 24, 土曜日"}
    ${ES}  | ${long}      | ${"long"}       | ${"2024 febrero 24"}
    ${FR}  | ${medium}    | ${"medium"}     | ${"2024 févr. 24"}
    ${EN}  | ${month}     | ${"month"}      | ${"February"}
    ${DE}  | ${monthDay}  | ${"month day"}  | ${"Februar 24"}
    ${FR}  | ${yearMonth} | ${"year month"} | ${"2024 févr."}
  `(
    "formatDate prints '$expected' for $label in $locale",
    ({ locale, options, expected }) => {
      expect(formatDate("2024-02-24", locale, options)).toBe(expected);
    },
  );

  it("is printed with the calendar given as an option", () => {
    expect(
      formatDate("2024-02-24", "en-US", { ...long, calendar: "iso8601" }),
    ).toBe("2024 February 24");
  });

  it("is printed by formatMonthDay", () => {
    expect(formatMonthDay("--02-24", EN, monthDay)).toBe("February 24");
  });

  it("is printed by formatZonedDateTime", () => {
    expect(
      formatZonedDateTime(zoned("2024-02-24T12:00"), DE, {
        dateStyle: "long",
        timeStyle: "short",
      }),
    ).toBe("2024 Februar 24 um 12:00");
  });

  it.each`
    name                       | parts
    ${"formatDateToParts"}     | ${() => formatDateToParts("2024-02-24", EN, long)}
    ${"formatDateTimeToParts"} | ${() => formatDateTimeToParts("2024-02-24T12:00:00", EN, long)}
    ${"formatZonedToParts"}    | ${() => formatZonedToParts(zoned("2024-02-24T12:00"), EN, long)}
  `("$name has the month in its place", ({ parts }) => {
    expect(parts()).toEqual([
      { type: "year", value: "2024" },
      { type: "literal", value: " " },
      { type: "month", value: "February" },
      { type: "literal", value: " " },
      { type: "day", value: "24" },
    ]);
  });
});

describe("a month name in an ISO 8601 range", () => {
  it.each`
    locale | start           | end             | options     | label          | expected
    ${EN}  | ${"2024-02-03"} | ${"2024-02-24"} | ${long}     | ${"long"}      | ${"2024 February 3-24"}
    ${EN}  | ${"2024-02-24"} | ${"2024-03-05"} | ${long}     | ${"long"}      | ${"2024 February 24 - March 5"}
    ${EN}  | ${"2023-02-03"} | ${"2024-02-24"} | ${long}     | ${"long"}      | ${"2023 February 3 - 2024 February 24"}
    ${EN}  | ${"2024-02-24"} | ${"2024-02-24"} | ${long}     | ${"long"}      | ${"2024 February 24"}
    ${DE}  | ${"2024-02-24"} | ${"2024-03-05"} | ${medium}   | ${"medium"}    | ${"2024 Feb. 24 - März 5"}
    ${JA}  | ${"2024-02-03"} | ${"2024-02-24"} | ${full}     | ${"full"}      | ${"2024 2月 3, 土曜日 - 2月 24, 土曜日"}
    ${ES}  | ${"2024-02-24"} | ${"2024-03-05"} | ${monthDay} | ${"month day"} | ${"febrero 24 - marzo 5"}
    ${EN}  | ${"2024-02-03"} | ${"2024-03-05"} | ${month}    | ${"month"}     | ${"February - March"}
    ${EN}  | ${"2024-12-03"} | ${"2025-03-04"} | ${month}    | ${"month"}     | ${"December - March"}
    ${EN}  | ${"2024-03-03"} | ${"2025-03-04"} | ${month}    | ${"month"}     | ${"March - March"}
    ${DE}  | ${"2024-03-03"} | ${"2025-03-04"} | ${month}    | ${"month"}     | ${"März - März"}
    ${JA}  | ${"2024-12-03"} | ${"2025-03-04"} | ${month}    | ${"month"}     | ${"12月 - 3月"}
    ${EN}  | ${"2024-12-03"} | ${"2025-03-04"} | ${monthDay} | ${"month day"} | ${"2024 December 3 - 2025 March 4"}
  `(
    "formatDateRange prints '$expected' for $label in $locale",
    ({ locale, start, end, options, expected }) => {
      expect(formatDateRange(start, end, locale, options)).toBe(expected);
    },
  );

  // A correct runtime shortens the range; the engine of the others has only the two dates.
  it("formatDateRange keeps both months of a year and month range", () => {
    expectOneOfIcu(
      formatDateRange("2024-02-03", "2024-03-05", FR, yearMonth),
      new Set(["2024 févr. - mars", "2024 févr. - 2024 mars"]),
    );
  });

  it.each`
    locale | expected
    ${EN}  | ${"2024 February 24, 12:00-5:00 PM"}
    ${DE}  | ${"2024 Februar 24, 12:00-17:00"}
    ${JA}  | ${"2024 2月 24 12:00-17:00"}
  `("formatDateTimeRange prints '$expected'", ({ locale, expected }) => {
    expect(
      formatDateTimeRange(
        "2024-02-24T12:00:00",
        "2024-02-24T17:00:00",
        locale,
        { dateStyle: "long", timeStyle: "short" },
      ),
    ).toBe(expected);
  });

  const monthHour = { month: "long", hour: "numeric" } as const;
  const monthDayHour = { ...monthDay, hour: "numeric" } as const;

  it.each`
    locale               | start                       | end                      | options         | label               | expected
    ${EN}                | ${"2024-02-03T10:00:00"}    | ${"2024-02-03T17:00:00"} | ${monthDayHour} | ${"month day hour"} | ${"February 3, 10 AM - 5 PM"}
    ${JA}                | ${"2024-02-03T10:00:00"}    | ${"2024-02-03T17:00:00"} | ${monthHour}    | ${"month hour"}     | ${"2月 10-17"}
    ${"vi-u-ca-iso8601"} | ${"2024-02-03T10:00:00"}    | ${"2024-02-03T17:00:00"} | ${monthHour}    | ${"month hour"}     | ${"10-17 Tháng 2"}
    ${EN}                | ${"-000100-07-10T14:00:00"} | ${"2025-07-10T14:00:00"} | ${monthHour}    | ${"across eras"}    | ${"101 July 10 at 2 PM - 2025 July 10 at 2 PM"}
    ${"vi-u-ca-iso8601"} | ${"-000100-07-10T14:00:00"} | ${"2025-07-10T14:00:00"} | ${monthHour}    | ${"across eras"}    | ${"lúc 14 101 tháng 7 10 - lúc 14 2025 tháng 7 10"}
  `(
    "formatDateTimeRange prints '$expected' for $label in $locale",
    ({ locale, start, end, options, expected }) => {
      expect(formatDateTimeRange(start, end, locale, options)).toBe(expected);
    },
  );

  it.each`
    start                 | end                   | expected
    ${"2024-02-03T12:00"} | ${"2024-02-24T12:00"} | ${"2024 February 3-24"}
    ${"2024-02-24T12:00"} | ${"2024-03-05T12:00"} | ${"2024 February 24 - March 5"}
  `("formatZonedRange prints '$expected'", ({ start, end, expected }) => {
    expect(formatZonedRange(zoned(start), zoned(end), EN, long)).toBe(expected);
  });
});

describe("a month name an era adds to an ISO 8601 numeric month", () => {
  const eraMonth = {
    era: "short",
    year: "numeric",
    month: "numeric",
  } as const;
  const eraHour = { ...eraMonth, hour: "numeric" } as const;
  const eraWeekday = {
    era: "short",
    month: "2-digit",
    weekday: "short",
    hour: "numeric",
  } as const;
  const eraNarrow = { ...eraWeekday, month: "narrow" } as const;
  const AF = "af-u-ca-iso8601";

  it("is printed by formatDate", () => {
    expect(formatDate("2024-02-24", EN, eraMonth)).toBe("2024 Feb");
  });

  it("is a part of formatDateToParts", () => {
    expect(formatDateToParts("2024-02-24", EN, eraMonth)).toEqual([
      { type: "literal", value: " " },
      { type: "year", value: "2024" },
      { type: "literal", value: " " },
      { type: "month", value: "Feb" },
    ]);
  });

  it("is printed by formatDateRange", () => {
    expectOneOfIcu(
      formatDateRange("2024-01-24", "2024-02-24", EN, eraMonth),
      new Set(["2024 Jan - Feb", "2024 Jan - 2024 Feb"]),
    );
  });

  it("formatDateTimeRange adds both names beside a shared year text", () => {
    expectOneOfIcu(
      formatDateTimeRange(
        "2024-02-15T15:00:00",
        "2024-03-17T17:00:00",
        "ast-ES-u-ca-iso8601",
        eraHour,
      ),
      new Set(["2024 feb, 15 - 2024 mar, 17", "2024 feb 15 - 2024 mar 17"]),
    );
  });

  it.each`
    locale | start                    | end                      | options       | label                | expected
    ${AF}  | ${"2023-11-03T10:00:00"} | ${"2024-02-24T22:00:00"} | ${eraWeekday} | ${"a 2-digit month"} | ${"2023 Nov. 3, Vr. 10 - 2024 Feb. 24, Sa. 22"}
    ${AF}  | ${"2023-11-03T10:00:00"} | ${"2024-02-24T22:00:00"} | ${eraNarrow}  | ${"a narrow month"}  | ${"2023 Nov. 3, Vr. 10 - 2024 Feb. 24, Sa. 22"}
  `(
    "formatDateTimeRange adds both names for $label in $locale",
    ({ locale, start, end, options, expected }) => {
      expect(formatDateTimeRange(start, end, locale, options)).toBe(expected);
    },
  );
});

describe("the month names of an ISO 8601 range of two dates with times", () => {
  const styles = { dateStyle: "long", timeStyle: "full" } as const;
  const zoneName = {
    ...monthDay,
    hour: "numeric",
    timeZoneName: "long",
  } as const;
  const period = { ...zoneName, dayPeriod: "short" } as const;
  const UTC = "Coordinated Universal Time";
  const start = zoned("2024-02-03T15:00");
  const end = zoned("2024-03-05T17:00");

  it("are both printed by formatDateTimeRange", () => {
    expect(
      formatDateTimeRange(
        "2024-02-03T15:00:00",
        "2024-03-05T17:00:00",
        EN,
        styles,
      ),
    ).toBe("2024 February 3 at 3:00:00 PM - 2024 March 5 at 5:00:00 PM");
  });

  it.each`
    options     | label             | expected
    ${styles}   | ${"a full time"}  | ${`2024 February 3 at 3:00:00 PM ${UTC} - 2024 March 5 at 5:00:00 PM ${UTC}`}
    ${zoneName} | ${"a zone name"}  | ${`February 3 at 3 PM ${UTC} - March 5 at 5 PM ${UTC}`}
    ${period}   | ${"a day period"} | ${`February 3 at 3 in the afternoon ${UTC} - March 5 at 5 in the afternoon ${UTC}`}
  `(
    "are both printed by formatZonedRange with $label",
    ({ options, expected }) => {
      expect(formatZonedRange(start, end, EN, options)).toBe(expected);
    },
  );

  it.each`
    options     | dayPeriod | label
    ${zoneName} | ${"PM"}   | ${"a zone name"}
    ${period}   | ${"noon"} | ${"a day period"}
  `(
    "formatZonedToParts has the month with $label",
    ({ options, dayPeriod }) => {
      expect(
        formatZonedToParts(zoned("2024-02-24T12:00"), EN, options),
      ).toEqual([
        { type: "month", value: "February" },
        { type: "literal", value: " " },
        { type: "day", value: "24" },
        { type: "literal", value: " at " },
        { type: "hour", value: "12" },
        // The space before a day period differs between CLDR versions.
        { type: "literal", value: expect.stringMatching(/^\s$/u) },
        { type: "dayPeriod", value: dayPeriod },
        { type: "literal", value: " " },
        { type: "timeZoneName", value: UTC },
      ]);
    },
  );
});

describe("an ISO 8601 year and month range in Chinese", () => {
  // A correct runtime writes its own layout; the engine of the others has only the two dates.
  it.each`
    width       | joined
    ${"long"}   | ${"2024 一月 - 2024 六月"}
    ${"narrow"} | ${"2024 1 - 2024 6"}
  `("keeps both ends of a $width month range", ({ width, joined }) => {
    expectOneOfIcu(
      formatDateRange("2024-01-03", "2024-06-24", "zh-CN-u-ca-iso8601", {
        year: "numeric",
        month: width,
      }),
      new Set([joined, "2024年1月 - 6月"]),
    );
  });
});

describe("a month name in an ISO 8601 text parses", () => {
  it.each`
    locale | value                 | expected
    ${EN}  | ${"24 February 2024"} | ${"2024-02-24"}
    ${DE}  | ${"24 März 2024"}     | ${"2024-03-24"}
  `("parses '$value' in $locale", ({ locale, value, expected }) => {
    expect(parseDateWithPattern(value, "d MMMM yyyy", locale)).toBe(expected);
  });
});

const HI = "hi-IN-u-ca-iso8601";
const twoDigitTime = {
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
} as const;
const dayTime = {
  month: "long",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
} as const;
const dayTimeZone = {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
} as const;

describe("an ISO 8601 range of times keeps the engine's times and both months", () => {
  it.each`
    locale                  | options         | label            | start                 | end                   | expected
    ${EN}                   | ${twoDigitTime} | ${"no day"}      | ${"2024-06-03T09:00"} | ${"2024-06-03T10:30"} | ${"June, 9:00-10:30 AM"}
    ${EN}                   | ${twoDigitTime} | ${"no day"}      | ${"2024-06-03T09:00"} | ${"2024-06-05T10:30"} | ${"June 3 at 9:00 AM - June 5 at 10:30 AM"}
    ${EN}                   | ${twoDigitTime} | ${"no day"}      | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"June 30 at 11:00 PM - July 1 at 1:00 AM"}
    ${EN}                   | ${twoDigitTime} | ${"no day"}      | ${"2024-06-05T10:30"} | ${"2024-06-03T09:00"} | ${"June 5 at 10:30 AM - June 3 at 9:00 AM"}
    ${EN}                   | ${dayTime}      | ${"the day"}     | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"June 30 at 11:00 PM - July 1 at 1:00 AM"}
    ${DE}                   | ${dayTime}      | ${"the day"}     | ${"2024-06-03T09:00"} | ${"2024-06-05T10:30"} | ${"Juni 3 um 09:00 - Juni 5 um 10:30"}
    ${DE}                   | ${dayTime}      | ${"the day"}     | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"Juni 30 um 23:00 - Juli 1 um 01:00"}
    ${DE}                   | ${dayTime}      | ${"the day"}     | ${"2024-06-05T10:30"} | ${"2024-06-03T09:00"} | ${"Juni 5 um 10:30 - Juni 3 um 09:00"}
    ${FR}                   | ${dayTimeZone}  | ${"a time zone"} | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"juin 30, 23:00 - juil. 1, 01:00"}
    ${HI}                   | ${twoDigitTime} | ${"no day"}      | ${"2024-06-03T09:00"} | ${"2024-06-05T10:30"} | ${"जून 3 को 9:00 am बजे - जून 5 को 10:30 am बजे"}
    ${"bih-u-ca-iso8601"}   | ${twoDigitTime} | ${"no day"}      | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"मई १५ १:२५ PM - जून २० ४:४० PM"}
    ${"bn-u-ca-iso8601"}    | ${twoDigitTime} | ${"no day"}      | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"মে ১৫ এ ১:২৫ PM - জুন ২০ এ ৪:৪০ PM"}
    ${"ar-EG-u-ca-iso8601"} | ${twoDigitTime} | ${"no day"}      | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"مايو ١٥ في ١:٢٥ م - يونيو ٢٠ في ٤:٤٠ م"}
    ${"dz-u-ca-iso8601"}    | ${twoDigitTime} | ${"no day"}      | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"ཟླ་ལྔ་པ་ ༡༥ ༡:༢༥ ཕྱི་ཆ་ - ཟླ་དྲུག་པ ༢༠ ༤:༤༠ ཕྱི་ཆ་"}
  `(
    "formatDateTimeRange prints '$expected' for $start to $end in $locale with $label",
    ({ locale, options, start, end, expected }) => {
      expect(
        formatDateTimeRange(`${start}:00`, `${end}:00`, locale, options),
      ).toBe(expected);
    },
  );
});

describe("an ISO 8601 range keeps its year when the year is also a month number", () => {
  // A correct runtime shortens the range; the engine of the others has only the two dates.
  it.each`
    locale  | year         | month      | start           | end             | expected                    | joined
    ${"ja"} | ${"numeric"} | ${"long"}  | ${"0005-05-06"} | ${"0005-06-05"} | ${"5 5月 - 6月"}            | ${"5 5月 - 5 6月"}
    ${"ja"} | ${"2-digit"} | ${"short"} | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 10月 - 12月"}         | ${"12 10月 - 12 12月"}
    ${"br"} | ${"2-digit"} | ${"short"} | ${"2005-05-06"} | ${"2005-06-05"} | ${"05 Mae - Mezh."}         | ${"05 Mae - 05 Mezh."}
    ${"vi"} | ${"2-digit"} | ${"long"}  | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 tháng 10 - tháng 12"} | ${"12 tháng 10 - 12 tháng 12"}
    ${"cs"} | ${"2-digit"} | ${"long"}  | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 října - prosince"}    | ${"12 října - 12 prosince"}
    ${"he"} | ${"2-digit"} | ${"long"}  | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 אוקטובר - דצמבר"}     | ${"12 אוקטובר - 12 דצמבר"}
  `(
    "formatDateRange prints '$expected' for $start to $end in $locale",
    ({ locale, year, month, start, end, expected, joined }) => {
      expectOneOfIcu(
        formatDateRange(start, end, `${locale}-u-ca-iso8601`, { year, month }),
        new Set([expected, joined]),
      );
    },
  );
});

describe("the place of an ISO 8601 month beside a time", () => {
  it.each`
    locale          | value                    | options                                                                | expected
    ${"or-IN"}      | ${"2024-01-17T00:30:00"} | ${{ weekday: "long", month: "long", hour: "numeric" }}                 | ${"12 AM ଠାରେ ଜାନୁଆରୀ ବୁଧବାର"}
    ${"ks-Deva"}    | ${"2024-08-17T15:05:00"} | ${{ weekday: "long", month: "long", hour: "numeric" }}                 | ${"3 PM पेठ अगस्त बटवार"}
    ${"ks-Arab-IN"} | ${"2024-02-17T15:05:00"} | ${{ era: "short", month: "long", hour: "numeric", minute: "2-digit" }} | ${"۳:۰۵ PM پٮ۪ٹھؠ (رؠتھ: فرؤری)"}
    ${"ks-Deva"}    | ${"2024-06-03T09:00:00"} | ${{ era: "short", month: "long", hour: "numeric", minute: "2-digit" }} | ${"9:00 AM पेठ (माह: जून)"}
  `(
    "formatDateTime prints '$expected' in $locale",
    ({ locale, value, options, expected }) => {
      expect(formatDateTime(value, `${locale}-u-ca-iso8601`, options)).toBe(
        expected,
      );
    },
  );
});

describe("an ISO 8601 short month that is a number", () => {
  it.each`
    options                                                | label
    ${{ year: "numeric", month: "short", day: "numeric" }} | ${"year month day"}
    ${{ dateStyle: "medium" }}                             | ${"medium"}
  `("is the locale's own in Dzongkha with $label", ({ options }) => {
    expect(formatDate("2024-12-17", "dz-u-ca-iso8601", options)).toBe(
      "༢༠༢༤ 12 ༡༧",
    );
  });
});

describe("the range field check of an ISO 8601 formatter", () => {
  // A wrong range text here would replace a right pattern with the two dates joined.
  it.each`
    locale     | options
    ${"en"}    | ${twoDigitTime}
    ${"es-MX"} | ${twoDigitTime}
    ${"hi"}    | ${twoDigitTime}
    ${"en-CA"} | ${twoDigitTime}
    ${"ar"}    | ${twoDigitTime}
    ${"de"}    | ${dayTime}
    ${"fr"}    | ${dayTimeZone}
    ${"bih"}   | ${twoDigitTime}
  `("flags no class of range in $locale", ({ locale, options }) => {
    const formatter = cachedFormatter(
      "DateTimeFormat",
      `${locale}-u-ca-iso8601`,
      { ...options, timeZone: "UTC" },
    );

    expect(
      rangeVerdict(
        {
          format: (ms) => formatter.format(ms),
          formatRange: (a, b) => formatter.formatRange(a, b),
        },
        "iso8601",
      ).classes,
    ).toEqual([]);
  });
});

describe("an ISO 8601 range of dates loses no field", () => {
  it("keeps both years beside a two-digit day", () => {
    expect(
      formatDateRange("2024-05-05", "2025-12-09", "ja-u-ca-iso8601", {
        month: "long",
        day: "2-digit",
        weekday: "short",
      }),
    ).toBe("2024 5月 5, 日 - 2025 12月 9, 火");
  });

  it("keeps both days of a range of times over two days", () => {
    expect(
      formatZonedRange(
        "2024-02-05T08:05:00[Europe/Paris]",
        "2024-02-06T21:10:00[Europe/Paris]",
        "ia-u-ca-iso8601",
        {
          month: "short",
          hour: "numeric",
          minute: "2-digit",
          timeZoneName: "shortGeneric",
        },
      ),
    ).toBe("feb 5, 08:05 hora de Francia - feb 6, 21:10 hora de Francia");
  });

  it("writes the month of a range of times on one day once", () => {
    expect(
      formatDateTimeRange(
        "2024-12-12T08:05:00",
        "2024-12-12T16:30:00",
        "az-Cyrl-u-ca-iso8601",
        {
          month: "long",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
        },
      ),
    ).toBe("Декабр 08:05:00 - 16:30:00");
  });

  it("writes the month in the form it takes beside a day", () => {
    expect(
      formatZonedRange(
        "2024-02-05T08:05:00[Europe/Paris]",
        "2024-02-06T21:10:00[Europe/Paris]",
        "az-Cyrl-u-ca-iso8601",
        { month: "long", hour: "numeric", timeZoneName: "shortGeneric" },
      ),
    ).toBe("феврал 5 Франса (Hour: 08) - феврал 6 Франса (Hour: 21)");
  });
});

describe("an ISO 8601 month beside a weekday alone", () => {
  const monthWeekday = { month: "long", weekday: "short" } as const;

  it.each`
    locale               | options                                                | expected
    ${"ja-u-ca-iso8601"} | ${monthWeekday}                                        | ${"土 (月: 2月)"}
    ${"de-u-ca-iso8601"} | ${{ ...monthWeekday, hour: "numeric" }}                | ${"Sa (Monat: Februar) um 08"}
    ${"sw-u-ca-iso8601"} | ${{ month: "long", weekday: "long", era: "short" }}    | ${"(mwezi: Februari)"}
    ${"vi-u-ca-iso8601"} | ${{ month: "long", weekday: "long", hour: "numeric" }} | ${"Tháng 2 Thứ Bảy"}
  `(
    "formatDateTime prints '$expected' in $locale",
    ({ locale, options, expected }) => {
      expect(formatDateTime("2024-02-24T08:05:00", locale, options)).toContain(
        expected,
      );
    },
  );
});

// These locales' layouts have no month at all where an era is asked beside a weekday: the month
// left out on every release stays left out.
describe("an ISO 8601 layout with no month", () => {
  const eraWeekday = {
    month: "long",
    weekday: "short",
    era: "short",
  } as const;

  it.each`
    locale                  | options                                                                    | expected
    ${"ro-u-ca-iso8601"}    | ${eraWeekday}                                                              | ${"sâm."}
    ${"oc-ES-u-ca-iso8601"} | ${{ ...eraWeekday, era: "long", hour: "2-digit" }}                         | ${"dissabte 08"}
    ${"es-PY-u-ca-iso8601"} | ${{ ...eraWeekday, hour: "numeric", minute: "2-digit", hourCycle: "h23" }} | ${"sáb, 8:05"}
    ${"sw-KE-u-ca-iso8601"} | ${eraWeekday}                                                              | ${"Jumamosi"}
  `(
    "formatDateTime prints '$expected' in $locale",
    ({ locale, options, expected }) => {
      expect(formatDateTime("2024-02-24T08:05:00", locale, options)).toBe(
        expected,
      );
    },
  );
});

describe("the order of an ISO 8601 year and month beside a time and an era", () => {
  it("keeps the year first", () => {
    expect(
      formatDateTime("2024-02-24T08:05:00", EN, {
        year: "numeric",
        month: "long",
        hour: "numeric",
        minute: "2-digit",
        era: "short",
      }),
    ).toBe("2024 February at 8:05 AM");
  });

  it("keeps the month after the year where the calendar writes it there", () => {
    expect(
      formatDateTime("2024-02-03T08:05:00", "ks-u-ca-iso8601", {
        year: "numeric",
        month: "long",
        hour: "numeric",
        era: "short",
      }),
    ).toBe("۸ AM پٮ۪ٹھؠ ۲۰۲۴ فرؤری");
  });
});

describe("the narrow era of an ISO 8601 year before year 1", () => {
  const narrowEra = {
    year: "numeric",
    month: "long",
    day: "numeric",
    era: "narrow",
  } as const;

  it.each`
    locale                  | expected
    ${EN}                   | ${"B 101 August 8"}
    ${"ko-u-ca-iso8601"}    | ${"BC 101 8월 8"}
    ${"sw-KE-u-ca-iso8601"} | ${"KK 101 Agosti 8"}
  `("formatDate prints '$expected' in $locale", ({ locale, expected }) => {
    expect(formatDate("-000100-08-08", locale, narrowEra)).toBe(expected);
  });

  it("is printed without a month", () => {
    expect(
      formatDate("-000100-08-08", EN, { year: "numeric", era: "narrow" }),
    ).toBe("B 101");
  });

  it("is a part of formatDateToParts", () => {
    expect(formatDateToParts("-000100-08-08", EN, narrowEra)).toContainEqual({
      type: "era",
      value: "B",
    });
  });
});

describe("an ISO 8601 range in the repeated hour of a clock change", () => {
  it("prints its one text once", () => {
    expect(
      formatZonedRange(
        "2046-11-04T01:00:00-04:00[America/New_York]",
        "2046-11-04T01:00:00-05:00[America/New_York]",
        EN,
        {
          month: "numeric",
          day: "numeric",
          hour: "numeric",
          timeZoneName: "longGeneric",
        },
      ),
    ).toBe("11-04, 1 AM Eastern Time");
  });
});

describe("an ISO 8601 month whose empty place shows only its separator", () => {
  const monthWeekday = { month: "long", weekday: "long" } as const;

  it.each`
    locale                     | value                    | options                                                                                   | expected
    ${"kde-u-ca-iso8601"}      | ${"1996-12-15T08:00:00"} | ${{ ...monthWeekday, era: "narrow" }}                                                     | ${"Mwedi wa Nnyano na Nnyano na M Liduva lyapili"}
    ${"fa-AF-u-ca-iso8601"}    | ${"0498-09-11T08:00:00"} | ${monthWeekday}                                                                           | ${"سپتمبر پنجشنبه"}
    ${"kk-CN-u-ca-iso8601"}    | ${"1955-02-04T08:00:00"} | ${{ ...monthWeekday, era: "narrow", hour: "numeric" }}                                    | ${"اقپان جۇما, 08"}
    ${"vai-Latn-u-ca-iso8601"} | ${"0126-02-28T08:00:00"} | ${{ month: "long", weekday: "short", era: "narrow", hour: "2-digit", minute: "numeric" }} | ${"(kalo: M02)"}
  `(
    "formatDateTime prints '$expected' in $locale",
    ({ locale, value, options, expected }) => {
      expect(formatDateTime(value, locale, options)).toContain(expected);
    },
  );

  it("keeps the space between the month and the time", () => {
    expect(
      formatZonedDateTime(
        "2034-03-03T04:00:00[Europe/London]",
        "nnh-u-ca-iso8601",
        {
          month: "long",
          era: "narrow",
          hour: "numeric",
          minute: "2-digit",
          timeZoneName: "longOffset",
        },
      ),
    ).toContain("shúm 04:00 GMT+00:00");
  });
});

describe("an ISO 8601 range the engine writes without a month name", () => {
  it.each`
    locale                  | start              | end             | options                                                              | expected
    ${"gl-u-ca-iso8601"}    | ${"2001-02-02"}    | ${"2074-07-17"} | ${{ month: "narrow", year: "2-digit", day: "numeric", era: "long" }} | ${"01 f. 2 - 74 x. 17"}
    ${"tn-BW-u-ca-iso8601"} | ${"0177-05-05"}    | ${"1945-06-06"} | ${{ month: "numeric", day: "2-digit", era: "long" }}                 | ${"05-05 - 06-06"}
    ${"kl-u-ca-iso8601"}    | ${"-000356-12-19"} | ${"1004-06-06"} | ${{ month: "narrow" }}                                               | ${"12 - 6"}
  `(
    "formatDateRange keeps '$expected' in $locale",
    ({ locale, start, end, options, expected }) => {
      expect(formatDateRange(start, end, locale, options)).toBe(expected);
    },
  );
});

describe("an ISO 8601 range from before year 1 in Chinese digits", () => {
  it("is not empty", () => {
    expect(
      formatDateRange(
        "-000517-11-11",
        "1453-06-28",
        "en-u-ca-iso8601-nu-hanidec",
        { month: "short", year: "numeric" },
      ),
    ).toBe("五一八 Nov - 一四五三 Jun");
  });
});

describe("an ISO 8601 range that writes no day or year takes its month names as the single texts do", () => {
  it.each`
    locale                    | expected
    ${"ru-u-ca-iso8601"}      | ${"май вс - декабрь вт"}
    ${"ca-u-ca-iso8601"}      | ${"maig dg. - desembre dt."}
    ${"az-Cyrl-u-ca-iso8601"} | ${"Май Б. - Декабр Ч.А."}
    ${"kk-u-ca-iso8601"}      | ${"Мамыр жс - Желтоқсан сс"}
  `(
    "formatDateRange prints '$expected' for a month and weekday in $locale",
    ({ locale, expected }) => {
      expect(
        formatDateRange("2024-05-05", "2025-12-09", locale, {
          month: "long",
          weekday: "short",
        }),
      ).toBe(expected);
    },
  );
});

describe("an ISO 8601 range keeps a month whose number is also an hour or a time zone", () => {
  it("formatDateTimeRange prints both month names across the eras", () => {
    expect(
      formatDateTimeRange(
        "-000405-06-06T06:28:33",
        "0948-06-08T02:00:24",
        "ha-u-ca-iso8601",
        {
          month: "numeric",
          year: "numeric",
          weekday: "long",
          hour: "2-digit",
          hourCycle: "h24",
        },
      ),
    ).toBe("406 Yun 6, Talata, 06 - 948 Yun 8, Asabar, 02");
  });
});

describe("an ISO 8601 range writes a name where the single date with a day counts the month", () => {
  it("formatDateTimeRange prints the short month name across a day", () => {
    expect(
      formatDateTimeRange(
        "2067-07-23T01:00:00",
        "2067-07-25T01:00:00",
        "tzm-MA-u-ca-iso8601",
        {
          month: "2-digit",
          year: "2-digit",
          era: "narrow",
          hour: "numeric",
          minute: "numeric",
        },
      ),
    ).toBe("67 Yul 23 01:00 - 67 Yul 25 01:00");
  });

  it("formatZonedRange does not take an added day for the month across the eras", () => {
    expect(
      formatZonedRange(
        "-171295-05-05T05:08:08-04:56[America/New_York]",
        "1911-07-07T22:07:27-05:00[America/New_York]",
        "za-u-ca-iso8601",
        {
          month: "2-digit",
          weekday: "short",
          hour: "numeric",
          timeZoneName: "long",
          hourCycle: "h24",
        },
      ),
    ).toBe(
      "171296 ndwenngux 5, singhgizhaj 05 GMT-04:56:02 - 1911 ndwencaet 7, singhgizhaj 22 GMT-05:00",
    );
  });
});

describe("an ISO 8601 month whose empty place stands before a joining word", () => {
  it("formatZonedDateTime prints the month before the word", () => {
    expect(
      formatZonedDateTime(
        "2017-01-01T10:14:17+01:00[Europe/Paris]",
        "en-DM-u-ca-iso8601",
        {
          month: "long",
          weekday: "narrow",
          era: "narrow",
          hour: "numeric",
          timeZoneName: "longGeneric",
        },
      ),
    ).toBe("January at 10 am Central European Time");
  });
});

describe("an ISO 8601 month keeps the place and the form of a healthy release", () => {
  it("formatDateTime prints the Kashmiri month after the weekday's era gap", () => {
    expect(
      formatDateTime("1902-12-30T19:06:00", "ks-Arab-u-ca-iso8601", {
        month: "long",
        weekday: "narrow",
        hour: "2-digit",
      }),
    ).toBe("۰۷ PM پٮ۪ٹھؠ دسمبر ب");
  });

  it("formatDate prints the Greek month standing alone", () => {
    expect(formatDate("2024-02-24", "el-u-ca-iso8601", { month: "long" })).toBe(
      "Φεβρουάριος",
    );
  });

  it("formatDateTime prints the Bulgarian short month of a date and time style", () => {
    expect(
      formatDateTime("2024-02-24T08:05:00", "bg-u-ca-iso8601", {
        dateStyle: "medium",
        timeStyle: "full",
      }),
    ).toBe("2024 фев 24, 08:05:00");
  });

  it("formatDateTime prints the Kashmiri month after a time", () => {
    expect(
      formatDateTime("2024-02-24T08:05:00", "ks-u-ca-iso8601", {
        month: "long",
        hour: "numeric",
      }),
    ).toBe("۸ AM پٮ۪ٹھؠ فرؤری");
  });

  it("formatDateTimeRange prints both Kashmiri months before their days", () => {
    expect(
      formatDateTimeRange(
        "2024-02-24T08:05:00",
        "2024-03-02T09:00:00",
        "ks-u-ca-iso8601",
        { month: "long", weekday: "short", hour: "numeric" },
      ),
    ).toBe("۸ AM پٮ۪ٹھؠ فرؤری ۲۴, بٹوار - ۹ AM پٮ۪ٹھؠ مارٕچ ۲, بٹوار");
  });
});

describe("an ISO 8601 range with a day writes the month in the form it takes beside one", () => {
  it("formatZonedRange prints the Chilean short month without its stop across years in Chinese digits", () => {
    expect(
      formatZonedRange(
        "1997-07-30T09:00:00[Europe/Paris]",
        "1581-09-16T04:13:53[Europe/Paris]",
        "es-CL-u-ca-iso8601-nu-hanidec",
        { month: "short", hour: "2-digit", minute: "2-digit" },
      ),
    ).toBe(
      "一九九七 jul 三〇, 九:〇〇 a. m. - 一五八一 sept 一六, 四:一三 a. m.",
    );
  });

  it("formatZonedRange prints the Vietnamese short month across years in Chinese digits", () => {
    expect(
      formatZonedRange(
        "-000393-09-13T09:09:00[UTC]",
        "1559-12-31T01:38:47[UTC]",
        "vi-u-ca-iso8601",
        {
          numberingSystem: "hanidec",
          month: "short",
          hour: "2-digit",
          minute: "numeric",
          timeZoneName: "long",
          hourCycle: "h11",
        },
      ),
    ).toBe(
      "九:〇九 SA Giờ Phối hợp Quốc tế 三九四 thg 9 一三 - 一:三八 SA Giờ Phối hợp Quốc tế 一五五九 thg 12 三一",
    );
  });

  it("formatDateTimeRange prints the Dzongkha month as the number it takes beside a day", () => {
    expect(
      formatDateTimeRange(
        "-000053-08-23T15:00:00",
        "0994-06-24T13:06:25",
        "dz-u-ca-iso8601",
        {
          month: "short",
          hour: "numeric",
          minute: "2-digit",
          hourCycle: "h23",
        },
      ),
    ).toBe("༥༤ ༨ ༢༣ ༡༥:༠༠ - ༩༩༤ ༦ ༢༤ ༡༣:༠༦");
  });
});

// UTS #35: a range over two dates writes each date, and a date it writes keeps its month name. The
// engine adds the date to a range of times: as numbers within one year, and with a month name
// beside a year.
describe("an ISO 8601 range of times that adds dates to a weekday with an era", () => {
  const weekday = { weekday: "long", hour: "numeric" } as const;
  const year = { year: "numeric", ...weekday } as const;
  const APR_MAY = "2024 Apr 30, Tuesday, 1 PM - 2024 May 2, Thursday, 1 PM";

  it.each`
    end                   | options                                      | expected                                                   | label
    ${"2024-05-02T13:00"} | ${{ era: "short", ...year }}                 | ${APR_MAY}                                                 | ${"a short era and a year"}
    ${"2024-05-02T13:00"} | ${{ era: "short", day: "numeric", ...year }} | ${APR_MAY}                                                 | ${"a short era, a year and a day"}
    ${"2024-05-02T13:00"} | ${{ era: "narrow", ...year }}                | ${APR_MAY}                                                 | ${"a narrow era and a year"}
    ${"2025-05-02T13:00"} | ${{ era: "short", ...weekday }}              | ${"2024 Apr 30, Tuesday, 1 PM - 2025 May 2, Friday, 1 PM"} | ${"a short era across two years"}
    ${"2024-05-02T13:00"} | ${{ era: "short", ...weekday }}              | ${"04-30, Tuesday, 1 PM - 05-02, Thursday, 1 PM"}          | ${"a short era in one year"}
  `("writes both months with $label", ({ end, options, expected }) => {
    expect(formatDateTimeRange("2024-04-30T13:00", end, EN, options)).toBe(
      expected,
    );
  });

  it("writes both months of a zoned range", () => {
    expect(
      formatZonedRange(
        "1984-08-26T05:00:00-02:30[America/St_Johns]",
        "1984-09-15T05:00:00-02:30[America/St_Johns]",
        EN,
        { era: "short", ...year },
      ),
    ).toBe("1984 Aug 26, Sunday, 5 AM - 1984 Sep 15, Saturday, 5 AM");
  });
});
