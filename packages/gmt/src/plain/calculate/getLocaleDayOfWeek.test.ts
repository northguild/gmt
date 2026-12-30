import { Temporal } from "../../internal/temporal";
import { MustTestLocales } from "../../test";
import { mockTemporalPlainDateFromThrow } from "../../test/mocks";
import { getLocaleDayOfWeek } from "./getLocaleDayOfWeek";
import { runtimeWeekInfo } from "../../test/runtimeWeekInfo";

describe("getLocaleDayOfWeek", () => {
  // Full week boundary coverage for en-US: compute expected dynamically so
  // the test stays correct regardless of the runtime's weekInfo data.
  it.each`
    value           | expected
    ${"2024-02-25"} | ${0}
    ${"2024-02-26"} | ${1}
    ${"2024-02-27"} | ${2}
    ${"2024-02-28"} | ${3}
    ${"2024-02-29"} | ${4}
    ${"2024-03-01"} | ${5}
    ${"2024-03-02"} | ${6}
  `(
    "returns $expected for $value in en-US (full week boundary)",
    ({ value, _expected }) => {
      const firstDay = runtimeWeekInfo(MustTestLocales.enUS).firstDay;
      const date = Temporal.PlainDate.from(value);
      const computed = (date.dayOfWeek - firstDay + 7) % 7;
      expect(getLocaleDayOfWeek(value, MustTestLocales.enUS)).toBe(computed);
    },
  );

  // Full week boundary coverage for fr-FR.
  it.each`
    value           | expected
    ${"2024-02-26"} | ${0}
    ${"2024-02-27"} | ${1}
    ${"2024-02-28"} | ${2}
    ${"2024-02-29"} | ${3}
    ${"2024-03-01"} | ${4}
    ${"2024-03-02"} | ${5}
    ${"2024-03-03"} | ${6}
  `(
    "returns $expected for $value in fr-FR (full week boundary)",
    ({ value, _expected }) => {
      const firstDay = runtimeWeekInfo(MustTestLocales.frFR).firstDay;
      const date = Temporal.PlainDate.from(value);
      const computed = (date.dayOfWeek - firstDay + 7) % 7;
      expect(getLocaleDayOfWeek(value, MustTestLocales.frFR)).toBe(computed);
    },
  );

  // Full week boundary coverage for he-IL.
  it.each`
    value           | expected
    ${"2024-02-23"} | ${6}
    ${"2024-02-24"} | ${0}
    ${"2024-02-25"} | ${1}
    ${"2024-02-26"} | ${2}
    ${"2024-02-27"} | ${3}
    ${"2024-02-28"} | ${4}
    ${"2024-02-29"} | ${5}
  `(
    "returns $expected for $value in he-IL (full week boundary)",
    ({ value, _expected }) => {
      const firstDay = runtimeWeekInfo(MustTestLocales.heIL).firstDay;
      const date = Temporal.PlainDate.from(value);
      const computed = (date.dayOfWeek - firstDay + 7) % 7;
      expect(getLocaleDayOfWeek(value, MustTestLocales.heIL)).toBe(computed);
    },
  );

  // One representative Monday check per must-test locale.
  // 2024-02-26 is Monday (ISO day 1). Expected is computed dynamically from
  // the locale's first day of week so the table stays correct regardless of
  // CLDR shifts.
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
  `(
    "returns the computed locale-relative day-of-week for Monday 2024-02-26 in $locale",
    ({ locale }) => {
      const firstDay = runtimeWeekInfo(locale).firstDay;
      const date = Temporal.PlainDate.from("2024-02-26");
      const expected = (date.dayOfWeek - firstDay + 7) % 7;
      expect(getLocaleDayOfWeek("2024-02-26", locale)).toBe(expected);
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
  `("returns null for invalid value $value", ({ value }) => {
    expect(getLocaleDayOfWeek(value, MustTestLocales.enUS)).toBeNull();
  });

  it.each`
    locale               | label
    ${"not-a-locale-!!"} | ${"'not-a-locale-!!'"}
    ${""}                | ${"''"}
    ${null}              | ${"null"}
    ${undefined}         | ${"undefined"}
  `("returns null for invalid locale $label", ({ locale }) => {
    expect(getLocaleDayOfWeek("2024-02-26", locale)).toBeNull();
  });

  it("returns null when Temporal.PlainDate.from throws", () => {
    mockTemporalPlainDateFromThrow();
    expect(getLocaleDayOfWeek("2024-02-26", MustTestLocales.enUS)).toBeNull();
  });

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back instead of throwing, so the sentinel would be wrong here. Only a malformed tag such as
  // "not-a-locale-!!" is invalid. The expected value comes from the runtime's own week data.
  it("falls back for a well-formed tag with no locale data instead of returning the sentinel", () => {
    const { firstDay } = runtimeWeekInfo("not-a-locale");
    const date = Temporal.PlainDate.from("2024-02-29");
    const offset = (date.dayOfWeek - firstDay + 7) % 7;
    expect(getLocaleDayOfWeek("2024-02-29", "not-a-locale")).toBe(offset);
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (en-US weeks start on Sunday, fr-FR on Monday, ar-EG weekends are Friday and
  // Saturday: Intl.Locale#getWeekInfo), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.enUS, MustTestLocales.frFR]} | ${3}
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${2}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${null}
  `(
    "returns $expected for 2024-05-15 (a Wednesday) with locale list $locale",
    ({ locale, expected }) => {
      expect(getLocaleDayOfWeek("2024-05-15", locale)).toBe(expected);
    },
  );
  // CLDR 48 weekData firstDay: fa-IR and ar-EG Saturday (Saturday 0, Monday 2), th-TH and pt-BR
  // Sunday (Monday 1), fi-FI Monday (Monday 0).
  it.each`
    locale                  | expected
    ${MustTestLocales.faIR} | ${2}
    ${MustTestLocales.thTH} | ${1}
    ${MustTestLocales.arEG} | ${2}
    ${MustTestLocales.fiFI} | ${0}
    ${MustTestLocales.ptBR} | ${1}
    ${MustTestLocales.hyAM} | ${0}
    ${MustTestLocales.viVN} | ${0}
    ${MustTestLocales.myMM} | ${1}
    ${MustTestLocales.loLA} | ${1}
    ${MustTestLocales.kmKH} | ${1}
    ${MustTestLocales.boCN} | ${0}
    ${MustTestLocales.boIN} | ${1}
    ${MustTestLocales.bnBD} | ${1}
    ${MustTestLocales.msMY} | ${0}
    ${MustTestLocales.idID} | ${1}
    ${MustTestLocales.hiIN} | ${1}
    ${MustTestLocales.neNP} | ${1}
    ${MustTestLocales.guIN} | ${1}
    ${MustTestLocales.paIN} | ${1}
    ${MustTestLocales.jvID} | ${1}
  `(
    "returns $expected for Monday 2024-02-26 in $locale (explicit firstDay)",
    ({ locale, expected }) => {
      expect(getLocaleDayOfWeek("2024-02-26", locale)).toBe(expected);
    },
  );
});
