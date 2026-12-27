/**
 * The paragraphs on `/reference/calendrical`: one per calendar, their wording, and the numbers
 * they state, checked against the library.
 *
 * Sources for the paragraphs, beside the JSDoc of each calendar's `convert…` function:
 * - Baháʼí: https://www.bahai.org/action/devotional-life/calendar
 * - Balinese Pawukon: Wariga Siddhi,
 *   https://purikauhanubud.org/wp-content/uploads/2023/11/Wariga-Siddhi-1.pdf
 * - Bangla: the Bangladesh sources cited in the Bangla oracle rows of packages/gmt
 * - Burmese: https://cool-emerald.blogspot.com/2013/06/algorithm-program-and-calculation-of.html
 *   and https://theculturalatlas.org/myanmar-burmese-culture/burmese-myanmar-culture-dates-of-significance
 * - Javanese: https://www.kratonjogja.id/ragam/21-kalender-jawa-sultan-agungan/ and the sources of
 *   `KURUP_USERS`
 * - Japanese lunisolar: https://eco.mtk.nao.ac.jp/koyomi/wiki/C2C0B1A2C2C0CDDBCEF12F2033C7AFCCE4C2EA.html
 *   and https://www.ndl.go.jp/koyomi/chapter1/s3.html
 * - Julian and Revised Julian: https://webspace.science.uu.nl/~gent0113/easter/easter_text5d.htm
 *   and https://orthodoxwiki.org/Revised_Julian_Calendar
 * - Maya: https://www.penn.museum/sites/expedition/maya-calendars
 * - Tibetan and Mongolian: https://arxiv.org/abs/1401.6285
 * - Vietnamese: https://theculturalatlas.org/vietnamese-culture/vietnamese-culture-dates-of-significance
 * - Zoroastrian: https://zanc.org/zcal/zcal.html, https://www.avesta.org/zcal.html and
 *   https://www.reonline.org.uk/festivals-calendar/khordad-sal/
 * - Lao holy days (never linked on a page: the second page's title names a temple):
 *   https://vientianetimes.org.la/freeContent/FreeConten2023_VesakDay90.php and
 *   https://www.tourismlaos.org/2026/02/03/vat-phou-festival-2026-mark-25-years-as-unesco-world-heritage-site/
 */
import { corpus } from "../generated/reference/corpus";
import { addDate } from "@northguild/gmt/plain";
import { convertDateToArmenianCalendar } from "@northguild/gmt/calendrical/armenian";
import { convertDateToBahaiCalendar } from "@northguild/gmt/calendrical/bahai";
import {
  buildDateFromBalinesePawukonOnOrAfter,
  convertDateToBalinesePawukon,
} from "@northguild/gmt/calendrical/balinese-pawukon";
import { convertDateToBanglaCalendar } from "@northguild/gmt/calendrical/bangla";
import { convertDateToBikramSambatCalendar } from "@northguild/gmt/calendrical/bikram-sambat";
import { convertDateToHinduLunisolarCalendar } from "@northguild/gmt/calendrical/hindu-lunisolar";
import { convertDateToHinduSolarCalendar } from "@northguild/gmt/calendrical/hindu-solar";
import { convertDateToNanakshahiCalendar } from "@northguild/gmt/calendrical/nanakshahi";
import { convertDateToNepalSambatCalendar } from "@northguild/gmt/calendrical/nepal-sambat";
import { convertDateToBurmeseCalendar } from "@northguild/gmt/calendrical/burmese";
import { convertDateToZoroastrianCalendar } from "@northguild/gmt/calendrical/zoroastrian";
import {
  buildDateFromIslamicCrescentCalendarYear,
  convertDateToIslamicCrescentCalendar,
} from "@northguild/gmt/calendrical/islamic-crescent";
import { buildDateFromJapaneseLunisolarCalendarYear } from "@northguild/gmt/calendrical/japanese-lunisolar";
import {
  buildDateFromJavaneseCalendarYear,
  convertDateToJavaneseCalendar,
} from "@northguild/gmt/calendrical/javanese";
import { convertDateToJulianCalendar } from "@northguild/gmt/calendrical/julian";
import { convertDateToKhmerLunarCalendar } from "@northguild/gmt/calendrical/khmer-lunar";
import { convertDateToLaoLunarCalendar } from "@northguild/gmt/calendrical/lao-lunar";
import { convertDateToMongolianCalendar } from "@northguild/gmt/calendrical/mongolian";
import { convertDateToRevisedJulianCalendar } from "@northguild/gmt/calendrical/revised-julian";
import { convertDateToThaiLunarCalendar } from "@northguild/gmt/calendrical/thai-lunar";
import { convertDateToTibetanCalendar } from "@northguild/gmt/calendrical/tibetan";
import { convertDateToVietnameseCalendar } from "@northguild/gmt/calendrical/vietnamese";
import { subtractDate } from "@northguild/gmt/plain/calculate";
import { CRESCENT_EXAMPLES } from "../data/crescent-examples";
import {
  CALENDAR_INTRODUCTIONS,
  calendarIntroduction,
} from "./calendar-introductions";

