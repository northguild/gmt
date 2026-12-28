import { normalizeDateTime } from "../../internal";
import {
  expectOneOfIcu,
  localeDateRangeInputByLocale,
  MustTestLocales,
  oneOfIcu,
} from "../../test";
import { hostPlainRangeText } from "../../test/hostIntl";
import { formatDateRange } from "./formatDateRange";

describe("formatDateRange", () => {
  const rangeByLocale = localeDateRangeInputByLocale;

  it.each`
    locale                  | options
    ${MustTestLocales.enUS} | ${{ dateStyle: "long" }}
    ${MustTestLocales.enUS} | ${{ dateStyle: "short" }}
    ${MustTestLocales.enGB} | ${{ dateStyle: "short" }}
    ${MustTestLocales.deDE} | ${{ dateStyle: "long" }}
    ${MustTestLocales.deDE} | ${{ dateStyle: "short" }}
    ${MustTestLocales.frFR} | ${{ dateStyle: "long" }}
    ${MustTestLocales.frFR} | ${{ dateStyle: "short" }}
    ${MustTestLocales.esES} | ${{ dateStyle: "long" }}
    ${MustTestLocales.esES} | ${{ dateStyle: "short" }}
    ${MustTestLocales.itIT} | ${{ dateStyle: "long" }}
    ${MustTestLocales.itIT} | ${{ dateStyle: "short" }}
    ${MustTestLocales.ptPT} | ${{ dateStyle: "long" }}
    ${MustTestLocales.ptPT} | ${{ dateStyle: "short" }}
    ${MustTestLocales.svSE} | ${{ dateStyle: "long" }}
    ${MustTestLocales.isIS} | ${{ dateStyle: "long" }}
    ${MustTestLocales.isIS} | ${{ dateStyle: "short" }}
    ${MustTestLocales.zhCN} | ${{ dateStyle: "long" }}
    ${MustTestLocales.zhCN} | ${{ dateStyle: "short" }}
    ${MustTestLocales.zhTW} | ${{ dateStyle: "long" }}
    ${MustTestLocales.zhTW} | ${{ dateStyle: "short" }}
    ${MustTestLocales.jaJP} | ${{ dateStyle: "long" }}
    ${MustTestLocales.jaJP} | ${{ dateStyle: "short" }}
    ${MustTestLocales.koKR} | ${{ dateStyle: "long" }}
    ${MustTestLocales.koKR} | ${{ dateStyle: "short" }}
    ${MustTestLocales.arSA} | ${{ dateStyle: "long" }}
    ${MustTestLocales.arSA} | ${{ dateStyle: "short" }}
    ${MustTestLocales.heIL} | ${{ dateStyle: "long" }}
    ${MustTestLocales.heIL} | ${{ dateStyle: "short" }}
    ${MustTestLocales.ruRU} | ${{ dateStyle: "long" }}
    ${MustTestLocales.ruRU} | ${{ dateStyle: "short" }}
    ${MustTestLocales.trTR} | ${{ dateStyle: "long" }}
    ${MustTestLocales.trTR} | ${{ dateStyle: "short" }}
  `(
    "formats a valid date range for locale $locale with options $options in the host's wording",
    ({ locale, options }) => {
      const { start, end } =
        rangeByLocale[locale as keyof typeof rangeByLocale];
      expect(formatDateRange(start, end, locale, options)).toBe(
        hostPlainRangeText(locale, options, start, end),
      );
    },
  );

  // The five locales added to the matrix: exact CLDR 48 text. fa-IR and th-TH print their default
  // calendar (Persian 1402-11-14 to 1402-11-16, Buddhist 2567), ar-EG prints Arabic-Indic digits,
  // fi-FI elides the shared month and year ("3. - 5. helmikuuta 2024"), pt-BR is the Brazilian
  // wording beside pt-PT. Range separators are copied from the engine (CLDR intervalFormats).
  it.each`
    locale                  | options                   | expected
    ${MustTestLocales.faIR} | ${{ dateStyle: "long" }}  | ${"\u06f1\u06f4 \u062a\u0627 \u06f1\u06f6 \u0628\u0647\u0645\u0646 \u06f1\u06f4\u06f0\u06f2"}
    ${MustTestLocales.faIR} | ${{ dateStyle: "short" }} | ${"\u06f1\u06f4\u06f0\u06f2/\u06f1\u06f1/\u06f1\u06f4 \u062a\u0627 \u06f1\u06f4\u06f0\u06f2/\u06f1\u06f1/\u06f1\u06f6"}
    ${MustTestLocales.thTH} | ${{ dateStyle: "long" }}  | ${"3-5 \u0e01\u0e38\u0e21\u0e20\u0e32\u0e1e\u0e31\u0e19\u0e18\u0e4c 2567"}
    ${MustTestLocales.thTH} | ${{ dateStyle: "short" }} | ${"3-5/2/67"}
    ${MustTestLocales.arEG} | ${{ dateStyle: "long" }}  | ${"\u0663-\u0665 \u0641\u0628\u0631\u0627\u064a\u0631 \u0662\u0660\u0662\u0664"}
    ${MustTestLocales.arEG} | ${{ dateStyle: "short" }} | ${"\u0663/\u0662/\u0662\u0660\u0662\u0664 - \u0665/\u0662/\u0662\u0660\u0662\u0664"}
    ${MustTestLocales.fiFI} | ${{ dateStyle: "long" }}  | ${"3. - 5. helmikuuta 2024"}
    ${MustTestLocales.fiFI} | ${{ dateStyle: "short" }} | ${"3. - 5.2.2024"}
    ${MustTestLocales.ptBR} | ${{ dateStyle: "long" }}  | ${"3 - 5 de fevereiro de 2024"}
    ${MustTestLocales.ptBR} | ${{ dateStyle: "short" }} | ${"03/02/2024 - 05/02/2024"}
    ${MustTestLocales.hyAM} | ${{ dateStyle: "long" }}  | ${"03-05 փետրվարի, 2024 թ."}
    ${MustTestLocales.viVN} | ${{ dateStyle: "long" }}  | ${"3 - 5 tháng 2, 2024"}
    ${MustTestLocales.myMM} | ${{ dateStyle: "long" }}  | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ - ၅"}
    ${MustTestLocales.loLA} | ${{ dateStyle: "long" }}  | ${"3/02/2024 - 5/02/2024"}
    ${MustTestLocales.kmKH} | ${{ dateStyle: "long" }}  | ${"3 - 5 កុម្ភៈ 2024"}
    ${MustTestLocales.bnBD} | ${{ dateStyle: "long" }}  | ${"৩-৫ ফেব্রুয়ারি, ২০২৪"}
    ${MustTestLocales.hiIN} | ${{ dateStyle: "long" }}  | ${"3-5 फ़रवरी 2024"}
    ${MustTestLocales.neNP} | ${{ dateStyle: "long" }}  | ${"२०२४ फेब्रुअरी ३-५"}
    ${MustTestLocales.guIN} | ${{ dateStyle: "long" }}  | ${"3-5 ફેબ્રુઆરી, 2024"}
    ${MustTestLocales.paIN} | ${{ dateStyle: "long" }}  | ${"3-5 ਫ਼ਰਵਰੀ 2024"}
    ${MustTestLocales.jvID} | ${{ dateStyle: "long" }}  | ${"3 - 5 Februari 2024"}
    ${MustTestLocales.hyAM} | ${{ dateStyle: "short" }} | ${"03.02.24 - 05.02.24"}
    ${MustTestLocales.viVN} | ${{ dateStyle: "short" }} | ${"3/2/24 - 5/2/24"}
    ${MustTestLocales.myMM} | ${{ dateStyle: "short" }} | ${"၃/၂/၂၄ - ၅/၂/၂၄"}
    ${MustTestLocales.loLA} | ${{ dateStyle: "short" }} | ${"03/02/2024 - 05/02/2024"}
    ${MustTestLocales.kmKH} | ${{ dateStyle: "short" }} | ${"3/2/24 - 5/2/24"}
    ${MustTestLocales.boCN} | ${{ dateStyle: "long" }}  | ${"2024 ཟླ་བ་གཉིས་པ 3-5"}
    ${MustTestLocales.boIN} | ${{ dateStyle: "long" }}  | ${"2024 ཟླ་བ་གཉིས་པ 3-5"}
    ${MustTestLocales.boCN} | ${{ dateStyle: "short" }} | ${"2024-02-03 - 2024-02-05"}
    ${MustTestLocales.boIN} | ${{ dateStyle: "short" }} | ${"2024-02-03 - 2024-02-05"}
    ${MustTestLocales.bnBD} | ${{ dateStyle: "short" }} | ${"৩/২/২৪ - ৫/২/২৪"}
    ${MustTestLocales.msMY} | ${{ dateStyle: "long" }}  | ${"3-5 Februari 2024"}
    ${MustTestLocales.msMY} | ${{ dateStyle: "short" }} | ${"3/2/24 - 5/2/24"}
    ${MustTestLocales.idID} | ${{ dateStyle: "long" }}  | ${"3-5 Februari 2024"}
    ${MustTestLocales.idID} | ${{ dateStyle: "short" }} | ${"3/2/24 - 5/2/24"}
    ${MustTestLocales.hiIN} | ${{ dateStyle: "short" }} | ${"3/2/24 - 5/2/24"}
    ${MustTestLocales.neNP} | ${{ dateStyle: "short" }} | ${"२४-०२-०३ - २४-०२-०५"}
    ${MustTestLocales.guIN} | ${{ dateStyle: "short" }} | ${"3/2/24 - 5/2/24"}
    ${MustTestLocales.paIN} | ${{ dateStyle: "short" }} | ${"3/2/24 - 5/2/24"}
    ${MustTestLocales.jvID} | ${{ dateStyle: "short" }} | ${"03-02-2024 - 05-02-2024"}
  `(
    "formats a valid date range for locale $locale with options $options to $expected",
    ({ locale, options, expected }) => {
      const { start, end } =
        rangeByLocale[locale as keyof typeof rangeByLocale];
      expect(formatDateRange(start, end, locale, options)).toBe(expected);
    },
  );

  // en-GB long and sv-SE short — ICU 77 (CLDR 47) renders the digit-adjacent en dash with no
  // surrounding space ("3-5"/"...03-05"); ICU 78 (CLDR 48) inserts a space around it ("3 -
  // 5"/"...03 - 05"). Both are the same range, just a CLDR range-separator spacing revision.
  it("formats a valid date range for en-GB with dateStyle long as one of the known ICU variants", () => {
    const { start, end } = rangeByLocale[MustTestLocales.enGB];
    expectOneOfIcu(
      formatDateRange(start, end, MustTestLocales.enGB, { dateStyle: "long" }),
      oneOfIcu(
        normalizeDateTime("3-5 February 2024"),
        normalizeDateTime("3 - 5 February 2024"),
      ),
    );
  });

  it("formats a valid date range for sv-SE with dateStyle short as one of the known ICU variants", () => {
    const { start, end } = rangeByLocale[MustTestLocales.svSE];
    expectOneOfIcu(
      formatDateRange(start, end, MustTestLocales.svSE, {
        dateStyle: "short",
      }),
      oneOfIcu(
        normalizeDateTime("2024-02-03-05"),
        normalizeDateTime("2024-02-03 - 05"),
      ),
    );
  });

  it.each`
    scenario        | start           | end             | expected
    ${"same-day"}   | ${"2024-02-03"} | ${"2024-02-03"} | ${"February 3, 2024"}
    ${"same-month"} | ${"2024-02-03"} | ${"2024-02-10"} | ${"February 3 – 10, 2024"}
    ${"same-year"}  | ${"2024-02-03"} | ${"2024-06-10"} | ${"February 3 – June 10, 2024"}
    ${"cross-year"} | ${"2024-11-03"} | ${"2025-02-10"} | ${"November 3, 2024 – February 10, 2025"}
    ${"reversed"}   | ${"2024-02-10"} | ${"2024-02-03"} | ${"February 10 – 3, 2024"}
  `(
    "collapses/elides correctly for a $scenario range ($start -> $end)",
    ({ start, end, expected }) => {
      expect(
        formatDateRange(start, end, MustTestLocales.enUS, {
          dateStyle: "long",
        }),
      ).toBe(normalizeDateTime(expected));
    },
  );

  it.each`
    start           | end             | label
    ${"invalid"}    | ${"2024-02-05"} | ${"'invalid'"}
    ${"2024-02-03"} | ${"invalid"}    | ${"'2024-02-03'"}
    ${"invalid"}    | ${"invalid"}    | ${"'invalid'"}
    ${"2024-02-30"} | ${"2024-02-05"} | ${"'2024-02-30'"}
    ${""}           | ${"2024-02-05"} | ${"''"}
    ${null}         | ${"2024-02-05"} | ${"null"}
    ${undefined}    | ${"2024-02-05"} | ${"undefined"}
    ${123}          | ${"2024-02-05"} | ${"123"}
  `(
    "returns empty string when either endpoint is invalid or non-string: $label -> $end",
    ({ start, end }) => {
      expect(formatDateRange(start as never, end, MustTestLocales.enUS)).toBe(
        "",
      );
    },
  );

  // Temporal ECMA-402 PlainDate format (GetDateTimeFormat ~date~, ~date~,
  // inherit ~relevant~): `timeZoneName` is not inherited and the defaults
  // apply; a `timeStyle` alone leaves no PlainDate format (TypeError).
  // Expected values: native Intl.DateTimeFormat#formatRange at UTC with the
  // adjusted options.
  it.each`
    locale                  | options                      | expected                    | reason
    ${MustTestLocales.jaJP} | ${{ timeZoneName: "short" }} | ${"2024/02/03～2024/03/05"} | ${"timeZoneName is not inherited, defaults apply"}
    ${MustTestLocales.enUS} | ${{ timeStyle: "short" }}    | ${""}                       | ${"timeStyle alone: no PlainDate format"}
  `(
    "formats 2024-02-03 to 2024-03-05 in $locale with $options to '$expected' ($reason)",
    ({ locale, options, expected }) => {
      expect(formatDateRange("2024-02-03", "2024-03-05", locale, options)).toBe(
        expected,
      );
    },
  );

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"3–5 février 2024"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatDateRange("2024-02-03", "2024-02-05", locale, {
        dateStyle: "long",
      }),
    ).toBe(normalizeDateTime(expected));
  });
});

