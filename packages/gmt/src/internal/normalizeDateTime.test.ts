import { formatDateRange } from "../plain/format/formatDateRange";
import { MustTestLocales } from "../test/localeMatrix";
import { normalizeDateTime, normalizeRangeText } from "./normalizeDateTime";

describe("normalizeDateTime", () => {
  it.each`
    input                                                              | expected
    ${"  hello  "}                                                     | ${"hello"}
    ${"\uFEFFhello\uFEFF"}                                             | ${"hello"}
    ${"GMT\u200E+2\u200F"}                                             | ${"GMT+2"}
    ${"10:00\u2009AM\u2013\u200912:00\u2009PM"}                        | ${"10:00 AM - 12:00 PM"}
    ${"2/29/2024, 10:00:00\u00A0AM\u2009\u2013\u200912:00:00\u00A0PM"} | ${"2/29/2024, 10:00:00 AM - 12:00:00 PM"}
    ${"A\u00A0\u202FB"}                                                | ${"A B"}
    ${"1\u20132"}                                                      | ${"1-2"}
    ${"1\u20442"}                                                      | ${"1/2"}
    ${"A\t \u00A0B"}                                                   | ${"A B"}
    ${"\u200E\u200F\u200B\uFEFF\u200E"}                                | ${""}
    ${"2024\u201302\u201303"}                                          | ${"2024-02-03"}
    ${"2024\u201402\u201403"}                                          | ${"2024-02-03"}
    ${"2024\u221202\u221203"}                                          | ${"2024-02-03"}
    ${"2024\u201002\u201003"}                                          | ${"2024-02-03"}
    ${"2024\u201102\u201103"}                                          | ${"2024-02-03"}
    ${"2024\u201202\u201203"}                                          | ${"2024-02-03"}
    ${"2024\u201502\u201503"}                                          | ${"2024-02-03"}
    ${"AM\u2013PM"}                                                    | ${"AM - PM"}
    ${"AM\u2014PM"}                                                    | ${"AM - PM"}
    ${"AM\u2212PM"}                                                    | ${"AM - PM"}
    ${"20.4.\u2212271278"}                                             | ${"20.4.-271278"}
    ${"GMT\u22125"}                                                    | ${"GMT-5"}
    ${"\u2212100\u2013\u2212200"}                                      | ${"-100 - -200"}
    ${"\u2212\u4E8C\u4E03"}                                            | ${"-\u4E8C\u4E03"}
    ${"100 \u2212 200"}                                                | ${"100 - 200"}
    ${"A\u2009B"}                                                      | ${"A B"}
    ${"A\u2002B"}                                                      | ${"A B"}
    ${"A\u2003B"}                                                      | ${"A B"}
    ${"A\u2004B"}                                                      | ${"A B"}
    ${"A\u2005B"}                                                      | ${"A B"}
    ${"A\u2006B"}                                                      | ${"A B"}
    ${"A\u2007B"}                                                      | ${"A B"}
    ${"A\u2008B"}                                                      | ${"A B"}
    ${"A\u200AB"}                                                      | ${"A B"}
    ${"  \u00A0  \u202F  \u2009  "}                                    | ${""}
    ${"a\u030Ab"}                                                      | ${"\u00E5b"}
    ${"cafe\u0301"}                                                    | ${"caf\u00E9"}
    ${"hello\u200Dworld"}                                              | ${"hello\u200Dworld"}
    ${"\u2066hello\u2067"}                                             | ${"hello"}
    ${"\u2068hello\u2069"}                                             | ${"hello"}
    ${"\u200D\u200C\u2066\u2067\u2068\u2069"}                          | ${"\u200D\u200C"}
    ${"\u0633\u0647\u200C\u0634\u0646\u0628\u0647"}                    | ${"\u0633\u0647\u200C\u0634\u0646\u0628\u0647"}
    ${"\u200E\u200F\u061C\u202A\u202B\u202C\u202D\u202E"}              | ${""}
    ${"a\u200Bb\uFEFF"}                                                | ${"ab"}
    ${"\u070F\u0729\u071B"}                                            | ${"\u070F\u0729\u071B"}
    ${"co\u00ADop"}                                                    | ${"co\u00ADop"}
    ${"a\u2060b"}                                                      | ${"a\u2060b"}
    ${"GMT+02:00"}                                                     | ${"GMT+02:00"}
    ${"  GMT+02:00  "}                                                 | ${"GMT+02:00"}
    ${"\tGMT+02:00\t"}                                                 | ${"GMT+02:00"}
    ${"2024-02-29T10:00:00"}                                           | ${"2024-02-29T10:00:00"}
    ${"2024-02-29T10:00:00.123"}                                       | ${"2024-02-29T10:00:00.123"}
    ${"2024-02-29T10:00:00.123456"}                                    | ${"2024-02-29T10:00:00.123456"}
    ${"2024-02-29T10:00:00Z"}                                          | ${"2024-02-29T10:00:00Z"}
    ${"2024-02-29T10:00:00+02:00"}                                     | ${"2024-02-29T10:00:00+02:00"}
  `("normalizes $input -> '$expected'", ({ input, expected }) => {
    expect(normalizeDateTime(input)).toBe(expected);
  });

  // A dash between two decimal digits joins them, whatever the script; a letter on either side
  // leaves the dash spaced. Extended Arabic digits keep the spaces: UAX #9 W4 would otherwise
  // read "\u06F3-\u06F5" as one left-to-right number and show a right-to-left range backwards.
  it.each`
    digits                 | input                   | expected
    ${"ASCII"}             | ${"3\u20135"}           | ${"3-5"}
    ${"Bengali"}           | ${"\u09E9\u2013\u09EB"} | ${"\u09E9-\u09EB"}
    ${"Arabic-Indic"}      | ${"\u0663\u2013\u0665"} | ${"\u0663-\u0665"}
    ${"Extended Arabic"}   | ${"\u06F3\u2013\u06F5"} | ${"\u06F3 - \u06F5"}
    ${"Extended, ASCII"}   | ${"\u06F3\u20135"}      | ${"\u06F3 - 5"}
    ${"ASCII, Extended"}   | ${"3\u2013\u06F5"}      | ${"3 - \u06F5"}
    ${"hanidec"}           | ${"\u4E09\u2013\u4E94"} | ${"\u4E09 - \u4E94"}
    ${"hanidec zero"}      | ${"\u3007\u2013\u4E00"} | ${"\u3007 - \u4E00"}
    ${"lunar day 29"}      | ${"廿九–二月"}          | ${"廿九 - 二月"}
    ${"weekday, digit"}    | ${"星期六–2017"}        | ${"星期六 - 2017"}
    ${"narrow weekdays"}   | ${"六–一"}              | ${"六 - 一"}
    ${"Han, not a digit"}  | ${"\u65E5\u2013\u4E94"} | ${"\u65E5 - \u4E94"}
    ${"Myanmar"}           | ${"\u1043\u2013\u1045"} | ${"\u1043-\u1045"}
    ${"mixed ASCII"}       | ${"3\u2013\u09EB"}      | ${"3-\u09EB"}
    ${"Bengali, then not"} | ${"\u09E9\u2013a"}      | ${"\u09E9 - a"}
    ${"not, then Bengali"} | ${"a\u2013\u09EB"}      | ${"a - \u09EB"}
    ${"not, then ASCII"}   | ${"a\u20135"}           | ${"a - 5"}
  `(
    "spaces a dash by what it touches ($digits): '$input' -> '$expected'",
    ({ input, expected }) => {
      expect(normalizeDateTime(input)).toBe(expected);
    },
  );

  it("applies lowercase when requested", () => {
    expect(normalizeDateTime("Hello WORLD", { lower: true })).toBe(
      "hello world",
    );
  });

  it("applies lowercase with custom locale", () => {
    expect(normalizeDateTime("HELLO", { lower: true, locale: "en-US" })).toBe(
      "hello",
    );
    expect(normalizeDateTime("HELLO", { lower: true, locale: "tr-TR" })).toBe(
      "hello",
    );
  });

  it.each`
    input       | locale     | expected
    ${"HELLO"}  | ${"en-US"} | ${"hello"}
    ${"WORLD"}  | ${"en-GB"} | ${"world"}
    ${"TEST"}   | ${"de-DE"} | ${"test"}
    ${"DATA"}   | ${"fr-FR"} | ${"data"}
    ${"INFO"}   | ${"es-ES"} | ${"info"}
    ${"TIME"}   | ${"it-IT"} | ${"time"}
    ${"DATE"}   | ${"pt-PT"} | ${"date"}
    ${"GMT"}    | ${"sv-SE"} | ${"gmt"}
    ${"UTC"}    | ${"is-IS"} | ${"utc"}
    ${"测试"}   | ${"zh-CN"} | ${"测试"}
    ${"測試"}   | ${"zh-TW"} | ${"測試"}
    ${"テスト"} | ${"ja-JP"} | ${"テスト"}
    ${"테스트"} | ${"ko-KR"} | ${"테스트"}
    ${"اختبار"} | ${"ar-SA"} | ${"اختبار"}
    ${"בדיקה"}  | ${"he-IL"} | ${"בדיקה"}
    ${"ТЕСТ"}   | ${"ru-RU"} | ${"тест"}
    ${"TEST"}   | ${"tr-TR"} | ${"test"}
  `(
    "applies lowercase for locale $locale: $input -> $expected",
    ({ input, locale, expected }) => {
      expect(normalizeDateTime(input, { lower: true, locale })).toBe(expected);
    },
  );

  // The default names the language, not one country (coding-standards
  // § International authority first). Unicode SpecialCasing tailors
  // lowercasing only for lt, tr and az, so en and en-US lowercase alike:
  // U+0130 becomes U+0069 U+0307 in both.
  it("lowercases in the en locale when no locale is given", () => {
    const spy = vi.spyOn(String.prototype, "toLocaleLowerCase");
    try {
      normalizeDateTime("HELLO", { lower: true });
      expect(spy.mock.calls).toEqual([["en"]]);
    } finally {
      spy.mockRestore();
    }
  });

  it.each`
    locale
    ${undefined}
    ${"en"}
    ${MustTestLocales.enUS}
  `(
    "lowercases HELLO İSTANBUL the same way when the locale is $locale",
    ({ locale }) => {
      expect(normalizeDateTime("HELLO İSTANBUL", { lower: true, locale })).toBe(
        "hello i̇stanbul",
      );
    },
  );

  it("does not lowercase by default", () => {
    expect(normalizeDateTime("Hello WORLD")).toBe("Hello WORLD");
  });

  it.each`
    input
    ${null}
    ${undefined}
    ${123}
    ${-123}
    ${0}
    ${{}}
    ${[]}
    ${true}
    ${false}
    ${() => {}}
    ${Symbol("test")}
  `("returns empty string for non-string input: $input", ({ input }) => {
    expect(normalizeDateTime(input as unknown as string)).toBe("");
  });

  it("returns empty string for empty string", () => {
    expect(normalizeDateTime("")).toBe("");
  });

  it("returns single space input as empty after trim", () => {
    expect(normalizeDateTime(" ")).toBe("");
  });

  it("handles strings with only format characters", () => {
    expect(normalizeDateTime("\u200E\u200F\u200B")).toBe("");
  });

  it("preserves ASCII characters unchanged", () => {
    expect(normalizeDateTime("Hello World 123")).toBe("Hello World 123");
  });

  it("handles multiple consecutive spaces", () => {
    expect(normalizeDateTime("a    b")).toBe("a b");
  });

  it("handles mixed whitespace types", () => {
    expect(normalizeDateTime("a\t\n\r b")).toBe("a b");
  });
});

