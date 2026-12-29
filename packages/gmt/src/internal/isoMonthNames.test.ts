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
    locale | start           | end             | options      | label           | expected
    ${EN}  | ${"2024-02-03"} | ${"2024-02-24"} | ${long}      | ${"long"}       | ${"2024 February 3-24"}
    ${EN}  | ${"2024-02-24"} | ${"2024-03-05"} | ${long}      | ${"long"}       | ${"2024 February 24 - March 5"}
    ${EN}  | ${"2023-02-03"} | ${"2024-02-24"} | ${long}      | ${"long"}       | ${"2023 February 3 - 2024 February 24"}
    ${EN}  | ${"2024-02-24"} | ${"2024-02-24"} | ${long}      | ${"long"}       | ${"2024 February 24"}
    ${DE}  | ${"2024-02-24"} | ${"2024-03-05"} | ${medium}    | ${"medium"}     | ${"2024 Feb. 24 - März 5"}
    ${JA}  | ${"2024-02-03"} | ${"2024-02-24"} | ${full}      | ${"full"}       | ${"2024 2月 3, 土曜日 - 2月 24, 土曜日"}
    ${ES}  | ${"2024-02-24"} | ${"2024-03-05"} | ${monthDay}  | ${"month day"}  | ${"febrero 24 - marzo 5"}
    ${FR}  | ${"2024-02-03"} | ${"2024-03-05"} | ${yearMonth} | ${"year month"} | ${"2024 févr. - mars"}
    ${EN}  | ${"2024-02-03"} | ${"2024-03-05"} | ${month}     | ${"month"}      | ${"February - March"}
  `(
    "formatDateRange prints '$expected' for $label in $locale",
    ({ locale, start, end, options, expected }) => {
      expect(formatDateRange(start, end, locale, options)).toBe(expected);
    },
  );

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
    expect(formatDateRange("2024-01-24", "2024-02-24", EN, eraMonth)).toBe(
      "2024 Jan - Feb",
    );
  });

  it.each`
    locale                   | start                    | end                      | options       | label                   | expected
    ${AF}                    | ${"2023-11-03T10:00:00"} | ${"2024-02-24T22:00:00"} | ${eraWeekday} | ${"a 2-digit month"}    | ${"2023 Nov. 3, Vr. 10 - 2024 Feb. 24, Sa. 22"}
    ${AF}                    | ${"2023-11-03T10:00:00"} | ${"2024-02-24T22:00:00"} | ${eraNarrow}  | ${"a narrow month"}     | ${"2023 Nov. 3, Vr. 10 - 2024 Feb. 24, Sa. 22"}
    ${"ast-ES-u-ca-iso8601"} | ${"2024-02-15T15:00:00"} | ${"2024-03-17T17:00:00"} | ${eraHour}    | ${"a shared year text"} | ${"2024 feb, 15 - 2024 mar, 17"}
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
    locale                  | options         | start                 | end                   | expected
    ${EN}                   | ${twoDigitTime} | ${"2024-06-03T09:00"} | ${"2024-06-03T10:30"} | ${"June, 9:00-10:30 AM"}
    ${EN}                   | ${twoDigitTime} | ${"2024-06-03T09:00"} | ${"2024-06-05T10:30"} | ${"June 3 at 9:00 AM - June 5 at 10:30 AM"}
    ${EN}                   | ${twoDigitTime} | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"June 30 at 11:00 PM - July 1 at 1:00 AM"}
    ${EN}                   | ${twoDigitTime} | ${"2024-06-05T10:30"} | ${"2024-06-03T09:00"} | ${"June 5 at 10:30 AM - June 3 at 9:00 AM"}
    ${EN}                   | ${dayTime}      | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"June 30 at 11:00 PM - July 1 at 1:00 AM"}
    ${DE}                   | ${dayTime}      | ${"2024-06-03T09:00"} | ${"2024-06-05T10:30"} | ${"Juni 3 um 09:00 - Juni 5 um 10:30"}
    ${DE}                   | ${dayTime}      | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"Juni 30 um 23:00 - Juli 1 um 01:00"}
    ${DE}                   | ${dayTime}      | ${"2024-06-05T10:30"} | ${"2024-06-03T09:00"} | ${"Juni 5 um 10:30 - Juni 3 um 09:00"}
    ${FR}                   | ${dayTimeZone}  | ${"2024-06-30T23:00"} | ${"2024-07-01T01:00"} | ${"juin 30, 23:00 - juil. 1, 01:00"}
    ${HI}                   | ${twoDigitTime} | ${"2024-06-03T09:00"} | ${"2024-06-05T10:30"} | ${"जून 3 को 9:00 am बजे - जून 5 को 10:30 am बजे"}
    ${"bih-u-ca-iso8601"}   | ${twoDigitTime} | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"मई १५ १:२५ PM - जून २० ४:४० PM"}
    ${"bn-u-ca-iso8601"}    | ${twoDigitTime} | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"মে ১৫ এ ১:২৫ PM - জুন ২০ এ ৪:৪০ PM"}
    ${"ar-EG-u-ca-iso8601"} | ${twoDigitTime} | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"مايو ١٥ في ١:٢٥ م - يونيو ٢٠ في ٤:٤٠ م"}
    ${"dz-u-ca-iso8601"}    | ${twoDigitTime} | ${"2024-05-15T13:25"} | ${"2024-06-20T16:40"} | ${"ཟླ་ལྔ་པ་ ༡༥ ༡:༢༥ ཕྱི་ཆ་ - ཟླ་དྲུག་པ ༢༠ ༤:༤༠ ཕྱི་ཆ་"}
  `(
    "formatDateTimeRange prints '$expected' for $start to $end in $locale",
    ({ locale, options, start, end, expected }) => {
      expect(
        formatDateTimeRange(`${start}:00`, `${end}:00`, locale, options),
      ).toBe(expected);
    },
  );
});

describe("an ISO 8601 range keeps its year when the year is also a month number", () => {
  it.each`
    locale  | year         | month      | start           | end             | expected
    ${"ja"} | ${"numeric"} | ${"long"}  | ${"0005-05-06"} | ${"0005-06-05"} | ${"5 5月 - 6月"}
    ${"ja"} | ${"2-digit"} | ${"short"} | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 10月 - 12月"}
    ${"br"} | ${"2-digit"} | ${"short"} | ${"2005-05-06"} | ${"2005-06-05"} | ${"05 Mae - Mezh."}
    ${"vi"} | ${"2-digit"} | ${"long"}  | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 tháng 10 - tháng 12"}
    ${"cs"} | ${"2-digit"} | ${"long"}  | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 října - prosince"}
    ${"he"} | ${"2-digit"} | ${"long"}  | ${"2012-10-01"} | ${"2012-12-05"} | ${"12 אוקטובר - דצמבר"}
  `(
    "formatDateRange prints '$expected' for $start to $end in $locale",
    ({ locale, year, month, start, end, expected }) => {
      expect(
        formatDateRange(start, end, `${locale}-u-ca-iso8601`, { year, month }),
      ).toBe(expected);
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
