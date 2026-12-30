import { Temporal } from "../../internal/temporal";
import { MustTestLocales } from "../../test";
import {
  BOUNDED_CHILD_TEST_TIMEOUT_MS,
  runInBoundedChild,
} from "../../test/boundedChild";
import { parseDateTimeWithPattern } from "./parseDateTimeWithPattern";
import { parseDateWithPattern } from "./parseDateWithPattern";
import { parseMonthDayWithPattern } from "./parseMonthDayWithPattern";
import { parseTimeWithPattern } from "./parseTimeWithPattern";
import { parseYearMonthWithPattern } from "./parseYearMonthWithPattern";

// Canonically equivalent text reads the same (Unicode conformance clause C6, UAX #15), in the
// value and in the pattern. The strings below are typed composed; `nfd` decomposes them.
const nfc = (text: string): string => text.normalize("NFC");
const nfd = (text: string): string => text.normalize("NFD");

// The value as written, and in the locale's own capitals and small letters, each composed and
// decomposed. Digits have no case, so casing the whole value cases only its names.
const textForms = (locale: string) => ({
  nfc,
  nfd,
  upperNfc: (text: string) => nfc(text.toLocaleUpperCase(locale)),
  upperNfd: (text: string) => nfd(text.toLocaleUpperCase(locale)),
  lowerNfc: (text: string) => nfc(text.toLocaleLowerCase(locale)),
  lowerNfd: (text: string) => nfd(text.toLocaleLowerCase(locale)),
});

// Locale names come from the host's `Intl`, the data the parsers read, so no CLDR wording is
// pinned here.
function partOf(
  locale: string,
  type: "month" | "weekday" | "era" | "dayPeriod",
  options: Intl.DateTimeFormatOptions,
  isoInstant: string,
): string {
  const formatter = new Intl.DateTimeFormat(locale, {
    calendar: "gregory",
    numberingSystem: "latn",
    timeZone: "UTC",
    ...options,
  });
  return (
    formatter
      .formatToParts(Temporal.Instant.from(isoInstant).epochMilliseconds)
      .find((part) => part.type === type)?.value ?? ""
  );
}

const MONTHS = "01 02 03 04 05 06 07 08 09 10 11 12".split(" ");

// The month as each of four formats prints it: alone, beside a day, beside a year, and beside
// both. They differ where the language inflects it (el "Ιανουαρίου" alone, "Ιανουάριος" beside a
// year) or links it to what follows (fa "ژانویهٔ"). A format that writes the month as a number has
// no name there, so it keeps the stand-alone one.
function monthNames(locale: string, width: "long" | "short"): string[][] {
  const standAlone = MONTHS.map((month) =>
    new Intl.DateTimeFormat(locale, {
      calendar: "gregory",
      numberingSystem: "latn",
      timeZone: "UTC",
      month: width,
    }).format(
      Temporal.Instant.from(`2024-${month}-15T12:00Z`).epochMilliseconds,
    ),
  );
  const beside = (options: Intl.DateTimeFormatOptions): string[] =>
    MONTHS.map((month, index) => {
      const name = partOf(
        locale,
        "month",
        { month: width, ...options },
        `2024-${month}-15T12:00Z`,
      );
      return /^\p{Nd}+$/u.test(name) ? (standAlone[index] as string) : name;
    });
  return [
    standAlone,
    beside({ day: "numeric" }),
    beside({ year: "numeric" }),
    beside({ day: "numeric", year: "numeric" }),
  ];
}

// 2024-01-15 is a Monday.
const weekdayNames = (locale: string, width: "long" | "short"): string[] =>
  [15, 16, 17, 18, 19, 20, 21].map((day) =>
    partOf(locale, "weekday", { weekday: width }, `2024-01-${day}T12:00Z`),
  );

// 1 BC, then AD 1.
const eraNames = (locale: string, width: "long" | "short"): string[] =>
  ["0000-01-01T12:00Z", "0001-01-01T12:00Z"].map((instant) =>
    partOf(locale, "era", { era: width }, instant),
  );

const meridiems = (locale: string): string[] =>
  ["1970-01-01T00:00Z", "1970-01-01T12:00Z"].map((instant) =>
    partOf(locale, "dayPeriod", { hour: "numeric", hour12: true }, instant),
  );

