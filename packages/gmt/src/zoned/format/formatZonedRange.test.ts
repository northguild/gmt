import { normalizeDateTime } from "../../internal";
import { hostRangeText } from "../../test/hostIntl";
import {
  expectDateTimeEqual,
  expectOneOfIcu,
  viNgayVariants,
  localeZonedRangeInputByLocale,
  MustTestLocales,
} from "../../test";
import { formatZonedRange } from "./formatZonedRange";

describe("formatZonedRange", () => {
  const rangeByLocale = localeZonedRangeInputByLocale;

  // en-US
  it.each`
    from                                             | to                                               | locale     | options                                                                 | expected                                                  | label
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ dateStyle: "long", timeStyle: "long" }}                             | ${"February 29, 2024, 10:00:00 AM EST – 12:00:00 PM EST"} | ${"dateStyle long, timeStyle long"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ dateStyle: "long", timeStyle: "short" }}                            | ${"February 29, 2024, 10:00 AM – 12:00 PM"}               | ${"dateStyle long, timeStyle short"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ dateStyle: "short", timeStyle: "short" }}                           | ${"2/29/24, 10:00 AM – 12:00 PM"}                         | ${"dateStyle short, timeStyle short"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "short" }}        | ${"10:00 AM – 12:00 PM EST"}                              | ${"timeZoneName short"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "long" }}         | ${"10:00 AM – 12:00 PM Eastern Standard Time"}            | ${"timeZoneName long"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortGeneric" }} | ${"10:00 AM – 12:00 PM ET"}                               | ${"timeZoneName shortGeneric"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "longGeneric" }}  | ${"10:00 AM – 12:00 PM Eastern Time"}                     | ${"timeZoneName longGeneric"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}  | ${"10:00 AM – 12:00 PM GMT-5"}                            | ${"timeZoneName shortOffset"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "longOffset" }}   | ${"10:00 AM – 12:00 PM GMT-05:00"}                        | ${"timeZoneName longOffset"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ dayPeriod: "narrow" }}                                              | ${"in the morning - n"}                                   | ${"dayPeriod narrow"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ dayPeriod: "short" }}                                               | ${"in the morning - noon"}                                | ${"dayPeriod short"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ dayPeriod: "long" }}                                                | ${"in the morning - noon"}                                | ${"dayPeriod long"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ formatMatcher: "basic" }}                                           | ${"2/29/2024, 10:00:00 AM – 12:00:00 PM"}                 | ${"formatMatcher basic"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${"en-US"} | ${{ formatMatcher: "best fit" }}                                        | ${"2/29/2024, 10:00:00 AM – 12:00:00 PM"}                 | ${"formatMatcher best fit"}
  `(
    "formats a valid zoned datetime range correctly for locale $locale with $label",
    ({ from, to, locale, options, expected }) => {
      expect(formatZonedRange(from, to, locale, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  it.each`
    from                                             | to
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00+01:00[Europe/Paris]"}
    ${"2024-02-29T10:00:00+00:00[UTC]"}              | ${"2024-02-29T12:00:00+09:00[Asia/Tokyo]"}
  `(
    "returns empty string when range endpoints use different timeZones: $from -> $to",
    ({ from, to }) => {
      expect(
        formatZonedRange(from, to, "en-US", {
          dateStyle: "long",
          timeStyle: "short",
        }),
      ).toBe("");
    },
  );

  // A ZonedDateTime is formatted in its own zone; a `timeZone` option is a
  // TypeError in Temporal (CreateDateTimeFormat with toLocaleStringTimeZone),
  // so it returns the sentinel rather than being silently overridden.
  it.each`
    options                                                                           | expected                     | reason
    ${{ hour: "numeric", minute: "numeric", timeZoneName: "short", timeZone: "UTC" }} | ${""}                        | ${"a timeZone option is rejected"}
    ${{ hour: "numeric", minute: "numeric", timeZoneName: "short" }}                  | ${"10:00 AM - 12:00 PM EST"} | ${"without it the endpoints' zone applies"}
  `(
    "formats a New York range with $options to '$expected' ($reason)",
    ({ options, expected }) => {
      expect(
        formatZonedRange(
          "2024-02-29T10:00:00-05:00[America/New_York]",
          "2024-02-29T12:00:00-05:00[America/New_York]",
          "en-US",
          options,
        ),
      ).toBe(expected);
    },
  );

  // en-GB
  it.each`
    from                                         | to                                         | options
    ${rangeByLocale[MustTestLocales.enGB].start} | ${rangeByLocale[MustTestLocales.enGB].end} | ${{ dateStyle: "long", timeStyle: "long" }}
    ${rangeByLocale[MustTestLocales.enGB].start} | ${rangeByLocale[MustTestLocales.enGB].end} | ${{ dateStyle: "short", timeStyle: "short" }}
  `(
    "formats valid zoned datetime range for en-GB with $options",
    ({ from, to, options }) => {
      expect(formatZonedRange(from, to, MustTestLocales.enGB, options)).toBe(
        hostRangeText(MustTestLocales.enGB, options, from, to),
      );
    },
  );

  // London in winter is "GMT+0" in CLDR 48 (ICU 78 on V8) and "GMT" on Firefox 155, whose single
  // format agrees with its range; a CLDR wording difference, not a range defect. The wording is the
  // host's own range text.
  it("formats en-GB shortOffset London with the host's own zone wording", () => {
    const options = {
      hour: "numeric",
      minute: "numeric",
      timeZoneName: "shortOffset",
    } as const;
    const { start, end } = rangeByLocale[MustTestLocales.enGB];
    expect(formatZonedRange(start, end, MustTestLocales.enGB, options)).toBe(
      hostRangeText(MustTestLocales.enGB, options, start, end),
    );
  });

  // de-DE
  it.each`
    from                                         | to                                         | options
    ${rangeByLocale[MustTestLocales.deDE].start} | ${rangeByLocale[MustTestLocales.deDE].end} | ${{ dateStyle: "long", timeStyle: "long" }}
    ${rangeByLocale[MustTestLocales.deDE].start} | ${rangeByLocale[MustTestLocales.deDE].end} | ${{ dateStyle: "short", timeStyle: "short" }}
    ${rangeByLocale[MustTestLocales.deDE].start} | ${rangeByLocale[MustTestLocales.deDE].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}
  `(
    "formats valid zoned datetime range for de-DE with $options",
    ({ from, to, options }) => {
      expect(formatZonedRange(from, to, MustTestLocales.deDE, options)).toBe(
        hostRangeText(MustTestLocales.deDE, options, from, to),
      );
    },
  );

  // fr-FR
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.frFR].start} | ${rangeByLocale[MustTestLocales.frFR].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 février 2024, 14:30:45 UTC+1 – 16:46:15 UTC+1"}
    ${rangeByLocale[MustTestLocales.frFR].start} | ${rangeByLocale[MustTestLocales.frFR].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03/02/2024, 14:30 – 16:46"}
    ${rangeByLocale[MustTestLocales.frFR].start} | ${rangeByLocale[MustTestLocales.frFR].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30 – 16:46 UTC+1"}
  `(
    "formats valid zoned datetime range for fr-FR with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.frFR, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // es-ES
  it.each`
    from                                         | to                                         | options
    ${rangeByLocale[MustTestLocales.esES].start} | ${rangeByLocale[MustTestLocales.esES].end} | ${{ dateStyle: "long", timeStyle: "long" }}
    ${rangeByLocale[MustTestLocales.esES].start} | ${rangeByLocale[MustTestLocales.esES].end} | ${{ dateStyle: "short", timeStyle: "short" }}
    ${rangeByLocale[MustTestLocales.esES].start} | ${rangeByLocale[MustTestLocales.esES].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}
  `(
    "formats valid zoned datetime range for es-ES with $options",
    ({ from, to, options }) => {
      expect(formatZonedRange(from, to, MustTestLocales.esES, options)).toBe(
        hostRangeText(MustTestLocales.esES, options, from, to),
      );
    },
  );

  // it-IT
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.itIT].start} | ${rangeByLocale[MustTestLocales.itIT].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 febbraio 2024, 14:30:45 CET – 16:46:15 CET"}
    ${rangeByLocale[MustTestLocales.itIT].start} | ${rangeByLocale[MustTestLocales.itIT].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03/02/24, 14:30–16:46"}
    ${rangeByLocale[MustTestLocales.itIT].start} | ${rangeByLocale[MustTestLocales.itIT].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30–16:46 GMT+1"}
  `(
    "formats valid zoned datetime range for it-IT with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.itIT, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // pt-PT
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.ptPT].start} | ${rangeByLocale[MustTestLocales.ptPT].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 de fevereiro de 2024, 14:30:45 WET – 16:46:15 WET"}
    ${rangeByLocale[MustTestLocales.ptPT].start} | ${rangeByLocale[MustTestLocales.ptPT].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03/02/24, 14:30 – 16:46"}
    ${rangeByLocale[MustTestLocales.ptPT].start} | ${rangeByLocale[MustTestLocales.ptPT].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30 – 16:46 GMT+0"}
  `(
    "formats valid zoned datetime range for pt-PT with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.ptPT, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // sv-SE
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.svSE].start} | ${rangeByLocale[MustTestLocales.svSE].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 februari 2024 14:30:45 CET - 16:46:15 CET"}
    ${rangeByLocale[MustTestLocales.svSE].start} | ${rangeByLocale[MustTestLocales.svSE].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"2024-02-03 14:30–16:46"}
    ${rangeByLocale[MustTestLocales.svSE].start} | ${rangeByLocale[MustTestLocales.svSE].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30–16:46 GMT+1"}
  `(
    "formats valid zoned datetime range for sv-SE with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.svSE, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // is-IS
  it.each`
    from                                         | to                                         | options
    ${rangeByLocale[MustTestLocales.isIS].start} | ${rangeByLocale[MustTestLocales.isIS].end} | ${{ dateStyle: "short", timeStyle: "short" }}
    ${rangeByLocale[MustTestLocales.isIS].start} | ${rangeByLocale[MustTestLocales.isIS].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}
  `(
    "formats valid zoned datetime range for is-IS with $options",
    ({ from, to, options }) => {
      expect(formatZonedRange(from, to, MustTestLocales.isIS, options)).toBe(
        hostRangeText(MustTestLocales.isIS, options, from, to),
      );
    },
  );

  // is-IS long/long GMT offset display: CLDR changed the UTC time zone name from "GMT" (ICU 77) to
  // "GMT+0" (ICU 78), and a host without is data falls back to English. The wording is the host's.
  it("formats valid zoned datetime range for is-IS with dateStyle/timeStyle long in the host's wording", () => {
    const options = { dateStyle: "long", timeStyle: "long" } as const;
    const { start, end } = rangeByLocale[MustTestLocales.isIS];
    expect(formatZonedRange(start, end, MustTestLocales.isIS, options)).toBe(
      hostRangeText(MustTestLocales.isIS, options, start, end),
    );
  });

  // zh-CN
  it.each`
    from                                         | to                                         | options
    ${rangeByLocale[MustTestLocales.zhCN].start} | ${rangeByLocale[MustTestLocales.zhCN].end} | ${{ dateStyle: "long", timeStyle: "long" }}
    ${rangeByLocale[MustTestLocales.zhCN].start} | ${rangeByLocale[MustTestLocales.zhCN].end} | ${{ dateStyle: "short", timeStyle: "short" }}
    ${rangeByLocale[MustTestLocales.zhCN].start} | ${rangeByLocale[MustTestLocales.zhCN].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}
  `(
    "formats valid zoned datetime range for zh-CN with $options",
    ({ from, to, options }) => {
      expect(formatZonedRange(from, to, MustTestLocales.zhCN, options)).toBe(
        hostRangeText(MustTestLocales.zhCN, options, from, to),
      );
    },
  );

  // zh-TW
  it.each`
    from                                         | to                                         | options
    ${rangeByLocale[MustTestLocales.zhTW].start} | ${rangeByLocale[MustTestLocales.zhTW].end} | ${{ dateStyle: "long", timeStyle: "long" }}
    ${rangeByLocale[MustTestLocales.zhTW].start} | ${rangeByLocale[MustTestLocales.zhTW].end} | ${{ dateStyle: "short", timeStyle: "short" }}
    ${rangeByLocale[MustTestLocales.zhTW].start} | ${rangeByLocale[MustTestLocales.zhTW].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}
  `(
    "formats valid zoned datetime range for zh-TW with $options",
    ({ from, to, options }) => {
      expect(formatZonedRange(from, to, MustTestLocales.zhTW, options)).toBe(
        hostRangeText(MustTestLocales.zhTW, options, from, to),
      );
    },
  );

  // ja-JP
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.jaJP].start} | ${rangeByLocale[MustTestLocales.jaJP].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"2024/2/3 14:30:45 JST～16:46:15 JST"}
    ${rangeByLocale[MustTestLocales.jaJP].start} | ${rangeByLocale[MustTestLocales.jaJP].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"2024/02/03 14時30分～16時46分"}
    ${rangeByLocale[MustTestLocales.jaJP].start} | ${rangeByLocale[MustTestLocales.jaJP].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14時30分～16時46分(GMT+9)"}
  `(
    "formats valid zoned datetime range for ja-JP with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.jaJP, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // ko-KR
  it.each`
    from                                         | to                                         | options
    ${rangeByLocale[MustTestLocales.koKR].start} | ${rangeByLocale[MustTestLocales.koKR].end} | ${{ dateStyle: "long", timeStyle: "long" }}
    ${rangeByLocale[MustTestLocales.koKR].start} | ${rangeByLocale[MustTestLocales.koKR].end} | ${{ dateStyle: "short", timeStyle: "short" }}
    ${rangeByLocale[MustTestLocales.koKR].start} | ${rangeByLocale[MustTestLocales.koKR].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}
  `(
    "formats valid zoned datetime range for ko-KR with $options",
    ({ from, to, options }) => {
      expect(formatZonedRange(from, to, MustTestLocales.koKR, options)).toBe(
        hostRangeText(MustTestLocales.koKR, options, from, to),
      );
    },
  );

  // ar-SA
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.arSA].start} | ${rangeByLocale[MustTestLocales.arSA].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"٣ فبراير ٢٠٢٤، ٢:٣٠:٤٥ م غرينتش+٣ – ٤:٤٦:١٥ م غرينتش+٣"}
    ${rangeByLocale[MustTestLocales.arSA].start} | ${rangeByLocale[MustTestLocales.arSA].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"٣/٢/٢٠٢٤، ٢:٣٠–٤:٤٦ م"}
    ${rangeByLocale[MustTestLocales.arSA].start} | ${rangeByLocale[MustTestLocales.arSA].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"٢:٣٠–٤:٤٦ م غرينتش+٣"}
  `(
    "formats valid zoned datetime range for ar-SA with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.arSA, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // he-IL
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.heIL].start} | ${rangeByLocale[MustTestLocales.heIL].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 בפברואר 2024, 14:30:45 GMT\u200E+2\u200E – 16:46:15 GMT\u200E+2\u200E"}
    ${rangeByLocale[MustTestLocales.heIL].start} | ${rangeByLocale[MustTestLocales.heIL].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3.2.2024, 14:30 – 16:46"}
    ${rangeByLocale[MustTestLocales.heIL].start} | ${rangeByLocale[MustTestLocales.heIL].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30 – 16:46 GMT\u200E+2\u200E"}
  `(
    "formats valid zoned datetime range for he-IL with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.heIL, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // ru-RU
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.ruRU].start} | ${rangeByLocale[MustTestLocales.ruRU].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 февраля 2024 г., 14:30:45 GMT+3 – 16:46:15 GMT+3"}
    ${rangeByLocale[MustTestLocales.ruRU].start} | ${rangeByLocale[MustTestLocales.ruRU].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03.02.2024, 14:30–16:46"}
    ${rangeByLocale[MustTestLocales.ruRU].start} | ${rangeByLocale[MustTestLocales.ruRU].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30–16:46 GMT+3"}
  `(
    "formats valid zoned datetime range for ru-RU with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.ruRU, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // tr-TR
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.trTR].start} | ${rangeByLocale[MustTestLocales.trTR].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 Şubat 2024 14:30:45 GMT+3 – 16:46:15 GMT+3"}
    ${rangeByLocale[MustTestLocales.trTR].start} | ${rangeByLocale[MustTestLocales.trTR].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3.02.2024 14:30–16:46"}
    ${rangeByLocale[MustTestLocales.trTR].start} | ${rangeByLocale[MustTestLocales.trTR].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30–16:46 GMT+3"}
  `(
    "formats valid zoned datetime range for tr-TR with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.trTR, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // fa-IR
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.faIR].start} | ${rangeByLocale[MustTestLocales.faIR].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"۱۴ بهمن ۱۴۰۲، ۱۴:۳۰:۴۵ (+۳:۳۰ گرینویچ) تا ۱۶:۴۶:۱۵ (+۳:۳۰ گرینویچ)"}
    ${rangeByLocale[MustTestLocales.faIR].start} | ${rangeByLocale[MustTestLocales.faIR].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"۱۴۰۲/۱۱/۱۴، ۱۴:۳۰ تا ۱۶:۴۶"}
    ${rangeByLocale[MustTestLocales.faIR].start} | ${rangeByLocale[MustTestLocales.faIR].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"۱۴:۳۰ تا ۱۶:۴۶ (+۳:۳۰ گرینویچ)"}
  `(
    "formats valid zoned datetime range for fa-IR with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.faIR, options)).toBe(
        expected,
      );
    },
  );

  // th-TH
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.thTH].start} | ${rangeByLocale[MustTestLocales.thTH].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 กุมภาพันธ์ 2567 14 นาฬิกา 30 นาที 45 วินาที GMT+7 - 16 นาฬิกา 46 นาที 15 วินาที GMT+7"}
    ${rangeByLocale[MustTestLocales.thTH].start} | ${rangeByLocale[MustTestLocales.thTH].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3/2/67 14:30-16:46"}
    ${rangeByLocale[MustTestLocales.thTH].start} | ${rangeByLocale[MustTestLocales.thTH].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30-16:46 GMT+7"}
  `(
    "formats valid zoned datetime range for th-TH with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.thTH, options)).toBe(
        expected,
      );
    },
  );

  // ar-EG
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.arEG].start} | ${rangeByLocale[MustTestLocales.arEG].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"٣ فبراير ٢٠٢٤، ٢:٣٠:٤٥ م غرينتش+٢ - ٤:٤٦:١٥ م غرينتش+٢"}
    ${rangeByLocale[MustTestLocales.arEG].start} | ${rangeByLocale[MustTestLocales.arEG].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"٣/٢/٢٠٢٤، ٢:٣٠-٤:٤٦ م"}
    ${rangeByLocale[MustTestLocales.arEG].start} | ${rangeByLocale[MustTestLocales.arEG].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"٢:٣٠-٤:٤٦ م غرينتش+٢"}
  `(
    "formats valid zoned datetime range for ar-EG with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.arEG, options)).toBe(
        expected,
      );
    },
  );

  // fi-FI
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.fiFI].start} | ${rangeByLocale[MustTestLocales.fiFI].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3. helmikuuta 2024 14.30.45 UTC+2-16.46.15 UTC+2"}
    ${rangeByLocale[MustTestLocales.fiFI].start} | ${rangeByLocale[MustTestLocales.fiFI].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3.2.2024 14.30-16.46"}
    ${rangeByLocale[MustTestLocales.fiFI].start} | ${rangeByLocale[MustTestLocales.fiFI].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14.30-16.46 UTC+2"}
  `(
    "formats valid zoned datetime range for fi-FI with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.fiFI, options)).toBe(
        expected,
      );
    },
  );

  // pt-BR
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.ptBR].start} | ${rangeByLocale[MustTestLocales.ptBR].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 de fevereiro de 2024 14:30:45 BRT - 16:46:15 BRT"}
    ${rangeByLocale[MustTestLocales.ptBR].start} | ${rangeByLocale[MustTestLocales.ptBR].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03/02/2024 14:30 - 16:46"}
    ${rangeByLocale[MustTestLocales.ptBR].start} | ${rangeByLocale[MustTestLocales.ptBR].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30 - 16:46 GMT-3"}
  `(
    "formats valid zoned datetime range for pt-BR with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.ptBR, options)).toBe(
        expected,
      );
    },
  );

  // hy-AM
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.hyAM].start} | ${rangeByLocale[MustTestLocales.hyAM].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 փետրվարի, 2024 թ., 14:30:45 GMT+4 - 16:46:15 GMT+4"}
    ${rangeByLocale[MustTestLocales.hyAM].start} | ${rangeByLocale[MustTestLocales.hyAM].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03.02.24, 14:30-16:46"}
    ${rangeByLocale[MustTestLocales.hyAM].start} | ${rangeByLocale[MustTestLocales.hyAM].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30-16:46, GMT+4"}
  `(
    "formats valid zoned datetime range for hy-AM with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.hyAM, options)).toBe(
        expected,
      );
    },
  );

  // vi-VN
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.viVN].start} | ${rangeByLocale[MustTestLocales.viVN].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"14:30:45 GMT+7 - 16:46:15 GMT+7 3 tháng 2, 2024"}
    ${rangeByLocale[MustTestLocales.viVN].start} | ${rangeByLocale[MustTestLocales.viVN].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"14:30-16:46 3/2/24"}
    ${rangeByLocale[MustTestLocales.viVN].start} | ${rangeByLocale[MustTestLocales.viVN].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30-16:46 GMT+7"}
  `(
    "formats valid zoned datetime range for vi-VN with $options",
    ({ from, to, options, expected }) => {
      expectOneOfIcu(
        formatZonedRange(from, to, MustTestLocales.viVN, options),
        viNgayVariants(expected),
      );
    },
  );

  // my-MM
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.myMM].start} | ${rangeByLocale[MustTestLocales.myMM].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ GMT+၆:၃၀ ၁၄:၃၀:၄၅ - GMT+၆:၃၀ ၁၆:၄၆:၁၅"}
    ${rangeByLocale[MustTestLocales.myMM].start} | ${rangeByLocale[MustTestLocales.myMM].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"၃/၂/၂၄ ၁၄:၃၀ - ၁၆:၄၆"}
    ${rangeByLocale[MustTestLocales.myMM].start} | ${rangeByLocale[MustTestLocales.myMM].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"GMT+၆:၃၀ ၁၄:၃၀ - ၁၆:၄၆"}
  `(
    "formats valid zoned datetime range for my-MM with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.myMM, options)).toBe(
        expected,
      );
    },
  );

  // lo-LA
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.loLA].start} | ${rangeByLocale[MustTestLocales.loLA].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 ກຸມພາ 2024, 14 ໂມງ 30 ນາທີ 45 ວິນາທີ GMT+7 - 16 ໂມງ 46 ນາທີ 15 ວິນາທີ GMT+7"}
    ${rangeByLocale[MustTestLocales.loLA].start} | ${rangeByLocale[MustTestLocales.loLA].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3/2/2024, 14:30-16:46"}
    ${rangeByLocale[MustTestLocales.loLA].start} | ${rangeByLocale[MustTestLocales.loLA].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30-16:46 GMT+7"}
  `(
    "formats valid zoned datetime range for lo-LA with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.loLA, options)).toBe(
        expected,
      );
    },
  );

  // km-KH
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.kmKH].start} | ${rangeByLocale[MustTestLocales.kmKH].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 កុម្ភៈ 2024, 2:30:45 PM ម៉ោងសកល +7 - 4:46:15 PM ម៉ោងសកល +7"}
    ${rangeByLocale[MustTestLocales.kmKH].start} | ${rangeByLocale[MustTestLocales.kmKH].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3/2/24, 2:30 - 4:46 PM"}
    ${rangeByLocale[MustTestLocales.kmKH].start} | ${rangeByLocale[MustTestLocales.kmKH].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"2:30 - 4:46 PM ម៉ោងសកល +7"}
  `(
    "formats valid zoned datetime range for km-KH with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.kmKH, options)).toBe(
        expected,
      );
    },
  );

  // bo-CN
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.boCN].start} | ${rangeByLocale[MustTestLocales.boCN].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 14:30:45 GMT+8 - 16:46:15 GMT+8"}
    ${rangeByLocale[MustTestLocales.boCN].start} | ${rangeByLocale[MustTestLocales.boCN].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"2024-02-03 14:30-16:46"}
    ${rangeByLocale[MustTestLocales.boCN].start} | ${rangeByLocale[MustTestLocales.boCN].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30-16:46 GMT+8"}
  `(
    "formats valid zoned datetime range for bo-CN with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.boCN, options)).toBe(
        expected,
      );
    },
  );

  // bo-IN
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.boIN].start} | ${rangeByLocale[MustTestLocales.boIN].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 2:30:45 ཕྱི་དྲོ་ GMT+5:30 - 4:46:15 ཕྱི་དྲོ་ GMT+5:30"}
    ${rangeByLocale[MustTestLocales.boIN].start} | ${rangeByLocale[MustTestLocales.boIN].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"2024-02-03 2:30-4:46 ཕྱི་དྲོ་"}
    ${rangeByLocale[MustTestLocales.boIN].start} | ${rangeByLocale[MustTestLocales.boIN].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"2:30-4:46 ཕྱི་དྲོ་ GMT+5:30"}
  `(
    "formats valid zoned datetime range for bo-IN with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.boIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.bnBD].start} | ${rangeByLocale[MustTestLocales.bnBD].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"৩ ফেব্রুয়ারি, ২০২৪ ২:৩০:৪৫ PM GMT +৬ - ৪:৪৬:১৫ PM GMT +৬"}
    ${rangeByLocale[MustTestLocales.bnBD].start} | ${rangeByLocale[MustTestLocales.bnBD].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"৩/২/২৪ ২:৩০-৪:৪৬ PM"}
    ${rangeByLocale[MustTestLocales.bnBD].start} | ${rangeByLocale[MustTestLocales.bnBD].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"২:৩০-৪:৪৬ PM GMT +৬"}
  `(
    "formats valid zoned datetime range for bn-BD with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.bnBD, options)).toBe(
        expected,
      );
    },
  );

  // ms-MY
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.msMY].start} | ${rangeByLocale[MustTestLocales.msMY].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 Februari 2024, 2:30:45 PTG MYT - 4:46:15 PTG MYT"}
    ${rangeByLocale[MustTestLocales.msMY].start} | ${rangeByLocale[MustTestLocales.msMY].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3/02/24, 2:30-4:46 PTG"}
    ${rangeByLocale[MustTestLocales.msMY].start} | ${rangeByLocale[MustTestLocales.msMY].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"2:30-4:46 PTG GMT+8"}
  `(
    "formats valid zoned datetime range for ms-MY with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.msMY, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.hiIN].start} | ${rangeByLocale[MustTestLocales.hiIN].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 फ़रवरी 2024, 2:30:45 pm IST - 4:46:15 pm IST"}
    ${rangeByLocale[MustTestLocales.hiIN].start} | ${rangeByLocale[MustTestLocales.hiIN].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3/2/24, 2:30-4:46 pm"}
    ${rangeByLocale[MustTestLocales.hiIN].start} | ${rangeByLocale[MustTestLocales.hiIN].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"2:30-4:46 pm GMT+5:30"}
  `(
    "formats valid zoned datetime range for hi-IN with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.hiIN, options)).toBe(
        expected,
      );
    },
  );

  // id-ID
  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.idID].start} | ${rangeByLocale[MustTestLocales.idID].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 Februari 2024 14.30.45 WIB - 16.46.15 WIB"}
    ${rangeByLocale[MustTestLocales.idID].start} | ${rangeByLocale[MustTestLocales.idID].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03/02/24 14.30-16.46"}
    ${rangeByLocale[MustTestLocales.idID].start} | ${rangeByLocale[MustTestLocales.idID].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14.30-16.46 GMT+7"}
  `(
    "formats valid zoned datetime range for id-ID with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.idID, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.neNP].start} | ${rangeByLocale[MustTestLocales.neNP].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"२०२४ फेब्रुअरी ३, १४:३०:४५ GMT+५:४५ - १६:४६:१५ GMT+५:४५"}
    ${rangeByLocale[MustTestLocales.neNP].start} | ${rangeByLocale[MustTestLocales.neNP].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"२४/२/३, १४:३०-१६:४६"}
    ${rangeByLocale[MustTestLocales.neNP].start} | ${rangeByLocale[MustTestLocales.neNP].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"१४:३०-१६:४६ GMT+५:४५"}
  `(
    "formats valid zoned datetime range for ne-NP with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.neNP, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.guIN].start} | ${rangeByLocale[MustTestLocales.guIN].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 ફેબ્રુઆરી, 2024 02:30:45 PM IST - 04:46:15 PM IST"}
    ${rangeByLocale[MustTestLocales.guIN].start} | ${rangeByLocale[MustTestLocales.guIN].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3/2/24 2:30 - 4:46 PM"}
    ${rangeByLocale[MustTestLocales.guIN].start} | ${rangeByLocale[MustTestLocales.guIN].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"2:30-4:46 PM GMT+5:30"}
  `(
    "formats valid zoned datetime range for gu-IN with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.guIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.paIN].start} | ${rangeByLocale[MustTestLocales.paIN].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 ਫ਼ਰਵਰੀ 2024, 2:30:45 PM IST - 4:46:15 PM IST"}
    ${rangeByLocale[MustTestLocales.paIN].start} | ${rangeByLocale[MustTestLocales.paIN].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"3/2/24, 2:30-4:46 PM"}
    ${rangeByLocale[MustTestLocales.paIN].start} | ${rangeByLocale[MustTestLocales.paIN].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"2:30-4:46 PM GMT+5:30"}
  `(
    "formats valid zoned datetime range for pa-IN with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.paIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    from                                         | to                                         | options                                                                | expected
    ${rangeByLocale[MustTestLocales.jvID].start} | ${rangeByLocale[MustTestLocales.jvID].end} | ${{ dateStyle: "long", timeStyle: "long" }}                            | ${"3 Februari 2024, 14:30:45 GMT+7 - 16:46:15 GMT+7"}
    ${rangeByLocale[MustTestLocales.jvID].start} | ${rangeByLocale[MustTestLocales.jvID].end} | ${{ dateStyle: "short", timeStyle: "short" }}                          | ${"03-02-2024, 14:30 - 16:46"}
    ${rangeByLocale[MustTestLocales.jvID].start} | ${rangeByLocale[MustTestLocales.jvID].end} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }} | ${"14:30 - 16:46 GMT+7"}
  `(
    "formats valid zoned datetime range for jv-ID with $options",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, MustTestLocales.jvID, options)).toBe(
        expected,
      );
    },
  );

  // Temporal ECMA-402 Instant format (GetDateTimeFormat ~any~, ~all~, ~all~)
  // in the endpoints' own zone: requested widths are kept and `era` alone
  // still gets the date and time defaults. Expected values: native
  // Intl.DateTimeFormat#formatRange in America/New_York with the adjusted
  // options.
  it.each`
    locale                  | options                               | expected                                           | reason
    ${MustTestLocales.zhCN} | ${{ year: "numeric", month: "long" }} | ${"2024年2月"}                                     | ${"requested long month kept"}
    ${MustTestLocales.enUS} | ${{ era: "long" }}                    | ${"2/3/2024 Anno Domini, 2:30:45 PM - 3:30:45 PM"} | ${"era alone gets the date and time defaults"}
  `(
    "formats 14:30:45 to 15:30:45 in America/New_York in $locale with $options to $expected ($reason)",
    ({ locale, options, expected }) => {
      expect(
        formatZonedRange(
          "2024-02-03T14:30:45-05:00[America/New_York]",
          "2024-02-03T15:30:45-05:00[America/New_York]",
          locale,
          options,
        ),
      ).toBe(expected);
    },
  );

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"03/02/2024, 14:30 – 16:46"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatZonedRange(
        "2024-02-03T14:30:45+01:00[Europe/Paris]",
        "2024-02-03T16:46:15+01:00[Europe/Paris]",
        locale,
        { dateStyle: "short", timeStyle: "short" },
      ),
    ).toBe(normalizeDateTime(expected));
  });
  // Flexible day periods in a non-English locale, read from the engine: es with an h12 hour cycle
  // keeps each endpoint whole, zh-TW with the default cycle puts the period before the hour.
  it.each`
    locale     | from                                             | to                                               | options
    ${"es"}    | ${"2024-02-29T05:00:00-05:00[America/New_York]"} | ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset", hourCycle: "h12" }}
    ${"zh-TW"} | ${"2024-02-29T05:00:00-05:00[America/New_York]"} | ${"2024-02-29T15:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset" }}
  `("formats $locale with $options", ({ locale, from, to, options }) => {
    expect(formatZonedRange(from, to, locale, options)).toBe(
      hostRangeText(locale, options, from, to),
    );
  });

  // A formatter the engine rejects is invalid input, also when the repair is the code that asks:
  // dateStyle with a zone name, and an hour that is not a width, are TypeError and RangeError.
  it.each`
    options
    ${{ hour: "numeric", minute: "numeric", timeZoneName: "long", dateStyle: "short" }}
    ${{ timeZoneName: "long", hour: "bogus" }}
  `("returns an empty string for $options", ({ options }) => {
    expect(
      formatZonedRange(
        "2024-02-29T10:00:00-05:00[America/New_York]",
        "2024-02-29T12:00:00-05:00[America/New_York]",
        "en-US",
        options,
      ),
    ).toBe("");
  });
});

// Plan #14: ECMA-402 CoerceOptionsToObject throws TypeError for null options (native Chromium 153
// `new Intl.DateTimeFormat("en-US", null)`), so null is invalid input.
describe("formatZonedRange with null options", () => {
  it("returns an empty string for options null", () => {
    expect(
      formatZonedRange(
        "2024-02-03T14:30:00-05:00[America/New_York]",
        "2024-02-05T17:00:00-05:00[America/New_York]",
        MustTestLocales.enUS,
        null as never,
      ),
    ).toBe("");
  });
});

// ECMA-402 GetOption step 1 is Get(options, property), which follows the prototype chain, so an
// inherited option is read exactly as the same option held as an own property. Here the date is 15
// March 2024, a Friday, so dateStyle "full" in en-US names the weekday.
describe("formatZonedRange with inherited options", () => {
  it.each`
    label          | options
    ${"own"}       | ${{ dateStyle: "full" }}
    ${"inherited"} | ${Object.create({ dateStyle: "full" })}
  `(
    "formats with $label options { dateStyle: 'full' }, an inherited option being read like an own one (1.17 ignored an inherited option: 3/15/2024 - 3/17/2024)",
    ({ options }) => {
      expect(
        formatZonedRange(
          "2024-03-15T20:00:00+00:00[UTC]",
          "2024-03-17T20:00:00+00:00[UTC]",
          "en-US",
          options,
        ),
      ).toBe("Friday, March 15 - Sunday, March 17, 2024");
    },
  );
});

// An option typed as a string is read once and must be a primitive string (CORE-113): a wrapped
// value, an object with a `toString`, returns the sentinel and is never asked for its value, so
// no second conversion can give another answer ("long" to the check, "narrow" to the formatter).
describe("formatZonedRange with an option that is an object", () => {
  it("returns the sentinel for month given as an object, and never calls its toString()", () => {
    let coercions = 0;
    const month = {
      toString() {
        coercions += 1;
        return coercions === 1 ? "long" : "narrow";
      },
    };
    const out = formatZonedRange(
      "2024-03-15T20:00:00+00:00[UTC]",
      "2024-03-17T20:00:00+00:00[UTC]",
      "en-US",
      { month, day: "numeric" } as never,
    );
    expect({ out, coercions }).toEqual({ out: "", coercions: 0 });
  });
});

// The requested timeZoneName style is kept in a range (UTS #35 Matching Skeletons expects skeleton
// and pattern fields adjusted in parallel; ECMA-402 §11.5.8 prints a range part with the range
// pattern's own fields). V8 and JSC cut long/longGeneric to short and drop the offset styles
// (ICU-20548). When the offsets differ the shared zone part names the endpoint the engine printed:
// the end in en and de, the start in zh-CN. Expected values are real engine output (Firefox 155,
// which carries the ICU-20548 patch, and Node 22/24/26 once repaired).
describe("formatZonedRange keeps the requested timeZoneName style", () => {
  const hm = { hour: "numeric", minute: "numeric" } as const;

  it.each`
    from                                                | to                                                  | locale     | extra                                         | expected
    ${"2024-03-10T01:00:00-05:00[America/New_York]"}    | ${"2024-03-10T03:30:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "long" }}                   | ${"1:00 AM Eastern Standard Time - 3:30 AM Eastern Daylight Time"}
    ${"2024-03-10T01:00:00-05:00[America/New_York]"}    | ${"2024-03-10T03:30:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "longGeneric" }}            | ${"1:00 – 3:30 AM Eastern Time"}
    ${"2024-03-10T01:00:00-05:00[America/New_York]"}    | ${"2024-03-10T03:30:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "shortOffset" }}            | ${"1:00 AM GMT-5 - 3:30 AM GMT-4"}
    ${"2024-03-10T01:00:00-05:00[America/New_York]"}    | ${"2024-03-10T03:30:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "longOffset" }}             | ${"1:00 AM GMT-05:00 - 3:30 AM GMT-04:00"}
    ${"2024-04-07T01:00:00+11:00[Australia/Lord_Howe]"} | ${"2024-04-07T02:30:00+10:30[Australia/Lord_Howe]"} | ${"en-AU"} | ${{ timeZoneName: "long" }}                   | ${"1:00 am Lord Howe Daylight Time - 2:30 am Lord Howe Standard Time"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"}    | ${"2024-02-29T14:00:00-05:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "shortOffset" }}            | ${"10:00 AM – 2:00 PM GMT-5"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"}    | ${"2024-02-29T12:00:00-05:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "long", hourCycle: "h23" }} | ${"10:00 – 12:00 Eastern Standard Time"}
    ${"2024-02-29T10:00:00+00:00[UTC]"}                 | ${"2024-02-29T12:00:00+00:00[UTC]"}                 | ${"en-US"} | ${{ timeZoneName: "long" }}                   | ${"10:00 AM – 12:00 PM Coordinated Universal Time"}
    ${"2024-02-29T10:00:00+00:00[UTC]"}                 | ${"2024-02-29T12:00:00+00:00[UTC]"}                 | ${"en-US"} | ${{ timeZoneName: "longGeneric" }}            | ${"10:00 AM – 12:00 PM GMT+00:00"}
    ${"2024-02-29T10:00:00+00:00[UTC]"}                 | ${"2024-02-29T12:00:00+00:00[UTC]"}                 | ${"en-US"} | ${{ timeZoneName: "shortOffset" }}            | ${"10:00 AM – 12:00 PM GMT+0"}
    ${"2024-02-29T10:00:00+05:30[+05:30]"}              | ${"2024-02-29T12:00:00+05:30[+05:30]"}              | ${"en-US"} | ${{ timeZoneName: "long" }}                   | ${"10:00 AM – 12:00 PM GMT+05:30"}
    ${"2024-02-29T10:00:00+05:30[+05:30]"}              | ${"2024-02-29T12:00:00+05:30[+05:30]"}              | ${"en-US"} | ${{ timeZoneName: "shortOffset" }}            | ${"10:00 AM – 12:00 PM GMT+5:30"}
    ${"2024-03-09T10:00:00-05:00[America/New_York]"}    | ${"2024-03-11T12:00:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "long" }}                   | ${"3/9/2024, 10:00 AM Eastern Standard Time - 3/11/2024, 12:00 PM Eastern Daylight Time"}
    ${"2024-03-09T10:00:00-05:00[America/New_York]"}    | ${"2024-03-11T12:00:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "shortOffset" }}            | ${"3/9/2024, 10:00 AM GMT-5 - 3/11/2024, 12:00 PM GMT-4"}
    ${"2024-03-09T10:00:00-05:00[America/New_York]"}    | ${"2024-03-11T12:00:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "longOffset" }}             | ${"3/9/2024, 10:00 AM GMT-05:00 - 3/11/2024, 12:00 PM GMT-04:00"}
    ${"2024-03-09T10:00:00-05:00[America/New_York]"}    | ${"2024-03-11T12:00:00-04:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "shortGeneric" }}           | ${"3/9/2024, 10:00 AM ET - 3/11/2024, 12:00 PM ET"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"}    | ${"2024-02-29T12:00:00-05:00[America/New_York]"}    | ${"en-US"} | ${{ timeZoneName: "shortGeneric" }}           | ${"10:00 AM - 12:00 PM ET"}
  `(
    "formats $from to $to in $locale with $extra to $expected",
    ({ from, to, locale, extra, expected }) => {
      expectDateTimeEqual(
        formatZonedRange(from, to, locale, { ...hm, ...extra }),
        normalizeDateTime(expected),
      );
    },
  );

  it.each`
    from                                          | to                                            | locale     | extra
    ${"2024-03-29T01:30:00+01:00[Europe/Berlin]"} | ${"2024-03-29T03:30:00+01:00[Europe/Berlin]"} | ${"de"}    | ${{ timeZoneName: "long" }}
    ${"2024-03-29T01:30:00+01:00[Europe/Berlin]"} | ${"2024-03-29T03:30:00+01:00[Europe/Berlin]"} | ${"de"}    | ${{ timeZoneName: "longGeneric" }}
    ${"2024-03-29T01:30:00+01:00[Europe/Berlin]"} | ${"2024-03-29T03:30:00+01:00[Europe/Berlin]"} | ${"de"}    | ${{ timeZoneName: "shortOffset" }}
    ${"2024-03-29T01:30:00+01:00[Europe/Berlin]"} | ${"2024-03-29T03:30:00+01:00[Europe/Berlin]"} | ${"de"}    | ${{ timeZoneName: "longOffset" }}
    ${"2024-03-29T01:30:00+01:00[Europe/Berlin]"} | ${"2024-03-29T03:30:00+01:00[Europe/Berlin]"} | ${"zh-CN"} | ${{ timeZoneName: "long" }}
    ${"2024-03-29T01:30:00+01:00[Europe/Berlin]"} | ${"2024-03-29T03:30:00+01:00[Europe/Berlin]"} | ${"zh-CN"} | ${{ timeZoneName: "longGeneric" }}
    ${"2024-03-29T01:30:00+01:00[Europe/Berlin]"} | ${"2024-03-29T03:30:00+01:00[Europe/Berlin]"} | ${"zh-CN"} | ${{ timeZoneName: "shortOffset" }}
    ${"2024-02-29T10:30:00+05:30[Asia/Kolkata]"}  | ${"2024-02-29T12:30:00+05:30[Asia/Kolkata]"}  | ${"en-IN"} | ${{ timeZoneName: "long" }}
    ${"2024-02-29T10:30:00+05:30[Asia/Kolkata]"}  | ${"2024-02-29T12:30:00+05:30[Asia/Kolkata]"}  | ${"en-IN"} | ${{ timeZoneName: "shortOffset" }}
  `(
    "formats $from to $to in $locale with $extra in the host's wording",
    ({ from, to, locale, extra }) => {
      const options = { ...hm, ...extra };
      expect(formatZonedRange(from, to, locale, options)).toBe(
        hostRangeText(locale, options, from, to),
      );
    },
  );

  it.each`
    from                                             | to                                               | options                                                                                    | expected
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "long" }}                            | ${"10:00 AM Eastern Standard Time"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}                     | ${"10:00 AM GMT-5"}
    ${"2024-02-03T10:00:00-05:00[America/New_York]"} | ${"2024-02-05T10:00:00-05:00[America/New_York]"} | ${{ year: "numeric", month: "long", day: "numeric", timeZoneName: "shortOffset" }}         | ${"February 3, 2024 at GMT-5 – February 5, 2024 at GMT-5"}
    ${"2024-02-03T10:00:00-05:00[America/New_York]"} | ${"2024-02-05T10:00:00-05:00[America/New_York]"} | ${{ year: "numeric", month: "long", day: "numeric", timeZoneName: "long" }}                | ${"February 3, 2024 at Eastern Standard Time – February 5, 2024 at Eastern Standard Time"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset" }}                    | ${"10 in the morning GMT-5 – 12 noon GMT-5"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", dayPeriod: "short", timeZoneName: "short" }}                          | ${"10 in the morning EST – 12 noon EST"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", dayPeriod: "short", timeZoneName: "long" }}                           | ${"10 in the morning Eastern Standard Time – 12 noon Eastern Standard Time"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", minute: "numeric", dayPeriod: "short", timeZoneName: "shortOffset" }} | ${"10:00 in the morning GMT-5 – 12:00 noon GMT-5"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset", hourCycle: "h12" }}  | ${"10 in the morning GMT-5 – 12 noon GMT-5"}
    ${"2024-02-28T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset" }}                    | ${"2/28/2024, 10 in the morning GMT-5 – 2/29/2024, 12 noon GMT-5"}
  `(
    "formats $from to $to with $options to $expected",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, "en-US", options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // Output without a width to repair stays what the engine prints.
  it.each`
    from                                             | to                                               | options                                                                            | expected
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", timeZoneName: "long" }} | ${"10:00:00 AM Eastern Standard Time – 12:00:00 PM Eastern Standard Time"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-03-02T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "short" }}                   | ${"2/29/2024, 10:00 AM EST – 3/2/2024, 12:00 PM EST"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ hour: "numeric", minute: "numeric" }}                                          | ${"10:00 AM – 12:00 PM"}
    ${"2024-02-29T10:00:00-05:00[America/New_York]"} | ${"2024-02-29T12:00:00-05:00[America/New_York]"} | ${{ dateStyle: "short", timeStyle: "short" }}                                      | ${"2/29/24, 10:00 AM – 12:00 PM"}
  `(
    "keeps $options for $from to $to as $expected",
    ({ from, to, options, expected }) => {
      expect(formatZonedRange(from, to, "en-US", options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );
});

describe("formatZonedRange across two identifiers of one time zone", () => {
  it.each`
    from                                | to                                      | expected
    ${"2024-01-01T10:00:00+00:00[UTC]"} | ${"2024-01-01T12:00:00+00:00[Etc/UTC]"} | ${"10:00 AM – 12:00 PM"}
    ${"2024-01-01T10:00:00+00:00[UTC]"} | ${"2024-01-01T12:00:00+00:00[GMT]"}     | ${"10:00 AM – 12:00 PM"}
    ${"2024-01-01T10:00:00+00:00[utc]"} | ${"2024-01-01T12:00:00+00:00[UTC]"}     | ${"10:00 AM – 12:00 PM"}
  `(
    "formats the range $from to $to as $expected",
    ({
      from,
      to,
      expected,
    }: {
      from: string;
      to: string;
      expected: string;
    }) => {
      expect(
        formatZonedRange(from, to, "en-US", {
          hour: "numeric",
          minute: "numeric",
        }),
      ).toBe(normalizeDateTime(expected));
    },
  );
});

describe("formatZonedRange across an IANA link pair", () => {
  const hourMinute = { hour: "numeric", minute: "numeric" } as const;

  it.each`
    from                                          | to                                           | zone1              | zone2             | expected
    ${"2024-01-01T10:00:00+02:00[Europe/Kiev]"}   | ${"2024-01-01T12:00:00+02:00[Europe/Kyiv]"}  | ${"Europe/Kiev"}   | ${"Europe/Kyiv"}  | ${"10:00 AM – 12:00 PM"}
    ${"2024-01-01T15:30:00+05:30[Asia/Calcutta]"} | ${"2024-01-01T17:30:00+05:30[Asia/Kolkata]"} | ${"Asia/Calcutta"} | ${"Asia/Kolkata"} | ${"3:30 – 5:30 PM"}
  `(
    "formats $zone1 to $zone2 as one zone: a Link and its Zone",
    ({ from, to, expected }: Record<string, string>) => {
      expect(formatZonedRange(from, to, "en-US", hourMinute)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  it("formats UTC to Etc/UTC as one zone", () => {
    expect(
      formatZonedRange(
        "2024-01-01T10:00:00+00:00[UTC]",
        "2024-01-01T12:00:00+00:00[Etc/UTC]",
        "en-US",
        hourMinute,
      ),
    ).toBe(normalizeDateTime("10:00 AM – 12:00 PM"));
  });
});

// On a right-to-left page UAX #9 W4 shows "14:30-16:46" backwards, so these locales space the dash.
describe("formatZonedRange in a right-to-left locale", () => {
  it.each`
    locale             | expected
    ${"he-IL"}         | ${"14:30 - 16:46"}
    ${"ar-AE"}         | ${"14:30 - 16:46"}
    ${"ur-PK"}         | ${"14:30 - 16:46"}
    ${["he", "de-DE"]} | ${"14:30 - 16:46"}
    ${"ar-EG"}         | ${"\u0661\u0664:\u0663\u0660-\u0661\u0666:\u0664\u0666"}
    ${"nl-NL"}         | ${"14:30-16:46"}
  `(
    "writes the time range for $locale as $expected",
    ({ locale, expected }) => {
      expect(
        formatZonedRange(
          "2024-02-03T14:30+00:00[UTC]",
          "2024-02-03T16:46+00:00[UTC]",
          locale,
          {
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          },
        ),
      ).toBe(expected);
    },
  );
});

// Greek writes a long zone name for an hour alone with a 24-hour clock or outside the Gregorian
// calendar, and a short one in a range. A range takes the name a single date writes (`el` buddhist writes -04:00 for
// `shortOffset` too). Temporal: 10:00 and 12:00 on 2021-06-15 in New York are at -04:00.
describe("formatZonedRange where a single date and a range name the zone differently", () => {
  it.each`
    locale                   | timeZoneName     | zone
    ${"el-u-ca-buddhist"}    | ${"long"}        | ${"Ανατολική θερινή ώρα Βόρειας Αμερικής"}
    ${"el-u-ca-buddhist"}    | ${"longGeneric"} | ${"Ανατολική ώρα Βόρειας Αμερικής"}
    ${"el-u-ca-buddhist"}    | ${"shortOffset"} | ${"GMT-04:00"}
    ${"el-u-ca-buddhist"}    | ${"longOffset"}  | ${"GMT-04:00"}
    ${"el-polyton-u-ca-roc"} | ${"long"}        | ${"Ανατολική θερινή ώρα Βόρειας Αμερικής"}
    ${"el-u-ca-hebrew"}      | ${"long"}        | ${"Ανατολική θερινή ώρα Βόρειας Αμερικής"}
    ${"el-u-ca-japanese"}    | ${"longOffset"}  | ${"GMT-04:00"}
  `(
    "names the zone for $locale with $timeZoneName",
    ({ locale, timeZoneName, zone }) => {
      expect(
        formatZonedRange(
          "2021-06-15T10:00:00-04:00[America/New_York]",
          "2021-06-15T12:00:00-04:00[America/New_York]",
          locale,
          { hour: "numeric", timeZoneName },
        ),
      ).toBe(`10 π.μ. - 12 μ.μ. ${zone}`);
    },
  );
});

// With a 24-hour clock Greek writes a long zone name for one time and `GMT-4` in a range, in the
// Gregorian calendar too. Temporal: 06:30 and 09:30 on 2024-07-10 in New York are at -04:00, and
// on 2024-11-03 00:30 is at -04:00 and 09:30 at -05:00.
describe("formatZonedRange where Greek names the zone", () => {
  it.each`
    locale          | extra                                                            | zone
    ${"el"}         | ${{ hour12: false, timeZoneName: "long" }}                       | ${"Ανατολική θερινή ώρα Βόρειας Αμερικής"}
    ${"el-polyton"} | ${{ hourCycle: "h23", timeZoneName: "long" }}                    | ${"Ανατολική θερινή ώρα Βόρειας Αμερικής"}
    ${"el"}         | ${{ hour12: false, timeZoneName: "longGeneric" }}                | ${"Ανατολική ώρα Βόρειας Αμερικής"}
    ${"el"}         | ${{ hour12: false, timeZoneName: "shortOffset" }}                | ${"GMT-04:00"}
    ${"el"}         | ${{ hour12: false, timeZoneName: "longOffset" }}                 | ${"GMT-04:00"}
    ${"el"}         | ${{ hour12: false, calendar: "buddhist", timeZoneName: "long" }} | ${"Ανατολική θερινή ώρα Βόρειας Αμερικής"}
  `(
    "writes the 24-hour range for $locale with timeZoneName $extra.timeZoneName and calendar $extra.calendar",
    ({ locale, extra, zone }) => {
      expect(
        formatZonedRange(
          "2024-07-10T06:30:00-04:00[America/New_York]",
          "2024-07-10T09:30:00-04:00[America/New_York]",
          locale,
          { hour: "numeric", ...extra },
        ),
      ).toBe(`06-09 ${zone}`);
    },
  );

  it.each`
    calendar      | expected
    ${"buddhist"} | ${"12 π.μ. (Ανατολική θερινή ώρα Βόρειας Αμερικής) - 9 π.μ. (Ανατολική χειμερινή ώρα Βόρειας Αμερικής)"}
    ${"japanese"} | ${"12 π.μ. (Ανατολική θερινή ώρα Βόρειας Αμερικής) - 9 π.μ. (Ανατολική χειμερινή ώρα Βόρειας Αμερικής)"}
  `(
    "names both zones across a clock change in the $calendar calendar",
    ({ calendar, expected }) => {
      expect(
        formatZonedRange(
          "2024-11-03T00:30:00-04:00[America/New_York]",
          "2024-11-03T09:30:00-05:00[America/New_York]",
          "el",
          { hour: "numeric", timeZoneName: "long", calendar },
        ),
      ).toBe(expected);
    },
  );
});

/*
 * Morocco is at +01:00 and at +00:00 during Ramadan, so a zone name there has digits on some dates
 * and none on others. The dates are read off the calendar: 1 March 2024 is 11 Esfand 1402 and
 * 21 Adar I 5784, and 2024 is Reiwa 6 and 2567 BE.
 */
describe("formatZonedRange where a zone name has digits on some dates only", () => {
  it.each`
    timeZone               | locale  | calendar      | options                                                                       | expected
    ${"Africa/Casablanca"} | ${"en"} | ${"persian"}  | ${{ hour: "numeric", timeZoneName: "long" }}                                  | ${"12/11/1402 AP, 7 AM GMT+01:00 - 4/22/1403 AP, 7 PM GMT+01:00"}
    ${"Africa/El_Aaiun"}   | ${"en"} | ${"persian"}  | ${{ hour: "numeric", timeZoneName: "short" }}                                 | ${"12/11/1402 AP, 7 AM GMT+1 - 4/22/1403 AP, 7 PM GMT+1"}
    ${"Africa/Casablanca"} | ${"en"} | ${"japanese"} | ${{ year: "numeric", month: "long", hour: "numeric", timeZoneName: "short" }} | ${"March 6 Reiwa at 7 AM GMT+1 - July 6 Reiwa at 7 PM GMT+1"}
    ${"Africa/El_Aaiun"}   | ${"en"} | ${"japanese"} | ${{ year: "numeric", month: "long", hour: "numeric", timeZoneName: "long" }}  | ${"March 6 Reiwa at 7 AM GMT+01:00 - July 6 Reiwa at 7 PM GMT+01:00"}
  `(
    "keeps the range of the $calendar calendar in $timeZone as $expected",
    ({ timeZone, locale, calendar, options, expected }) => {
      expect(
        formatZonedRange(
          `2024-03-01T07:30:00+01:00[${timeZone}]`,
          `2024-07-12T19:45:00+01:00[${timeZone}]`,
          locale,
          { ...options, calendar },
        ),
      ).toBe(expected);
    },
  );
});

describe("formatZonedRange where a zone name changes its digits across the range", () => {
  it.each`
    from                                                 | to                                                   | locale  | options                                                            | expected
    ${"2023-05-01T07:30:00+01:00[Africa/Casablanca]"}    | ${"2025-03-12T18:45:00+00:00[Africa/Casablanca]"}    | ${"gd"} | ${{ hour: "numeric", timeZoneName: "longOffset" }}                 | ${"1/5/2023, 07 GMT+01:00 - 12/3/2025, 18 GMT+00:00"}
    ${"2024-03-01T05:30:00-01:00[America/Scoresbysund]"} | ${"2024-07-12T17:45:00-01:00[America/Scoresbysund]"} | ${"my"} | ${{ hour: "numeric", timeZoneName: "long", calendar: "buddhist" }} | ${"BE ၀၁/၀၃/၂၅၆၇ အရှေ့ဂရင်းလန်း စံတော်ချိန် ၀၅h - BE ၁၂/၀၇/၂၅၆၇ GMT-၀၁:၀၀ ၁၇h"}
  `(
    "writes $from to $to in $locale with both zone names",
    ({ from, to, locale, options, expected }) => {
      expect(formatZonedRange(from, to, locale, options)).toBe(expected);
    },
  );
});
