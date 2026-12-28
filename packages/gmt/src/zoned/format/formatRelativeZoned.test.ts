import { MustTestLocales } from "../../test";
import { mockTemporalNowZonedDateTimeISOThrow } from "../../test/mocks";
import {
  formatRelativeZoned,
  type FormatRelativeZonedOptions,
} from "./formatRelativeZoned";

// All tests use a fixed reference so output is deterministic regardless of
// when the suite runs. 2024-02-29T00:00:00+00:00[UTC] = leap day midnight UTC.
const REF = "2024-02-29T00:00:00+00:00[UTC]";
// Same instant as a plain UTC ISO string — used to test UTC-string references.
const REF_UTC = "2024-02-29T00:00:00Z";
// Same instant as a unix epoch milliseconds — used to test numeric references.
const REF_MS = 1709164800000;

describe("formatRelativeZoned", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // ---------------------------------------------------------------------------
  // Auto unit selection
  // The function picks second/minute/hour/day based on the magnitude of the
  // difference. Values are in UTC zone for clarity.
  // ---------------------------------------------------------------------------
  describe("auto unit selection", () => {
    it.each`
      value                               | expected
      ${"2024-02-28T23:59:30+00:00[UTC]"} | ${"30 seconds ago"}
      ${"2024-02-29T00:00:30+00:00[UTC]"} | ${"in 30 seconds"}
      ${"2024-02-28T23:30:00+00:00[UTC]"} | ${"30 minutes ago"}
      ${"2024-02-29T00:30:00+00:00[UTC]"} | ${"in 30 minutes"}
      ${"2024-02-28T21:00:00+00:00[UTC]"} | ${"3 hours ago"}
      ${"2024-02-29T03:00:00+00:00[UTC]"} | ${"in 3 hours"}
      ${"2024-02-26T00:00:00+00:00[UTC]"} | ${"3 days ago"}
      ${"2024-03-03T00:00:00+00:00[UTC]"} | ${"in 3 days"}
    `("formats $value relative to REF as $expected", ({ value, expected }) => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // ±1 and 0 permutations
  // Covers the "yesterday"/"tomorrow"/"now" special cases that numeric:"auto"
  // produces, and the singular vs plural boundary.
  // ---------------------------------------------------------------------------
  describe("±1 and 0 permutations", () => {
    it.each`
      value                               | expected
      ${"2024-02-29T00:00:00+00:00[UTC]"} | ${"now"}
      ${"2024-02-29T00:00:01+00:00[UTC]"} | ${"in 1 second"}
      ${"2024-02-28T23:59:59+00:00[UTC]"} | ${"1 second ago"}
      ${"2024-02-29T00:01:00+00:00[UTC]"} | ${"in 1 minute"}
      ${"2024-02-28T23:59:00+00:00[UTC]"} | ${"1 minute ago"}
      ${"2024-02-29T01:00:00+00:00[UTC]"} | ${"in 1 hour"}
      ${"2024-02-28T23:00:00+00:00[UTC]"} | ${"1 hour ago"}
      ${"2024-03-01T00:00:00+00:00[UTC]"} | ${"tomorrow"}
      ${"2024-02-28T00:00:00+00:00[UTC]"} | ${"yesterday"}
    `("formats $value (en-US, auto) as $expected", ({ value, expected }) => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // Locale coverage — 30 minutes in the past, default options
  // ---------------------------------------------------------------------------
  describe("locale coverage — 30 minutes past", () => {
    const value = "2024-02-28T23:30:00+00:00[UTC]"; // 30m before REF

    it.each`
      locale                  | expected
      ${MustTestLocales.enUS} | ${"30 minutes ago"}
      ${MustTestLocales.enGB} | ${"30 minutes ago"}
      ${MustTestLocales.deDE} | ${"vor 30 Minuten"}
      ${MustTestLocales.frFR} | ${"il y a 30 minutes"}
      ${MustTestLocales.esES} | ${"hace 30 minutos"}
      ${MustTestLocales.itIT} | ${"30 minuti fa"}
      ${MustTestLocales.ptPT} | ${"há 30 minutos"}
      ${MustTestLocales.svSE} | ${"för 30 minuter sedan"}
      ${MustTestLocales.isIS} | ${"fyrir 30 mínútum"}
      ${MustTestLocales.zhCN} | ${"30分钟前"}
      ${MustTestLocales.zhTW} | ${"30 分鐘前"}
      ${MustTestLocales.jaJP} | ${"30 分前"}
      ${MustTestLocales.koKR} | ${"30분 전"}
      ${MustTestLocales.arSA} | ${"قبل ٣٠ دقيقة"}
      ${MustTestLocales.heIL} | ${"לפני 30 דקות"}
      ${MustTestLocales.ruRU} | ${"30 минут назад"}
      ${MustTestLocales.trTR} | ${"30 dakika önce"}
      ${MustTestLocales.faIR} | ${"۳۰ دقیقه پیش"}
      ${MustTestLocales.thTH} | ${"30 นาทีที่ผ่านมา"}
      ${MustTestLocales.arEG} | ${"قبل ٣٠ دقيقة"}
      ${MustTestLocales.fiFI} | ${"30 minuuttia sitten"}
      ${MustTestLocales.ptBR} | ${"há 30 minutos"}
      ${MustTestLocales.hyAM} | ${"30 րոպե առաջ"}
      ${MustTestLocales.viVN} | ${"30 phút trước"}
      ${MustTestLocales.myMM} | ${"ပြီးခဲ့သည့် ၃၀ မိနစ်"}
      ${MustTestLocales.loLA} | ${"30 ນາທີກ່ອນ"}
      ${MustTestLocales.kmKH} | ${"30 នាទីមុន"}
      ${MustTestLocales.boCN} | ${"-30 min"}
      ${MustTestLocales.boIN} | ${"-30 min"}
      ${MustTestLocales.bnBD} | ${"৩০ মিনিট আগে"}
      ${MustTestLocales.msMY} | ${"30 minit lalu"}
      ${MustTestLocales.idID} | ${"30 menit yang lalu"}
      ${MustTestLocales.hiIN} | ${"30 मिनट पहले"}
      ${MustTestLocales.neNP} | ${"३० मिनेट पहिले"}
      ${MustTestLocales.guIN} | ${"30 મિનિટ પહેલાં"}
      ${MustTestLocales.paIN} | ${"30 ਮਿੰਟ ਪਹਿਲਾਂ"}
      ${MustTestLocales.jvID} | ${"30 menit kepungkur"}
    `("formats for $locale as $expected", ({ locale, expected }) => {
      expect(formatRelativeZoned(value, locale, { reference: REF })).toBe(
        expected,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Locale coverage — 30 minutes in the future
  // ---------------------------------------------------------------------------
  describe("locale coverage — 30 minutes future", () => {
    const value = "2024-02-29T00:30:00+00:00[UTC]"; // 30m after REF

    it.each`
      locale                  | expected
      ${MustTestLocales.enUS} | ${"in 30 minutes"}
      ${MustTestLocales.enGB} | ${"in 30 minutes"}
      ${MustTestLocales.deDE} | ${"in 30 Minuten"}
      ${MustTestLocales.frFR} | ${"dans 30 minutes"}
      ${MustTestLocales.esES} | ${"dentro de 30 minutos"}
      ${MustTestLocales.itIT} | ${"tra 30 minuti"}
      ${MustTestLocales.ptPT} | ${"dentro de 30 minutos"}
      ${MustTestLocales.svSE} | ${"om 30 minuter"}
      ${MustTestLocales.isIS} | ${"eftir 30 mínútur"}
      ${MustTestLocales.zhCN} | ${"30分钟后"}
      ${MustTestLocales.zhTW} | ${"30 分鐘後"}
      ${MustTestLocales.jaJP} | ${"30 分後"}
      ${MustTestLocales.koKR} | ${"30분 후"}
      ${MustTestLocales.arSA} | ${"خلال ٣٠ دقيقة"}
      ${MustTestLocales.heIL} | ${"בעוד 30 דקות"}
      ${MustTestLocales.ruRU} | ${"через 30 минут"}
      ${MustTestLocales.trTR} | ${"30 dakika sonra"}
      ${MustTestLocales.faIR} | ${"۳۰ دقیقه بعد"}
      ${MustTestLocales.thTH} | ${"ในอีก 30 นาที"}
      ${MustTestLocales.arEG} | ${"خلال ٣٠ دقيقة"}
      ${MustTestLocales.fiFI} | ${"30 minuutin päästä"}
      ${MustTestLocales.ptBR} | ${"em 30 minutos"}
      ${MustTestLocales.hyAM} | ${"30 րոպեից"}
      ${MustTestLocales.viVN} | ${"sau 30 phút nữa"}
      ${MustTestLocales.myMM} | ${"၃၀ မိနစ်အတွင်း"}
      ${MustTestLocales.loLA} | ${"ໃນອີກ 30 ນາທີ"}
      ${MustTestLocales.kmKH} | ${"30 នាទីទៀត"}
      ${MustTestLocales.boCN} | ${"+30 min"}
      ${MustTestLocales.boIN} | ${"+30 min"}
      ${MustTestLocales.bnBD} | ${"৩০ মিনিটে"}
      ${MustTestLocales.msMY} | ${"dalam 30 minit"}
      ${MustTestLocales.idID} | ${"dalam 30 menit"}
      ${MustTestLocales.hiIN} | ${"30 मिनट में"}
      ${MustTestLocales.neNP} | ${"३० मिनेटमा"}
      ${MustTestLocales.guIN} | ${"30 મિનિટમાં"}
      ${MustTestLocales.paIN} | ${"30 ਮਿੰਟਾਂ ਵਿੱਚ"}
      ${MustTestLocales.jvID} | ${"ing 30 menit"}
    `("formats for $locale as $expected", ({ locale, expected }) => {
      expect(formatRelativeZoned(value, locale, { reference: REF })).toBe(
        expected,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // style option
  // ---------------------------------------------------------------------------
  describe("style option", () => {
    const value = "2024-02-28T23:30:00+00:00[UTC]"; // 30m before REF

    it.each`
      style       | expected
      ${"long"}   | ${"30 minutes ago"}
      ${"short"}  | ${"30 min. ago"}
      ${"narrow"} | ${"30m ago"}
    `("style:$style formats -30m as $expected", ({ style, expected }) => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, {
          reference: REF,
          style,
        }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // numeric option
  // ---------------------------------------------------------------------------
  describe("numeric option", () => {
    it.each`
      value                               | numeric     | expected
      ${"2024-02-29T00:00:00+00:00[UTC]"} | ${"auto"}   | ${"now"}
      ${"2024-02-29T00:00:00+00:00[UTC]"} | ${"always"} | ${"in 0 seconds"}
      ${"2024-03-01T00:00:00+00:00[UTC]"} | ${"auto"}   | ${"tomorrow"}
      ${"2024-03-01T00:00:00+00:00[UTC]"} | ${"always"} | ${"in 1 day"}
      ${"2024-02-28T00:00:00+00:00[UTC]"} | ${"auto"}   | ${"yesterday"}
      ${"2024-02-28T00:00:00+00:00[UTC]"} | ${"always"} | ${"1 day ago"}
    `(
      "numeric:$numeric for $value → $expected",
      ({ value, numeric, expected }) => {
        expect(
          formatRelativeZoned(value, MustTestLocales.enUS, {
            reference: REF,
            numeric,
          }),
        ).toBe(expected);
      },
    );
  });

  // ---------------------------------------------------------------------------
  // explicit largestUnit
  // ---------------------------------------------------------------------------
  describe("explicit largestUnit", () => {
    it.each`
      value                               | largestUnit | expected
      ${"2024-02-28T23:59:30+00:00[UTC]"} | ${"minute"} | ${"0 minutes ago"}
      ${"2024-02-28T21:00:00+00:00[UTC]"} | ${"minute"} | ${"180 minutes ago"}
      ${"2024-02-28T23:30:00+00:00[UTC]"} | ${"hour"}   | ${"0 hours ago"}
      ${"2024-02-28T21:00:00+00:00[UTC]"} | ${"hour"}   | ${"3 hours ago"}
      ${"2024-02-26T00:00:00+00:00[UTC]"} | ${"day"}    | ${"3 days ago"}
      ${"2024-03-03T00:00:00+00:00[UTC]"} | ${"day"}    | ${"in 3 days"}
    `(
      "largestUnit:$largestUnit for $value → $expected",
      ({ value, largestUnit, expected }) => {
        expect(
          formatRelativeZoned(value, MustTestLocales.enUS, {
            reference: REF,
            largestUnit,
            numeric: "always",
          }),
        ).toBe(expected);
      },
    );

    it("largestUnit:month — 2 months ago (2023-12-29)", () => {
      expect(
        formatRelativeZoned(
          "2023-12-29T00:00:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: REF, largestUnit: "month" },
        ),
      ).toBe("2 months ago");
    });

    it("largestUnit:month — in 2 months (2024-04-29)", () => {
      expect(
        formatRelativeZoned(
          "2024-04-29T00:00:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: REF, largestUnit: "month" },
        ),
      ).toBe("in 2 months");
    });

    it("largestUnit:year — last year (2023-02-28)", () => {
      expect(
        formatRelativeZoned(
          "2023-02-28T00:00:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: REF, largestUnit: "year" },
        ),
      ).toBe("last year");
    });

    it("largestUnit:year — next year (2025-03-01)", () => {
      expect(
        formatRelativeZoned(
          "2025-03-01T00:00:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: REF, largestUnit: "year" },
        ),
      ).toBe("next year");
    });
  });

  // ---------------------------------------------------------------------------
  // roundingMethod option
  // Controls how the fractional distance rounds to the display unit.
  // "round" (default) matches current Math.round behavior; "floor"/"ceil"
  // apply directly to the signed value, so they respect past vs. future.
  // ---------------------------------------------------------------------------
  describe("roundingMethod option", () => {
    it.each`
      value                               | roundingMethod | expected
      ${"2024-02-28T21:42:00+00:00[UTC]"} | ${"floor"}     | ${"3 hours ago"}
      ${"2024-02-28T21:42:00+00:00[UTC]"} | ${"ceil"}      | ${"2 hours ago"}
      ${"2024-02-28T21:42:00+00:00[UTC]"} | ${"round"}     | ${"2 hours ago"}
      ${"2024-02-29T02:18:00+00:00[UTC]"} | ${"floor"}     | ${"in 2 hours"}
      ${"2024-02-29T02:18:00+00:00[UTC]"} | ${"ceil"}      | ${"in 3 hours"}
      ${"2024-02-29T02:18:00+00:00[UTC]"} | ${"round"}     | ${"in 2 hours"}
      ${"2024-02-28T21:30:00+00:00[UTC]"} | ${"floor"}     | ${"3 hours ago"}
      ${"2024-02-28T21:30:00+00:00[UTC]"} | ${"ceil"}      | ${"2 hours ago"}
      ${"2024-02-28T21:30:00+00:00[UTC]"} | ${"round"}     | ${"2 hours ago"}
      ${"2024-02-28T21:00:00+00:00[UTC]"} | ${"floor"}     | ${"3 hours ago"}
      ${"2024-02-28T21:00:00+00:00[UTC]"} | ${"ceil"}      | ${"3 hours ago"}
      ${"2024-02-28T21:00:00+00:00[UTC]"} | ${"round"}     | ${"3 hours ago"}
    `(
      "roundingMethod:$roundingMethod for $value → $expected",
      ({ value, roundingMethod, expected }) => {
        expect(
          formatRelativeZoned(value, MustTestLocales.enUS, {
            reference: REF,
            largestUnit: "hour",
            numeric: "always",
            roundingMethod,
          }),
        ).toBe(expected);
      },
    );

    it("defaults to 'round' when roundingMethod is omitted (matches explicit 'round')", () => {
      const value = "2024-02-28T21:00:00+00:00[UTC]";
      const omitted = formatRelativeZoned(value, MustTestLocales.enUS, {
        reference: REF,
      });
      const explicit = formatRelativeZoned(value, MustTestLocales.enUS, {
        reference: REF,
        roundingMethod: "round",
      });
      expect(omitted).toBe("3 hours ago");
      expect(explicit).toBe(omitted);
    });

    it.each`
      roundingMethod | expected
      ${"floor"}     | ${"2 months ago"}
      ${"ceil"}      | ${"1 month ago"}
      ${"round"}     | ${"2 months ago"}
    `(
      "combines with largestUnit:month (calendrical branch): $roundingMethod → $expected",
      ({ roundingMethod, expected }) => {
        expect(
          formatRelativeZoned(
            "2024-01-10T12:00:00+00:00[UTC]",
            MustTestLocales.enUS,
            {
              reference: REF,
              largestUnit: "month",
              numeric: "always",
              roundingMethod,
            },
          ),
        ).toBe(expected);
      },
    );

    // RelativeRoundingMethod is "floor" | "ceil" | "round". Any other value is invalid input and
    // returns the sentinel (Core Rule 3), including the name of another Math function, an
    // inherited Object.prototype key, another letter case and null.
    it.each`
      roundingMethod      | label
      ${"nonsense"}       | ${"'nonsense'"}
      ${"abs"}            | ${"'abs'"}
      ${"trunc"}          | ${"'trunc'"}
      ${"sign"}           | ${"'sign'"}
      ${"random"}         | ${"'random'"}
      ${"constructor"}    | ${"'constructor'"}
      ${"hasOwnProperty"} | ${"'hasOwnProperty'"}
      ${"toString"}       | ${"'toString'"}
      ${"ROUND"}          | ${"'ROUND'"}
      ${""}               | ${"''"}
      ${null}             | ${"null"}
    `(
      "returns '' for the invalid roundingMethod $label",
      ({ roundingMethod }) => {
        expect(
          formatRelativeZoned(
            "2024-02-28T21:42:00+00:00[UTC]",
            MustTestLocales.enUS,
            {
              reference: REF,
              roundingMethod,
            },
          ),
        ).toBe("");
      },
    );

    // ECMA-402 GetOption (the Temporal specification defines the same operation): an option whose
    // value is undefined is absent, so the default applies.
    it("reads roundingMethod: undefined as the omitted option (default 'round')", () => {
      const omitted = formatRelativeZoned(
        "2024-02-28T21:42:00+00:00[UTC]",
        MustTestLocales.enUS,
        {
          reference: REF,
        },
      );
      const explicitUndefined = formatRelativeZoned(
        "2024-02-28T21:42:00+00:00[UTC]",
        MustTestLocales.enUS,
        {
          reference: REF,
          roundingMethod: undefined,
        },
      );
      // -2 h 18 min is -2.3 hours, which rounds to -2.
      expect(omitted).toBe("2 hours ago");
      expect(explicitUndefined).toBe(omitted);
    });
  });

  // ---------------------------------------------------------------------------
  // reference type variants
  // The reference can be a ZonedDateTime string, a UTC ISO string, or a
  // unix epoch in milliseconds. All three represent the same instant.
  // ---------------------------------------------------------------------------
  describe("reference type variants", () => {
    const value = "2024-02-28T23:30:00+00:00[UTC]"; // 30m before REF

    it("accepts a ZonedDateTime string reference", () => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe("30 minutes ago");
    });

    it("accepts a UTC ISO string reference", () => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, {
          reference: REF_UTC,
        }),
      ).toBe("30 minutes ago");
    });

    it("accepts a unix epoch (ms) reference", () => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, { reference: REF_MS }),
      ).toBe("30 minutes ago");
    });
  });

  // ---------------------------------------------------------------------------
  // Cross-zone values
  // The value's embedded zone is authoritative. Different zones representing
  // the same UTC instant produce the same relative output.
  // ---------------------------------------------------------------------------
  describe("cross-zone values", () => {
    // 30 min before REF (UTC midnight) — same instant expressed in different zones:
    // Tokyo (JST = UTC+9):    23:30 UTC-prev-day = 08:30+09:00 next day
    // New York (EST = UTC-5): 23:30 UTC-prev-day = 18:30-05:00 same day
    // Paris (CET = UTC+1):    23:30 UTC-prev-day = 00:30+01:00 same day
    it.each`
      value                                            | expected
      ${"2024-02-29T08:30:00+09:00[Asia/Tokyo]"}       | ${"30 minutes ago"}
      ${"2024-02-28T18:30:00-05:00[America/New_York]"} | ${"30 minutes ago"}
      ${"2024-02-29T00:30:00+01:00[Europe/Paris]"}     | ${"30 minutes ago"}
    `("same UTC instant in $value → $expected", ({ value, expected }) => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });

    it("cross-zone ZonedDateTime reference (same instant, different zone)", () => {
      // REF as Tokyo time: 2024-02-29T09:00:00+09:00[Asia/Tokyo] = same UTC midnight
      expect(
        formatRelativeZoned(
          "2024-02-28T23:30:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: "2024-02-29T09:00:00+09:00[Asia/Tokyo]" },
        ),
      ).toBe("30 minutes ago");
    });
  });

  // ---------------------------------------------------------------------------
  // Invalid inputs — must return ""
  // ---------------------------------------------------------------------------
  describe("invalid inputs", () => {
    it.each`
      value                     | label
      ${""}                     | ${"''"}
      ${"not-a-datetime"}       | ${"'not-a-datetime'"}
      ${"2024-02-29T00:00:00Z"} | ${"'2024-02-29T00:00:00Z'"}
      ${"2024-02-29T00:00:00"}  | ${"'2024-02-29T00:00:00'"}
      ${"2024-02-29"}           | ${"'2024-02-29'"}
      ${null}                   | ${"null"}
      ${undefined}              | ${"undefined"}
      ${42}                     | ${"42"}
      ${true}                   | ${"true"}
    `("returns '' for invalid value $label", ({ value }) => {
      expect(formatRelativeZoned(value as never, MustTestLocales.enUS)).toBe(
        "",
      );
    });

    it("returns '' when string reference is not ZonedDateTime or UTC", () => {
      expect(
        formatRelativeZoned(
          "2024-02-28T23:30:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: "not-a-date" },
        ),
      ).toBe("");
    });

    // Temporal clamps second 60 to 59 in every spelling; a leap-second reference is invalid.
    it.each`
      reference                           | spelling
      ${"2016-12-31t23:59:60+00:00[UTC]"} | ${"lowercase t separator"}
      ${"2016-12-31 23:59:60+00:00[UTC]"} | ${"space separator"}
      ${"20161231T235960Z[UTC]"}          | ${"basic format"}
    `(
      "returns '' when string reference $reference is a leap second ($spelling)",
      ({ reference }) => {
        expect(
          formatRelativeZoned(
            "2017-01-01T00:00:00+00:00[UTC]",
            MustTestLocales.enUS,
            { reference },
          ),
        ).toBe("");
      },
    );

    it("returns '' when string reference is an empty string", () => {
      expect(
        formatRelativeZoned(
          "2024-02-28T23:30:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: "" },
        ),
      ).toBe("");
    });

    it("returns '' when numeric reference is NaN", () => {
      expect(
        formatRelativeZoned(
          "2024-02-28T23:30:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: NaN },
        ),
      ).toBe("");
    });

    it("returns '' when numeric reference is Infinity", () => {
      expect(
        formatRelativeZoned(
          "2024-02-28T23:30:00+00:00[UTC]",
          MustTestLocales.enUS,
          { reference: Infinity },
        ),
      ).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // Temporal failures — internal errors must not throw, must return ""
  // ---------------------------------------------------------------------------
  describe("Temporal failures", () => {
    it("returns '' when Temporal.Now.zonedDateTimeISO throws (no reference provided)", () => {
      mockTemporalNowZonedDateTimeISOThrow();
      expect(
        formatRelativeZoned(
          "2024-02-28T23:30:00+00:00[UTC]",
          MustTestLocales.enUS,
        ),
      ).toBe("");
    });
  });
});

describe("formatRelativeZoned months in the last month of the range", () => {
  // Reference max - 31d, value max - 5h. TC39 NudgeToCalendarUnit totals the difference over the
  // month from the reference, whose end wall clock is past +275760-09-13T00:00 in a zone ahead of
  // UTC but in range: 30d 19h of 31 days, 0.9932795698924731 months (0.9946236559139785 for the
  // Sydney reference at 09:00). Floor gives 0 ("this month"), ceil gives 1 ("next month").
  it.each`
    value                                                 | reference                                             | roundingMethod | expected
    ${"+275760-09-13T05:00:00+10:00[Australia/Sydney]"}   | ${"+275760-08-13T09:00:00+10:00[Australia/Sydney]"}   | ${"floor"}     | ${"this month"}
    ${"+275760-09-13T05:00:00+10:00[Australia/Sydney]"}   | ${"+275760-08-13T09:00:00+10:00[Australia/Sydney]"}   | ${"ceil"}      | ${"next month"}
    ${"+275760-09-13T09:00:00+14:00[Pacific/Kiritimati]"} | ${"+275760-08-13T14:00:00+14:00[Pacific/Kiritimati]"} | ${"floor"}     | ${"this month"}
    ${"+275760-09-12T19:00:00+00:00[UTC]"}                | ${"+275760-08-13T00:00:00+00:00[UTC]"}                | ${"floor"}     | ${"this month"}
  `(
    "formats $value against $reference with $roundingMethod as $expected",
    ({ value, reference, roundingMethod, expected }) => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, {
          reference,
          largestUnit: "month",
          roundingMethod,
        }),
      ).toBe(expected);
    },
  );
});

describe("formatRelativeZoned months in the first month of the range", () => {
  // Reference local -271821-05-19T20:00, value local -271821-04-24T20:00, in zones behind UTC
  // (New York LMT -04:56:02, Honolulu LMT -10:31:26). TC39 DifferenceZonedDateTime gives -25 days;
  // NudgeToCalendarUnit totals them over the month back from the reference, whose end wall clock,
  // local -271821-04-19T20:00, is on the minimum's local date but in range: -25/30 months,
  // -0.8333333333333334. Floor gives -1 ("last month"), ceil -0 ("this month").
  it.each`
    value                                               | reference                                           | roundingMethod | expected
    ${"-271821-04-24T20:00:00-04:56[America/New_York]"} | ${"-271821-05-19T20:00:00-04:56[America/New_York]"} | ${"floor"}     | ${"last month"}
    ${"-271821-04-24T20:00:00-04:56[America/New_York]"} | ${"-271821-05-19T20:00:00-04:56[America/New_York]"} | ${"ceil"}      | ${"this month"}
    ${"-271821-04-24T20:00:00-10:31[Pacific/Honolulu]"} | ${"-271821-05-19T20:00:00-10:31[Pacific/Honolulu]"} | ${"floor"}     | ${"last month"}
  `(
    "formats $value against $reference with $roundingMethod as $expected",
    ({ value, reference, roundingMethod, expected }) => {
      expect(
        formatRelativeZoned(value, MustTestLocales.enUS, {
          reference,
          largestUnit: "month",
          roundingMethod,
        }),
      ).toBe(expected);
    },
  );

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"il y a 30 minutes"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatRelativeZoned("2024-02-28T23:30:00+00:00[UTC]", locale, {
        reference: "2024-02-29T00:00:00+00:00[UTC]",
      }),
    ).toBe(expected);
  });

  // Beyond a day, the unit is auto-picked with formatRelativeDate's thresholds: day under 7 days, week under
  // 28, month under 365, year beyond. Totals are rounded (default "round"); labels from native
  // Intl.RelativeTimeFormat("en-US", { numeric: "auto" }).
  it.each`
    value                               | expected          | reason
    ${"2024-02-26T00:00:00+00:00[UTC]"} | ${"3 days ago"}   | ${"3 days: day"}
    ${"2024-02-22T00:00:00+00:00[UTC]"} | ${"last week"}    | ${"7 days: week"}
    ${"2024-02-15T00:00:00+00:00[UTC]"} | ${"2 weeks ago"}  | ${"14 days: week"}
    ${"2023-12-29T00:00:00+00:00[UTC]"} | ${"2 months ago"} | ${"62 days: month, 29 December to 29 February"}
    ${"2025-02-28T00:00:00+00:00[UTC]"} | ${"next year"}    | ${"365 days: year, 29 February 2024 + 1 year constrains to 28 February"}
    ${"2021-03-01T00:00:00+00:00[UTC]"} | ${"3 years ago"}  | ${"1095 days: year"}
  `(
    "formats $value against 2024-02-29T00:00Z as $expected ($reason)",
    ({ value, expected }) => {
      expect(
        formatRelativeZoned(value, "en-US", {
          reference: "2024-02-29T00:00:00+00:00[UTC]",
        }),
      ).toBe(expected);
    },
  );
});

// Plan #14: options must be an object or omitted, as Temporal's GetOptionsObject requires (native
// Chromium 153 `Temporal.PlainDate.from("2024-02-03", null)`, `"x"` and `1` all throw TypeError), so
// null and every other non-object is invalid input.
describe("formatRelativeZoned with non-object options", () => {
  it.each`
    options
    ${null}
    ${"long"}
    ${1}
  `("returns an empty string for options $options", ({ options }) => {
    expect(
      formatRelativeZoned(
        "2024-03-12T10:00:00-04:00[America/New_York]",
        MustTestLocales.enUS,
        options as never,
      ),
    ).toBe("");
  });
});

// The allowed units of `largestUnit` are the ones the option's type lists: "year", "month", "week", "day", "hour", "minute", "second", each
// singular or plural. Temporal reads a unit option with GetTemporalUnitValuedOption (a plural name
// is its singular) and then ValidateTemporalUnitValue against the unit group of the type — here
// datetime — which throws RangeError for a unit outside it (test262 largestunit-invalid-string.js
// for PlainDate, PlainTime, PlainDateTime, Instant and ZonedDateTime `until`). A RangeError is "".
describe("formatRelativeZoned largestUnit", () => {
  // Every value is checked against the option's own type, so `tsc` fails this file if a singular
  // or a plural name leaves the `largestUnit` type. The table below takes its units from here.
  const UNIT = {
    year: "year",
    years: "years",
    month: "month",
    months: "months",
    week: "week",
    weeks: "weeks",
    day: "day",
    days: "days",
    hour: "hour",
    hours: "hours",
    minute: "minute",
    minutes: "minutes",
    second: "second",
    seconds: "seconds",
  } satisfies Record<
    string,
    NonNullable<FormatRelativeZonedOptions["largestUnit"]>
  >;

  // 17 March 2023 to 17 March 2024 spans 29 February 2024: 1 year, 12 months, 366 days (52.29 weeks,
  // rounded to 52), 8,784 hours, 527,040 minutes, 31,622,400 seconds.
  // A plural names the same unit as its singular, so both rows of a unit expect the same text.
  it.each`
    largestUnit     | expected
    ${UNIT.year}    | ${"last year"}
    ${UNIT.years}   | ${"last year"}
    ${UNIT.month}   | ${"12 months ago"}
    ${UNIT.months}  | ${"12 months ago"}
    ${UNIT.week}    | ${"52 weeks ago"}
    ${UNIT.weeks}   | ${"52 weeks ago"}
    ${UNIT.day}     | ${"366 days ago"}
    ${UNIT.days}    | ${"366 days ago"}
    ${UNIT.hour}    | ${"8,784 hours ago"}
    ${UNIT.hours}   | ${"8,784 hours ago"}
    ${UNIT.minute}  | ${"527,040 minutes ago"}
    ${UNIT.minutes} | ${"527,040 minutes ago"}
    ${UNIT.second}  | ${"31,622,400 seconds ago"}
    ${UNIT.seconds} | ${"31,622,400 seconds ago"}
  `(
    "returns $expected for the listed unit largestUnit: $largestUnit",
    ({ largestUnit, expected }) => {
      const options: FormatRelativeZonedOptions = {
        reference: "2024-03-17T12:00:00+00:00[UTC]",
        largestUnit,
      };

      expect(
        formatRelativeZoned(
          "2023-03-17T12:00:00+00:00[UTC]",
          MustTestLocales.enUS,
          options,
        ),
      ).toBe(expected);
    },
  );

  it.each`
    label                          | largestUnit                  | why
    ${"quarter"}                   | ${"quarter"}                 | ${"not a unit of the function"}
    ${"quarters"}                  | ${"quarters"}                | ${"not a unit of the function"}
    ${"millisecond"}               | ${"millisecond"}             | ${"not a unit of the function"}
    ${"nanoseconds"}               | ${"nanoseconds"}             | ${"not a unit of the function"}
    ${"auto"}                      | ${"auto"}                    | ${"not a unit of the function"}
    ${"DAY"}                       | ${"DAY"}                     | ${"unit names are lower case"}
    ${"Days"}                      | ${"Days"}                    | ${"unit names are lower case"}
    ${"''"}                        | ${""}                        | ${"an empty string"}
    ${"x"}                         | ${"x"}                       | ${"not a unit"}
    ${"null"}                      | ${null}                      | ${"null is a value, not an omission"}
    ${"1"}                         | ${1}                         | ${"a number"}
    ${"true"}                      | ${true}                      | ${"a boolean"}
    ${'["day"]'}                   | ${["day"]}                   | ${"an array, not a string"}
    ${'{ toString: () => "day" }'} | ${{ toString: () => "day" }} | ${"an object, not a string"}
  `(
    'returns "" for largestUnit $label outside the listed units ($why)',
    ({ largestUnit }) => {
      expect(
        formatRelativeZoned(
          "2023-03-17T12:00:00+00:00[UTC]",
          MustTestLocales.enUS,
          {
            reference: "2024-03-17T12:00:00+00:00[UTC]",
            largestUnit: largestUnit as never,
          },
        ),
      ).toBe("");
    },
  );

  // An explicit undefined is the omitted option (GetOption), so the unit is picked from the
  // distance exactly as it is with no largestUnit at all.
  it("picks the unit from the distance for largestUnit: undefined, as when it is omitted", () => {
    const picked = formatRelativeZoned(
      "2023-03-17T12:00:00+00:00[UTC]",
      MustTestLocales.enUS,
      {
        reference: "2024-03-17T12:00:00+00:00[UTC]",
      },
    );

    expect(picked).toBe("last year");
    expect(
      formatRelativeZoned(
        "2023-03-17T12:00:00+00:00[UTC]",
        MustTestLocales.enUS,
        {
          reference: "2024-03-17T12:00:00+00:00[UTC]",
          largestUnit: undefined,
        },
      ),
    ).toBe(picked);
  });
});