function readNames(locale: string, form: (text: string) => string) {
  const months = (width: "long" | "short", token: string) =>
    monthNames(locale, width).map((names) =>
      names.map((name) =>
        parseDateWithPattern(
          form(`15 ${name} 2024`),
          `d ${token} yyyy`,
          locale,
        ),
      ),
    );
  const weekdays = (width: "long" | "short", token: string) =>
    weekdayNames(locale, width).map((name) =>
      parseDateWithPattern(
        form(`${name} 2024-03-15`),
        `${token} yyyy-MM-dd`,
        locale,
      ),
    );
  const eras = (width: "long" | "short", token: string) =>
    eraNames(locale, width).map((name) =>
      parseDateWithPattern(
        form(`2024-03-15 ${name}`),
        `yyyy-MM-dd ${token}`,
        locale,
      ),
    );
  return {
    monthLong: months("long", "MMMM"),
    monthShort: months("short", "MMM"),
    weekdayLong: weekdays("long", "EEEE"),
    weekdayShort: weekdays("short", "EEE"),
    eraLong: eras("long", "GGGG"),
    eraShort: eras("short", "GG"),
    meridiem: meridiems(locale).map((name) =>
      parseTimeWithPattern(form(`${name} 02:30`), "a hh:mm", locale),
    ),
  };
}

const MID_MONTHS = [
  "2024-01-15",
  "2024-02-15",
  "2024-03-15",
  "2024-04-15",
  "2024-05-15",
  "2024-06-15",
  "2024-07-15",
  "2024-08-15",
  "2024-09-15",
  "2024-10-15",
  "2024-11-15",
  "2024-12-15",
];
const SAME_DAY_SEVEN_TIMES = Array<string>(7).fill("2024-03-15");
const BC_AND_AD = ["-002023-03-15", "2024-03-15"];
const EVERY_NAME = {
  monthLong: [MID_MONTHS, MID_MONTHS, MID_MONTHS, MID_MONTHS],
  monthShort: [MID_MONTHS, MID_MONTHS, MID_MONTHS, MID_MONTHS],
  weekdayLong: SAME_DAY_SEVEN_TIMES,
  weekdayShort: SAME_DAY_SEVEN_TIMES,
  eraLong: BC_AND_AD,
  eraShort: BC_AND_AD,
  meridiem: ["02:30:00", "14:30:00"],
};

