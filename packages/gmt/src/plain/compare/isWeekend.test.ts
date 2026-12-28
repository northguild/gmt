import { runtimeWeekInfo } from "../../test/runtimeWeekInfo";
import { Temporal } from "../../internal/temporal";
import { MustTestLocales } from "../../test";
import { mockTemporalPlainDateFromThrow } from "../../test/mocks";
import { isWeekend } from "./isWeekend";

describe("isWeekend", () => {
  // Full week boundary coverage for a Saturday/Sunday-weekend locale.
  it.each`
    value           | expected
    ${"2024-02-02"} | ${false}
    ${"2024-02-03"} | ${true}
    ${"2024-02-04"} | ${true}
    ${"2024-02-05"} | ${false}
    ${"2024-02-06"} | ${false}
    ${"2024-02-07"} | ${false}
    ${"2024-02-08"} | ${false}
  `(
    "returns $expected for $value in en-US (Sat/Sun weekend)",
    ({ value, expected }) => {
      expect(isWeekend(value, MustTestLocales.enUS)).toBe(expected);
    },
  );

  // Full week boundary coverage for a Friday/Saturday-weekend locale.
  it.each`
    value           | expected
    ${"2024-02-02"} | ${true}
    ${"2024-02-03"} | ${true}
    ${"2024-02-04"} | ${false}
    ${"2024-02-05"} | ${false}
    ${"2024-02-06"} | ${false}
    ${"2024-02-07"} | ${false}
    ${"2024-02-08"} | ${false}
  `(
    "returns $expected for $value in he-IL (Fri/Sat weekend)",
    ({ value, expected }) => {
      expect(isWeekend(value, MustTestLocales.heIL)).toBe(expected);
    },
  );

  // One representative Saturday check per must-test locale.
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${true}
    ${MustTestLocales.enGB} | ${true}
    ${MustTestLocales.deDE} | ${true}
    ${MustTestLocales.frFR} | ${true}
    ${MustTestLocales.esES} | ${true}
    ${MustTestLocales.itIT} | ${true}
    ${MustTestLocales.ptPT} | ${true}
    ${MustTestLocales.svSE} | ${true}
    ${MustTestLocales.isIS} | ${true}
    ${MustTestLocales.zhCN} | ${true}
    ${MustTestLocales.zhTW} | ${true}
    ${MustTestLocales.jaJP} | ${true}
    ${MustTestLocales.koKR} | ${true}
    ${MustTestLocales.arSA} | ${true}
    ${MustTestLocales.heIL} | ${true}
    ${MustTestLocales.ruRU} | ${true}
    ${MustTestLocales.trTR} | ${true}
    ${MustTestLocales.faIR} | ${false}
    ${MustTestLocales.thTH} | ${true}
    ${MustTestLocales.arEG} | ${true}
    ${MustTestLocales.fiFI} | ${true}
    ${MustTestLocales.ptBR} | ${true}
    ${MustTestLocales.hyAM} | ${true}
    ${MustTestLocales.viVN} | ${true}
    ${MustTestLocales.myMM} | ${true}
    ${MustTestLocales.loLA} | ${true}
    ${MustTestLocales.kmKH} | ${true}
    ${MustTestLocales.boCN} | ${true}
    ${MustTestLocales.boIN} | ${false}
    ${MustTestLocales.bnBD} | ${true}
    ${MustTestLocales.msMY} | ${true}
    ${MustTestLocales.idID} | ${true}
    ${MustTestLocales.hiIN} | ${false}
    ${MustTestLocales.neNP} | ${true}
    ${MustTestLocales.guIN} | ${false}
    ${MustTestLocales.paIN} | ${false}
    ${"pa-Arab-PK"}         | ${true}
    ${MustTestLocales.jvID} | ${true}
  `(
    "returns $expected for Saturday 2024-02-03 in $locale",
    ({ locale, expected }) => {
      expect(isWeekend("2024-02-03", locale)).toBe(expected);
    },
  );

  // Friday: fa-IR (Friday only) and ar-EG (Friday and Saturday) are the weekend locales on a
  // Friday besides ar-SA and he-IL; the Saturday-Sunday locales are not.
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${false}
    ${MustTestLocales.faIR} | ${true}
    ${MustTestLocales.thTH} | ${false}
    ${MustTestLocales.arEG} | ${true}
    ${MustTestLocales.fiFI} | ${false}
    ${MustTestLocales.ptBR} | ${false}
    ${MustTestLocales.hyAM} | ${false}
    ${MustTestLocales.viVN} | ${false}
    ${MustTestLocales.myMM} | ${false}
    ${MustTestLocales.loLA} | ${false}
    ${MustTestLocales.kmKH} | ${false}
    ${MustTestLocales.boCN} | ${false}
    ${MustTestLocales.boIN} | ${false}
    ${MustTestLocales.bnBD} | ${false}
    ${MustTestLocales.msMY} | ${false}
    ${MustTestLocales.idID} | ${false}
    ${MustTestLocales.hiIN} | ${false}
    ${MustTestLocales.neNP} | ${false}
    ${MustTestLocales.guIN} | ${false}
    ${MustTestLocales.paIN} | ${false}
    ${MustTestLocales.jvID} | ${false}
  `(
    "returns $expected for Friday 2024-02-02 in $locale",
    ({ locale, expected }) => {
      expect(isWeekend("2024-02-02", locale)).toBe(expected);
    },
  );

  // Sunday: distinguishes Fri/Sat-weekend locales (ar-SA, he-IL) from the rest.
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${true}
    ${MustTestLocales.arSA} | ${false}
    ${MustTestLocales.heIL} | ${false}
    ${MustTestLocales.faIR} | ${false}
    ${MustTestLocales.thTH} | ${true}
    ${MustTestLocales.arEG} | ${false}
    ${MustTestLocales.fiFI} | ${true}
    ${MustTestLocales.ptBR} | ${true}
    ${MustTestLocales.hyAM} | ${true}
    ${MustTestLocales.viVN} | ${true}
    ${MustTestLocales.myMM} | ${true}
    ${MustTestLocales.loLA} | ${true}
    ${MustTestLocales.kmKH} | ${true}
    ${MustTestLocales.boCN} | ${true}
    ${MustTestLocales.boIN} | ${true}
    ${MustTestLocales.bnBD} | ${true}
    ${MustTestLocales.msMY} | ${true}
    ${MustTestLocales.idID} | ${true}
    ${MustTestLocales.hiIN} | ${true}
    ${MustTestLocales.neNP} | ${true}
    ${MustTestLocales.guIN} | ${true}
    ${MustTestLocales.paIN} | ${true}
    ${MustTestLocales.jvID} | ${true}
  `(
    "returns $expected for Sunday 2024-02-04 in $locale",
    ({ locale, expected }) => {
      expect(isWeekend("2024-02-04", locale)).toBe(expected);
    },
  );

  it.each`
    value
    ${"invalid-date"}
    ${"2024-02-30"}
    ${"2024-02-29T00:00:00"}
    ${null}
    ${undefined}
    ${12}
    ${true}
    ${false}
  `("returns false for invalid value $value", ({ value }) => {
    expect(isWeekend(value, MustTestLocales.enUS)).toBe(false);
  });

  it.each`
    locale               | label
    ${"not-a-locale-!!"} | ${"'not-a-locale-!!'"}
    ${""}                | ${"''"}
    ${null}              | ${"null"}
    ${undefined}         | ${"undefined"}
  `("returns false for invalid locale $label", ({ locale }) => {
    expect(isWeekend("2024-02-03", locale)).toBe(false);
  });

  it("returns false when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(isWeekend("2024-02-03", MustTestLocales.enUS)).toBe(false);
  });

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back instead of throwing, so the sentinel would be wrong here. Only a malformed tag such as
  // "not-a-locale-!!" is invalid. The expected value comes from the runtime's own week data.
  it("falls back for a well-formed tag with no locale data instead of returning the sentinel", () => {
    const { weekend } = runtimeWeekInfo("not-a-locale");
    const date = Temporal.PlainDate.from("2024-02-03");
    expect(isWeekend("2024-02-03", "not-a-locale")).toBe(
      weekend.includes(date.dayOfWeek),
    );
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (en-US weeks start on Sunday, fr-FR on Monday, ar-EG weekends are Friday and
  // Saturday: Intl.Locale#getWeekInfo), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.arEG, MustTestLocales.frFR]} | ${true}
    ${[MustTestLocales.frFR, MustTestLocales.arEG]} | ${false}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${false}
  `(
    "returns $expected for Friday 2024-05-17 with locale list $locale",
    ({ locale, expected }) => {
      expect(isWeekend("2024-05-17", locale)).toBe(expected);
    },
  );
});
