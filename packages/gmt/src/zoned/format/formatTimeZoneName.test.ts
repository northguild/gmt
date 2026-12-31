import { Temporal } from "../../internal/temporal";
import {
  MustTestLocales,
  MustTestLocaleTimezones,
  expectOneOfIcu,
  oneOfIcu,
} from "../../test";
import { formatTimeZoneName } from "./formatTimeZoneName";

// A fixed standard-time instant for America/New_York (mid-January), so
// season-dependent styles ("short"/"long"/"shortOffset"/"longOffset") are
// deterministic across test runs regardless of the real wall-clock date.
const JANUARY_INSTANT = Temporal.Instant.from("2024-01-15T12:00:00Z");
const JULY_INSTANT = Temporal.Instant.from("2024-07-15T12:00:00Z");

function mockNow(instant: Temporal.Instant): () => void {
  const spy = vi.spyOn(Temporal.Now, "instant").mockReturnValue(instant);
  return () => spy.mockRestore();
}

describe("formatTimeZoneName", () => {
  describe("season-independent styles (shortGeneric/longGeneric)", () => {
    // ja-JP longGeneric: "米国東部時間" is ICU 78 (CLDR 48; checked on
    // ICU 78.3); "アメリカ東部時間" is the ICU 77 (CLDR 47) wording from
    // the original golden, not re-run here.
    it.each`
      locale                  | shortGeneric               | longGeneric
      ${MustTestLocales.enUS} | ${"ET"}                    | ${"Eastern Time"}
      ${MustTestLocales.enGB} | ${"New York Time"}         | ${"Eastern Time"}
      ${MustTestLocales.deDE} | ${"New York (Ortszeit)"}   | ${"Nordamerikanische Ostküstenzeit"}
      ${MustTestLocales.frFR} | ${"heure : New York"}      | ${"heure de l’Est nord-américain"}
      ${MustTestLocales.esES} | ${"hora de Nueva York"}    | ${"hora oriental"}
      ${MustTestLocales.itIT} | ${"Ora New York"}          | ${"Ora orientale USA"}
      ${MustTestLocales.ptPT} | ${"Hora de Nova Iorque"}   | ${"Hora oriental norte-americana"}
      ${MustTestLocales.svSE} | ${"New Yorktid"}           | ${"östnordamerikansk tid"}
      ${MustTestLocales.isIS} | ${"New York"}              | ${"Tími í austurhluta Bandaríkjanna og Kanada"}
      ${MustTestLocales.zhCN} | ${"纽约时间"}              | ${"北美东部时间"}
      ${MustTestLocales.zhTW} | ${"ET"}                    | ${"東部時間"}
      ${MustTestLocales.jaJP} | ${"ニューヨーク時間"}      | ${oneOfIcu("アメリカ東部時間", "米国東部時間")}
      ${MustTestLocales.koKR} | ${"뉴욕 시간"}             | ${"미 동부 시간"}
      ${MustTestLocales.arSA} | ${"توقيت نيويورك"}         | ${"التوقيت الشرقي لأمريكا الشمالية"}
      ${MustTestLocales.heIL} | ${"שעון ניו יורק"}         | ${"שעון החוף המזרחי"}
      ${MustTestLocales.ruRU} | ${"Нью-Йорк"}              | ${"Восточная Америка"}
      ${MustTestLocales.trTR} | ${"New York Saati"}        | ${"Kuzey Amerika Doğu Saati"}
      ${MustTestLocales.faIR} | ${"وقت نیویورک"}           | ${"وقت شرق امریکا"}
      ${MustTestLocales.thTH} | ${"เวลานิวยอร์ก"}            | ${"เวลาทางตะวันออกในอเมริกาเหนือ"}
      ${MustTestLocales.arEG} | ${"توقيت نيويورك"}         | ${"التوقيت الشرقي لأمريكا الشمالية"}
      ${MustTestLocales.fiFI} | ${"aikavyöhyke: New York"} | ${"Yhdysvaltain itäinen aika"}
      ${MustTestLocales.ptBR} | ${"Horário Nova York"}     | ${"Horário do Leste"}
      ${MustTestLocales.hyAM} | ${"Նյու Յորք"}             | ${"Արևելյան Ամերիկայի ժամանակ"}
      ${MustTestLocales.viVN} | ${"ET"}                    | ${"Giờ miền Đông"}
      ${MustTestLocales.myMM} | ${"နယူးယောက် အချိန်"}          | ${"အရှေ့ပိုင်းအချိန်"}
      ${MustTestLocales.loLA} | ${"ເວລາ ນິວຢອກ"}            | ${"ເວລາຕາເວັນອອກ"}
      ${MustTestLocales.kmKH} | ${"ម៉ោង​នៅ​ ញូវយ៉ក"}            | ${"ម៉ោងនៅទ្វីបអាមរិកខាងជើងភាគខាងកើត"}
      ${MustTestLocales.boCN} | ${"New York"}              | ${"New York"}
      ${MustTestLocales.boIN} | ${"New York"}              | ${"New York"}
      ${MustTestLocales.bnBD} | ${"নিউইয়র্ক সময়"}           | ${"পূর্বাঞ্চলীয় সময়"}
      ${MustTestLocales.msMY} | ${"Waktu New York"}        | ${"Waktu Timur"}
      ${MustTestLocales.idID} | ${"ET"}                    | ${"Waktu Timur"}
      ${MustTestLocales.hiIN} | ${"न्यूयॉर्क समय"}            | ${"उत्तरी अमेरिकी पूर्वी समय"}
      ${MustTestLocales.neNP} | ${"न्युयोर्क समय"}            | ${"पूर्वी समय"}
      ${MustTestLocales.guIN} | ${"ન્યૂયોર્ક સમય"}            | ${"ઉત્તર અમેરિકન પૂર્વી સમય"}
      ${MustTestLocales.paIN} | ${"ਨਿਊ ਯਾਰਕ ਵੇਲਾ"}          | ${"ਉੱਤਰੀ ਅਮਰੀਕੀ ਪੂਰਬੀ ਵੇਲਾ"}
      ${MustTestLocales.jvID} | ${"Wektu New York"}        | ${"Wektu sisih Wetan"}
    `(
      "returns the same name in January and July for $locale",
      ({ locale, shortGeneric, longGeneric }) => {
        // `longGeneric` may be a plain string or, for a locale/style pair
        // known to vary by ICU/CLDR version (see icuVariants.ts), an
        // `oneOfIcu(...)` set of acceptable strings.
        const expectLongGeneric = (actual: string) => {
          if (longGeneric instanceof Set) {
            expectOneOfIcu(actual, longGeneric);
          } else {
            expect(actual).toBe(longGeneric);
          }
        };

        const restoreJan = mockNow(JANUARY_INSTANT);
        expect(
          formatTimeZoneName("America/New_York", locale, {
            style: "shortGeneric",
          }),
        ).toBe(shortGeneric);
        expectLongGeneric(
          formatTimeZoneName("America/New_York", locale, {
            style: "longGeneric",
          }),
        );
        restoreJan();

        const restoreJul = mockNow(JULY_INSTANT);
        expect(
          formatTimeZoneName("America/New_York", locale, {
            style: "shortGeneric",
          }),
        ).toBe(shortGeneric);
        expectLongGeneric(
          formatTimeZoneName("America/New_York", locale, {
            style: "longGeneric",
          }),
        );
        restoreJul();
      },
    );
  });

  describe("season-dependent styles (short/long/shortOffset/longOffset)", () => {
    it("returns the standard-time name in January and the daylight name in July", () => {
      const restoreJan = mockNow(JANUARY_INSTANT);
      expect(
        formatTimeZoneName("America/New_York", "en-US", { style: "short" }),
      ).toBe("EST");
      expect(
        formatTimeZoneName("America/New_York", "en-US", { style: "long" }),
      ).toBe("Eastern Standard Time");
      expect(
        formatTimeZoneName("America/New_York", "en-US", {
          style: "shortOffset",
        }),
      ).toBe("GMT-5");
      expect(
        formatTimeZoneName("America/New_York", "en-US", {
          style: "longOffset",
        }),
      ).toBe("GMT-05:00");
      restoreJan();

      const restoreJul = mockNow(JULY_INSTANT);
      expect(
        formatTimeZoneName("America/New_York", "en-US", { style: "short" }),
      ).toBe("EDT");
      expect(
        formatTimeZoneName("America/New_York", "en-US", { style: "long" }),
      ).toBe("Eastern Daylight Time");
      expect(
        formatTimeZoneName("America/New_York", "en-US", {
          style: "shortOffset",
        }),
      ).toBe("GMT-4");
      restoreJul();
    });
  });

  // Long standard names of each matrix locale's own zone (Iran, Indochina (also Vietnam), Europe_Eastern,
  // Europe_Eastern, Brasilia, Armenia, Myanmar metazones), from each locale file's <metazone> entries in CLDR 48,
  // read in January (standard time).
  it.each`
    locale                  | timeZone                                         | expected
    ${MustTestLocales.faIR} | ${MustTestLocaleTimezones[MustTestLocales.faIR]} | ${"وقت عادی ایران"}
    ${MustTestLocales.thTH} | ${MustTestLocaleTimezones[MustTestLocales.thTH]} | ${"เวลาอินโดจีน"}
    ${MustTestLocales.arEG} | ${MustTestLocaleTimezones[MustTestLocales.arEG]} | ${"توقيت شرق أوروبا الرسمي"}
    ${MustTestLocales.fiFI} | ${MustTestLocaleTimezones[MustTestLocales.fiFI]} | ${"Itä-Euroopan normaaliaika"}
    ${MustTestLocales.ptBR} | ${MustTestLocaleTimezones[MustTestLocales.ptBR]} | ${"Horário Padrão de Brasília"}
    ${MustTestLocales.hyAM} | ${MustTestLocaleTimezones[MustTestLocales.hyAM]} | ${"Հայաստանի ստանդարտ ժամանակ"}
    ${MustTestLocales.viVN} | ${MustTestLocaleTimezones[MustTestLocales.viVN]} | ${"Giờ Đông Dương"}
    ${MustTestLocales.myMM} | ${MustTestLocaleTimezones[MustTestLocales.myMM]} | ${"မြန်မာ အချိန်"}
    ${MustTestLocales.loLA} | ${MustTestLocaleTimezones[MustTestLocales.loLA]} | ${"ເວລາອິນດູຈີນ"}
    ${MustTestLocales.kmKH} | ${MustTestLocaleTimezones[MustTestLocales.kmKH]} | ${"ម៉ោង​នៅ​ឥណ្ឌូចិន"}
    ${MustTestLocales.boCN} | ${MustTestLocaleTimezones[MustTestLocales.boCN]} | ${"GMT+08:00"}
    ${MustTestLocales.boIN} | ${MustTestLocaleTimezones[MustTestLocales.boIN]} | ${"GMT+05:30"}
    ${MustTestLocales.bnBD} | ${MustTestLocaleTimezones[MustTestLocales.bnBD]} | ${"বাংলাদেশ মানক সময়"}
    ${MustTestLocales.msMY} | ${MustTestLocaleTimezones[MustTestLocales.msMY]} | ${"Waktu Malaysia"}
    ${MustTestLocales.idID} | ${MustTestLocaleTimezones[MustTestLocales.idID]} | ${"Waktu Indonesia Barat"}
    ${MustTestLocales.hiIN} | ${MustTestLocaleTimezones[MustTestLocales.hiIN]} | ${"भारतीय मानक समय"}
    ${MustTestLocales.neNP} | ${MustTestLocaleTimezones[MustTestLocales.neNP]} | ${"नेपाली समय"}
    ${MustTestLocales.guIN} | ${MustTestLocaleTimezones[MustTestLocales.guIN]} | ${"ભારતીય માનક સમય"}
    ${MustTestLocales.paIN} | ${MustTestLocaleTimezones[MustTestLocales.paIN]} | ${"ਭਾਰਤੀ ਮਿਆਰੀ ਵੇਲਾ"}
    ${MustTestLocales.jvID} | ${MustTestLocaleTimezones[MustTestLocales.jvID]} | ${"Wektu Indonesia sisih Kulon"}
  `(
    "returns the long standard name '$expected' of the zone of $locale",
    ({ locale, timeZone, expected }) => {
      const restore = mockNow(JANUARY_INSTANT);
      expect(formatTimeZoneName(timeZone, locale, { style: "long" })).toBe(
        expected,
      );
      restore();
    },
  );

  it("defaults to the long style when options are omitted", () => {
    const restore = mockNow(JANUARY_INSTANT);
    expect(formatTimeZoneName("America/New_York", "en-US")).toBe(
      "Eastern Standard Time",
    );
    restore();
  });

  it("formats a zone with no DST identically regardless of the current instant", () => {
    const restoreJan = mockNow(JANUARY_INSTANT);
    expect(formatTimeZoneName("Asia/Tokyo", "en-US", { style: "long" })).toBe(
      "Japan Standard Time",
    );
    restoreJan();

    const restoreJul = mockNow(JULY_INSTANT);
    expect(formatTimeZoneName("Asia/Tokyo", "en-US", { style: "long" })).toBe(
      "Japan Standard Time",
    );
    restoreJul();
  });

  it.each`
    timeZone       | label
    ${"Not/AZone"} | ${"'Not/AZone'"}
    ${""}          | ${"''"}
    ${null}        | ${"null"}
    ${undefined}   | ${"undefined"}
    ${123}         | ${"123"}
  `("returns '' for invalid timeZone $label", ({ timeZone }) => {
    expect(formatTimeZoneName(timeZone as never, "en-US")).toBe("");
  });

  it.each`
    locale       | label
    ${"!!!"}     | ${"'!!!'"}
    ${""}        | ${"''"}
    ${null}      | ${"null"}
    ${undefined} | ${"undefined"}
  `("returns '' for invalid locale $label", ({ locale }) => {
    expect(formatTimeZoneName("America/New_York", locale as never)).toBe("");
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (native Intl.DateTimeFormat gives fr-FR longGeneric "heure d’Europe centrale"), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"heure d’Europe centrale"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `(
    "returns '$expected' for Europe/Berlin longGeneric with locale list $locale",
    ({ locale, expected }) => {
      expect(
        formatTimeZoneName("Europe/Berlin", locale, { style: "longGeneric" }),
      ).toBe(expected);
    },
  );
});
