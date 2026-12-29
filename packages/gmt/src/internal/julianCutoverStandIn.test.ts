import { formatDate } from "../plain/format/formatDate";
import { describe, expect, it } from "vitest";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateToParts } from "../plain/format/formatDateToParts";
import { formatZonedDateTime } from "../zoned/format/formatZonedDateTime";
import { formatZonedRange } from "../zoned/format/formatZonedRange";

/*
 * D37 and D25. A range before the change date prints the fields and layout the engine gives the
 * same calendar and options where it prints correctly (ECMA-402 PartitionDateTimeRangePattern),
 * with the ISO calendar's month, day and weekday. 1549-12-29 is a Thursday and 1549-12-31 a
 * Saturday; roc 363 before Minguo is ISO 1549. New York kept local mean time, -04:56:02.
 */

const utc = (date: string): string => `${date}T10:00:00+00:00[UTC]`;

const spaces = (text: string): string => text.replace(/\u202f/g, " ");

// ECMA-402: two dates of one era and year add neither, whatever weekdays they fall on.
describe("japanese ranges before 1873 that add no year", () => {
  it.each`
    start           | end             | options                                                 | expected
    ${"1700-12-29"} | ${"1700-12-30"} | ${{ weekday: "short", month: "short", day: "numeric" }} | ${"Wed, Dec 29 - Thu, Dec 30"}
    ${"1700-12-29"} | ${"1700-12-30"} | ${{ weekday: "short" }}                                 | ${"Wed - Thu"}
    ${"1700-12-29"} | ${"1700-12-29"} | ${{ weekday: "short" }}                                 | ${"Wed"}
  `(
    "prints '$start' to '$end' with $options as '$expected'",
    ({ start, end, options, expected }) => {
      expect(
        formatDateRange(start, end, "en", { calendar: "japanese", ...options }),
      ).toBe(expected);
    },
  );
});

describe("roc ranges before the change date keep the engine's layout", () => {
  it.each`
    locale   | start           | end             | options                                                            | expected
    ${"am"}  | ${"1549-12-29"} | ${"1549-12-29"} | ${{ year: "numeric", month: "numeric", day: "numeric" }}           | ${"29/12/363"}
    ${"am"}  | ${"1549-12-29"} | ${"1549-12-31"} | ${{ year: "numeric" }}                                             | ${"363"}
    ${"de"}  | ${"1549-12-29"} | ${"1549-12-31"} | ${{ dateStyle: "short" }}                                          | ${"v. VR China 63-12-29 - 63-12-31"}
    ${"de"}  | ${"1549-12-29"} | ${"1549-12-31"} | ${{ era: "long", year: "numeric", month: "long", day: "numeric" }} | ${"vor Volksrepublik China 363 Dezember 29-31"}
    ${"fr"}  | ${"1549-12-29"} | ${"1549-12-31"} | ${{ era: "long", year: "numeric", month: "long", day: "numeric" }} | ${"29-31 décembre 363 avant RdC"}
    ${"ms"}  | ${"1549-12-29"} | ${"1549-12-31"} | ${{ era: "long", year: "numeric", month: "long", day: "numeric" }} | ${"29-31 Disember, 363 Sebelum R.O.C"}
    ${"de"}  | ${"1549-12-29"} | ${"1912-01-01"} | ${{ year: "numeric", month: "long" }}                              | ${"BROC 363 Dezember - Minguo 1 Januar"}
    ${"asa"} | ${"1549-12-29"} | ${"1912-01-01"} | ${{ year: "numeric", month: "long" }}                              | ${"BROC 363 Desemba - ROC 1 Januari"}
    ${"af"}  | ${"1549-12-29"} | ${"1912-01-01"} | ${{ dateStyle: "long", numberingSystem: "hanidec" }}               | ${"二九 Desember 三六三 BROC - 一 Januarie 一 ROC"}
  `(
    "prints $locale '$start' to '$end' with $options as '$expected'",
    ({ locale, start, end, options, expected }) => {
      expect(
        formatDateRange(start, end, locale, { calendar: "roc", ...options }),
      ).toBe(expected);
    },
  );

  it.each`
    options                   | expected
    ${{ hour: "numeric" }}    | ${"29/12/363 10 - 31/12/363 10"}
    ${{ timeStyle: "short" }} | ${"29/12/363 10:00 - 31/12/363 10:00"}
  `(
    "prints an asa zoned range with $options as '$expected'",
    ({ options, expected }) => {
      expect(
        spaces(
          formatZonedRange(utc("1549-12-29"), utc("1549-12-31"), "asa", {
            calendar: "roc",
            ...options,
          }),
        ),
      ).toBe(expected);
    },
  );
});

