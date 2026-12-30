import { MustTestLocales } from "../../test";
import { mockTemporalNowInstantThrow } from "../../test/mocks";
import { getSystemTimeZone } from "../../zoned/get/getSystemTimeZone";
import {
  formatRelativeUtc,
  type FormatRelativeUtcOptions,
} from "./formatRelativeUtc";

vi.mock("../../zoned/get/getSystemTimeZone", { spy: true });

// All tests use a fixed reference so output is deterministic regardless of
// when the suite runs.
const REF = "2024-03-15T12:00:00Z";

describe("formatRelativeUtc", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(getSystemTimeZone).mockReset();
  });

  // ---------------------------------------------------------------------------
  // Auto unit selection
  // The function picks second/minute/hour/day based on the magnitude of the
  // difference. These tests verify the threshold logic.
  // ---------------------------------------------------------------------------
  describe("auto unit selection", () => {
    it.each`
      value                     | expected
      ${"2024-03-15T11:59:30Z"} | ${"30 seconds ago"}
      ${"2024-03-15T12:00:30Z"} | ${"in 30 seconds"}
      ${"2024-03-15T11:30:00Z"} | ${"30 minutes ago"}
      ${"2024-03-15T12:30:00Z"} | ${"in 30 minutes"}
      ${"2024-03-15T09:00:00Z"} | ${"3 hours ago"}
      ${"2024-03-15T15:00:00Z"} | ${"in 3 hours"}
      ${"2024-03-12T12:00:00Z"} | ${"3 days ago"}
      ${"2024-03-18T12:00:00Z"} | ${"in 3 days"}
    `("formats $value relative to REF as $expected", ({ value, expected }) => {
      expect(
        formatRelativeUtc(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // ±1 and 0 permutations for each unit
  // Covers the "yesterday"/"tomorrow"/"now" special cases that numeric:"auto"
  // produces, and the singular vs plural boundary.
  // ---------------------------------------------------------------------------
  describe("±1 and 0 permutations", () => {
    it.each`
      value                     | expected
      ${"2024-03-15T12:00:00Z"} | ${"now"}
      ${"2024-03-15T12:00:01Z"} | ${"in 1 second"}
      ${"2024-03-15T11:59:59Z"} | ${"1 second ago"}
      ${"2024-03-15T12:01:00Z"} | ${"in 1 minute"}
      ${"2024-03-15T11:59:00Z"} | ${"1 minute ago"}
      ${"2024-03-15T13:00:00Z"} | ${"in 1 hour"}
      ${"2024-03-15T11:00:00Z"} | ${"1 hour ago"}
      ${"2024-03-16T12:00:00Z"} | ${"tomorrow"}
      ${"2024-03-14T12:00:00Z"} | ${"yesterday"}
    `("formats $value (en-US, auto) as $expected", ({ value, expected }) => {
      expect(
        formatRelativeUtc(value, MustTestLocales.enUS, { reference: REF }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // Locale coverage — 30 minutes in the past, default options
  // One canonical case across all MustTestLocales to verify locale forwarding.
  // ---------------------------------------------------------------------------
  describe("locale coverage — 30 minutes past", () => {
    const value = "2024-03-15T11:30:00Z"; // 30m before REF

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
      expect(formatRelativeUtc(value, locale, { reference: REF })).toBe(
        expected,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Locale coverage — 30 minutes in the future
  // ---------------------------------------------------------------------------
  describe("locale coverage — 30 minutes future", () => {
    const value = "2024-03-15T12:30:00Z"; // 30m after REF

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
      expect(formatRelativeUtc(value, locale, { reference: REF })).toBe(
        expected,
      );
    });
  });

  // ---------------------------------------------------------------------------
  // style option
  // ---------------------------------------------------------------------------
  describe("style option", () => {
    const value = "2024-03-15T11:30:00Z"; // 30m before REF

    it.each`
      style       | expected
      ${"long"}   | ${"30 minutes ago"}
      ${"short"}  | ${"30 min. ago"}
      ${"narrow"} | ${"30m ago"}
    `("style:$style formats -30m as $expected", ({ style, expected }) => {
      expect(
        formatRelativeUtc(value, MustTestLocales.enUS, {
          reference: REF,
          style,
        }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // numeric option
  // numeric:"auto" produces natural language ("yesterday", "now") while
  // numeric:"always" always uses a number ("in 0 seconds", "in 1 day").
  // ---------------------------------------------------------------------------
  describe("numeric option", () => {
    it.each`
      value                     | numeric     | expected
      ${"2024-03-15T12:00:00Z"} | ${"auto"}   | ${"now"}
      ${"2024-03-15T12:00:00Z"} | ${"always"} | ${"in 0 seconds"}
      ${"2024-03-16T12:00:00Z"} | ${"auto"}   | ${"tomorrow"}
      ${"2024-03-16T12:00:00Z"} | ${"always"} | ${"in 1 day"}
      ${"2024-03-14T12:00:00Z"} | ${"auto"}   | ${"yesterday"}
      ${"2024-03-14T12:00:00Z"} | ${"always"} | ${"1 day ago"}
    `(
      "numeric:$numeric for $value → $expected",
      ({ value, numeric, expected }) => {
        expect(
          formatRelativeUtc(value, MustTestLocales.enUS, {
            reference: REF,
            numeric,
          }),
        ).toBe(expected);
      },
    );
  });

  // ---------------------------------------------------------------------------
  // explicit largestUnit
  // Overrides auto-detection to force a specific unit.
  // ---------------------------------------------------------------------------
  describe("explicit largestUnit", () => {
    it.each`
      value                     | largestUnit | expected
      ${"2024-03-15T11:59:30Z"} | ${"minute"} | ${"0 minutes ago"}
      ${"2024-03-15T09:00:00Z"} | ${"minute"} | ${"180 minutes ago"}
      ${"2024-03-15T11:30:00Z"} | ${"hour"}   | ${"0 hours ago"}
      ${"2024-03-15T09:00:00Z"} | ${"hour"}   | ${"3 hours ago"}
      ${"2024-03-12T12:00:00Z"} | ${"day"}    | ${"3 days ago"}
      ${"2024-03-18T12:00:00Z"} | ${"day"}    | ${"in 3 days"}
    `(
      "largestUnit:$largestUnit for $value → $expected",
      ({ value, largestUnit, expected }) => {
        expect(
          formatRelativeUtc(value, MustTestLocales.enUS, {
            reference: REF,
            largestUnit,
            numeric: "always",
          }),
        ).toBe(expected);
      },
    );

    it("largestUnit:month uses calendrical calculation (2 months ago)", () => {
      expect(
        formatRelativeUtc("2024-01-15T12:00:00Z", MustTestLocales.enUS, {
          reference: REF,
          largestUnit: "month",
        }),
      ).toBe("2 months ago");
    });

    it("largestUnit:month uses calendrical calculation (in 2 months)", () => {
      expect(
        formatRelativeUtc("2024-05-15T12:00:00Z", MustTestLocales.enUS, {
          reference: REF,
          largestUnit: "month",
        }),
      ).toBe("in 2 months");
    });

    it("largestUnit:year (last year)", () => {
      expect(
        formatRelativeUtc("2023-03-15T12:00:00Z", MustTestLocales.enUS, {
          reference: REF,
          largestUnit: "year",
        }),
      ).toBe("last year");
    });

    it("largestUnit:year (next year)", () => {
      expect(
        formatRelativeUtc("2025-03-15T12:00:00Z", MustTestLocales.enUS, {
          reference: REF,
          largestUnit: "year",
        }),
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
      value                     | roundingMethod | expected
      ${"2024-03-15T09:42:00Z"} | ${"floor"}     | ${"3 hours ago"}
      ${"2024-03-15T09:42:00Z"} | ${"ceil"}      | ${"2 hours ago"}
      ${"2024-03-15T09:42:00Z"} | ${"round"}     | ${"2 hours ago"}
      ${"2024-03-15T14:18:00Z"} | ${"floor"}     | ${"in 2 hours"}
      ${"2024-03-15T14:18:00Z"} | ${"ceil"}      | ${"in 3 hours"}
      ${"2024-03-15T14:18:00Z"} | ${"round"}     | ${"in 2 hours"}
      ${"2024-03-15T09:30:00Z"} | ${"floor"}     | ${"3 hours ago"}
      ${"2024-03-15T09:30:00Z"} | ${"ceil"}      | ${"2 hours ago"}
      ${"2024-03-15T09:30:00Z"} | ${"round"}     | ${"2 hours ago"}
      ${"2024-03-15T09:00:00Z"} | ${"floor"}     | ${"3 hours ago"}
      ${"2024-03-15T09:00:00Z"} | ${"ceil"}      | ${"3 hours ago"}
      ${"2024-03-15T09:00:00Z"} | ${"round"}     | ${"3 hours ago"}
    `(
      "roundingMethod:$roundingMethod for $value → $expected",
      ({ value, roundingMethod, expected }) => {
        expect(
          formatRelativeUtc(value, MustTestLocales.enUS, {
            reference: REF,
            largestUnit: "hour",
            numeric: "always",
            roundingMethod,
          }),
        ).toBe(expected);
      },
    );

    it("defaults to 'round' when roundingMethod is omitted (matches explicit 'round')", () => {
      const value = "2024-03-15T09:00:00Z";
      const omitted = formatRelativeUtc(value, MustTestLocales.enUS, {
        reference: REF,
      });
      const explicit = formatRelativeUtc(value, MustTestLocales.enUS, {
        reference: REF,
        roundingMethod: "round",
      });
      expect(omitted).toBe("3 hours ago");
      expect(explicit).toBe(omitted);
    });

    it.each`
      roundingMethod | expected
      ${"floor"}     | ${"3 months ago"}
      ${"ceil"}      | ${"2 months ago"}
      ${"round"}     | ${"2 months ago"}
    `(
      "combines with largestUnit:month (calendrical branch): $roundingMethod → $expected",
      ({ roundingMethod, expected }) => {
        expect(
          formatRelativeUtc("2024-01-10T12:00:00Z", MustTestLocales.enUS, {
            reference: REF,
            largestUnit: "month",
            roundingMethod,
          }),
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
          formatRelativeUtc("2024-03-15T09:42:00Z", MustTestLocales.enUS, {
            reference: REF,
            roundingMethod,
          }),
        ).toBe("");
      },
    );

    // ECMA-402 GetOption (the Temporal specification defines the same operation): an option whose
    // value is undefined is absent, so the default applies.
    it("reads roundingMethod: undefined as the omitted option (default 'round')", () => {
      const omitted = formatRelativeUtc(
        "2024-03-15T09:42:00Z",
        MustTestLocales.enUS,
        {
          reference: REF,
        },
      );
      const explicitUndefined = formatRelativeUtc(
        "2024-03-15T09:42:00Z",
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
  // timezone handling
  // timeZone only affects calendrical (month/year) diffs via the relativeTo
  // anchor. For second/minute/hour/day the result is pure-seconds arithmetic
  // and is identical regardless of zone.
  // ---------------------------------------------------------------------------
  describe("timezone handling", () => {
    const value = "2024-03-15T11:30:00Z"; // 30 minutes before REF

    it.each`
      timeZone              | expected
      ${"UTC"}              | ${"30 minutes ago"}
      ${"America/New_York"} | ${"30 minutes ago"}
      ${"Europe/Paris"}     | ${"30 minutes ago"}
      ${"Asia/Tokyo"}       | ${"30 minutes ago"}
    `(
      "timeZone $timeZone: 30 min diff produces $expected",
      ({ timeZone, expected }) => {
        expect(
          formatRelativeUtc(value, MustTestLocales.enUS, {
            reference: REF,
            timeZone,
          }),
        ).toBe(expected);
      },
    );

    // ECMA-402 and Temporal throw RangeError for an unknown zone, so a typo is the sentinel, never UTC.
    it.each`
      timeZone          | label
      ${"Invalid/Zone"} | ${"'Invalid/Zone'"}
      ${""}             | ${"''"}
      ${null}           | ${"null"}
    `("returns '' for invalid timeZone $label", ({ timeZone }) => {
      expect(
        formatRelativeUtc(value, MustTestLocales.enUS, {
          reference: REF,
          timeZone,
        }),
      ).toBe("");
    });

    it("uses getSystemTimeZone() when timeZone is 'local'", () => {
      vi.mocked(getSystemTimeZone).mockReturnValue("America/New_York");
      expect(
        formatRelativeUtc(value, MustTestLocales.enUS, {
          reference: REF,
          timeZone: "local",
        }),
      ).toBe("30 minutes ago");
    });

    it("largestUnit:month respects explicit timeZone for relativeTo anchor", () => {
      // 2 calendar months before REF regardless of zone for this clean case
      expect(
        formatRelativeUtc("2024-01-15T12:00:00Z", MustTestLocales.enUS, {
          reference: REF,
          largestUnit: "month",
          timeZone: "America/New_York",
        }),
      ).toBe("2 months ago");
    });
  });

  // ---------------------------------------------------------------------------
  // date-only UTC strings
  // The utcDateTime regex requires a time component, so "2024-03-15Z" is
  // rejected by isValidUtc and the function returns "".
  // ---------------------------------------------------------------------------
  describe("date-only UTC strings", () => {
    it("returns '' for date-only value (no time component)", () => {
      expect(
        formatRelativeUtc("2024-03-15Z", MustTestLocales.enUS, {
          reference: REF,
        }),
      ).toBe("");
    });

    it("returns '' when reference is date-only", () => {
      expect(
        formatRelativeUtc(REF, MustTestLocales.enUS, {
          reference: "2024-03-15Z",
        }),
      ).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // Invalid inputs — must return ""
  // ---------------------------------------------------------------------------
  describe("invalid inputs", () => {
    it.each`
      value                     | label
      ${""}                     | ${"''"}
      ${"not-a-date"}           | ${"'not-a-date'"}
      ${"2024-13-01T00:00:00Z"} | ${"'2024-13-01T00:00:00Z'"}
      ${"2024-02-30T00:00:00Z"} | ${"'2024-02-30T00:00:00Z'"}
      ${"2024-12-31T23:59:60Z"} | ${"'2024-12-31T23:59:60Z'"}
      ${null}                   | ${"null"}
      ${undefined}              | ${"undefined"}
      ${42}                     | ${"42"}
      ${true}                   | ${"true"}
    `("returns '' for invalid value $label", ({ value }) => {
      expect(formatRelativeUtc(value as never, MustTestLocales.enUS)).toBe("");
    });

    it("returns '' when reference is provided but invalid", () => {
      expect(
        formatRelativeUtc("2024-03-15T12:00:00Z", MustTestLocales.enUS, {
          reference: "not-a-date",
        }),
      ).toBe("");
    });

    it("returns '' when reference is an empty string", () => {
      expect(
        formatRelativeUtc("2024-03-15T12:00:00Z", MustTestLocales.enUS, {
          reference: "",
        }),
      ).toBe("");
    });

    // Temporal GetOptionsObject throws TypeError for null (and any non-object), so it is invalid.
    it.each`
      options
      ${null}
      ${"UTC"}
      ${1}
    `("returns '' for options $options", ({ options }) => {
      expect(
        formatRelativeUtc(
          "2024-03-15T12:00:00Z",
          MustTestLocales.enUS,
          options as never,
        ),
      ).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // Temporal failures — internal errors must not throw, must return ""
  // ---------------------------------------------------------------------------
  describe("Temporal failures", () => {
    it("returns '' when Temporal.Now.instant throws (no reference provided)", () => {
      mockTemporalNowInstantThrow();
      expect(
        formatRelativeUtc("2024-03-15T12:00:00Z", MustTestLocales.enUS),
      ).toBe("");
    });
  });
});

describe("formatRelativeUtc months and years in the last month of the range", () => {
  // Reference max - 31d, value max - 5h. TC39 NudgeToCalendarUnit totals 30d 19h over the month from
  // the reference, 0.9932795698924731 months; in a zone ahead of UTC that month's end wall clock is
  // past +275760-09-13T00:00 but in range. Floor gives 0 ("this month"), ceil 1 ("next month").
  it.each`
    timeZone                | largestUnit | roundingMethod | expected
    ${"Australia/Sydney"}   | ${"month"}  | ${"floor"}     | ${"this month"}
    ${"Australia/Sydney"}   | ${"month"}  | ${"ceil"}      | ${"next month"}
    ${"Pacific/Kiritimati"} | ${"month"}  | ${"floor"}     | ${"this month"}
    ${"UTC"}                | ${"month"}  | ${"floor"}     | ${"this month"}
    ${"Australia/Sydney"}   | ${"year"}   | ${"floor"}     | ${""}
  `(
    "formats max - 5h against max - 31d in $timeZone by $largestUnit with $roundingMethod as '$expected'",
    ({ timeZone, largestUnit, roundingMethod, expected }) => {
      // A year total's window ends past the maximum, so Temporal throws and the result is "".
      expect(
        formatRelativeUtc("+275760-09-12T19:00:00Z", MustTestLocales.enUS, {
          reference: "+275760-08-13T00:00:00Z",
          timeZone,
          largestUnit,
          roundingMethod,
        }),
      ).toBe(expected);
    },
  );
});

describe("formatRelativeUtc months in the first month of the range", () => {
  // Value local -271821-04-24T20:00 and reference local -271821-05-19T20:00 in zones behind UTC
  // (New York LMT -04:56:02: 00:56:02Z; Honolulu LMT -10:31:26: 06:31:26Z). TC39
  // NudgeToCalendarUnit totals -25 days over the month back from the reference, whose end wall
  // clock, local -271821-04-19T20:00, is on the minimum's local date but in range: -25/30 months.
  // Floor gives -1 ("last month"), ceil -0 ("this month").
  it.each`
    value                        | reference                    | timeZone              | roundingMethod | expected
    ${"-271821-04-25T00:56:02Z"} | ${"-271821-05-20T00:56:02Z"} | ${"America/New_York"} | ${"floor"}     | ${"last month"}
    ${"-271821-04-25T00:56:02Z"} | ${"-271821-05-20T00:56:02Z"} | ${"America/New_York"} | ${"ceil"}      | ${"this month"}
    ${"-271821-04-25T06:31:26Z"} | ${"-271821-05-20T06:31:26Z"} | ${"Pacific/Honolulu"} | ${"floor"}     | ${"last month"}
  `(
    "formats $value against $reference in $timeZone with $roundingMethod as $expected",
    ({ value, reference, timeZone, roundingMethod, expected }) => {
      expect(
        formatRelativeUtc(value, MustTestLocales.enUS, {
          reference,
          timeZone,
          largestUnit: "month",
          roundingMethod,
        }),
      ).toBe(expected);
    },
  );
});

// Beyond a day, the unit is auto-picked with formatRelativeDate's thresholds: day under 7 days,
// week under 28, month under 365, year beyond. Totals are rounded (default "round") against the
// reference in UTC; labels from native Temporal + Intl.RelativeTimeFormat("en-US", { numeric:
// "auto" }) in Chromium 153.
describe("formatRelativeUtc auto-picks week, month and year", () => {
  it.each`
    value                     | expected           | reason
    ${"2024-02-26T00:00:00Z"} | ${"3 days ago"}    | ${"3 days: day"}
    ${"2024-02-23T00:00:01Z"} | ${"6 days ago"}    | ${"just under 7 days: day"}
    ${"2024-02-22T00:00:00Z"} | ${"last week"}     | ${"7 days: week"}
    ${"2024-02-15T00:00:00Z"} | ${"2 weeks ago"}   | ${"14 days: week"}
    ${"2024-02-01T00:00:01Z"} | ${"4 weeks ago"}   | ${"just under 28 days: week"}
    ${"2023-12-29T00:00:00Z"} | ${"2 months ago"}  | ${"62 days: month, 29 December to 29 February"}
    ${"2023-03-01T00:00:01Z"} | ${"12 months ago"} | ${"just under 365 days: month, 11.97 rounds to 12"}
    ${"2025-02-28T00:00:00Z"} | ${"next year"}     | ${"365 days: year, 29 February 2024 + 1 year constrains to 28 February"}
    ${"2021-03-01T00:00:00Z"} | ${"3 years ago"}   | ${"1095 days: year"}
  `(
    "formats $value against 2024-02-29T00:00:00Z as $expected ($reason)",
    ({ value, expected }) => {
      expect(
        formatRelativeUtc(value, "en-US", {
          reference: "2024-02-29T00:00:00Z",
        }),
      ).toBe(expected);
    },
  );
});

// ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
// is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
// Intl with the same list (Chromium 153).
describe("formatRelativeUtc with a locale list", () => {
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"il y a 30 minutes"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatRelativeUtc("2024-03-15T11:30:00Z", locale as string[], {
        reference: REF,
      }),
    ).toBe(expected);
  });
});

// The allowed units of `largestUnit` are the ones the option's type lists: "year", "month", "week", "day", "hour", "minute", "second", each
// singular or plural. Temporal reads a unit option with GetTemporalUnitValuedOption (a plural name
// is its singular) and then ValidateTemporalUnitValue against the unit group of the type — here
// datetime — which throws RangeError for a unit outside it (test262 largestunit-invalid-string.js
// for PlainDate, PlainTime, PlainDateTime, Instant and ZonedDateTime `until`). A RangeError is "".
describe("formatRelativeUtc largestUnit", () => {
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
    NonNullable<FormatRelativeUtcOptions["largestUnit"]>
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
      const options: FormatRelativeUtcOptions = {
        reference: "2024-03-17T12:00:00Z",
        largestUnit,
      };

      expect(
        formatRelativeUtc(
          "2023-03-17T12:00:00Z",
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
    "returns '' for largestUnit $label outside the listed units ($why)",
    ({ largestUnit }) => {
      expect(
        formatRelativeUtc("2023-03-17T12:00:00Z", MustTestLocales.enUS, {
          reference: "2024-03-17T12:00:00Z",
          largestUnit: largestUnit as never,
        }),
      ).toBe("");
    },
  );

  // An explicit undefined is the omitted option (GetOption), so the unit is picked from the
  // distance exactly as it is with no largestUnit at all.
  it("picks the unit from the distance for largestUnit: undefined, as when it is omitted", () => {
    const picked = formatRelativeUtc(
      "2023-03-17T12:00:00Z",
      MustTestLocales.enUS,
      {
        reference: "2024-03-17T12:00:00Z",
      },
    );

    expect(picked).toBe("last year");
    expect(
      formatRelativeUtc("2023-03-17T12:00:00Z", MustTestLocales.enUS, {
        reference: "2024-03-17T12:00:00Z",
        largestUnit: undefined,
      }),
    ).toBe(picked);
  });
});

// A mocked row must not leak: the module is replaced with a spy for the whole file, and Vitest
// restores only spies it created itself, so each file resets this one explicitly.
describe("getSystemTimeZone after a mocked row", () => {
  afterEach(() => {
    vi.mocked(getSystemTimeZone).mockReset();
  });

  it("returns the mocked zone while a row replaces it", () => {
    vi.mocked(getSystemTimeZone).mockReturnValue("Pacific/Kiritimati");
    expect(getSystemTimeZone()).toBe("Pacific/Kiritimati");
  });

  it("returns the host's own zone again in the next row", () => {
    expect(getSystemTimeZone()).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
  });
});
