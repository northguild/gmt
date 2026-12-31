import {
  MustTestLocales,
  expectOneOfDateTimeIcu,
  viNgayVariants,
} from "../../test";
import { systemTimeZone } from "../../internal/resolveLocale";
import { formatUnix } from "./formatUnix";

vi.mock("../../internal/resolveLocale", { spy: true });

// Base: 2024-02-29T00:00:00Z (Thursday — leap day)
const REF_MS = 1709164800000;
const REF_S = 1709164800;

describe("formatUnix", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.mocked(systemTimeZone).mockReset();
  });

  // ---------------------------------------------------------------------------
  // Basic en-US formatting with UTC timezone (all dateStyle/timeStyle combos)
  // PlainDateTime.toLocaleString is used internally, so the output does NOT
  // include a timezone name even with full/long styles.
  // ---------------------------------------------------------------------------
  describe("en-US style variants (UTC)", () => {
    it.each`
      options                                         | expected
      ${{ dateStyle: "full", timeStyle: "full" }}     | ${"Thursday, February 29, 2024 at 12:00:00 AM"}
      ${{ dateStyle: "long", timeStyle: "long" }}     | ${"February 29, 2024 at 12:00:00 AM"}
      ${{ dateStyle: "medium", timeStyle: "medium" }} | ${"Feb 29, 2024, 12:00:00 AM"}
      ${{ dateStyle: "short", timeStyle: "short" }}   | ${"2/29/24, 12:00 AM"}
    `("formats $options as $expected", ({ options, expected }) => {
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          ...options,
          timeZone: "UTC",
        }),
      ).toBe(expected);
    });
  });

  // ---------------------------------------------------------------------------
  // Locale coverage — medium/short, UTC
  // One representative case across all MustTestLocales.
  // ---------------------------------------------------------------------------
  describe("locale coverage — medium/short (UTC)", () => {
    it.each`
      locale                  | expected
      ${MustTestLocales.enUS} | ${"Feb 29, 2024, 12:00 AM"}
      ${MustTestLocales.enGB} | ${"29 Feb 2024, 00:00"}
      ${MustTestLocales.deDE} | ${"29.02.2024, 00:00"}
      ${MustTestLocales.frFR} | ${"29 févr. 2024, 00:00"}
      ${MustTestLocales.esES} | ${"29 feb 2024, 0:00"}
      ${MustTestLocales.itIT} | ${"29 feb 2024, 00:00"}
      ${MustTestLocales.ptPT} | ${"29/02/2024, 00:00"}
      ${MustTestLocales.svSE} | ${"29 feb. 2024 00:00"}
      ${MustTestLocales.isIS} | ${"29. feb. 2024, 00:00"}
      ${MustTestLocales.zhCN} | ${"2024年2月29日 00:00"}
      ${MustTestLocales.zhTW} | ${"2024年2月29日 凌晨12:00"}
      ${MustTestLocales.jaJP} | ${"2024/02/29 0:00"}
      ${MustTestLocales.koKR} | ${"2024. 2. 29. 오전 12:00"}
      ${MustTestLocales.arSA} | ${"٢٩/٠٢/٢٠٢٤، ١٢:٠٠ ص"}
      ${MustTestLocales.heIL} | ${"29 בפבר׳ 2024, 0:00"}
      ${MustTestLocales.ruRU} | ${"29 февр. 2024 г., 00:00"}
      ${MustTestLocales.trTR} | ${"29 Şub 2024 00:00"}
      ${MustTestLocales.faIR} | ${"۱۰ اسفند ۱۴۰۲، ۰:۰۰"}
      ${MustTestLocales.thTH} | ${"29 ก.พ. 2567 00:00"}
      ${MustTestLocales.arEG} | ${"٢٩/٠٢/٢٠٢٤، ١٢:٠٠ ص"}
      ${MustTestLocales.fiFI} | ${"29.2.2024 klo 0.00"}
      ${MustTestLocales.ptBR} | ${"29 de fev. de 2024, 00:00"}
      ${MustTestLocales.hyAM} | ${"29 փտվ, 2024 թ., 00:00"}
      ${MustTestLocales.viVN} | ${"00:00 29 thg 2, 2024"}
      ${MustTestLocales.myMM} | ${"၂၀၂၄ ဖေ ၂၉ ၀:၀၀"}
      ${MustTestLocales.loLA} | ${"29 ກ.ພ. 2024, 0:00"}
      ${MustTestLocales.kmKH} | ${"29 កុម្ភៈ 2024, 12:00 AM"}
      ${MustTestLocales.boCN} | ${"2024 ལོའི་ཟླ་༢ཚེས་29 00:00"}
      ${MustTestLocales.boIN} | ${"2024 ལོའི་ཟླ་༢ཚེས་29 12:00 སྔ་དྲོ་"}
      ${MustTestLocales.bnBD} | ${"২৯ ফেব, ২০২৪, ১২:০০ AM"}
      ${MustTestLocales.msMY} | ${"29 Feb 2024, 12:00 PG"}
      ${MustTestLocales.idID} | ${"29 Feb 2024, 00.00"}
      ${MustTestLocales.hiIN} | ${"29 फ़र॰ 2024, 12:00 am"}
      ${MustTestLocales.neNP} | ${"२०२४ फेब्रुअरी २९, ००:००"}
      ${MustTestLocales.guIN} | ${"29 ફેબ્રુ, 2024 12:00 AM"}
      ${MustTestLocales.paIN} | ${"29 ਫ਼ਰ 2024, 12:00 AM"}
      ${MustTestLocales.jvID} | ${"29 Feb 2024, 00:00"}
    `("formats for $locale as $expected", ({ locale, expected }) => {
      const options = {
        dateStyle: "medium" as const,
        timeStyle: "short" as const,
        timeZone: "UTC" as const,
      };
      expectOneOfDateTimeIcu(
        formatUnix(REF_MS, locale, options),
        viNgayVariants(expected),
      );
    });
  });

  // ---------------------------------------------------------------------------
  // Timezone handling
  // REF_MS = 2024-02-29T00:00:00Z (February is CET/EST/JST offsets below)
  // ---------------------------------------------------------------------------
  describe("timezone handling", () => {
    it.each`
      timeZone              | expected
      ${"UTC"}              | ${"February 29, 2024 at 12:00:00 AM"}
      ${"Europe/Paris"}     | ${"February 29, 2024 at 1:00:00 AM"}
      ${"America/New_York"} | ${"February 28, 2024 at 7:00:00 PM"}
      ${"Asia/Tokyo"}       | ${"February 29, 2024 at 9:00:00 AM"}
    `("converts REF_MS to $timeZone as $expected", ({ timeZone, expected }) => {
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          dateStyle: "long",
          timeStyle: "long",
          timeZone,
        }),
      ).toBe(expected);
    });

    it("defaults to system timezone when no timeZone is provided", () => {
      vi.mocked(systemTimeZone).mockReturnValue("UTC");
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          dateStyle: "long",
          timeStyle: "long",
        }),
      ).toBe("February 29, 2024 at 12:00:00 AM");
    });

    it("reads the system time zone when timeZone is 'local'", () => {
      vi.mocked(systemTimeZone).mockReturnValue("Europe/Paris");
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          dateStyle: "long",
          timeStyle: "long",
          timeZone: "local",
        }),
      ).toBe("February 29, 2024 at 1:00:00 AM");
    });

    // ECMA-402 and Temporal throw RangeError for an unknown zone, so a typo is the sentinel, never UTC.
    it.each`
      timeZone              | timeZoneLabel
      ${"Invalid/Zone"}     | ${"'Invalid/Zone'"}
      ${"America/New_Yrok"} | ${"'America/New_Yrok'"}
      ${""}                 | ${"''"}
      ${null}               | ${"null"}
    `("returns '' for invalid timeZone $timeZoneLabel", ({ timeZone }) => {
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          dateStyle: "long",
          timeStyle: "long",
          timeZone,
        }),
      ).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // includeTimeZoneName — mirrors formatUtc.includeTimeZoneName
  // ---------------------------------------------------------------------------
  describe("includeTimeZoneName", () => {
    it("omits the timezone name by default (PlainDateTime path)", () => {
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          dateStyle: "long",
          timeStyle: "long",
          timeZone: "UTC",
        }),
      ).toBe("February 29, 2024 at 12:00:00 AM");
    });

    it("includes the timezone name when includeTimeZoneName is true", () => {
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          dateStyle: "long",
          timeStyle: "long",
          timeZone: "UTC",
          includeTimeZoneName: true,
        }),
      ).toContain("UTC");
    });
  });

  // ---------------------------------------------------------------------------
  // epochUnit: "seconds"
  // ---------------------------------------------------------------------------
  describe("epochUnit: seconds", () => {
    it("formats a unix-seconds value identically to the ms equivalent", () => {
      expect(
        formatUnix(REF_S, MustTestLocales.enUS, {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "UTC",
          epochUnit: "seconds",
        }),
      ).toBe("Feb 29, 2024, 12:00 AM");
    });

    it("returns '' for an invalid epochUnit string", () => {
      expect(
        formatUnix(REF_MS, MustTestLocales.enUS, {
          epochUnit: "hours" as never,
        }),
      ).toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // Numeric string input
  // ---------------------------------------------------------------------------
  describe("numeric string input", () => {
    it("accepts a numeric ms string", () => {
      expect(
        formatUnix(String(REF_MS), MustTestLocales.enUS, {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "UTC",
        }),
      ).toBe("Feb 29, 2024, 12:00 AM");
    });

    it("accepts a negative numeric string (pre-epoch date)", () => {
      // -86400000 = 1969-12-31T00:00:00Z
      expect(
        formatUnix("-86400000", MustTestLocales.enUS, {
          dateStyle: "short",
          timeStyle: "short",
          timeZone: "UTC",
        }),
      ).not.toBe("");
    });
  });

  // ---------------------------------------------------------------------------
  // Invalid inputs — must return ""
  // ---------------------------------------------------------------------------
  describe("invalid inputs", () => {
    it.each`
      value             | valueLabel
      ${"not-a-number"} | ${"'not-a-number'"}
      ${"12.5ms"}       | ${"'12.5ms'"}
      ${""}             | ${"''"}
      ${null}           | ${"null"}
      ${undefined}      | ${"undefined"}
      ${NaN}            | ${"NaN"}
      ${Infinity}       | ${"Infinity"}
      ${-Infinity}      | ${"-Infinity"}
      ${true}           | ${"true"}
    `("returns '' for $valueLabel", ({ value }) => {
      expect(
        formatUnix(value as never, MustTestLocales.enUS, { timeZone: "UTC" }),
      ).toBe("");
    });
  });

  // The plain path formats the wall clock as a PlainDateTime (GetDateTimeFormat
  // ~any~, ~all~, ~relevant~); includeTimeZoneName formats it as a
  // ZonedDateTime (~any~, ~zoned-date-time~, ~all~). Expected values: native
  // Intl.DateTimeFormat with the adjusted options.
  it.each`
    value         | locale                   | options                                                             | expected                                  | reason
    ${1706970645} | ${"ja-JP-u-ca-japanese"} | ${{ epochUnit: "seconds", year: "numeric", month: "long" }}         | ${"令和6年2月"}                           | ${"requested long month kept"}
    ${1706970645} | ${"en-US"}               | ${{ epochUnit: "seconds", era: "long" }}                            | ${"2/3/2024 Anno Domini, 2:30:45 PM"}     | ${"era alone gets the date and time defaults"}
    ${1706970645} | ${"en-US"}               | ${{ epochUnit: "seconds", era: "long", includeTimeZoneName: true }} | ${"2/3/2024 Anno Domini, 2:30:45 PM UTC"} | ${"era alone gets the zoned defaults"}
    ${0}          | ${"en-US"}               | ${{ timeZoneName: "short" }}                                        | ${"1/1/1970, 12:00:00 AM"}                | ${"timeZoneName is not inherited on the plain path"}
  `(
    "formats $value in $locale with $options to $expected ($reason)",
    ({ value, locale, options, expected }) => {
      expect(formatUnix(value, locale, options)).toBe(expected);
    },
  );
});

// ECMA-402 CoerceOptionsToObject throws TypeError for null options (`new Intl.DateTimeFormat("en",
// null)`), so null is invalid input; undefined is the defaults.
describe("formatUnix with null options", () => {
  it("returns an empty string for 1710685845000 with options null", () => {
    expect(formatUnix(1710685845000, MustTestLocales.enUS, null as never)).toBe(
      "",
    );
  });
});

// ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
// is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
// Intl with the same list (Chromium 153).
describe("formatUnix with a locale list", () => {
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"17 mars 2024"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatUnix(1710685845000, locale as string[], { dateStyle: "long" }),
    ).toBe(expected);
  });
});