describe("calendar introductions", () => {
  it("has one for every calendrical module, and no other", () => {
    const modules = new Set(
      corpus.filter((e) => e.namespace === "calendrical").map((e) => e.module),
    );
    expect(Object.keys(CALENDAR_INTRODUCTIONS).sort()).toEqual(
      [...modules].sort(),
    );
  });

  it("fails for a calendar with none", () => {
    expect(() => calendarIntroduction("coptic")).toThrow(
      'calendar "coptic" has no introduction: add one to CALENDAR_INTRODUCTIONS in src/lib/calendar-introductions.ts',
    );
  });

  it.each(Object.entries(CALENDAR_INTRODUCTIONS))(
    "writes %s in two to four plain, neutral sentences",
    (_, text) => {
      const sentences = text.split(/(?<=[.!?])\s+/);
      expect(sentences.length).toBeGreaterThanOrEqual(2);
      expect(sentences.length).toBeLessThanOrEqual(4);
      expect(text).not.toContain("GMT");
      expect(text).not.toMatch(
        /\b(wrong|late|corrected|erratic|royal|king|queen|flag|temple)\b/i,
      );
    },
  );
});

describe("the numbers the introductions state", () => {
  it("Armenian: year 1 began on 13 July 552, and every year has 365 days", () => {
    expect(convertDateToArmenianCalendar("0552-07-13")).toMatchObject({
      year: 1,
      dayOfYear: 1,
    });
    for (const date of ["0552-07-13", "1900-01-01", "2024-02-29"]) {
      expect(convertDateToArmenianCalendar(date)?.daysInYear, date).toBe(365);
    }
  });

  it("Baháʼí: year 183 starts on 21 March 2026", () => {
    expect(convertDateToBahaiCalendar("2026-03-20")?.year).toBe(182);
    expect(convertDateToBahaiCalendar("2026-03-21")).toMatchObject({
      year: 183,
      dayOfYear: 1,
    });
  });

  it("Javanese: twelve months, 354 or 355 days, two counts a day apart, Asapon's range", () => {
    const start = (year: number, kurup: "asapon" | "aboge") =>
      buildDateFromJavaneseCalendarYear(year, "M01", 1, kurup);
    expect(start(1960, "aboge")).toBe(
      addDate(start(1960, "asapon"), { days: 1 }),
    );
    const lengths = Array.from(
      { length: 8 },
      (_, i) =>
        convertDateToJavaneseCalendar(start(1955 + i, "asapon"), "asapon")!
          .daysInYear,
    );
    expect(new Set(lengths)).toEqual(new Set([354, 355]));
    expect(buildDateFromJavaneseCalendarYear(1960, "M13", 1, "asapon")).toBe(
      "",
    );
    expect(
      ["1936-03-23", "1936-03-24", "2052-08-25", "2052-08-26"].map(
        (iso) => convertDateToJavaneseCalendar(iso, "asapon") !== null,
      ),
    ).toEqual([false, true, true, false]);
  });

  it("Balinese Pawukon: 210 days, 30 wuku, ten weeks, a day twice in one year", () => {
    const read = (n: number) =>
      convertDateToBalinesePawukon(addDate("2026-04-05", { days: n }))!;
    expect(read(0).day).toBe(1);
    expect(read(210).day).toBe(1);
    const wuku = new Set(Array.from({ length: 210 }, (_, n) => read(n).wuku));
    expect(wuku.size).toBe(30);
    const { day: _day, wuku: _wuku, ...weeks } = read(0);
    expect(Object.keys(weeks)).toHaveLength(10);
    // A week repeats evenly when every day's number returns after exactly its own length.
    const lengths = {
      ekawara: 1,
      dwiwara: 2,
      triwara: 3,
      caturwara: 4,
      pancawara: 5,
      sadwara: 6,
      dayOfWeek: 7,
      astawara: 8,
      sangawara: 9,
      dasawara: 10,
    } as const;
    const cycle = Array.from({ length: 220 }, (_, n) => read(n));
    const even = (Object.keys(lengths) as (keyof typeof lengths)[]).filter(
      (week) => {
        const numbers = cycle.map((day) => day[week]);
        return (
          new Set(numbers).size === lengths[week] &&
          cycle
            .slice(0, 210)
            .every((_, n) => numbers[n] === numbers[n + lengths[week]])
        );
      },
    );
    expect(even.map((week) => lengths[week])).toEqual([3, 5, 6, 7]);
    expect(CALENDAR_INTRODUCTIONS["balinese-pawukon"]).toContain(
      "The weeks of three, five, six and seven days repeat evenly; the other six do not.",
    );
    const galungan = { wuku: 11, dayOfWeek: 3 } as const;
    expect(
      ["2025-01-01", "2025-04-24"].map((from) =>
        buildDateFromBalinesePawukonOnOrAfter(galungan, from),
      ),
    ).toEqual(["2025-04-23", "2025-11-19"]);
  });

  it.each`
    rule
    ${"1988"}
    ${"1994"}
    ${"2019"}
  `(
    "Bangla rule $rule: 12 months of 29 to 31 days, a mid-April start, 593 less to 31 December",
    ({ rule }) => {
      const months = new Set<string>();
      const newYears: string[] = [];
      for (let n = 0; n < 4 * 366; n += 1) {
        const date = addDate("2023-01-01", { days: n });
        const read = convertDateToBanglaCalendar(date, rule);
        months.add(String(read?.monthCode));
        if (read?.dayOfYear === 1) newYears.push(date.slice(5));
        expect([29, 30, 31], date).toContain(read?.daysInMonth);
      }
      expect(months.size).toBe(12);
      expect(newYears).toHaveLength(4);
      for (const newYear of newYears) {
        expect(["04-13", "04-14", "04-15"]).toContain(newYear);
      }
      expect(convertDateToBanglaCalendar("2026-12-31", rule)?.year).toBe(
        2026 - 593,
      );
    },
  );

  it.each`
    variant          | newYear         | newYearIn2026   | gathaDays
    ${"shahenshahi"} | ${"0632-07-19"} | ${"2026-08-15"} | ${[5]}
    ${"kadmi"}       | ${"0632-06-19"} | ${"2026-07-16"} | ${[5]}
    ${"fasli"}       | ${"0631-03-21"} | ${"2026-03-21"} | ${[5, 6]}
  `(
    "Zoroastrian $variant: year 1 began on $newYear, with twelve months of 30 days then Gatha days",
    ({ variant, newYear, newYearIn2026, gathaDays }) => {
      expect(convertDateToZoroastrianCalendar(newYear, variant)).toMatchObject({
        year: 1,
        dayOfYear: 1,
      });
      expect(
        convertDateToZoroastrianCalendar(newYearIn2026, variant)?.dayOfYear,
      ).toBe(1);
      const lengths = new Map<string, Set<number>>();
      for (let n = 0; n < 4 * 366; n += 1) {
        const read = convertDateToZoroastrianCalendar(
          addDate("2023-01-01", { days: n }),
          variant,
        );
        const code = String(read?.monthCode);
        lengths.set(
          code,
          (lengths.get(code) ?? new Set()).add(Number(read?.daysInMonth)),
        );
      }
      expect(lengths.size).toBe(13);
      for (const [code, seen] of lengths) {
        expect([...seen].sort(), code).toEqual(
          code === "M13" ? gathaDays : [30],
        );
      }
    },
  );

  it("Bangla: the 1994 and 2019 rules give one day two dates", () => {
    expect(convertDateToBanglaCalendar("1994-04-14", "1994")?.year).toBe(1401);
    expect(convertDateToBanglaCalendar("2019-10-16", "1994")?.monthCode).toBe(
      "M07",
    );
    expect(convertDateToBanglaCalendar("2019-10-16", "2019")?.monthCode).toBe(
      "M06",
    );
  });

  it("Bikram Sambat: a mid-April start, 57 more to 31 December and 56 before", () => {
    expect(convertDateToBikramSambatCalendar("2026-04-14")).toMatchObject({
      year: 2026 + 57,
      dayOfYear: 1,
    });
    expect(convertDateToBikramSambatCalendar("2026-04-13")?.year).toBe(
      2026 + 56,
    );
    expect(convertDateToBikramSambatCalendar("2026-12-31")?.year).toBe(2083);
    expect(convertDateToBikramSambatCalendar("1943-04-14")).not.toBeNull();
    expect(convertDateToBikramSambatCalendar("2123-04-15")).not.toBeNull();
  });

  it("Hindu lunisolar: April 1983 to March 2123, in three reckonings", () => {
    for (const reckoning of [
      "shaka-amanta",
      "vikram-purnimanta",
      "vikram-kartikadi",
    ] as const) {
      expect(
        convertDateToHinduLunisolarCalendar("1983-04-14", reckoning),
      ).not.toBeNull();
      expect(
        convertDateToHinduLunisolarCalendar("2123-03-27", reckoning),
      ).not.toBeNull();
    }
  });

  it.each`
    rule           | newYear
    ${"bengali"}   | ${"04"}
    ${"malayalam"} | ${"08"}
    ${"odia"}      | ${"04"}
    ${"tamil"}     | ${"04"}
  `(
    "Hindu solar, $rule: 12 months of 29 to 32 days, a year from month $newYear",
    ({ rule, newYear }) => {
      const months = new Set<string>();
      const starts = new Set<string>();
      for (let n = 0; n < 4 * 366; n += 1) {
        const date = addDate("2023-01-01", { days: n });
        const read = convertDateToHinduSolarCalendar(date, rule);
        months.add(String(read?.monthCode));
        if (read?.dayOfYear === 1) starts.add(date.slice(5, 7));
        expect([29, 30, 31, 32], date).toContain(read?.daysInMonth);
      }
      expect(months.size).toBe(12);
      expect([...starts]).toEqual([newYear]);
    },
  );

  it("Nanakshahi: every month starts on the same Gregorian date each year", () => {
    const starts = new Map<string, Set<string>>();
    for (let n = 0; n < 8 * 366; n += 1) {
      const date = addDate("2023-01-01", { days: n });
      const read = convertDateToNanakshahiCalendar(date)!;
      if (read.day !== 1) continue;
      starts.set(
        read.monthCode,
        (starts.get(read.monthCode) ?? new Set()).add(date.slice(5)),
      );
    }
    expect(starts.size).toBe(12);
    for (const days of starts.values()) expect(days.size).toBe(1);
  });

  it.each`
    date            | year
    ${"2025-10-22"} | ${1146}
    ${"2026-11-10"} | ${1147}
    ${"2027-10-30"} | ${1148}
  `("Nepal Sambat: $year begins at Kachhala on $date", ({ date, year }) => {
    expect(convertDateToNepalSambatCalendar(date)).toMatchObject({
      year,
      monthCode: "M01",
      fortnight: "thva",
      dayOfYear: 1,
    });
  });

  it("Burmese: 21 December 2026 is in year 1388, 638 less", () => {
    expect(convertDateToBurmeseCalendar("2026-12-21")?.year).toBe(2026 - 638);
  });

  it("Islamic crescent: 1438 to 1631 AH, in years of 12 months about 11 days short", () => {
    const { criterion } = CRESCENT_EXAMPLES[0]!;
    const first = (year: number) =>
      buildDateFromIslamicCrescentCalendarYear(year, "M01", 1, criterion);
    expect(first(1438)).toMatch(/^2016-10-/);
    expect(first(1437)).toBe("");
    expect(first(1631)).toMatch(/^2204-/);
    expect(first(1632)).toBe("");
    const date = convertDateToIslamicCrescentCalendar("2026-02-19", criterion);
    expect([354, 355]).toContain(date?.daysInYear);
  });

  it.each`
    date            | month | day
    ${"1900-03-14"} | ${3}  | ${1}
    ${"2100-02-28"} | ${2}  | ${15}
    ${"2100-03-15"} | ${3}  | ${1}
  `("Julian: $date is month $month, day $day", ({ date, month, day }) => {
    expect(convertDateToJulianCalendar(date)).toMatchObject({ month, day });
  });

  it.each`
    date            | month | day
    ${"1600-03-01"} | ${3}  | ${1}
    ${"2800-02-28"} | ${2}  | ${28}
    ${"2800-02-29"} | ${3}  | ${1}
  `(
    "Revised Julian: $date is month $month, day $day",
    ({ date, month, day }) => {
      expect(convertDateToRevisedJulianCalendar(date)).toMatchObject({
        month,
        day,
      });
    },
  );

  it.each`
    calendar   | convert                            | january | december
    ${"Khmer"} | ${convertDateToKhmerLunarCalendar} | ${543}  | ${544}
    ${"Lao"}   | ${convertDateToLaoLunarCalendar}   | ${542}  | ${543}
    ${"Thai"}  | ${convertDateToThaiLunarCalendar}  | ${543}  | ${543}
  `(
    "$calendar: the Buddhist year is $january more in January and $december more in December",
    ({ convert, january, december }) => {
      expect(convert("2026-01-15")?.buddhistYear).toBe(2026 + january);
      expect(convert("2026-12-22")?.buddhistYear).toBe(2026 + december);
    },
  );

  it("Japanese lunisolar: every year begins in January or February", () => {
    for (let year = 1888; year <= 2102; year++) {
      expect(
        buildDateFromJapaneseLunisolarCalendarYear(
          year,
          "M01",
          1,
          "leap-month-11",
        ),
      ).toMatch(/^\d{4}-0[12]-/);
    }
  });

  it.each`
    calendar       | convert                           | months
    ${"Mongolian"} | ${convertDateToMongolianCalendar} | ${["01", "02", "03"]}
    ${"Tibetan"}   | ${convertDateToTibetanCalendar}   | ${["02", "03"]}
  `(
    "$calendar: a year from 1900 to 2100 begins in one of the Gregorian months $months",
    ({ convert, months }) => {
      const seen = new Set<string>();
      for (let year = 1900; year <= 2100; year++) {
        // Counted back from a day inside the year: M01 can be missing its 1, or follow a leap M01L.
        const inside = `${year}-07-01`;
        const start = subtractDate(inside, {
          days: convert(inside).dayOfYear - 1,
        });
        expect(convert(start).dayOfYear, String(year)).toBe(1);
        expect(start.slice(0, 4)).toBe(String(year));
        seen.add(start.slice(5, 7));
      }
      expect([...seen].sort()).toEqual(months);
    },
  );

  it("Tibetan: the printed count is 127 more than the year", () => {
    expect(convertDateToTibetanCalendar("2026-06-01")).toMatchObject({
      year: 2026,
      royalYear: 2026 + 127,
    });
  });

  it("Vietnamese: the 2026 year begins in February 2026", () => {
    expect(convertDateToVietnameseCalendar("2026-02-17")).toMatchObject({
      year: 2026,
      monthCode: "M01",
      day: 1,
    });
  });
});
