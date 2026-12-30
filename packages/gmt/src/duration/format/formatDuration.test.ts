import { MustTestLocales } from "../../test/localeMatrix";
import { parseDuration } from "../parse/parseDuration";
import { formatDuration } from "./formatDuration";

describe("formatDuration", () => {
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${"1 day, 2 hours, and 30 minutes"}
    ${MustTestLocales.enGB} | ${"1 day, 2 hours and 30 minutes"}
    ${MustTestLocales.deDE} | ${"1 Tag, 2 Stunden und 30 Minuten"}
    ${MustTestLocales.frFR} | ${"1 jour, 2 heures et 30 minutes"}
    ${MustTestLocales.esES} | ${"1 día, 2 horas y 30 minutos"}
    ${MustTestLocales.itIT} | ${"1 giorno, 2 ore e 30 minuti"}
    ${MustTestLocales.ptPT} | ${"1 dia, 2 horas e 30 minutos"}
    ${MustTestLocales.svSE} | ${"1 dygn, 2 timmar och 30 minuter"}
    ${MustTestLocales.isIS} | ${"1 dagur, 2 klukkustundir og 30 mínútur"}
    ${MustTestLocales.zhCN} | ${"1天、2小时和30分钟"}
    ${MustTestLocales.zhTW} | ${"1 天、2 小時和30 分鐘"}
    ${MustTestLocales.jaJP} | ${"1 日、2 時間、30 分"}
    ${MustTestLocales.koKR} | ${"1일, 2시간 및 30분"}
    ${MustTestLocales.arSA} | ${"يوم وساعتان و٣٠ دقيقة"}
    ${MustTestLocales.heIL} | ${"1 יום, שעתיים ו-30 דקות"}
    ${MustTestLocales.ruRU} | ${"1 день, 2 часа и 30 минут"}
    ${MustTestLocales.trTR} | ${"1 gün, 2 saat ve 30 dakika"}
    ${MustTestLocales.faIR} | ${"۱ روز،\u200f ۲ ساعت، و ۳۰ دقیقه"}
    ${MustTestLocales.thTH} | ${"1 วัน 2 ชั่วโมง และ30 นาที"}
    ${MustTestLocales.arEG} | ${"يوم وساعتان و٣٠ دقيقة"}
    ${MustTestLocales.fiFI} | ${"1 päivä, 2 tuntia ja 30 minuuttia"}
    ${MustTestLocales.ptBR} | ${"1 dia, 2 horas e 30 minutos"}
    ${MustTestLocales.hyAM} | ${"1 օր, 2 ժամ և 30 րոպե"}
    ${MustTestLocales.viVN} | ${"1 ngày, 2 giờ và 30 phút"}
    ${MustTestLocales.myMM} | ${"၁ ရက် - ၂ နာရီနှင့် ၃၀ မိနစ်"}
    ${MustTestLocales.loLA} | ${"1 ມື້, 2 ຊົ່ວໂມງ, 30 ນາທີ"}
    ${MustTestLocales.kmKH} | ${"1 ថ្ងៃ, 2 ម៉ោង និង 30 នាទី"}
    ${MustTestLocales.bnBD} | ${"১ দিন, ২ ঘণ্টা এবং ৩০ মিনিট"}
    ${MustTestLocales.hiIN} | ${"1 दिन, 2 घंटे, और 30 मिनट"}
    ${MustTestLocales.neNP} | ${"१ दिन, २ घण्टा र ३० मिनेट"}
    ${MustTestLocales.guIN} | ${"1 દિવસ, 2 કલાક અને 30 મિનિટ"}
    ${MustTestLocales.paIN} | ${"1 ਦਿਨ, 2 ਘੰਟੇ ਅਤੇ 30 ਮਿੰਟ"}
    ${MustTestLocales.jvID} | ${"1 dina, 2 jam, lan 30 menit"}
  `("renders P1DT2H30M for locale $locale", ({ locale, expected }) => {
    expect(formatDuration("P1DT2H30M", locale)).toBe(expected);
  });

  // V8 (Node, Chromium) has no bo list data, so there Intl.ListFormat joins two
  // or more units the way the host's default locale does. WebKit's
  // JavaScriptCore has it and joins as "1, 2, 3". One unit is never joined.
  it("renders the single unit PT30M for locale bo-CN", () => {
    expect(formatDuration("PT30M", MustTestLocales.boCN)).toBe("30 min");
  });

  it("renders the single unit PT30M for locale bo-IN", () => {
    expect(formatDuration("PT30M", MustTestLocales.boIN)).toBe("30 min");
  });

  it("renders PT30M for locale ms-MY", () => {
    expect(formatDuration("PT30M", MustTestLocales.msMY)).toBe("30 minit");
  });

  it("renders PT30M for locale id-ID", () => {
    expect(formatDuration("PT30M", MustTestLocales.idID)).toBe("30 menit");
  });

  it.each`
    style       | expected
    ${"long"}   | ${"1 hari, 2 jam dan 30 minit"}
    ${"short"}  | ${"1 hari, 2 j dan 30 min"}
    ${"narrow"} | ${"1 h, 2 j dan 30 min"}
  `(
    "renders P1DT2H30M in the $style style for locale ms-MY",
    ({ style, expected }) => {
      expect(formatDuration("P1DT2H30M", MustTestLocales.msMY, { style })).toBe(
        expected,
      );
    },
  );

  it.each`
    style       | expected
    ${"long"}   | ${"1 hari, 2 jam, dan 30 menit"}
    ${"short"}  | ${"1 hr, 2 j, dan 30 mnt"}
    ${"narrow"} | ${"1 hr, 2 j, dan 30 mnt"}
  `(
    "renders P1DT2H30M in the $style style for locale id-ID",
    ({ style, expected }) => {
      expect(formatDuration("P1DT2H30M", MustTestLocales.idID, { style })).toBe(
        expected,
      );
    },
  );

  it.each`
    style       | expected
    ${"long"}   | ${"1 day, 2 hours, and 30 minutes"}
    ${"short"}  | ${"1 day, 2 hr, & 30 min"}
    ${"narrow"} | ${"1d, 2h, & 30m"}
  `(
    "renders P1DT2H30M with style $style as $expected",
    ({ style, expected }) => {
      expect(formatDuration("P1DT2H30M", "en-US", { style })).toBe(expected);
    },
  );

  it.each`
    value          | expected
    ${"P1Y2M3D"}   | ${"1 year, 2 months, and 3 days"}
    ${"P2W"}       | ${"2 weeks"}
    ${"PT5M"}      | ${"5 minutes"}
    ${"PT1.5S"}    | ${"1.5 seconds"}
    ${"P1DT0H30M"} | ${"1 day and 30 minutes"}
  `("renders $value as $expected", ({ value, expected }) => {
    expect(formatDuration(value, "en-US")).toBe(expected);
  });

  // Expected values come from the runtime's own Intl.NumberFormat (unit style,
  // maximumFractionDigits: 9, decimal-string input) and Intl.ListFormat, called directly.
  // Temporal allows 9 fraction digits on seconds up to 2^53 - 1 (IsValidDuration), so the
  // rendering must carry every digit the duration holds: no rounding, no float sum.
  it.each`
    value                              | style       | locale                  | expected
    ${"PT0.000000001S"}                | ${"long"}   | ${MustTestLocales.enUS} | ${"0.000000001 seconds"}
    ${"PT0.0004S"}                     | ${"long"}   | ${MustTestLocales.enUS} | ${"0.0004 seconds"}
    ${"PT1M0.0001S"}                   | ${"long"}   | ${MustTestLocales.enUS} | ${"1 minute and 0.0001 seconds"}
    ${"PT1.123456789S"}                | ${"long"}   | ${MustTestLocales.enUS} | ${"1.123456789 seconds"}
    ${"PT1.0005S"}                     | ${"long"}   | ${MustTestLocales.enUS} | ${"1.0005 seconds"}
    ${"PT9007199254740991.999999999S"} | ${"long"}   | ${MustTestLocales.enUS} | ${"9,007,199,254,740,991.999999999 seconds"}
    ${"-PT0.000000001S"}               | ${"long"}   | ${MustTestLocales.enUS} | ${"-0.000000001 seconds"}
    ${"PT0.000000001S"}                | ${"narrow"} | ${MustTestLocales.enUS} | ${"0.000000001s"}
    ${"PT1.123456789S"}                | ${"long"}   | ${MustTestLocales.deDE} | ${"1,123456789 Sekunden"}
  `(
    "renders sub-second $value exactly ($style, $locale) as $expected",
    ({ value, style, locale, expected }) => {
      expect(formatDuration(value, locale, { style })).toBe(expected);
    },
  );

  // Compatibility path for callers who relied on the pre-fix 3-digit rendering: round to the
  // millisecond first. "halfExpand" reproduces Intl.NumberFormat's default rounding mode; the
  // parseDuration default ("trunc") drops the extra digits instead.
  it.each`
    value               | roundingMode    | expected
    ${"PT1.123456789S"} | ${undefined}    | ${"1.123 seconds"}
    ${"PT1.0005S"}      | ${undefined}    | ${"1 second"}
    ${"PT1.0005S"}      | ${"halfExpand"} | ${"1.001 seconds"}
    ${"PT0.0004S"}      | ${"halfExpand"} | ${"0 seconds"}
  `(
    "renders $value rounded to milliseconds first (roundingMode $roundingMode) as $expected",
    ({ value, roundingMode, expected }) => {
      expect(
        formatDuration(
          parseDuration(value, { smallestUnit: "millisecond", roundingMode }),
          "en-US",
        ),
      ).toBe(expected);
    },
  );

  it("renders the zero seconds of a negative duration as 0, not -0, when zero: true", () => {
    expect(formatDuration("-PT1H", "en-US", { zero: true })).toBe(
      "0 years, 0 months, 0 weeks, 0 days, -1 hour, 0 minutes, and 0 seconds",
    );
  });

  it("omits zero-valued components by default", () => {
    expect(formatDuration("P1DT0H30M", "en-US")).toBe("1 day and 30 minutes");
  });

  it("includes zero-valued components when zero: true", () => {
    expect(formatDuration("P1DT0H30M", "en-US", { zero: true })).toBe(
      "0 years, 0 months, 0 weeks, 1 day, 0 hours, 30 minutes, and 0 seconds",
    );
  });

  it("renders a zero-length duration as '0 seconds' even with the default zero-omitting behavior", () => {
    expect(formatDuration("PT0S", "en-US")).toBe("0 seconds");
  });

  it("renders negative durations with a leading '-' on each component", () => {
    expect(formatDuration("-P1DT2H", "en-US")).toBe("-1 day and -2 hours");
  });

  it.each`
    invalidValue
    ${"not a duration"}
    ${""}
  `(
    "returns an empty string for invalid value '$invalidValue'",
    ({ invalidValue }) => {
      expect(formatDuration(invalidValue)).toBe("");
    },
  );

  it.each`
    value
    ${null}
    ${undefined}
    ${5}
    ${true}
    ${false}
    ${["PT1H"]}
    ${{}}
    ${{ days: 1 }}
  `("returns an empty string for non-string input $value", ({ value }) => {
    expect(formatDuration(value as never)).toBe("");
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"1 jour, 2 heures et 30 minutes"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(formatDuration("P1DT2H30M", locale)).toBe(expected);
  });
});