describe("pattern parsers read canonically equivalent text alike", () => {
  it.each`
    locale
    ${MustTestLocales.enUS}
    ${MustTestLocales.enGB}
    ${MustTestLocales.deDE}
    ${MustTestLocales.frFR}
    ${MustTestLocales.esES}
    ${MustTestLocales.itIT}
    ${MustTestLocales.ptPT}
    ${MustTestLocales.svSE}
    ${MustTestLocales.isIS}
    ${MustTestLocales.zhCN}
    ${MustTestLocales.zhTW}
    ${MustTestLocales.jaJP}
    ${MustTestLocales.koKR}
    ${MustTestLocales.arSA}
    ${MustTestLocales.heIL}
    ${MustTestLocales.ruRU}
    ${MustTestLocales.trTR}
    ${"fa-IR-u-ca-gregory"}
    ${"th-TH-u-ca-gregory"}
    ${MustTestLocales.arEG}
    ${MustTestLocales.fiFI}
    ${MustTestLocales.ptBR}
    ${MustTestLocales.hyAM}
    ${MustTestLocales.viVN}
    ${MustTestLocales.myMM}
    ${MustTestLocales.loLA}
    ${MustTestLocales.kmKH}
    ${MustTestLocales.boCN}
    ${MustTestLocales.boIN}
    ${MustTestLocales.bnBD}
    ${MustTestLocales.msMY}
    ${MustTestLocales.idID}
    ${MustTestLocales.hiIN}
    ${MustTestLocales.neNP}
    ${MustTestLocales.guIN}
    ${MustTestLocales.paIN}
    ${MustTestLocales.jvID}
    ${"el-GR"}
    ${"az-AZ"}
  `(
    "reads every month, weekday, era and AM/PM name of $locale in every case and form",
    ({ locale }) => {
      const forms = Object.entries(textForms(locale));
      expect(
        Object.fromEntries(
          forms.map(([key, form]) => [key, readNames(locale, form)]),
        ),
      ).toEqual(Object.fromEntries(forms.map(([key]) => [key, EVERY_NAME])));
    },
  );

  // Greek capitals drop the tonos, and Turkish cases dotted and dotless i apart. az-AZ, which
  // cases the same way, stays in the host-derived table above: Chromium has no az month names.
  it.each`
    value                   | locale                  | expected
    ${"15 EKİM 2024"}       | ${MustTestLocales.trTR} | ${"2024-10-15"}
    ${"15 ekim 2024"}       | ${MustTestLocales.trTR} | ${"2024-10-15"}
    ${"15 EKIM 2024"}       | ${MustTestLocales.trTR} | ${"2024-10-15"}
    ${"15 NİSAN 2024"}      | ${MustTestLocales.trTR} | ${"2024-04-15"}
    ${"15 HAZİRAN 2024"}    | ${MustTestLocales.trTR} | ${"2024-06-15"}
    ${"15 KASIM 2024"}      | ${MustTestLocales.trTR} | ${"2024-11-15"}
    ${"15 ARALIK 2024"}     | ${MustTestLocales.trTR} | ${"2024-12-15"}
    ${"15 ΙΑΝΟΥΑΡΙΟΥ 2024"} | ${"el-GR"}              | ${"2024-01-15"}
    ${"15 ΜΑΪΟΥ 2024"}      | ${"el-GR"}              | ${"2024-05-15"}
  `(
    "parseDateWithPattern reads the month in '$value' of $locale as '$expected'",
    ({ value, locale, expected }) => {
      expect(parseDateWithPattern(value, "d MMMM yyyy", locale)).toBe(expected);
    },
  );

  // pa-IN writes Latin digits; Gurmukhi digits are read only when the locale asks for them.
  it.each`
    value              | locale                  | expected
    ${"੧੫ ਅਕਤੂਬਰ ੨੦੨੪"} | ${"pa-IN-u-nu-guru"}    | ${"2024-10-15"}
    ${"੧੫ ਅਕਤੂਬਰ ੨੦੨੪"} | ${MustTestLocales.paIN} | ${""}
  `(
    "parseDateWithPattern reads '$value' of $locale as '$expected'",
    ({ value, locale, expected }) => {
      expect(parseDateWithPattern(value, "d MMMM yyyy", locale)).toBe(expected);
    },
  );

  // A month written beside a year takes its own form in Greek and Persian.
  it.each`
    parse                        | value                | pattern          | locale                  | expected
    ${parseYearMonthWithPattern} | ${"Ιανουάριος 2024"} | ${"MMMM yyyy"}   | ${"el-GR"}              | ${"2024-01"}
    ${parseYearMonthWithPattern} | ${"Ιανουαρίου 2024"} | ${"MMMM yyyy"}   | ${"el-GR"}              | ${"2024-01"}
    ${parseYearMonthWithPattern} | ${"ΜΑΪΟΣ 2024"}      | ${"MMMM yyyy"}   | ${"el-GR"}              | ${"2024-05"}
    ${parseYearMonthWithPattern} | ${"ژانویهٔ 2024"}     | ${"MMMM yyyy"}   | ${"fa-IR-u-ca-gregory"} | ${"2024-01"}
    ${parseYearMonthWithPattern} | ${"ژانویه 2024"}     | ${"MMMM yyyy"}   | ${"fa-IR-u-ca-gregory"} | ${"2024-01"}
    ${parseDateWithPattern}      | ${"15 ژانویهٔ 2024"}  | ${"d MMMM yyyy"} | ${"fa-IR-u-ca-gregory"} | ${"2024-01-15"}
    ${parseDateWithPattern}      | ${"15 ژانویه 2024"}  | ${"d MMMM yyyy"} | ${"fa-IR-u-ca-gregory"} | ${"2024-01-15"}
  `(
    "$parse.name reads '$value' of $locale in NFC and NFD as '$expected'",
    ({ parse, value, pattern, locale, expected }) => {
      expect([
        parse(nfc(value), pattern, locale),
        parse(nfd(value), pattern, locale),
      ]).toEqual([expected, expected]);
    },
  );

  // Without the keyword these locales' dates are in their own calendar, so nothing is read.
  it.each`
    value               | locale
    ${"15 ژانویه 2024"} | ${MustTestLocales.faIR}
    ${"15 มกราคม 2024"} | ${MustTestLocales.thTH}
  `(
    "parseDateWithPattern reads no Gregorian date from '$value' of $locale",
    ({ value, locale }) => {
      expect([
        parseDateWithPattern(nfc(value), "d MMMM yyyy", locale),
        parseDateWithPattern(nfd(value), "d MMMM yyyy", locale),
      ]).toEqual(["", ""]);
    },
  );

  // Upper or lower case by the locale's rules or by Unicode's default rules. The locale's own
  // capitals drop the Greek tonos, so those spellings read too.
  it.each`
    value                              | locale                  | expected
    ${"15 Μαΐου 2024".toUpperCase()}   | ${"el-GR"}              | ${"2024-05-15"}
    ${"15 NİSAN 2024".toLowerCase()}   | ${MustTestLocales.trTR} | ${"2024-04-15"}
    ${"15 HAZİRAN 2024".toLowerCase()} | ${MustTestLocales.trTR} | ${"2024-06-15"}
    ${"15 ιανουαριου 2024"}            | ${"el-GR"}              | ${"2024-01-15"}
    ${"15 Ιανουαριου 2024"}            | ${"el-GR"}              | ${"2024-01-15"}
  `(
    "parseDateWithPattern reads the recased '$value' of $locale as '$expected'",
    ({ value, locale, expected }) => {
      expect(parseDateWithPattern(value, "d MMMM yyyy", locale)).toBe(expected);
    },
  );

  // Latin capitals keep their accents, so a name without them is another word.
  it.each`
    value             | locale
    ${"15 aout 2024"} | ${MustTestLocales.frFR}
    ${"15 AOUT 2024"} | ${MustTestLocales.frFR}
    ${"15 MARZ 2024"} | ${MustTestLocales.deDE}
  `(
    "parseDateWithPattern still rejects the unaccented '$value' of $locale",
    ({ value, locale }) => {
      expect(parseDateWithPattern(value, "d MMMM yyyy", locale)).toBe("");
    },
  );

  it.each`
    parse                        | value                   | pattern                | locale                  | expected
    ${parseDateWithPattern}      | ${"15 août 2024"}       | ${"d MMMM yyyy"}       | ${MustTestLocales.frFR} | ${"2024-08-15"}
    ${parseDateWithPattern}      | ${"15 tháng 3 2024"}    | ${"d MMMM yyyy"}       | ${MustTestLocales.viVN} | ${"2024-03-15"}
    ${parseDateWithPattern}      | ${"2024 3월 15"}        | ${"yyyy MMMM d"}       | ${MustTestLocales.koKR} | ${"2024-03-15"}
    ${parseDateTimeWithPattern}  | ${"15 août 2024 14:30"} | ${"d MMMM yyyy HH:mm"} | ${MustTestLocales.frFR} | ${"2024-08-15T14:30:00"}
    ${parseYearMonthWithPattern} | ${"août 2024"}          | ${"MMMM yyyy"}         | ${MustTestLocales.frFR} | ${"2024-08"}
    ${parseMonthDayWithPattern}  | ${"15 août"}            | ${"d MMMM"}            | ${MustTestLocales.frFR} | ${"--08-15"}
    ${parseTimeWithPattern}      | ${"오후 02:30"}         | ${"a hh:mm"}           | ${MustTestLocales.koKR} | ${"14:30:00"}
  `(
    "$parse.name reads NFD '$value' against '$pattern' in $locale as '$expected'",
    ({ parse, value, pattern, locale, expected }) => {
      expect(parse(nfd(value), pattern, locale)).toBe(expected);
    },
  );

  it.each`
    parse                        | value                   | pattern                   | expected
    ${parseDateWithPattern}      | ${"2024년 3월 15일"}    | ${"yyyy년 M월 d일"}       | ${"2024-03-15"}
    ${parseDateWithPattern}      | ${"2024년 3월 15일"}    | ${"yyyy'년' M'월' d'일'"} | ${"2024-03-15"}
    ${parseDateWithPattern}      | ${"é15/08/2024"}        | ${"édd/MM/yyyy"}          | ${"2024-08-15"}
    ${parseDateWithPattern}      | ${"né le 15/08/2024"}   | ${"'né le' dd/MM/yyyy"}   | ${"2024-08-15"}
    ${parseDateTimeWithPattern}  | ${"15/08/2024 à 14:30"} | ${"dd/MM/yyyy à HH:mm"}   | ${"2024-08-15T14:30:00"}
    ${parseDateTimeWithPattern}  | ${"15/08/2024 à 14:30"} | ${"dd/MM/yyyy 'à' HH:mm"} | ${"2024-08-15T14:30:00"}
    ${parseTimeWithPattern}      | ${"14시 30분"}          | ${"HH시 mm분"}            | ${"14:30:00"}
    ${parseTimeWithPattern}      | ${"à 14:30"}            | ${"'à' HH:mm"}            | ${"14:30:00"}
    ${parseYearMonthWithPattern} | ${"2024년 3월"}         | ${"yyyy년 M월"}           | ${"2024-03"}
    ${parseYearMonthWithPattern} | ${"período 08/2024"}    | ${"'período' MM/yyyy"}    | ${"2024-08"}
    ${parseMonthDayWithPattern}  | ${"3월 15일"}           | ${"M월 d일"}              | ${"--03-15"}
    ${parseMonthDayWithPattern}  | ${"día 15/08"}          | ${"'día' dd/MM"}          | ${"--08-15"}
  `(
    "$parse.name reads the literals of '$value' against '$pattern' as '$expected' in every form",
    ({ parse, value, pattern, expected }) => {
      expect([
        parse(nfc(value), nfc(pattern)),
        parse(nfd(value), nfc(pattern)),
        parse(nfc(value), nfd(pattern)),
        parse(nfd(value), nfd(pattern)),
      ]).toEqual([expected, expected, expected, expected]);
    },
  );

  // The pattern's literal text is composed once joined, so a letter and its accent may sit on
  // either side of a quote.
  it.each`
    value                   | expected
    ${"e\u0301 2024-03-15"} | ${"2024-03-15"}
    ${"\u00E9 2024-03-15"}  | ${"2024-03-15"}
  `(
    "parseDateWithPattern reads '$value' against a literal split by a quote as '$expected'",
    ({ value, expected }) => {
      expect(parseDateWithPattern(value, "'e'\u0301 yyyy-MM-dd")).toBe(
        expected,
      );
    },
  );

  // UAX #15, Stream-Safe Text Format: no more than 30 marks in a row. Longer runs are refused
  // before normalizing, whose cost grows with the square of the run.
  it.each`
    marks | expected
    ${30} | ${"2024-03-15"}
    ${31} | ${""}
  `(
    "parseDateWithPattern reads a literal with $marks marks in a row as '$expected'",
    ({ marks, expected }) => {
      const literal = `a${"\u0301".repeat(marks)}`;
      expect(
        parseDateWithPattern(
          `${literal} 2024-03-15`,
          `'${literal}' yyyy-MM-dd`,
        ),
      ).toBe(expected);
    },
  );

  // NFC, not NFKC: full-width digits are only compatibility-equivalent to ASCII digits.
  it.each`
    parse                        | value                     | pattern               | locale
    ${parseDateWithPattern}      | ${"２０２４-０３-１５"}   | ${"yyyy-MM-dd"}       | ${MustTestLocales.jaJP}
    ${parseDateTimeWithPattern}  | ${"2024-03-15 １４:３０"} | ${"yyyy-MM-dd HH:mm"} | ${MustTestLocales.jaJP}
    ${parseTimeWithPattern}      | ${"１４:３０"}            | ${"HH:mm"}            | ${MustTestLocales.zhCN}
    ${parseYearMonthWithPattern} | ${"２０２４-０３"}        | ${"yyyy-MM"}          | ${MustTestLocales.koKR}
    ${parseMonthDayWithPattern}  | ${"０３-１５"}            | ${"MM-dd"}            | ${MustTestLocales.enUS}
  `(
    "$parse.name still rejects full-width digits '$value' in $locale",
    ({ parse, value, pattern, locale }) => {
      expect(parse(value, pattern, locale)).toBe("");
    },
  );
});

describe(
  "pattern parsers refuse a very long run of marks in bounded time",
  { timeout: BOUNDED_CHILD_TEST_TIMEOUT_MS },
  () => {
    it("returns '' from all five for a million marks, and for marks joined across quotes", async () => {
      const value = `"1" + "\\u0301\\u0327".repeat(500000)`;
      // Each run is 30 marks, but removing the quotes joins them all into one.
      const joined = `("'" + "\\u0301".repeat(30) + "'" + "\\u0327".repeat(30)).repeat(20000)`;
      const names = ["Date", "DateTime", "Time", "YearMonth", "MonthDay"];
      const run = await runInBoundedChild([
        ...names.map(
          (name) => `gmt.parse${name}WithPattern(${value}, "yyyyMMdd")`,
        ),
        ...names.map((name) => `gmt.parse${name}WithPattern("1", ${value})`),
        `gmt.parseDateWithPattern("1", ${joined})`,
      ]);
      expect({
        timedOut: run.timedOut,
        values: run.calls.map((call) => call.value),
      }).toEqual({ timedOut: false, values: Array<string>(11).fill("") });
    });
  },
);
