import { formatTime } from "../format/formatTime";
import { getLocaleMeridiems } from "../locale/getLocaleMeridiems";
import { MustTestLocales } from "../../test";
import { parseTimeWithPattern } from "./parseTimeWithPattern";

describe("parseTimeWithPattern", () => {
  describe("numeric tokens", () => {
    it("parses HH (exactly 2 digits, zero-padded) individually", () => {
      expect(parseTimeWithPattern("09:00:00", "HH:mm:ss")).toBe("09:00:00");
    });

    it("parses H (1-2 digits) individually", () => {
      expect(parseTimeWithPattern("9:00:00", "H:mm:ss")).toBe("09:00:00");
    });

    it("parses hh (exactly 2 digits, zero-padded, 01-12) individually", () => {
      expect(parseTimeWithPattern("09:00:00 AM", "hh:mm:ss a")).toBe(
        "09:00:00",
      );
    });

    it("parses h (1-2 digits, 1-12) individually", () => {
      expect(parseTimeWithPattern("9:00:00 AM", "h:mm:ss a")).toBe("09:00:00");
    });

    it("parses mm (exactly 2 digits, zero-padded) individually", () => {
      expect(parseTimeWithPattern("00:05:00", "HH:mm:ss")).toBe("00:05:00");
    });

    it("parses m (1-2 digits) individually", () => {
      expect(parseTimeWithPattern("00:5:00", "HH:m:ss")).toBe("00:05:00");
    });

    it("parses ss (exactly 2 digits, zero-padded) individually", () => {
      expect(parseTimeWithPattern("00:00:09", "HH:mm:ss")).toBe("00:00:09");
    });

    it("parses s (1-2 digits) individually", () => {
      expect(parseTimeWithPattern("00:00:9", "HH:mm:s")).toBe("00:00:09");
    });

    it("parses SSS (exactly 3 digits) individually", () => {
      expect(parseTimeWithPattern("00:00:00.123", "HH:mm:ss.SSS")).toBe(
        "00:00:00.123",
      );
    });
  });

  describe("meridiem token (a) — 12h to 24h resolution", () => {
    it.each`
      value            | expected
      ${"12:30:45 AM"} | ${"00:30:45"}
      ${"01:30:45 AM"} | ${"01:30:45"}
      ${"11:30:45 AM"} | ${"11:30:45"}
      ${"12:30:45 PM"} | ${"12:30:45"}
      ${"01:30:45 PM"} | ${"13:30:45"}
      ${"11:30:45 PM"} | ${"23:30:45"}
    `(
      "resolves $value against hh:mm:ss a to $expected",
      ({ value, expected }) => {
        expect(parseTimeWithPattern(value, "hh:mm:ss a")).toBe(expected);
      },
    );

    it("defaults to AM (12 -> 0) when hh is used without an a token", () => {
      expect(parseTimeWithPattern("12:30:45", "hh:mm:ss")).toBe("00:30:45");
      expect(parseTimeWithPattern("05:30:45", "hh:mm:ss")).toBe("05:30:45");
    });

    it("defaults to en-US when locale is omitted but the a token is present", () => {
      expect(parseTimeWithPattern("02:30:45 PM", "hh:mm:ss a")).toBe(
        "14:30:45",
      );
    });
  });

  describe("meridiem token (a) — locale matrix", () => {
    // AM/PM labels are looked up live via getLocaleMeridiems (the same
    // lookup parseTimeWithPattern uses internally) rather than hardcoded,
    // so this stays correct across ICU/CLDR wording differences between
    // Node versions (see context/testing-standards — pt-PT's day period
    // wording in particular is documented to vary by ICU build).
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
      ${MustTestLocales.faIR}
      ${MustTestLocales.thTH}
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
    `("resolves 12-hour PM label for $locale to hour + 12", ({ locale }) => {
      const [am, pm] = getLocaleMeridiems(locale);
      expect(parseTimeWithPattern(`02:30:45 ${pm}`, "hh:mm:ss a", locale)).toBe(
        "14:30:45",
      );
      expect(parseTimeWithPattern(`02:30:45 ${am}`, "hh:mm:ss a", locale)).toBe(
        "02:30:45",
      );
    });
  });

  describe("meridiems and separators of the locales added to the matrix", () => {
    it.each`
      locale                  | value             | pattern       | expected
      ${MustTestLocales.faIR} | ${"2:30 ب.ظ."}    | ${"h:mm a"}   | ${"14:30:00"}
      ${MustTestLocales.faIR} | ${"2:30 ق.ظ."}    | ${"h:mm a"}   | ${"02:30:00"}
      ${MustTestLocales.thTH} | ${"2:30 PM"}      | ${"h:mm a"}   | ${"14:30:00"}
      ${MustTestLocales.thTH} | ${"2:30 AM"}      | ${"h:mm a"}   | ${"02:30:00"}
      ${MustTestLocales.arEG} | ${"2:30 م"}       | ${"h:mm a"}   | ${"14:30:00"}
      ${MustTestLocales.arEG} | ${"2:30 ص"}       | ${"h:mm a"}   | ${"02:30:00"}
      ${MustTestLocales.fiFI} | ${"2.30 ip."}     | ${"h.mm a"}   | ${"14:30:00"}
      ${MustTestLocales.fiFI} | ${"2.30 ap."}     | ${"h.mm a"}   | ${"02:30:00"}
      ${MustTestLocales.fiFI} | ${"14.30.45"}     | ${"HH.mm.ss"} | ${"14:30:45"}
      ${MustTestLocales.ptBR} | ${"2:30 PM"}      | ${"h:mm a"}   | ${"14:30:00"}
      ${MustTestLocales.ptBR} | ${"2:30 AM"}      | ${"h:mm a"}   | ${"02:30:00"}
      ${MustTestLocales.hyAM} | ${"2:30 PM"}      | ${"h:mm a"}   | ${"14:30:00"}
      ${MustTestLocales.viVN} | ${"02:30 CH"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.myMM} | ${"02:30 ညနေ"}    | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.loLA} | ${"02:30 ຫຼັງທ່ຽງ"}  | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.kmKH} | ${"02:30 PM"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.bnBD} | ${"02:30 PM"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.bnBD} | ${"০২:৩০ PM"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.hyAM} | ${"2:30 AM"}      | ${"h:mm a"}   | ${"02:30:00"}
      ${MustTestLocales.viVN} | ${"02:30 SA"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.myMM} | ${"02:30 နံနက်"}    | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.loLA} | ${"02:30 ກ່ອນທ່ຽງ"} | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.kmKH} | ${"02:30 AM"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.boCN} | ${"02:30 ཕྱི་དྲོ་"}   | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.boCN} | ${"02:30 སྔ་དྲོ་"}   | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.boIN} | ${"2:30 ཕྱི་དྲོ་"}    | ${"h:mm a"}   | ${"14:30:00"}
      ${MustTestLocales.boIN} | ${"2:30 སྔ་དྲོ་"}    | ${"h:mm a"}   | ${"02:30:00"}
      ${MustTestLocales.bnBD} | ${"02:30 AM"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.msMY} | ${"02:30 PTG"}    | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.msMY} | ${"02:30 PG"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.idID} | ${"02:30 PM"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.idID} | ${"02:30 AM"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.hiIN} | ${"02:30 pm"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.hiIN} | ${"02:30 am"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.neNP} | ${"02:30 अपराह्न"} | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.neNP} | ${"०२:३० अपराह्न"} | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.neNP} | ${"02:30 पूर्वाह्न"} | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.guIN} | ${"02:30 PM"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.guIN} | ${"02:30 AM"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.guIN} | ${"12:00 am"}     | ${"hh:mm a"}  | ${"00:00:00"}
      ${MustTestLocales.paIN} | ${"02:30 PM"}     | ${"hh:mm a"}  | ${"14:30:00"}
      ${MustTestLocales.paIN} | ${"02:30 AM"}     | ${"hh:mm a"}  | ${"02:30:00"}
      ${MustTestLocales.jvID} | ${"2:30 Wengi"}   | ${"h:mm a"}   | ${"14:30:00"}
      ${MustTestLocales.jvID} | ${"2:30 Isuk"}    | ${"h:mm a"}   | ${"02:30:00"}
      ${MustTestLocales.jvID} | ${"2:30 PM"}      | ${"h:mm a"}   | ${""}
    `(
      "reads $value against $pattern in $locale as '$expected'",
      ({ locale, value, pattern, expected }) => {
        expect(parseTimeWithPattern(value, pattern, locale)).toBe(expected);
      },
    );
  });

  describe("literal text", () => {
    it("matches a literal separator not requiring quoting", () => {
      expect(parseTimeWithPattern("14.30.45", "HH.mm.ss")).toBe("14:30:45");
    });

    it("matches a quoted literal segment verbatim", () => {
      expect(parseTimeWithPattern("Time: 14:30:45", "'Time: 'HH:mm:ss")).toBe(
        "14:30:45",
      );
    });

    it("matches a doubled '' inside a quoted segment as one literal quote character", () => {
      expect(
        parseTimeWithPattern("o'clock 14:30:45", "'o''clock' HH:mm:ss"),
      ).toBe("14:30:45");
    });

    // UTS #35 Part 4, Date Format Patterns: "Two adjacent single vertical
    // quotes (''), which represent a literal single quote, either inside or
    // outside quoted text."
    it.each`
      value              | pattern              | expected      | why
      ${"14'30"}         | ${"HH''mm"}          | ${"14:30:00"} | ${"'' between fields is one literal quote"}
      ${"1430"}          | ${"HH''mm"}          | ${""}         | ${"the literal quote is missing from the value"}
      ${"'14:30'"}       | ${"''HH:mm''"}       | ${"14:30:00"} | ${"'' at the start and end of the pattern"}
      ${"''14:30"}       | ${"''''HH:mm"}       | ${"14:30:00"} | ${"'''' is two '' pairs, two literal quotes"}
      ${"'14:30"}        | ${"''''HH:mm"}       | ${""}         | ${"'''' needs two literal quotes, not one"}
      ${"'14:30"}        | ${"'''HH:mm"}        | ${""}         | ${"''' leaves the third quote unterminated"}
      ${"12 o'clock PM"} | ${"hh 'o''clock' a"} | ${"12:00:00"} | ${"the quoting of the UTS #35 example pattern hh 'o''clock' a, zzzz, without its zone field"}
    `(
      'returns "$expected" for "$value" against "$pattern" ($why)',
      ({ value, pattern, expected }) => {
        expect(parseTimeWithPattern(value, pattern)).toBe(expected);
      },
    );

    it('returns "" for an unterminated quote (malformed pattern)', () => {
      expect(parseTimeWithPattern("14:30:45", "HH:mm:ss'")).toBe("");
    });
  });

  describe("shape-valid but time-invalid input (Temporal handoff regression)", () => {
    it('returns "" for hour 25 against HH:mm', () => {
      expect(parseTimeWithPattern("25:00", "HH:mm")).toBe("");
    });

    it('returns "" for minute 60 against HH:mm', () => {
      expect(parseTimeWithPattern("10:60", "HH:mm")).toBe("");
    });
  });

  describe("value not matching pattern", () => {
    it.each`
      value           | pattern
      ${"14-30-45"}   | ${"HH:mm:ss"}
      ${"not a time"} | ${"HH:mm:ss"}
      ${"14:30:45x"}  | ${"HH:mm:ss"}
    `(
      'returns "" when $value does not match $pattern',
      ({ value, pattern }) => {
        expect(parseTimeWithPattern(value, pattern)).toBe("");
      },
    );
  });

  describe("malformed pattern", () => {
    it.each`
      description                       | pattern
      ${"unrecognized letter Q"}        | ${"HH:QQ:ss"}
      ${"unsupported width hhh"}        | ${"hhh:mm:ss"}
      ${"unsupported width SS"}         | ${"HH:mm:ss.SS"}
      ${"unsupported width aa"}         | ${"hh:mm:ss aa"}
      ${"duplicate field (H and hh)"}   | ${"HH hh:mm:ss a"}
      ${"date token y in time pattern"} | ${"yyyy HH:mm:ss"}
      ${"date token M in time pattern"} | ${"MM HH:mm:ss"}
      ${"date token E in time pattern"} | ${"EEEE HH:mm:ss"}
      ${"empty pattern"}                | ${""}
    `('returns "" for $description', ({ pattern }) => {
      expect(parseTimeWithPattern("14:30:45", pattern)).toBe("");
    });
  });

  describe("invalid input", () => {
    it.each`
      description                  | value         | pattern       | locale
      ${"non-string value"}        | ${123}        | ${"HH:mm:ss"} | ${undefined}
      ${"non-string value (null)"} | ${null}       | ${"HH:mm:ss"} | ${undefined}
      ${"non-string pattern"}      | ${"14:30:45"} | ${123}        | ${undefined}
      ${"non-string locale"}       | ${"14:30:45"} | ${"HH:mm:ss"} | ${42}
      ${"empty value"}             | ${""}         | ${"HH:mm:ss"} | ${undefined}
    `('returns "" when $description', ({ value, pattern, locale }) => {
      expect(
        parseTimeWithPattern(
          value as unknown as string,
          pattern as unknown as string,
          locale as unknown as string,
        ),
      ).toBe("");
    });
  });

  // ECMA-402 CanonicalizeLocaleList: the pattern's names are read from the first tag of a locale list
  // with locale data; a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.jaJP, MustTestLocales.enUS]} | ${"22:20:00"}
    ${[MustTestLocales.enUS, MustTestLocales.frFR]} | ${""}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `(
    "returns '$expected' for the Japanese meridiem 午後 with locale list $locale",
    ({ locale, expected }) => {
      expect(parseTimeWithPattern("午後 10:20", "a h:mm", locale)).toBe(
        expected,
      );
    },
  );
});

describe("parseTimeWithPattern reads back the Syriac meridiem formatTime writes", () => {
  // The Syriac abbreviation mark U+070F is a format character but part of the word
  // (Unicode 16.0 §9.3); only bidi controls are layout noise.
  it("round-trips a syr h:mm a time with its leading U+070F", () => {
    const text = formatTime("14:30", "syr", {
      hour: "numeric",
      minute: "2-digit",
    });
    expect(text).toContain("\u070F");
    expect(parseTimeWithPattern(text, "h:mm a", "syr")).toBe("14:30:00");
  });
});
