import { MustTestLocales } from "../test";
import { getLocaleWeekendDays } from "./getLocaleWeekendDays";

describe("getLocaleWeekendDays", () => {
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${new Set([6, 7])}
    ${MustTestLocales.enGB} | ${new Set([6, 7])}
    ${MustTestLocales.deDE} | ${new Set([6, 7])}
    ${MustTestLocales.frFR} | ${new Set([6, 7])}
    ${MustTestLocales.esES} | ${new Set([6, 7])}
    ${MustTestLocales.itIT} | ${new Set([6, 7])}
    ${MustTestLocales.ptPT} | ${new Set([6, 7])}
    ${MustTestLocales.svSE} | ${new Set([6, 7])}
    ${MustTestLocales.isIS} | ${new Set([6, 7])}
    ${MustTestLocales.zhCN} | ${new Set([6, 7])}
    ${MustTestLocales.zhTW} | ${new Set([6, 7])}
    ${MustTestLocales.jaJP} | ${new Set([6, 7])}
    ${MustTestLocales.koKR} | ${new Set([6, 7])}
    ${MustTestLocales.arSA} | ${new Set([5, 6])}
    ${MustTestLocales.heIL} | ${new Set([5, 6])}
    ${MustTestLocales.ruRU} | ${new Set([6, 7])}
    ${MustTestLocales.trTR} | ${new Set([6, 7])}
    ${MustTestLocales.faIR} | ${new Set([5])}
    ${MustTestLocales.thTH} | ${new Set([6, 7])}
    ${MustTestLocales.arEG} | ${new Set([5, 6])}
    ${MustTestLocales.fiFI} | ${new Set([6, 7])}
    ${MustTestLocales.ptBR} | ${new Set([6, 7])}
    ${MustTestLocales.hyAM} | ${new Set([6, 7])}
    ${MustTestLocales.viVN} | ${new Set([6, 7])}
    ${MustTestLocales.myMM} | ${new Set([6, 7])}
    ${MustTestLocales.loLA} | ${new Set([6, 7])}
    ${MustTestLocales.kmKH} | ${new Set([6, 7])}
    ${MustTestLocales.boCN} | ${new Set([6, 7])}
    ${MustTestLocales.boIN} | ${new Set([7])}
    ${MustTestLocales.bnBD} | ${new Set([6, 7])}
    ${MustTestLocales.msMY} | ${new Set([6, 7])}
    ${MustTestLocales.idID} | ${new Set([6, 7])}
    ${MustTestLocales.hiIN} | ${new Set([7])}
    ${MustTestLocales.neNP} | ${new Set([6, 7])}
    ${MustTestLocales.guIN} | ${new Set([7])}
    ${MustTestLocales.paIN} | ${new Set([7])}
    ${"pa-Arab-PK"}         | ${new Set([6, 7])}
    ${MustTestLocales.jvID} | ${new Set([6, 7])}
  `(
    "returns expected weekend days for locale $locale",
    ({ locale, expected }) => {
      expect(getLocaleWeekendDays(locale)).toEqual(expected);
    },
  );

  it.each`
    invalidLocale
    ${"invalid!!"}
    ${"en_US"}
    ${""}
    ${"x"}
  `("returns null for invalid locale '$invalidLocale'", ({ invalidLocale }) => {
    expect(getLocaleWeekendDays(invalidLocale)).toBeNull();
  });
});
