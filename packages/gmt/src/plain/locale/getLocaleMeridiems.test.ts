import {
  MustTestLocales,
  expectDateTimeEqual,
  expectOneOfDateTimeIcu,
  oneOfIcu,
} from "../../test";
import { formatTime } from "../format/formatTime";
import { parseDateTimeWithPattern } from "../parse/parseDateTimeWithPattern";
import { getLocaleMeridiems } from "./getLocaleMeridiems";

describe("getLocaleMeridiems", () => {
  // One label per locale on every supported runtime. CJK labels go through
  // `expectDateTimeEqual`, which tolerates the ASCII "AM"/"PM" some CI ICU
  // builds render (see `test/icuVariants.ts`).
  it.each`
    locale                  | am          | pm
    ${MustTestLocales.enUS} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.enGB} | ${"am"}     | ${"pm"}
    ${MustTestLocales.deDE} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.frFR} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.itIT} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.svSE} | ${"fm"}     | ${"em"}
    ${MustTestLocales.isIS} | ${"f.h."}   | ${"e.h."}
    ${MustTestLocales.zhCN} | ${"上午"}   | ${"下午"}
    ${MustTestLocales.zhTW} | ${"上午"}   | ${"下午"}
    ${MustTestLocales.jaJP} | ${"午前"}   | ${"午後"}
    ${MustTestLocales.koKR} | ${"오전"}   | ${"오후"}
    ${MustTestLocales.arSA} | ${"ص"}      | ${"م"}
    ${MustTestLocales.heIL} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.ruRU} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.trTR} | ${"ÖÖ"}     | ${"ÖS"}
    ${MustTestLocales.faIR} | ${"ق.ظ."}   | ${"ب.ظ."}
    ${MustTestLocales.thTH} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.arEG} | ${"ص"}      | ${"م"}
    ${MustTestLocales.fiFI} | ${"ap."}    | ${"ip."}
    ${MustTestLocales.ptBR} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.hyAM} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.viVN} | ${"SA"}     | ${"CH"}
    ${MustTestLocales.myMM} | ${"နံနက်"}    | ${"ညနေ"}
    ${MustTestLocales.loLA} | ${"ກ່ອນທ່ຽງ"} | ${"ຫຼັງທ່ຽງ"}
    ${MustTestLocales.kmKH} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.boCN} | ${"སྔ་དྲོ་"}   | ${"ཕྱི་དྲོ་"}
    ${MustTestLocales.boIN} | ${"སྔ་དྲོ་"}   | ${"ཕྱི་དྲོ་"}
    ${MustTestLocales.bnBD} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.msMY} | ${"PG"}     | ${"PTG"}
    ${MustTestLocales.idID} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.hiIN} | ${"am"}     | ${"pm"}
    ${MustTestLocales.neNP} | ${"पूर्वाह्न"} | ${"अपराह्न"}
    ${MustTestLocales.guIN} | ${"AM"}     | ${"PM"}
    ${MustTestLocales.paIN} | ${"AM"}     | ${"PM"}
    ${"pa-Arab-PK"}         | ${"AM"}     | ${"PM"}
    ${MustTestLocales.jvID} | ${"Isuk"}   | ${"Wengi"}
  `("returns [$am, $pm] for $locale", ({ locale, am, pm }) => {
    const [actualAm, actualPm] = getLocaleMeridiems(locale);
    expectDateTimeEqual(actualAm, am);
    expectDateTimeEqual(actualPm, pm);
  });

  // pt-PT, where CLDR changed "da manhã"/"da tarde" (ICU 77 / CLDR 47) to "a.m."/"p.m."
  // (ICU 78 / CLDR 48).
  it.each`
    locale                  | am                              | pm
    ${MustTestLocales.ptPT} | ${oneOfIcu("a.m.", "da manhã")} | ${oneOfIcu("p.m.", "da tarde")}
  `(
    "returns [AM-label, PM-label] for $locale as one of the known ICU variants",
    ({ locale, am, pm }) => {
      const [actualAm, actualPm] = getLocaleMeridiems(locale);
      expectOneOfDateTimeIcu(actualAm, am);
      expectOneOfDateTimeIcu(actualPm, pm);
    },
  );

  // CLDR writes a no-break space inside these labels, which `formatTime` prints as a plain space.
  it.each`
    locale                  | am         | pm
    ${MustTestLocales.esES} | ${"a. m."} | ${"p. m."}
    ${"es-AR"}              | ${"a. m."} | ${"p. m."}
    ${"es-CO"}              | ${"a. m."} | ${"p. m."}
    ${"ca-ES"}              | ${"a. m."} | ${"p. m."}
  `(
    "spells the $locale labels as formatTime prints them",
    ({ locale, am, pm }) => {
      const options = {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      } as const;
      expect(getLocaleMeridiems(locale)).toEqual([am, pm]);
      expect(formatTime("09:05:00", locale, options)).toBe(`9:05 ${am}`);
      expect(
        parseDateTimeWithPattern(
          `2024-01-01 09:05 ${pm}`,
          "yyyy-MM-dd hh:mm a",
          locale,
        ),
      ).toBe("2024-01-01T21:05:00");
    },
  );

  it("varies by locale", () => {
    expect(getLocaleMeridiems(MustTestLocales.enUS)).toEqual(["AM", "PM"]);
    expect(getLocaleMeridiems(MustTestLocales.enGB)).toEqual(["am", "pm"]);
    expect(getLocaleMeridiems(MustTestLocales.svSE)).toEqual(["fm", "em"]);
    const [zhAm, zhPm] = getLocaleMeridiems(MustTestLocales.zhCN);
    expectDateTimeEqual(zhAm, "上午");
    expectDateTimeEqual(zhPm, "下午");
  });

  it("returns an empty array for invalid locales", () => {
    expect(getLocaleMeridiems("")).toEqual([]);
    expect(getLocaleMeridiems("!!!")).toEqual([]);
    expect(getLocaleMeridiems(123 as unknown as string)).toEqual([]);
  });

  it("always returns exactly 2 labels", () => {
    for (const locale of Object.values(MustTestLocales)) {
      expect(getLocaleMeridiems(locale)).toHaveLength(2);
    }
  });

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back to the host's default locale instead of throwing, so the sentinel would be wrong here.
  // Only the length is asserted, because the labels depend on the host locale.
  it("falls back for a well-formed tag with no locale data instead of returning []", () => {
    expect(getLocaleMeridiems("not-a-locale")).toHaveLength(2);
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (en-US weeks start on Sunday, fr-FR on Monday, ar-EG weekends are Friday and
  // Saturday: Intl.Locale#getWeekInfo), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${["AM", "PM"]}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${[]}
    ${[42]}                                         | ${[]}
  `("returns $expected for locale list $locale", ({ locale, expected }) => {
    expect(getLocaleMeridiems(locale)).toEqual(expected);
  });

  it.each`
    locale                                          | expected
    ${[MustTestLocales.jaJP, MustTestLocales.enUS]} | ${["午前", "午後"]}
  `("returns $expected for locale list $locale", ({ locale, expected }) => {
    expect(getLocaleMeridiems(locale)).toEqual(expected);
  });
});