// Plan #14: ECMA-402 CoerceOptionsToObject throws TypeError for null options and wraps any other
// primitive with ToObject, which carries no formatting fields, so a string or number formats with
// the defaults. Expected strings from native Chromium 153 (`toLocaleString("en-US", 1)` and
// `new Intl.DateTimeFormat("en-US", null)`, which throws); the en dash is written as `-`, as GMT normalizes
// every formatted string (internal/normalizeDateTime).
describe("formatDateRange with primitive options", () => {
  it.each`
    options   | expected
    ${null}   | ${""}
    ${"long"} | ${"2/3/2024 - 2/5/2024"}
    ${1}      | ${"2/3/2024 - 2/5/2024"}
  `("returns '$expected' for options $options", ({ options, expected }) => {
    expect(
      formatDateRange(
        "2024-02-03",
        "2024-02-05",
        MustTestLocales.enUS,
        options as never,
      ),
    ).toBe(expected);
  });
});

// ECMA-402 GetOption step 1 is Get(options, property), which follows the prototype chain, so an
// inherited option is read exactly as the same option held as an own property. Here the date is 15
// March 2024, a Friday, so dateStyle "full" in en-US names the weekday.
describe("formatDateRange with inherited options", () => {
  it.each`
    label          | options
    ${"own"}       | ${{ dateStyle: "full" }}
    ${"inherited"} | ${Object.create({ dateStyle: "full" })}
  `(
    "formats with $label options { dateStyle: 'full' }, an inherited option being read like an own one",
    ({ options }) => {
      expect(
        formatDateRange("2024-03-15", "2024-03-17", "en-US", options),
      ).toBe("Friday, March 15 - Sunday, March 17, 2024");
    },
  );
});