// A U+2212 that opens a number after a space is its sign, also where the word before is a number.
// A dash that joins two numbers is spaced on both sides or on neither.
describe("a minus sign after a number and a space", () => {
  it.each`
    input                                        | expected                      | label
    ${"21. M11 \u2212543\u20133. M12 \u2212542"} | ${"21. M11 -543-3. M12 -542"} | ${"an era-less year in a range"}
    ${"P 11. 10 \u2212621 \u015Aaka"}            | ${"P 11. 10 -621 \u015Aaka"}  | ${"a single date"}
    ${"5 \u2212 7"}                              | ${"5 - 7"}                    | ${"a spaced joiner"}
    ${"5\u22127"}                                | ${"5-7"}                      | ${"a compact joiner"}
  `("normalizes $label to '$expected'", ({ input, expected }) => {
    expect(normalizeDateTime(input)).toBe(expected);
  });
});

// UAX #9 W4 reads "14:30-16:46" as one left-to-right number, so a right-to-left page shows the
// range backwards. A spaced dash keeps the two ends apart.
describe("a year before zero keeps its minus sign (U+2212)", () => {
  it.each`
    end                | expected
    ${"-271821-04-20"} | ${"20.4.-271278 BE"}
    ${"-271821-04-21"} | ${"20.4.-271278-21.4.-271278 BE"}
  `("formatDateRange to $end in fi is '$expected'", ({ end, expected }) => {
    const options = {
      calendar: "buddhist",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    } as const;
    expect(formatDateRange("-271821-04-20", end, "fi", options)).toBe(expected);
  });
});