// vi writes a weekday with a digit ("Thứ 5"), which is no year.
describe("ranges with a digit in the weekday name", () => {
  it.each`
    start           | end             | options                                                                  | expected
    ${"1549-12-29"} | ${"1549-12-31"} | ${{ weekday: "short", hour: "numeric" }}                                 | ${"10 giờ Thứ 5, ngày 29 - 10 giờ Thứ 7, ngày 31"}
    ${"1549-12-29"} | ${"1549-12-29"} | ${{ weekday: "short" }}                                                  | ${"Thứ 5"}
    ${"1549-12-29"} | ${"1549-12-31"} | ${{ weekday: "short", year: "numeric", month: "short", day: "numeric" }} | ${"Thứ 5, 29 thg 12 - Thứ 7, 31 thg 12 2092 BE"}
  `(
    "prints vi buddhist '$start' to '$end' with $options as '$expected'",
    ({ start, end, options, expected }) => {
      expect(
        spaces(
          formatZonedRange(utc(start), utc(end), "vi", {
            calendar: "buddhist",
            ...options,
          }),
        ),
      ).toBe(expected);
    },
  );
});

// The requested long name is kept (D16), for the true zone.
describe("zone names in a range before the change date", () => {
  it("writes New York's local mean time, not UTC", () => {
    expect(
      spaces(
        formatZonedRange(
          "1549-12-29T10:00:00-04:56:02[America/New_York]",
          "1549-12-29T11:00:00-04:56:02[America/New_York]",
          "en",
          {
            calendar: "buddhist",
            hour: "numeric",
            minute: "2-digit",
            timeZoneName: "long",
          },
        ),
      ),
    ).toBe("10:00 - 11:00 AM GMT-04:56:02");
  });
});

// The engine's japanese range of two eras writes the narrow era beside a time ("2/29/6 R") and
// the short one for dates alone ("2/29/6 Reiwa"); the era before 1873 is "AD" at either width.
describe("japanese dates a range adds take the engine's era width", () => {
  it.each`
    options                   | expected
    ${{ hour: "numeric" }}    | ${"12/29/1549 AD, 10 AM - 2/29/6 R, 10 AM"}
    ${{ day: "numeric" }}     | ${"12/29/1549 AD - 2/29/6 Reiwa"}
    ${{ timeStyle: "short" }} | ${"12/29/1549 AD, 10:00 AM - 2/29/6 R, 10:00 AM"}
  `(
    "prints 1549-12-29 to 2024-02-29 with $options as '$expected'",
    ({ options, expected }) => {
      expect(
        spaces(
          formatZonedRange(utc("1549-12-29"), utc("2024-02-29"), "en", {
            calendar: "japanese",
            ...options,
          }),
        ),
      ).toBe(expected);
    },
  );
});

// gl, te and my put the minus of a year before 1 BE in the text ahead of it. The year of
// ISO -600 is -57 BE, and 2512 before Minguo, which carries no minus.
describe("a date of a negative week-year carries its sign once", () => {
  it.each`
    locale  | calendar      | options                               | expected
    ${"gl"} | ${"buddhist"} | ${{ dateStyle: "full" }}              | ${"luns, 29 de decembro de -57 BE"}
    ${"gl"} | ${"roc"}      | ${{ dateStyle: "full" }}              | ${"luns, 29 de decembro de 2512 BROC"}
    ${"te"} | ${"buddhist"} | ${{ year: "numeric", month: "long" }} | ${"డిసెంబర్ -57"}
    ${"te"} | ${"roc"}      | ${{ year: "numeric", month: "long" }} | ${"డిసెంబర్ 2512"}
  `(
    "prints $calendar -000600-12-29 in $locale as '$expected'",
    ({ locale, calendar, options, expected }) => {
      expect(
        formatZonedDateTime(utc("-000600-12-29"), locale, {
          calendar,
          ...options,
        }),
      ).toBe(expected);
    },
  );
});