// ECMA-402 GetOption would turn an object option into its ToString. A function accepts a
// string for a string option and nothing else, so it returns its sentinel and the caller's
// toString() is never run.
describe("formatDateRange with an option that is an object", () => {
  it("returns the sentinel for month given as an object, and never calls its toString()", () => {
    let coercions = 0;
    const month = {
      toString() {
        coercions += 1;
        return coercions === 1 ? "long" : "narrow";
      },
    };
    const out = formatDateRange("2024-03-15", "2024-03-17", "en-US", {
      month,
      day: "numeric",
    } as never);
    expect({ out, coercions }).toEqual({ out: "", coercions: 0 });
  });

  // D25: before 1873-01-01 the japanese calendar uses the Gregorian eras (Intl era/monthCode
  // Table 2), so the range reads as the `-u-ca-gregory` twin does: a range keeps the era name
  // at the era width (long and short 西暦, narrow AD), written once for the shared era.
  it.each`
    era         | expected
    ${"long"}   | ${"西暦1700/07/10～1700/07/12"}
    ${"short"}  | ${"西暦1700/07/10～1700/07/12"}
    ${"narrow"} | ${"AD1700/07/10～1700/07/12"}
  `(
    "prints the Gregorian era at width $era in a ja japanese range before 1873: $expected",
    ({ era, expected }) => {
      expect(
        formatDateRange("1700-07-10", "1700-07-12", "ja-u-ca-japanese", {
          era,
          year: "numeric",
          month: "short",
          day: "numeric",
        } as Intl.DateTimeFormatOptions),
      ).toBe(expected);
    },
  );
});

// On a right-to-left page UAX #9 W4 shows "3-5" backwards, so these locales space the dash.
describe("formatDateRange in a right-to-left locale", () => {
  it.each`
    locale     | expected
    ${"he-IL"} | ${"3 - 5 \u05D1\u05E4\u05D1\u05E8\u05D5\u05D0\u05E8 2024"}
    ${"ar-AE"} | ${"3 - 5 \u0641\u0628\u0631\u0627\u064A\u0631 2024"}
    ${"de-DE"} | ${"3. - 5. Februar 2024"}
  `(
    "writes the date range for $locale as $expected",
    ({ locale, expected }) => {
      expect(
        formatDateRange("2024-02-03", "2024-02-05", locale, {
          dateStyle: "long",
        }),
      ).toBe(expected);
    },
  );
});