// ECMA-402 reads each option with Get, which follows the prototype chain: an inherited option is
// an option. 1710532800000 is 2024-03-15T20:00:00Z, a Friday; in Asia/Tokyo (UTC+9) it is
// 05:00 on Saturday 16 March.
describe("formatUnix with inherited options", () => {
  it.each`
    label                                    | options                                                         | expected
    ${'an own dateStyle: "full"'}            | ${{ dateStyle: "full" }}                                        | ${"Friday, March 15, 2024"}
    ${'an inherited dateStyle: "full"'}      | ${Object.create({ dateStyle: "full" })}                         | ${"Friday, March 15, 2024"}
    ${'an inherited timeZone: "Asia/Tokyo"'} | ${Object.create({ dateStyle: "full", timeZone: "Asia/Tokyo" })} | ${"Saturday, March 16, 2024"}
  `(
    "returns $expected for 1710532800000 with $label",
    ({ options, expected }) => {
      expect(formatUnix(1710532800000, "en-US", options)).toBe(expected);
    },
  );
});

// ECMA-402 GetOption would turn an object option into its ToString. A function accepts a
// string for a string option and nothing else, so it returns its sentinel and the caller's
// toString() is never run.
describe("formatUnix with an option that is an object", () => {
  it("returns the sentinel for month given as an object, and never calls its toString()", () => {
    let coercions = 0;
    const month = {
      toString() {
        coercions += 1;
        return coercions === 1 ? "long" : "narrow";
      },
    };
    const out = formatUnix(1710532800000, "en-US", {
      month,
      day: "numeric",
    } as never);
    expect({ out, coercions }).toEqual({ out: "", coercions: 0 });
  });
});

// A mocked row must not leak: the module is replaced with a spy for the whole file, and Vitest
// restores only spies it created itself, so each file resets this one explicitly.
describe("the system time zone after a mocked row", () => {
  afterEach(() => {
    vi.mocked(systemTimeZone).mockReset();
  });

  it("returns the mocked zone while a row replaces it", () => {
    vi.mocked(systemTimeZone).mockReturnValue("Pacific/Kiritimati");
    expect(systemTimeZone()).toBe("Pacific/Kiritimati");
  });

  it("returns the host's own zone again in the next row", () => {
    expect(systemTimeZone()).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone,
    );
  });
});