// az writes words of its own beside every "arab" number; the range still holds the true
// numbers: ISO 1549-12-29 and 31 are 29 and 31 December 2092 BE.
describe("a range in a numbering system the engine decorates", () => {
  it("dates an az buddhist range in arab digits", () => {
    const text = formatZonedRange(utc("1549-12-29"), utc("1549-12-31"), "az", {
      calendar: "buddhist",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      numberingSystem: "arab",
    });

    expect(text.match(/[٠-٩]+/g)).toEqual([
      "٢٩",
      "١٢",
      "٢٠٩٢",
      "٣١",
      "١٢",
      "٢٠٩٢",
    ]);
  });
});

// The sign of a negative year stands before the words, as the engine writes a single date:
// ISO -000544 and -000543 are -1 and 0 BE.
describe("a negative year in a numbering system the engine decorates", () => {
  it("writes the sign of an az buddhist range before the words", () => {
    const text = formatZonedRange(
      utc("-000544-05-01"),
      utc("-000543-05-01"),
      "az",
      {
        calendar: "buddhist",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        numberingSystem: "arab",
      },
    );

    expect(text).toContain("-standart onluq kəsr١ ");
  });

  it("writes the sign of an az buddhist single date once, before the words", () => {
    const text = formatDate("-000544-05-01", "az", {
      calendar: "buddhist",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      numberingSystem: "arab",
    });

    expect(text.split(/[./]/).pop()).toBe("-standart onluq kəsr١");
  });
});

// A two-digit year is two digits of the number, whatever words stand beside it: ISO 1549 and 1551
// are 2092 and 2094 BE, and 363 and 361 before Minguo.
describe("a two-digit year in a numbering system the engine decorates", () => {
  const az = { numberingSystem: "arab", year: "2-digit" } as const;
  const long = { ...az, month: "long", day: "numeric" } as const;
  const numbers = (text: string) => text.match(/[٠-٩]+/g);

  it.each`
    calendar      | start           | end             | options                     | expected
    ${"buddhist"} | ${"1549-12-29"} | ${"1549-12-29"} | ${long}                     | ${["٢٩", "٩٢"]}
    ${"roc"}      | ${"1549-12-29"} | ${"1549-12-29"} | ${long}                     | ${["٢٩", "٦٣"]}
    ${"buddhist"} | ${"1549-12-29"} | ${"1549-12-29"} | ${az}                       | ${["٩٢"]}
    ${"buddhist"} | ${"1549-12-29"} | ${"1551-12-29"} | ${{ ...az, month: "long" }} | ${["٩٢", "٩٤"]}
    ${"roc"}      | ${"1549-12-29"} | ${"1551-12-29"} | ${{ ...az, month: "long" }} | ${["٦٣", "٦١"]}
    ${"buddhist"} | ${"1549-12-29"} | ${"1551-12-29"} | ${az}                       | ${["٩٢", "٩٤"]}
    ${"roc"}      | ${"1549-12-29"} | ${"1551-12-29"} | ${long}                     | ${["٢٩", "٦٣", "٢٩", "٦١"]}
  `(
    "prints the $calendar az range '$start' to '$end' with $options as $expected",
    ({ calendar, start, end, options, expected }) => {
      const given = { calendar, ...options };
      const text =
        start === end
          ? formatDate(start, "az", given)
          : formatDateRange(start, end, "az", given);

      expect(numbers(text)).toEqual(expected);
    },
  );

  it("prints an equal-date az range as the single date", () => {
    const given = { calendar: "buddhist", ...long } as const;

    expect(formatDateRange("1549-12-29", "1549-12-29", "az", given)).toBe(
      formatDate("1549-12-29", "az", given),
    );
  });

  it("writes the two-digit year among an az date's parts", () => {
    const parts = formatDateToParts("1549-12-29", "az", {
      calendar: "buddhist",
      ...long,
    });

    expect(numbers(parts.find((part) => part.type === "year")!.value)).toEqual([
      "٩٢",
    ]);
  });

  it("writes the two-digit year of an az zoned date and range", () => {
    const given = { calendar: "roc", ...long } as const;

    expect(
      numbers(formatZonedDateTime(utc("1549-12-29"), "az", given)),
    ).toEqual(["٢٩", "٦٣"]);
    expect(
      numbers(
        formatZonedRange(utc("1549-12-29"), utc("1551-12-29"), "az", given),
      ),
    ).toEqual(["٢٩", "٦٣", "٢٩", "٦١"]);
  });
});

