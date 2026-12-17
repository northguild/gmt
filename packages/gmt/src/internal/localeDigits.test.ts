import { describe, expect, it } from "vitest";
import {
  LOCALE_DIGITS_MEMO_MAX,
  localeDigitsMemoSize,
  nativeDigitsFor,
} from "./localeDigits";

const EXTENDED_ARABIC_INDIC = "۰۱۲۳۴۵۶۷۸۹".split("");

describe("nativeDigitsFor", () => {
  it.each`
    locale               | expected
    ${"fa-IR"}           | ${EXTENDED_ARABIC_INDIC}
    ${"en-US"}           | ${null}
    ${"en-US-u-nu-arab"} | ${"٠١٢٣٤٥٦٧٨٩".split("")}
    ${"not a locale"}    | ${null}
    ${"en-US-u-nu-adlm"} | ${null}
  `("reads $locale as $expected", ({ locale, expected }) => {
    expect(nativeDigitsFor(locale)).toEqual(expected);
  });

  it("keeps the memo at or below its bound across many distinct tags", () => {
    for (let n = 0; n < LOCALE_DIGITS_MEMO_MAX * 2 + 5; n += 1) {
      nativeDigitsFor(`en-x-d${n.toString(36)}`);
    }
    expect(localeDigitsMemoSize()).toBeLessThanOrEqual(LOCALE_DIGITS_MEMO_MAX);
    expect(nativeDigitsFor("fa-IR")).toEqual(EXTENDED_ARABIC_INDIC);
  });

  it("answers from the Intl.NumberFormat installed now, not the one it first read", () => {
    expect(nativeDigitsFor("fa-IR")).toEqual(EXTENDED_ARABIC_INDIC);
    const Native = Intl.NumberFormat;
    class Ascii extends Native {
      constructor(locales?: string | string[], options?: object) {
        super(locales, options);
      }
      override resolvedOptions(): Intl.ResolvedNumberFormatOptions {
        return { ...super.resolvedOptions(), numberingSystem: "latn" };
      }
    }
    Intl.NumberFormat = Ascii as typeof Intl.NumberFormat;
    try {
      expect(nativeDigitsFor("fa-IR")).toBeNull();
    } finally {
      Intl.NumberFormat = Native;
    }
    expect(nativeDigitsFor("fa-IR")).toEqual(EXTENDED_ARABIC_INDIC);
  });
});