describe("normalizeRangeText", () => {
  it.each`
    locale            | input                           | expected
    ${"he"}           | ${"14:30\u201316:46"}           | ${"14:30 - 16:46"}
    ${"yi"}           | ${"14:30\u201316:46"}           | ${"14:30 - 16:46"}
    ${"ar-AE"}        | ${"14:30\u201316:46"}           | ${"14:30 - 16:46"}
    ${"ar-u-nu-latn"} | ${"14:30\u201316:46"}           | ${"14:30 - 16:46"}
    ${"ur-PK"}        | ${"14:30\u201316:46"}           | ${"14:30 - 16:46"}
    ${"syr"}          | ${"14:30\u201316:46"}           | ${"14:30 - 16:46"}
    ${"pa-Arab"}      | ${"14:30\u201316:46"}           | ${"14:30 - 16:46"}
    ${"he"}           | ${"3\u200F\u2013\u200F5"}       | ${"3 - 5"}
    ${"he"}           | ${"3 \u2013 5"}                 | ${"3 - 5"}
    ${"he"}           | ${"1970-01-01 \u2013 1970-1-2"} | ${"1970-01-01 - 1970-1-2"}
    ${"ar-EG"}        | ${"\u0663\u2013\u0665"}         | ${"\u0663-\u0665"}
    ${"de-DE"}        | ${"14:30\u201316:46"}           | ${"14:30-16:46"}
    ${"pa"}           | ${"14:30\u201316:46"}           | ${"14:30-16:46"}
    ${"az"}           | ${"14:30\u201316:46"}           | ${"14:30-16:46"}
  `(
    "joins the ends of '$input' for $locale as '$expected'",
    ({ locale, input, expected }) => {
      // A stand-in for the formatter: a host without the locale's data resolves to another one.
      const formatter = {
        resolvedOptions: () => ({ locale }),
      } as Intl.DateTimeFormat;
      expect(normalizeRangeText(input, formatter)).toBe(expected);
    },
  );
});
