import { describe, expect, it } from "vitest";
import { formatDate } from "../plain/format/formatDate";
import { formatDateRange } from "../plain/format/formatDateRange";
import { formatDateTimeRange } from "../plain/format/formatDateTimeRange";

/*
 * D25. A japanese date before 1873-01-01 takes the japanese formatter's own field order, its
 * pattern for the same options on a later date, with the Gregorian year and era in it. Each
 * expected layout is the engine's own for a date of the same month and day in 1901 (Meiji 34).
 */

const japanese = { calendar: "japanese" } as const;
const numeric = { year: "numeric", month: "numeric", day: "numeric" } as const;
const twoDigit = { year: "2-digit", month: "2-digit", day: "2-digit" } as const;

describe("japanese field order before 1873", () => {
  it.each`
    value           | locale        | options                                            | expected
    ${"1872-03-04"} | ${"es-PA"}    | ${{ dateStyle: "medium" }}                         | ${"04/03/1872 d.C."}
    ${"1850-04-03"} | ${"am"}       | ${{ month: "long", day: "numeric", era: "short" }} | ${"ዓ/ም ኤፕሪል 3"}
    ${"1850-04-03"} | ${"sr"}       | ${{ dateStyle: "short" }}                          | ${"4/3/1850 н. е."}
    ${"1850-04-03"} | ${"yue-Hant"} | ${numeric}                                         | ${"西元1850/4/3"}
    ${"1850-04-03"} | ${"fi"}       | ${numeric}                                         | ${"3.4.1850 jKr."}
    ${"1500-05-06"} | ${"my"}       | ${twoDigit}                                        | ${"အဒေီ ၀၆/၀၅/၀၀"}
    ${"1850-05-06"} | ${"my"}       | ${twoDigit}                                        | ${"အဒေီ ၀၆/၀၅/၅၀"}
    ${"1869-05-06"} | ${"my"}       | ${twoDigit}                                        | ${"အဒေီ ၀၆/၀၅/၆၉"}
  `(
    "prints '$value' in $locale as '$expected'",
    ({ value, locale, options, expected }) => {
      expect(formatDate(value, locale, { ...japanese, ...options })).toBe(
        expected,
      );
    },
  );

  it.each`
    start           | end             | locale  | options    | expected
    ${"1850-03-04"} | ${"1850-03-05"} | ${"fi"} | ${numeric} | ${"4.3.1850-5.3.1850 jKr."}
  `(
    "prints '$start' to '$end' in $locale as '$expected'",
    ({ start, end, locale, options, expected }) => {
      expect(
        formatDateRange(start, end, locale, { ...japanese, ...options }),
      ).toBe(expected);
    },
  );
});

describe("japanese ranges across 1873", () => {
  it.each`
    start                    | end                      | locale          | options                                                    | expected
    ${"1700-07-18T00:00:00"} | ${"2025-08-09T00:00:00"} | ${"de-IT"}      | ${{ day: "2-digit", numberingSystem: "beng" }}             | ${"n. Chr. ১৭০০-০৭-১৮ - Reiwa ৭-০৮-০৯"}
    ${"1872-12-19T00:00:00"} | ${"2026-03-04T00:00:00"} | ${"ks-Deva-IN"} | ${{ day: "2-digit" }}                                      | ${"AD 1872-12-19 - Reiwa 8-03-04"}
    ${"1500-11-28T15:30:00"} | ${"2020-11-25T12:30:00"} | ${"kgp"}        | ${{ day: "2-digit", hour: "2-digit" }}                     | ${"28/11/1500 C.kk. 15 - 25/11/2 Reiwa 12"}
    ${"1582-10-11T09:00:00"} | ${"2019-09-18T12:00:00"} | ${"pa-PK"}      | ${{ month: "narrow", hour: "numeric", dayPeriod: "long" }} | ${"۱۱ 10 ۱۵۸۲ سں ۹ AM - ۱۸ 9 ۱ Reiwa ۱۲ PM"}
  `(
    "keeps the engine's text of the later date from '$start' to '$end' in $locale: '$expected'",
    ({ start, end, locale, options, expected }) => {
      expect(
        formatDateTimeRange(start, end, locale, { ...japanese, ...options }),
      ).toBe(expected);
    },
  );
});

describe("japanese same-day time ranges before 1873", () => {
  const weekday = {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
  } as const;
  const styled = { dateStyle: "medium", timeStyle: "medium" } as const;

  it.each`
    start                    | end                      | locale      | options                                                                                      | expected
    ${"1850-01-09T00:00:00"} | ${"1850-01-09T09:00:00"} | ${"eo-001"} | ${{ year: "numeric", month: "2-digit", day: "numeric", weekday: "narrow", hour: "numeric" }} | ${"m, 09 Jan 1850 n.e., 00-09"}
    ${"1850-09-20T00:00:00"} | ${"1850-09-20T09:05:00"} | ${"eo"}     | ${weekday}                                                                                   | ${"ve, 20 Sep 1850 n.e., 00-09"}
    ${"1850-09-20T00:00:00"} | ${"1850-09-20T09:05:07"} | ${"mg-MG"}  | ${styled}                                                                                    | ${"AD 1850 Sep 20 00:00:00 - 09:05:07"}
  `(
    "prints the day once from '$start' to '$end' in $locale: '$expected'",
    ({ start, end, locale, options, expected }) => {
      expect(
        formatDateTimeRange(start, end, locale, { ...japanese, ...options }),
      ).toBe(expected);
    },
  );
});

// The narrow era of a stand-in (Showa "S") is also a narrow month (September in `ie`).
describe("japanese ranges whose narrow era is also a month", () => {
  const options = {
    era: "narrow",
    year: "numeric",
    month: "narrow",
    day: "numeric",
    hour: "numeric",
  } as const;

  it.each`
    start                    | end                      | expected
    ${"2025-09-19T02:00:00"} | ${"1500-10-05T21:00:09"} | ${"R 7 S 19 02 - e.C. 1500 O 5 21"}
    ${"1500-10-05T21:00:09"} | ${"2025-09-19T02:00:00"} | ${"e.C. 1500 O 5 21 - R 7 S 19 02"}
  `(
    "keeps the month from '$start' to '$end' in ie: '$expected'",
    ({ start, end, expected }) => {
      expect(
        formatDateTimeRange(start, end, "ie", { ...japanese, ...options }),
      ).toBe(expected);
    },
  );
});

// The narrow era of the latest stand-in (Reiwa "R") is also a narrow weekday (Friday in `et`).
// The engine's layout for 1909 is "R, 2.4.42 Meiji 11 AM - 3 PM".
describe("japanese same-day range whose narrow era is also the weekday", () => {
  it('writes the day once in et: "R, 2.4.1700 pKr 11 AM - 3 PM"', () => {
    expect(
      formatDateTimeRange(
        "1700-04-02T11:00:00",
        "1700-04-02T15:00:00",
        "et-EE",
        {
          ...japanese,
          ...numeric,
          weekday: "narrow",
          hour: "numeric",
          hourCycle: "h12",
        },
      ),
    ).toBe("R, 2.4.1700 pKr 11 AM - 3 PM");
  });
});
