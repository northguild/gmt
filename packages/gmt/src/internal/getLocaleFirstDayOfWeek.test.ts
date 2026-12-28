import { MustTestLocales } from "../test";
import { getLocaleFirstDayOfWeek } from "./getLocaleFirstDayOfWeek";
import { runtimeWeekInfo } from "../test/runtimeWeekInfo";

describe("getLocaleFirstDayOfWeek", () => {
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${7}
    ${MustTestLocales.enGB} | ${1}
    ${MustTestLocales.deDE} | ${1}
    ${MustTestLocales.frFR} | ${1}
    ${MustTestLocales.esES} | ${1}
    ${MustTestLocales.itIT} | ${1}
    ${MustTestLocales.ptPT} | ${7}
    ${MustTestLocales.svSE} | ${1}
    ${MustTestLocales.zhCN} | ${1}
    ${MustTestLocales.zhTW} | ${7}
    ${MustTestLocales.jaJP} | ${7}
    ${MustTestLocales.koKR} | ${7}
    ${MustTestLocales.arSA} | ${7}
    ${MustTestLocales.heIL} | ${7}
    ${MustTestLocales.ruRU} | ${1}
    ${MustTestLocales.trTR} | ${1}
    ${MustTestLocales.faIR} | ${6}
    ${MustTestLocales.thTH} | ${7}
    ${MustTestLocales.arEG} | ${6}
    ${MustTestLocales.fiFI} | ${1}
    ${MustTestLocales.ptBR} | ${7}
    ${MustTestLocales.hyAM} | ${1}
    ${MustTestLocales.viVN} | ${1}
    ${MustTestLocales.myMM} | ${7}
    ${MustTestLocales.loLA} | ${7}
    ${MustTestLocales.kmKH} | ${7}
    ${MustTestLocales.boCN} | ${1}
    ${MustTestLocales.boIN} | ${7}
    ${MustTestLocales.bnBD} | ${7}
    ${MustTestLocales.msMY} | ${1}
    ${MustTestLocales.idID} | ${7}
    ${MustTestLocales.hiIN} | ${7}
    ${MustTestLocales.neNP} | ${7}
    ${MustTestLocales.guIN} | ${7}
    ${MustTestLocales.paIN} | ${7}
    ${"pa-Arab-PK"}         | ${7}
    ${MustTestLocales.jvID} | ${7}
  `("returns $expected for locale $locale", ({ locale, expected }) => {
    expect(getLocaleFirstDayOfWeek(locale)).toBe(expected);
  });

  // is-IS's own CLDR data disagrees on firstDay between ICU versions —
  // Monday under some, Sunday under others — so this asserts against the
  // runtime's actual weekInfo rather than a hardcoded value.
  it("returns the runtime's own weekInfo.firstDay for is-IS", () => {
    const expected = runtimeWeekInfo(MustTestLocales.isIS).firstDay;
    expect(getLocaleFirstDayOfWeek(MustTestLocales.isIS)).toBe(expected);
  });

  it.each`
    invalidLocale
    ${"invalid!!"}
    ${"en_US"}
    ${""}
    ${"x"}
  `("returns null for invalid locale '$invalidLocale'", ({ invalidLocale }) => {
    expect(getLocaleFirstDayOfWeek(invalidLocale)).toBeNull();
  });
});
