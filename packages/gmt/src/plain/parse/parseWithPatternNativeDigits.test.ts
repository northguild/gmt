import { MustTestLocales } from "../../test";
import { parseDateTimeWithPattern } from "./parseDateTimeWithPattern";
import { parseDateWithPattern } from "./parseDateWithPattern";
import { parseMonthDayWithPattern } from "./parseMonthDayWithPattern";
import { parseTimeWithPattern } from "./parseTimeWithPattern";
import { parseYearMonthWithPattern } from "./parseYearMonthWithPattern";

// A numeric field reads ASCII 0-9 or the digits of the locale's own numbering system (the one
// Intl resolves: fa-IR arabext, ar-EG and ar-SA arab), one system per string (UTS #39 section
// 5.3, Mixed-Number Detection). A `-u-nu-` extension in the caller's tag overrides the locale's
// system. Any other Unicode decimal digit is not read.
describe("pattern parsers read the locale's own digits", () => {
  it.each`
    locale                          | value             | pattern          | expected
    ${"fa-IR-u-ca-gregory"}         | ${"۱۵ مارس ۲۰۲۴"} | ${"d MMMM yyyy"} | ${"2024-03-15"}
    ${"fa-IR-u-ca-gregory"}         | ${"15 مارس 2024"} | ${"d MMMM yyyy"} | ${"2024-03-15"}
    ${MustTestLocales.arEG}         | ${"١٥ مارس ٢٠٢٤"} | ${"d MMMM yyyy"} | ${"2024-03-15"}
    ${MustTestLocales.arSA}         | ${"١٥ مارس ٢٠٢٤"} | ${"d MMMM yyyy"} | ${"2024-03-15"}
    ${MustTestLocales.arSA}         | ${"٢٠٢٤-٠٣-١٥"}   | ${"yyyy-MM-dd"}  | ${"2024-03-15"}
    ${"fa-IR-u-ca-gregory-nu-arab"} | ${"٢٠٢٤-٠٣-١٥"}   | ${"yyyy-MM-dd"}  | ${"2024-03-15"}
    ${"en-US-u-nu-arab"}            | ${"٢٠٢٤-٠٣-١٥"}   | ${"yyyy-MM-dd"}  | ${"2024-03-15"}
    ${"fa-IR-u-ca-gregory"}         | ${"٢٠٢٤-٠٣-١٥"}   | ${"yyyy-MM-dd"}  | ${""}
    ${MustTestLocales.arEG}         | ${"۲۰۲۴-۰۳-۱۵"}   | ${"yyyy-MM-dd"}  | ${""}
    ${MustTestLocales.enUS}         | ${"٢٠٢٤-٠٣-١٥"}   | ${"yyyy-MM-dd"}  | ${""}
    ${"fa-IR-u-ca-gregory"}         | ${"۲۰۲۴-۰۳-1۵"}   | ${"yyyy-MM-dd"}  | ${""}
    ${"fa-IR-u-ca-gregory"}         | ${"2024 ۰۳ ۱۵"}   | ${"yyyy MM dd"}  | ${""}
    ${"fa-IR-u-ca-gregory"}         | ${"۲۰۲۴-۰۳-۳۲"}   | ${"yyyy-MM-dd"}  | ${""}
    ${"fa-IR-u-ca-gregory"}         | ${"۲۴-۰۳-۱۵"}     | ${"yyyy-MM-dd"}  | ${""}
    ${"en-US-u-nu-adlm"}            | ${"2024-03-15"}   | ${"yyyy-MM-dd"}  | ${"2024-03-15"}
    ${"en-US-u-nu-adlm"}            | ${"𞥒𞥐𞥒𞥔-𞥐𞥓-𞥑𞥕"}   | ${"yyyy-MM-dd"}  | ${""}
  `(
    "parseDateWithPattern reads $value against $pattern in $locale as '$expected'",
    ({ locale, value, pattern, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    locale                  | value         | pattern       | expected
    ${MustTestLocales.faIR} | ${"۱۴:۳۰"}    | ${"HH:mm"}    | ${"14:30:00"}
    ${MustTestLocales.arEG} | ${"١٤:٣٠:٠٥"} | ${"HH:mm:ss"} | ${"14:30:05"}
    ${MustTestLocales.arEG} | ${"۱۴:۳۰"}    | ${"HH:mm"}    | ${""}
    ${MustTestLocales.faIR} | ${"۱۴:3۰"}    | ${"HH:mm"}    | ${""}
  `(
    "parseTimeWithPattern reads $value against $pattern in $locale as '$expected'",
    ({ locale, value, pattern, expected }) => {
      expect(parseTimeWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    locale                  | value                    | pattern                    | expected
    ${"fa-IR-u-ca-gregory"} | ${"۲۰۲۴-۰۳-۱۵ ۱۴:۳۰"}    | ${"yyyy-MM-dd HH:mm"}      | ${"2024-03-15T14:30:00"}
    ${MustTestLocales.arSA} | ${"٢٠٢٤-٠٣-١٥ ١٤:٣٠"}    | ${"yyyy-MM-dd HH:mm"}      | ${"2024-03-15T14:30:00"}
    ${MustTestLocales.arSA} | ${"٢٠٢٤-٠٣-١٥ 14:30"}    | ${"yyyy-MM-dd HH:mm"}      | ${""}
    ${"fa-IR-u-ca-gregory"} | ${"۲۰۲۴-۰۳-۱۵ T1 ۱۴:۳۰"} | ${"yyyy-MM-dd 'T1' HH:mm"} | ${"2024-03-15T14:30:00"}
    ${"fa-IR-u-ca-gregory"} | ${"2024-03-15 T1 14:30"} | ${"yyyy-MM-dd 'T1' HH:mm"} | ${"2024-03-15T14:30:00"}
  `(
    "parseDateTimeWithPattern reads $value against $pattern in $locale as '$expected'",
    ({ locale, value, pattern, expected }) => {
      expect(parseDateTimeWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    locale                  | value        | pattern      | expected
    ${"fa-IR-u-ca-gregory"} | ${"۲۰۲۴-۰۳"} | ${"yyyy-MM"} | ${"2024-03"}
    ${MustTestLocales.arEG} | ${"٢٠٢٤-٠٣"} | ${"yyyy-MM"} | ${"2024-03"}
    ${MustTestLocales.enUS} | ${"٢٠٢٤-٠٣"} | ${"yyyy-MM"} | ${""}
  `(
    "parseYearMonthWithPattern reads $value against $pattern in $locale as '$expected'",
    ({ locale, value, pattern, expected }) => {
      expect(parseYearMonthWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    locale                  | value      | pattern    | expected
    ${"fa-IR-u-ca-gregory"} | ${"۰۳-۱۵"} | ${"MM-dd"} | ${"--03-15"}
    ${MustTestLocales.arEG} | ${"٠٣-١٥"} | ${"MM-dd"} | ${"--03-15"}
    ${MustTestLocales.arEG} | ${"٠٣-15"} | ${"MM-dd"} | ${""}
  `(
    "parseMonthDayWithPattern reads $value against $pattern in $locale as '$expected'",
    ({ locale, value, pattern, expected }) => {
      expect(parseMonthDayWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  it.each`
    locale                  | value         | yearWindow | expected
    ${"fa-IR-u-ca-gregory"} | ${"۲۴-۰۳-۱۵"} | ${2000}    | ${"2024-03-15"}
    ${"fa-IR-u-ca-gregory"} | ${"۹۹-۰۳-۱۵"} | ${1950}    | ${"1999-03-15"}
    ${MustTestLocales.arEG} | ${"٢٤-٠٣-١٥"} | ${2000}    | ${"2024-03-15"}
  `(
    "parseDateWithPattern reads two-digit year $value with yearWindow $yearWindow in $locale as '$expected'",
    ({ locale, value, yearWindow, expected }) => {
      expect(
        parseDateWithPattern(value, "yy-MM-dd", locale, { yearWindow }),
      ).toBe(expected);
    },
  );

  // ja-JP-u-nu-hanidec writes December as 一二月 (a name, matched as written); its numeric fields
  // are hanidec or ASCII digits, one system across all of them.
  it.each`
    value                       | pattern            | expected
    ${"二〇二四年一二月二五日"} | ${"yyyy年MMMMd日"} | ${"2024-12-25"}
    ${"2024年一二月25日"}       | ${"yyyy年MMMMd日"} | ${"2024-12-25"}
    ${"2024年一二月二五日"}     | ${"yyyy年MMMMd日"} | ${""}
    ${"二〇二四年一二月25日"}   | ${"yyyy年MMMMd日"} | ${""}
  `(
    "parseDateWithPattern reads $value against $pattern in ja-JP-u-nu-hanidec as '$expected'",
    ({ value, pattern, expected }) => {
      expect(parseDateWithPattern(value, pattern, "ja-JP-u-nu-hanidec")).toBe(
        expected,
      );
    },
  );
});

// fa-IR's own calendar is Persian, so its digits alone do not say which calendar the text is in.
describe("pattern parsers with a locale whose own calendar is not Gregorian", () => {
  it.each`
    parser                       | value           | pattern
    ${parseDateWithPattern}      | ${"۲۰۲۴-۰۳-۱۵"} | ${"yyyy-MM-dd"}
    ${parseDateTimeWithPattern}  | ${"۲۰۲۴-۰۳-۱۵"} | ${"yyyy-MM-dd"}
    ${parseYearMonthWithPattern} | ${"۲۰۲۴-۰۳"}    | ${"yyyy-MM"}
    ${parseMonthDayWithPattern}  | ${"۰۳-۱۵"}      | ${"MM-dd"}
  `(
    "$parser.name returns '' for '$value' against '$pattern' in fa-IR with no -u-ca- keyword",
    ({ parser, value, pattern }) => {
      expect(parser(value, pattern, MustTestLocales.faIR)).toBe("");
    },
  );
});