// gl writes its zone names with digits, which leaves the year guard without parts: the date is
// still ISO 1549-12-29, 29 December 2092 BE.
describe("a date whose zone name carries digits", () => {
  const options = {
    calendar: "buddhist",
    dateStyle: "full",
    timeStyle: "long",
  } as const;
  const day = (date: string) => `${date}T10:00:00-04:56:02[America/New_York]`;

  it("dates a gl buddhist zoned date", () => {
    expect(formatZonedDateTime(day("1549-12-29"), "gl", options)).toBe(
      "xoves, 29 de decembro de 2092 BE, 10:00:00 GMT-4:56:02",
    );
  });

  it("dates a gl buddhist zoned range", () => {
    expect(
      formatZonedRange(day("1549-12-29"), day("1549-12-31"), "gl", options),
    ).toBe(
      "xoves, 29 de decembro de 2092 BE, 10:00:00 GMT-4:56:02 - sábado, 31 de decembro de 2092 BE, 10:00:00 GMT-4:56:02",
    );
  });
});

// Greek writes a zone's long name for an hour-only date and its short one in a range; New York's
// local mean time is GMT-4:56:02 (GMT-04:56:02 in the long width of a full time style), and
// Tokyo's +09:18:59.
describe("a range whose locale names a zone differently alone and in a range", () => {
  const ny = (time: string) => `1549-12-29T${time}-04:56:02[America/New_York]`;
  const sameDay = [ny("09:10:00"), ny("16:20:00")] as const;
  const tokyo = [
    "1549-12-29T09:10:00+09:18:59[Asia/Tokyo]",
    "1549-12-29T16:20:00+09:18:59[Asia/Tokyo]",
  ] as const;

  it.each`
    locale          | calendar      | range      | options                                                                      | zone
    ${"el"}         | ${"buddhist"} | ${sameDay} | ${{ hour: "numeric", timeZoneName: "short" }}                                | ${"GMT-4:56:02"}
    ${"el-GR"}      | ${"roc"}      | ${sameDay} | ${{ hour: "numeric", timeZoneName: "short" }}                                | ${"GMT-4:56:02"}
    ${"el-CY"}      | ${"japanese"} | ${sameDay} | ${{ hour: "numeric", timeZoneName: "short" }}                                | ${"GMT-4:56:02"}
    ${"el-polyton"} | ${"buddhist"} | ${sameDay} | ${{ hour: "numeric", timeZoneName: "short" }}                                | ${"GMT-4:56:02"}
    ${"el"}         | ${"buddhist"} | ${sameDay} | ${{ hour: "numeric", timeZoneName: "shortGeneric" }}                         | ${"Ώρα (Νέα Υόρκη)"}
    ${"el"}         | ${"roc"}      | ${sameDay} | ${{ hour: "numeric", hourCycle: "h23", timeZoneName: "short" }}              | ${"GMT-4:56:02"}
    ${"el"}         | ${"buddhist"} | ${sameDay} | ${{ month: "long", day: "numeric", hour: "numeric", timeZoneName: "short" }} | ${"GMT-4:56:02"}
    ${"el"}         | ${"buddhist"} | ${sameDay} | ${{ dateStyle: "short", timeStyle: "full" }}                                 | ${"GMT-04:56:02"}
    ${"el"}         | ${"roc"}      | ${sameDay} | ${{ dateStyle: "medium", timeStyle: "full" }}                                | ${"GMT-04:56:02"}
    ${"el"}         | ${"japanese"} | ${sameDay} | ${{ dateStyle: "long", timeStyle: "full" }}                                  | ${"GMT-04:56:02"}
    ${"el"}         | ${"buddhist"} | ${tokyo}   | ${{ hour: "numeric", timeZoneName: "short" }}                                | ${"GMT+9:18:59"}
  `(
    "names the true zone '$zone' in the $locale $calendar range with $options",
    ({ locale, calendar, range: [start, end], options, zone }) => {
      const text = formatZonedRange(start, end, locale, {
        calendar,
        ...options,
      });

      expect(text).toContain(zone);
      expect(text).not.toMatch(/UTC|GMT\+0(?![:\d]*[1-9])/);
    },
  );

  it("prints the el buddhist same-day range with the zone's own name", () => {
    expect(
      spaces(
        formatZonedRange(...sameDay, "el", {
          calendar: "buddhist",
          hour: "numeric",
          timeZoneName: "short",
        }),
      ).replace(/\u2009/g, " "),
    ).toBe("9 π.μ. - 4 μ.μ. GMT-4:56:02");
  });
});
