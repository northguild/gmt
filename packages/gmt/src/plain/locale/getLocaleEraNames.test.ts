import { MustTestLocales } from "../../test";
import { getLocaleEraNames } from "./getLocaleEraNames";
import { MustTestCalendars } from "../../test/calendarMatrix";
import { formatDateToParts } from "../format/formatDateToParts";

describe("getLocaleEraNames", () => {
  it.each`
    locale                  | long                                                            | short                         | narrow
    ${MustTestLocales.enUS} | ${["Before Christ", "Anno Domini"]}                             | ${["BC", "AD"]}               | ${["B", "A"]}
    ${MustTestLocales.enGB} | ${["Before Christ", "Anno Domini"]}                             | ${["BC", "AD"]}               | ${["B", "A"]}
    ${MustTestLocales.deDE} | ${["v. Chr.", "n. Chr."]}                                       | ${["v. Chr.", "n. Chr."]}     | ${["v. Chr.", "n. Chr."]}
    ${MustTestLocales.frFR} | ${["avant Jésus-Christ", "après Jésus-Christ"]}                 | ${["av. J.-C.", "ap. J.-C."]} | ${["av. J.-C.", "ap. J.-C."]}
    ${MustTestLocales.esES} | ${["antes de Cristo", "después de Cristo"]}                     | ${["a. C.", "d. C."]}         | ${["a. C.", "d. C."]}
    ${MustTestLocales.itIT} | ${["avanti Cristo", "dopo Cristo"]}                             | ${["a.C.", "d.C."]}           | ${["aC", "dC"]}
    ${MustTestLocales.ptPT} | ${["antes de Cristo", "depois de Cristo"]}                      | ${["a.C.", "d.C."]}           | ${["a.C.", "d.C."]}
    ${MustTestLocales.svSE} | ${["före Kristus", "efter Kristus"]}                            | ${["f.Kr.", "e.Kr."]}         | ${["f.Kr.", "e.Kr."]}
    ${MustTestLocales.isIS} | ${["fyrir Krist", "eftir Krist"]}                               | ${["f.Kr.", "e.Kr."]}         | ${["f.k.", "e.k."]}
    ${MustTestLocales.zhCN} | ${["公元前", "公元"]}                                           | ${["公元前", "公元"]}         | ${["公元前", "公元"]}
    ${MustTestLocales.zhTW} | ${["西元前", "西元"]}                                           | ${["西元前", "西元"]}         | ${["西元前", "西元"]}
    ${MustTestLocales.jaJP} | ${["紀元前", "西暦"]}                                           | ${["紀元前", "西暦"]}         | ${["BC", "AD"]}
    ${MustTestLocales.koKR} | ${["기원전", "서기"]}                                           | ${["BC", "AD"]}               | ${["BC", "AD"]}
    ${MustTestLocales.arSA} | ${["قبل الميلاد", "ميلادي"]}                                      | ${["ق.م", "م"]}               | ${["ق.م", "م"]}
    ${MustTestLocales.heIL} | ${["לפני הספירה", "לספירה"]}                                    | ${["לפנה״ס", "לספירה"]}       | ${["לפני", "אחריי"]}
    ${MustTestLocales.ruRU} | ${["до Рождества Христова", "от Рождества Христова"]}           | ${["до н. э.", "н. э."]}      | ${["до н.э.", "н.э."]}
    ${MustTestLocales.trTR} | ${["Milattan Önce", "Milattan Sonra"]}                          | ${["MÖ", "MS"]}               | ${["MÖ", "MS"]}
    ${MustTestLocales.faIR} | ${["قبل از میلاد", "میلادی"]}                                     | ${["ق.م.", "م."]}             | ${["ق", "م"]}
    ${MustTestLocales.thTH} | ${["ปีก่อนคริสตกาล", "คริสต์ศักราช"]}                                 | ${["ก่อน ค.ศ.", "ค.ศ."]}       | ${["ก่อน ค.ศ.", "ค.ศ."]}
    ${MustTestLocales.arEG} | ${["قبل الميلاد", "ميلادي"]}                                      | ${["ق.م", "م"]}               | ${["ق.م", "م"]}
    ${MustTestLocales.fiFI} | ${["ennen Kristuksen syntymää", "jälkeen Kristuksen syntymän"]} | ${["eKr.", "jKr."]}           | ${["eKr", "jKr"]}
    ${MustTestLocales.ptBR} | ${["antes de Cristo", "depois de Cristo"]}                      | ${["a.C.", "d.C."]}           | ${["a.C.", "d.C."]}
    ${MustTestLocales.hyAM} | ${["Քրիստոսից առաջ", "Քրիստոսից հետո"]}                         | ${["մ.թ.ա.", "մ.թ."]}         | ${["մ.թ.ա.", "մ.թ."]}
    ${MustTestLocales.viVN} | ${["Trước Chúa Giáng Sinh", "Sau Công Nguyên"]}                 | ${["TCN", "SCN"]}             | ${["TCN", "CN"]}
    ${MustTestLocales.myMM} | ${["ခရစ်တော် မပေါ်မီနှစ်", "ခရစ်နှစ်"]}                                  | ${["ဘီစီ", "အဒေီ"]}              | ${["ဘီစီ", "အဒေီ"]}
    ${MustTestLocales.loLA} | ${["ກ່ອນຄຣິດສັກກະລາດ", "ຄຣິດສັກກະລາດ"]}                              | ${["ກ່ອນ ຄ.ສ.", "ຄ.ສ."]}       | ${["ກ່ອນ ຄ.ສ.", "ຄ.ສ."]}
    ${MustTestLocales.kmKH} | ${["មុនគ្រិស្តសករាជ", "គ្រិស្តសករាជ"]}                                   | ${["មុន គ.ស.", "គ.ស."]}        | ${["មុន គ.ស.", "គ.ស."]}
    ${MustTestLocales.boCN} | ${["སྤྱི་ལོ་སྔོན་", "སྤྱི་ལོ་"]}                                          | ${["སྤྱི་ལོ་སྔོན་", "སྤྱི་ལོ་"]}        | ${["སྤྱི་ལོ་སྔོན་", "སྤྱི་ལོ་"]}
    ${MustTestLocales.boIN} | ${["སྤྱི་ལོ་སྔོན་", "སྤྱི་ལོ་"]}                                          | ${["སྤྱི་ལོ་སྔོན་", "སྤྱི་ལོ་"]}        | ${["སྤྱི་ལོ་སྔོན་", "སྤྱི་ལོ་"]}
    ${MustTestLocales.bnBD} | ${["খ্রিস্টপূর্ব", "খ্রিস্টাব্দ"]}                                      | ${["খ্রিস্টপূর্ব", "খৃষ্টাব্দ"]}      | ${["খ্রিস্টপূর্ব", "খৃষ্টাব্দ"]}
    ${MustTestLocales.msMY} | ${["S.M.", "TM"]}                                               | ${["S.M.", "TM"]}             | ${["S.M.", "TM"]}
    ${MustTestLocales.idID} | ${["Sebelum Masehi", "Masehi"]}                                 | ${["SM", "M"]}                | ${["SM", "M"]}
    ${MustTestLocales.hiIN} | ${["ईसा-पूर्व", "ईसवी सन"]}                                       | ${["ईसा-पूर्व", "ईस्वी"]}        | ${["ईसा-पूर्व", "ईस्वी"]}
    ${MustTestLocales.neNP} | ${["ईसा पूर्व", "सन्"]}                                            | ${["ईसा पूर्व", "सन्"]}          | ${["ईसा पूर्व", "सन्"]}
    ${MustTestLocales.guIN} | ${["ઈસવીસન પૂર્વે", "ઇસવીસન"]}                                     | ${["ઈ.સ.પૂર્વે", "ઈ.સ."]}        | ${["ઇ સ પુ", "ઇસ"]}
    ${MustTestLocales.paIN} | ${["ਈਸਵੀ ਪੂਰਵ", "ਈਸਵੀ ਸੰਨ"]}                                      | ${["ਈ. ਪੂ.", "ਸੰਨ"]}            | ${["ਈ.ਪੂ.", "ਸੰਨ"]}
    ${"pa-Arab-PK"}         | ${["ايساپورو", "سں"]}                                           | ${["ايساپورو", "سں"]}         | ${["ايساپورو", "سں"]}
    ${MustTestLocales.jvID} | ${["Sakdurunge Masehi", "Masehi"]}                              | ${["SM", "M"]}                | ${["SM", "M"]}
  `(
    "returns Gregorian era names (long/short/narrow) for $locale",
    ({ locale, long, short, narrow }) => {
      expect(getLocaleEraNames(locale)).toEqual(long);
      expect(getLocaleEraNames(locale, "long")).toEqual(long);
      expect(getLocaleEraNames(locale, "short")).toEqual(short);
      expect(getLocaleEraNames(locale, "narrow")).toEqual(narrow);
    },
  );

  it("returns long names when style is omitted for fr-FR", () => {
    expect(getLocaleEraNames(MustTestLocales.frFR)).toEqual([
      "avant Jésus-Christ",
      "après Jésus-Christ",
    ]);
  });

  it("returns an empty array for invalid locales", () => {
    expect(getLocaleEraNames("")).toEqual([]);
    expect(getLocaleEraNames("!!!")).toEqual([]);
    expect(getLocaleEraNames(123 as unknown as string)).toEqual([]);
    expect(getLocaleEraNames(undefined as unknown as string)).toEqual([]);
  });

  it("always returns exactly 2 labels for valid locales", () => {
    for (const locale of Object.values(MustTestLocales)) {
      expect(getLocaleEraNames(locale)).toHaveLength(2);
    }
  });

  it("returns both elements as the same string when a locale has no distinct BCE/CE era names", () => {
    // Mock Intl.DateTimeFormat to simulate a locale whose ICU data
    // returns the same era string for both BCE and CE reference dates.
    const originalDTF = globalThis.Intl.DateTimeFormat;
    const mockParts = [
      { type: "era", value: "EraX" },
      { type: "literal", value: " " },
      { type: "year", value: "1" },
    ];
    (
      globalThis as unknown as {
        Intl: { DateTimeFormat: typeof Intl.DateTimeFormat };
      }
    ).Intl.DateTimeFormat = class MockDTF {
      constructor() {}
      formatToParts() {
        return mockParts;
      }
    } as unknown as typeof Intl.DateTimeFormat;

    try {
      expect(getLocaleEraNames("en-US")).toEqual(["EraX", "EraX"]);
    } finally {
      (
        globalThis as unknown as {
          Intl: { DateTimeFormat: typeof Intl.DateTimeFormat };
        }
      ).Intl.DateTimeFormat = originalDTF;
    }
  });

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back to the host's default locale instead of throwing, so the sentinel would be wrong here.
  // Only the length is asserted, because the labels depend on the host locale.
  it("falls back for a well-formed tag with no locale data instead of returning []", () => {
    expect(getLocaleEraNames("not-a-locale")).toHaveLength(2);
  });

  // `tlh` (Klingon) has no locale data in any engine. ECMA-402 `ResolveLocale` drops the keywords of
  // such a tag with its language, so `formatDate` prints the default locale's Gregorian text.
  it.each`
    tag
    ${"tlh-u-ca-japanese"}
    ${"tlh-u-ca-hebrew"}
    ${"tlh-u-ca-iso8601"}
  `("lists the names $tag falls back to", ({ tag }) => {
    expect(getLocaleEraNames(tag)).toHaveLength(2);
    expect(getLocaleEraNames(tag)).toEqual(getLocaleEraNames("tlh"));
  });

  it("returns [] for a calendar outside CalendarSystem in a tag with no locale data", () => {
    expect(getLocaleEraNames("tlh-u-ca-islamic")).toEqual([]);
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (en-US weeks start on Sunday, fr-FR on Monday, ar-EG weekends are Friday and
  // Saturday: Intl.Locale#getWeekInfo), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${["avant Jésus-Christ", "après Jésus-Christ"]}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${[]}
    ${[42]}                                         | ${[]}
  `("returns $expected for locale list $locale", ({ locale, expected }) => {
    expect(getLocaleEraNames(locale)).toEqual(expected);
  });
});

const JAPANESE = [
  "Before Christ",
  "Anno Domini",
  "Meiji",
  "Taishō",
  "Shōwa",
  "Heisei",
  "Reiwa",
];
const JAPANESE_JA = ["紀元前", "西暦", "明治", "大正", "昭和", "平成", "令和"];

// The eras `formatDate` prints for a Hijri calendar: the host may have no name before the Hijra.
function hijriEras(calendar: string): string[] {
  return ["0500-01-01", "2024-07-01"]
    .map(
      (date) =>
        formatDateToParts(date, `en-u-ca-${calendar}`, { era: "long" }).find(
          (p) => p.type === "era",
        )?.value ?? "",
    )
    .filter((name) => name !== "");
}

describe("getLocaleEraNames with a -u-ca- calendar", () => {
  it.each`
    locale                        | expected
    ${"th-TH-u-ca-buddhist"}      | ${["พุทธศักราช"]}
    ${"en-u-ca-japanese"}         | ${JAPANESE}
    ${"zh-TW-u-ca-roc"}           | ${["民國前", "民國"]}
    ${"en-u-ca-islamic-umalqura"} | ${hijriEras("islamic-umalqura")}
    ${"ja-JP-u-ca-japanese"}      | ${JAPANESE_JA}
    ${"en-u-ca-gregory"}          | ${["Before Christ", "Anno Domini"]}
    ${"en-u-ca-iso8601"}          | ${[]}
    ${["en-u-ca-japanese", "en"]} | ${JAPANESE}
    ${"en-u-ca-chinese"}          | ${[]}
    ${"en-u-ca-dangi"}            | ${[]}
    ${"en-u-ca-foo"}              | ${[]}
    ${"en-u-ca-islamic"}          | ${[]}
    ${"en-u-ca-islamic-rgsa"}     | ${[]}
  `("reads the calendar of $locale", ({ locale, expected }) => {
    expect(getLocaleEraNames(locale)).toEqual(expected);
  });

  it("returns the narrow Japanese era names, oldest first", () => {
    expect(getLocaleEraNames("en-u-ca-japanese", "narrow")).toEqual([
      "B",
      "A",
      "M",
      "T",
      "S",
      "H",
      "R",
    ]);
  });

  it("ends the Hijri list with the era after the Hijra", () => {
    expect(getLocaleEraNames("en-u-ca-islamic-umalqura").at(-1)).toBe(
      "Anno Hegirae",
    );
  });

  it("stays Gregorian for th-TH, which names no calendar", () => {
    expect(getLocaleEraNames("th-TH")).toEqual(["ปีก่อนคริสตกาล", "คริสต์ศักราช"]);
  });

  // Intl Era and Month Code proposal, Table 2: the eras of each calendar.
  it.each`
    calendar                                 | length
    ${MustTestCalendars.iso8601}             | ${0}
    ${MustTestCalendars.gregory}             | ${2}
    ${MustTestCalendars.hebrew}              | ${1}
    ${MustTestCalendars["islamic-civil"]}    | ${hijriEras("islamic-civil").length}
    ${MustTestCalendars["islamic-tbla"]}     | ${hijriEras("islamic-tbla").length}
    ${MustTestCalendars["islamic-umalqura"]} | ${hijriEras("islamic-umalqura").length}
    ${MustTestCalendars.japanese}            | ${7}
    ${MustTestCalendars.buddhist}            | ${1}
    ${MustTestCalendars.roc}                 | ${2}
    ${MustTestCalendars.persian}             | ${1}
    ${MustTestCalendars.indian}              | ${1}
    ${MustTestCalendars.ethiopic}            | ${2}
    ${MustTestCalendars.ethioaa}             | ${1}
    ${MustTestCalendars.coptic}              | ${1}
    ${MustTestCalendars.chinese}             | ${0}
    ${MustTestCalendars.dangi}               | ${0}
  `("returns $length era names for $calendar", ({ calendar, length }) => {
    for (const style of ["long", "short", "narrow"] as const) {
      const names = getLocaleEraNames(`en-u-ca-${calendar}`, style);
      expect(names).toHaveLength(length);
      expect(names).not.toContain("");
    }
  });

  it("returns an empty array for an unknown style with a named calendar", () => {
    expect(getLocaleEraNames("en-u-ca-japanese", "wide" as never)).toEqual([]);
  });
});
