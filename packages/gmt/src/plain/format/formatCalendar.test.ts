import { normalizeDateTime } from "../../internal";
import { Temporal } from "../../internal/temporal";
import {
  MustTestLocales,
  expectDateTimeEqual,
  expectOneOfIcu,
  viNgayVariants,
} from "../../test";
import { mockTemporalNowPlainDateTimeISOThrow } from "../../test/mocks";
import { formatCalendar } from "./formatCalendar";

const REF = "2024-03-15T09:00:00";

describe("formatCalendar", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ---------------------------------------------------------------------------
  // ±1 and 0 permutations (today/tomorrow/yesterday)
  // ---------------------------------------------------------------------------
  describe("±1 and 0 permutations", () => {
    it.each`
      value                    | expected
      ${"2024-03-15T14:30:00"} | ${"today at 2:30 PM"}
      ${"2024-03-16T14:30:00"} | ${"tomorrow at 2:30 PM"}
      ${"2024-03-14T14:30:00"} | ${"yesterday at 2:30 PM"}
    `("formats $value relative to REF as $expected", ({ value, expected }) => {
      expect(
        formatCalendar(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // within-the-last-week / within-the-next-week (±2..6 days)
  // ---------------------------------------------------------------------------
  describe("within-the-last-week / within-the-next-week", () => {
    it.each`
      value                    | expected
      ${"2024-03-18T14:30:00"} | ${"in 3 days at 2:30 PM"}
      ${"2024-03-12T14:30:00"} | ${"3 days ago at 2:30 PM"}
      ${"2024-03-21T14:30:00"} | ${"in 6 days at 2:30 PM"}
      ${"2024-03-09T14:30:00"} | ${"6 days ago at 2:30 PM"}
    `("formats $value relative to REF as $expected", ({ value, expected }) => {
      expect(
        formatCalendar(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // Beyond the ±6-day threshold — absolute fallback, no relative wording
  // ---------------------------------------------------------------------------
  describe("beyond threshold — absolute fallback", () => {
    it.each`
      value                    | expected
      ${"2024-03-22T14:30:00"} | ${"March 22, 2024 at 2:30 PM"}
      ${"2024-03-08T14:30:00"} | ${"March 8, 2024 at 2:30 PM"}
      ${"2023-03-15T14:30:00"} | ${"March 15, 2023 at 2:30 PM"}
      ${"2025-03-15T14:30:00"} | ${"March 15, 2025 at 2:30 PM"}
    `("formats $value relative to REF as $expected", ({ value, expected }) => {
      expect(
        formatCalendar(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });

    it("the boundary sits at exactly 7 days: 6 days stays relative, 7 flips to absolute", () => {
      expect(
        formatCalendar("2024-03-21T14:30:00", MustTestLocales.enUS, {
          reference: REF,
        }),
      ).toBe("in 6 days at 2:30 PM");
      expect(
        formatCalendar("2024-03-22T14:30:00", MustTestLocales.enUS, {
          reference: REF,
        }),
      ).toBe("March 22, 2024 at 2:30 PM");
    });
  });

  // ---------------------------------------------------------------------------
  // Per-locale coverage — locale matrix, "tomorrow" case
  // ---------------------------------------------------------------------------
  describe("locale matrix", () => {
    it.each`
      locale                  | expected
      ${MustTestLocales.enUS} | ${"tomorrow at 2:30 PM"}
      ${MustTestLocales.enGB} | ${"tomorrow at 14:30"}
      ${MustTestLocales.deDE} | ${"morgen um 14:30"}
      ${MustTestLocales.frFR} | ${"demain à 14:30"}
      ${MustTestLocales.esES} | ${"mañana, 14:30"}
      ${MustTestLocales.itIT} | ${"domani alle ore 14:30"}
      ${MustTestLocales.ptPT} | ${"amanhã às 14:30"}
      ${MustTestLocales.svSE} | ${"i morgon kl. 14:30"}
      ${MustTestLocales.isIS} | ${"á morgun kl. 14:30"}
      ${MustTestLocales.zhCN} | ${"明天 14:30"}
      ${MustTestLocales.zhTW} | ${"明天 下午2:30"}
      ${MustTestLocales.jaJP} | ${"明日 14:30"}
      ${MustTestLocales.koKR} | ${"내일 오후 2:30"}
      ${MustTestLocales.arSA} | ${"غدًا في ٢:٣٠ م"}
      ${MustTestLocales.heIL} | ${"מחר בשעה 14:30"}
      ${MustTestLocales.ruRU} | ${"завтра в 14:30"}
      ${MustTestLocales.trTR} | ${"yarın 14:30"}
      ${MustTestLocales.faIR} | ${"\u0641\u0631\u062f\u0627 \u0633\u0627\u0639\u062a \u06f1\u06f4:\u06f3\u06f0"}
      ${MustTestLocales.thTH} | ${"\u0e1e\u0e23\u0e38\u0e48\u0e07\u0e19\u0e35\u0e49 \u0e40\u0e27\u0e25\u0e32 14:30"}
      ${MustTestLocales.arEG} | ${"\u063a\u062f\u064b\u0627 \u0641\u064a \u0662:\u0663\u0660 \u0645"}
      ${MustTestLocales.fiFI} | ${"huomenna klo 14.30"}
      ${MustTestLocales.ptBR} | ${"amanh\u00e3 \u00e0s 14:30"}
      ${MustTestLocales.hyAM} | ${"վաղը, 14:30"}
      ${MustTestLocales.viVN} | ${"lúc 14:30 Ngày mai"}
      ${MustTestLocales.myMM} | ${"မနက်ဖြန် ၁၄:၃၀"}
      ${MustTestLocales.loLA} | ${"ມື້ອື່ນ, 14:30"}
      ${MustTestLocales.kmKH} | ${"ថ្ងៃស្អែក នៅម៉ោង 2:30 PM"}
      ${MustTestLocales.boCN} | ${"སང་ཉིན་ 14:30"}
      ${MustTestLocales.boIN} | ${"སང་ཉིན་ 2:30 ཕྱི་དྲོ་"}
      ${MustTestLocales.bnBD} | ${"আগামীকাল এ ২:৩০ PM"}
      ${MustTestLocales.msMY} | ${"esok pada 2:30 PTG"}
      ${MustTestLocales.idID} | ${"besok pukul 14.30"}
      ${MustTestLocales.hiIN} | ${"कल को 2:30 pm बजे"}
      ${MustTestLocales.neNP} | ${"भोलि: १४:३०"}
      ${MustTestLocales.guIN} | ${"આવતીકાલે 02:30 PM"}
      ${MustTestLocales.paIN} | ${"ਭਲਕੇ 2:30 PM"}
      ${MustTestLocales.jvID} | ${"sesuk ing 14:30"}
    `("formats tomorrow for $locale as $expected", ({ locale, expected }) => {
      expectDateTimeEqual(
        formatCalendar("2024-03-16T14:30:00", locale, { reference: REF }),
        expected,
      );
    });

    it.each`
      locale                  | expected
      ${MustTestLocales.enUS} | ${"March 22, 2024 at 2:30 PM"}
      ${MustTestLocales.deDE} | ${"22. März 2024 um 14:30"}
      ${MustTestLocales.frFR} | ${"22 mars 2024 à 14:30"}
      ${MustTestLocales.arSA} | ${"٢٢ مارس ٢٠٢٤ في ٢:٣٠ م"}
      ${MustTestLocales.ruRU} | ${"22 марта 2024 г. в 14:30"}
      ${MustTestLocales.trTR} | ${"22 Mart 2024 14:30"}
      ${MustTestLocales.faIR} | ${"\u06f3 \u0641\u0631\u0648\u0631\u062f\u06cc\u0646 \u06f1\u06f4\u06f0\u06f3 \u0633\u0627\u0639\u062a \u06f1\u06f4:\u06f3\u06f0"}
      ${MustTestLocales.thTH} | ${"22 \u0e21\u0e35\u0e19\u0e32\u0e04\u0e21 2567 \u0e40\u0e27\u0e25\u0e32 14:30"}
      ${MustTestLocales.arEG} | ${"\u0662\u0662 \u0645\u0627\u0631\u0633 \u0662\u0660\u0662\u0664 \u0641\u064a \u0662:\u0663\u0660 \u0645"}
      ${MustTestLocales.fiFI} | ${"22. maaliskuuta 2024 klo 14.30"}
      ${MustTestLocales.ptBR} | ${"22 de mar\u00e7o de 2024 \u00e0s 14:30"}
      ${MustTestLocales.hyAM} | ${"22 մարտի, 2024 թ., 14:30"}
      ${MustTestLocales.viVN} | ${"lúc 14:30 22 tháng 3, 2024"}
      ${MustTestLocales.myMM} | ${"၂၀၂၄ မတ် ၂၂ ၁၄:၃၀"}
      ${MustTestLocales.loLA} | ${"22 ມີນາ 2024, 14:30"}
      ${MustTestLocales.kmKH} | ${"22 មីនា 2024 នៅម៉ោង 2:30 PM"}
      ${MustTestLocales.boCN} | ${"སྤྱི་ལོ་2024 ཟླ་བ་གསུམ་པའི་ཚེས་22 14:30"}
      ${MustTestLocales.boIN} | ${"སྤྱི་ལོ་2024 ཟླ་བ་གསུམ་པའི་ཚེས་22 2:30 ཕྱི་དྲོ་"}
      ${MustTestLocales.bnBD} | ${"২২ মার্চ, ২০২৪ এ ২:৩০ PM"}
      ${MustTestLocales.msMY} | ${"22 Mac 2024 pada 2:30 PTG"}
      ${MustTestLocales.idID} | ${"22 Maret 2024 pukul 14.30"}
      ${MustTestLocales.hiIN} | ${"22 मार्च 2024 को 2:30 pm बजे"}
      ${MustTestLocales.neNP} | ${"२०२४ मार्च २२: १४:३०"}
      ${MustTestLocales.guIN} | ${"22 માર્ચ, 2024 02:30 PM"}
      ${MustTestLocales.paIN} | ${"22 ਮਾਰਚ 2024 2:30 PM"}
      ${MustTestLocales.jvID} | ${"22 Maret 2024 ing 14:30"}
    `(
      "beyond-threshold absolute fallback for $locale as $expected",
      ({ locale, expected }) => {
        expectOneOfIcu(
          formatCalendar("2024-03-22T14:30:00", locale, { reference: REF }),
          viNgayVariants(expected),
        );
      },
    );
  });

  // ---------------------------------------------------------------------------
  // Connector is never a hardcoded English word — proven per Definition of
  // Done, not just asserted by construction. ru-RU is included specifically
  // because its combined Intl pattern fuses a date-side suffix (" г.") into
  // the same literal as the real connector (" в ") — see
  // internal/joinDateTimeConnector.ts.
  // ---------------------------------------------------------------------------
  describe("connector is locale-native, not hardcoded English", () => {
    it.each`
      locale                  | mustContain
      ${MustTestLocales.deDE} | ${"um"}
      ${MustTestLocales.frFR} | ${"à"}
      ${MustTestLocales.itIT} | ${"alle ore"}
      ${MustTestLocales.ptPT} | ${"às"}
      ${MustTestLocales.svSE} | ${"kl."}
      ${MustTestLocales.arSA} | ${"في"}
      ${MustTestLocales.heIL} | ${"בשעה"}
      ${MustTestLocales.ruRU} | ${"в"}
      ${MustTestLocales.faIR} | ${"ساعت"}
      ${MustTestLocales.thTH} | ${"เวลา"}
      ${MustTestLocales.arEG} | ${"في"}
      ${MustTestLocales.fiFI} | ${"klo"}
      ${MustTestLocales.ptBR} | ${"às"}
      ${MustTestLocales.hyAM} | ${", "}
      ${MustTestLocales.viVN} | ${"lúc "}
      ${MustTestLocales.myMM} | ${" "}
      ${MustTestLocales.loLA} | ${","}
      ${MustTestLocales.kmKH} | ${"នៅ"}
      ${MustTestLocales.boCN} | ${" "}
      ${MustTestLocales.boIN} | ${" "}
      ${MustTestLocales.bnBD} | ${"এ"}
      ${MustTestLocales.msMY} | ${"pada"}
      ${MustTestLocales.idID} | ${"pukul"}
      ${MustTestLocales.hiIN} | ${"को"}
      ${MustTestLocales.neNP} | ${":"}
      ${MustTestLocales.guIN} | ${" "}
      ${MustTestLocales.paIN} | ${" "}
      ${MustTestLocales.jvID} | ${"ing"}
    `(
      "$locale's connector contains '$mustContain', not English 'at'",
      ({ locale, mustContain }) => {
        const out = formatCalendar("2024-03-16T14:30:00", locale, {
          reference: REF,
        });
        expect(out).toContain(mustContain);
        expect(out).not.toMatch(/\bat\b/);
      },
    );

    it("ru-RU strips the date-side ' г.' suffix out of the connector rather than leaking it", () => {
      expect(
        formatCalendar("2024-03-16T14:30:00", MustTestLocales.ruRU, {
          reference: REF,
        }),
      ).not.toContain("г.");
    });
  });

  // ---------------------------------------------------------------------------
  // timeStyle option
  // ---------------------------------------------------------------------------
  describe("timeStyle option", () => {
    it.each`
      timeStyle    | expected
      ${undefined} | ${"tomorrow at 2:30 PM"}
      ${"short"}   | ${"tomorrow at 2:30 PM"}
      ${"medium"}  | ${"tomorrow at 2:30:00 PM"}
    `(
      "timeStyle:$timeStyle formats tomorrow as $expected",
      ({ timeStyle, expected }) => {
        expect(
          formatCalendar("2024-03-16T14:30:00", MustTestLocales.enUS, {
            reference: REF,
            timeStyle,
          }),
        ).toBe(expected);
      },
    );

    // A plain date-time has no zone: Temporal's [[TemporalPlainDateTimeFormat]]
    // is AdjustDateTimeStyleFormat(…) without timeZoneName, so "long"/"full"
    // (outside the type, reachable from JS) keep hour, minute and second and
    // drop the zone — the locale's medium time format.
    it.each`
      timeStyle | locale                  | value                    | expected
      ${"long"} | ${MustTestLocales.enUS} | ${"2024-03-16T14:30:00"} | ${"tomorrow at 2:30:00 PM"}
      ${"full"} | ${MustTestLocales.enUS} | ${"2024-03-16T14:30:00"} | ${"tomorrow at 2:30:00 PM"}
      ${"long"} | ${MustTestLocales.enUS} | ${"2024-03-22T14:30:00"} | ${"March 22, 2024 at 2:30:00 PM"}
      ${"full"} | ${MustTestLocales.enUS} | ${"2024-03-22T14:30:00"} | ${"March 22, 2024 at 2:30:00 PM"}
      ${"full"} | ${MustTestLocales.zhCN} | ${"2024-03-22T14:30:00"} | ${"2024年3月22日 14:30:00"}
    `(
      "timeStyle:$timeStyle for $locale $value prints no zone name: $expected",
      ({ timeStyle, locale, value, expected }) => {
        expect(
          formatCalendar(value, locale, {
            reference: REF,
            timeStyle: timeStyle as never,
          }),
        ).toBe(expected);
      },
    );

    // ECMA-402 GetOption would convert an object with ToString, but timeStyle is
    // typed as a string: a String object, a toString object or a symbol is
    // invalid input and returns the sentinel (CORE-113).
    it.each`
      timeStyle                      | shape                      | expected
      ${new String("long")}          | ${"String object long"}    | ${""}
      ${new String("full")}          | ${"String object full"}    | ${""}
      ${new String("medium")}        | ${"String object medium"}  | ${""}
      ${{ toString: () => "full" }}  | ${"toString object full"}  | ${""}
      ${{ toString: () => "short" }} | ${"toString object short"} | ${""}
      ${Symbol("short")}             | ${"Symbol short"}          | ${""}
    `(
      "timeStyle given as $shape formats tomorrow as '$expected'",
      ({ timeStyle, expected }) => {
        expect(
          formatCalendar("2024-03-16T14:30:00", MustTestLocales.enUS, {
            reference: REF,
            timeStyle: timeStyle as never,
          }),
        ).toBe(expected);
      },
    );

    it("defaults to 'short' when timeStyle is omitted (matches explicit 'short')", () => {
      const omitted = formatCalendar(
        "2024-03-16T14:30:00",
        MustTestLocales.enUS,
        { reference: REF },
      );
      const explicit = formatCalendar(
        "2024-03-16T14:30:00",
        MustTestLocales.enUS,
        { reference: REF, timeStyle: "short" },
      );
      expect(omitted).toBe(explicit);
    });
  });

  // ---------------------------------------------------------------------------
  // reference option
  // ---------------------------------------------------------------------------
  describe("reference option", () => {
    it("defaults to 'now' when reference is omitted", () => {
      vi.spyOn(Temporal.Now, "plainDateTimeISO").mockReturnValue(
        Temporal.PlainDateTime.from(REF),
      );
      expect(formatCalendar("2024-03-16T14:30:00", MustTestLocales.enUS)).toBe(
        "tomorrow at 2:30 PM",
      );
    });

    it("returns '' when reference is provided but invalid", () => {
      expect(
        formatCalendar("2024-03-16T14:30:00", MustTestLocales.enUS, {
          reference: "not-a-date",
        }),
      ).toBe("");
    });

    it("returns '' when reference is an empty string", () => {
      expect(
        formatCalendar("2024-03-16T14:30:00", MustTestLocales.enUS, {
          reference: "",
        }),
      ).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // Invalid inputs — must return ""
  // ---------------------------------------------------------------------------
  describe("invalid inputs", () => {
    it.each`
      value                    | label
      ${""}                    | ${"''"}
      ${"not-a-date"}          | ${"'not-a-date'"}
      ${"2024-13-01T14:30:00"} | ${"'2024-13-01T14:30:00'"}
      ${"2024-02-30T14:30:00"} | ${"'2024-02-30T14:30:00'"}
      ${"2024-03-15"}          | ${"'2024-03-15'"}
      ${null}                  | ${"null"}
      ${undefined}             | ${"undefined"}
      ${42}                    | ${"42"}
      ${true}                  | ${"true"}
    `("returns '' for invalid value $label", ({ value }) => {
      expect(formatCalendar(value as never, MustTestLocales.enUS)).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // Temporal failures — internal errors must not throw, must return ""
  // ---------------------------------------------------------------------------
  describe("Temporal failures", () => {
    it("returns '' when Temporal.Now.plainDateTimeISO throws (no reference provided)", () => {
      mockTemporalNowPlainDateTimeISOThrow();
      expect(formatCalendar("2024-03-16T14:30:00", MustTestLocales.enUS)).toBe(
        "",
      );
    });
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"demain à 14:30"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatCalendar("2024-03-16T14:30:00", locale, {
        reference: "2024-03-15T09:00:00",
      }),
    ).toBe(normalizeDateTime(expected));
  });
});

// Plan #14: options must be an object or omitted, as Temporal's GetOptionsObject requires (native
// Chromium 153 `Temporal.PlainDate.from("2024-02-03", null)`, `"x"` and `1` all throw TypeError), so
// null and every other non-object is invalid input.
describe("formatCalendar with non-object options", () => {
  it.each`
    options
    ${null}
    ${"long"}
    ${1}
  `("returns an empty string for options $options", ({ options }) => {
    expect(
      formatCalendar(
        "2024-03-12T10:00:00",
        MustTestLocales.enUS,
        options as never,
      ),
    ).toBe("");
  });
});
