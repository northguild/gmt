import { Temporal } from "../../internal/temporal";
import { httpDate } from "../../regex";
import { localeZonedDateTimeInputByLocale, MustTestLocales } from "../../test";
import { formatHttpDate } from "./formatHttpDate";

describe("formatHttpDate", () => {
  it.each`
    value                     | expected
    ${"2024-03-15T14:30:00Z"} | ${"Fri, 15 Mar 2024 14:30:00 GMT"}
    ${"2024-01-05T09:00:00Z"} | ${"Fri, 05 Jan 2024 09:00:00 GMT"}
    ${"2024-03-05T09:00:05Z"} | ${"Tue, 05 Mar 2024 09:00:05 GMT"}
  `(
    "formats $value as $expected",
    ({ value, expected }: { value: string; expected: string }) => {
      expect(formatHttpDate(value)).toBe(expected);
    },
  );

  it("zero-pads a single-digit day to 2 digits", () => {
    expect(formatHttpDate("2024-03-05T09:00:00Z")).toBe(
      "Tue, 05 Mar 2024 09:00:00 GMT",
    );
  });

  it("truncates fractional seconds — IMF-fixdate has no sub-second field", () => {
    expect(formatHttpDate("2024-03-15T14:30:00.987654321Z")).toBe(
      "Fri, 15 Mar 2024 14:30:00 GMT",
    );
  });

  it.each`
    value
    ${"invalid"}
    ${""}
    ${"2024-03-15T14:30:00"}
    ${"2024-03-15"}
    ${"2024-02-30T14:30:00Z"}
  `("returns '' for invalid input '$value'", ({ value }: { value: string }) => {
    expect(formatHttpDate(value)).toBe("");
  });

  describe("year = 4DIGIT (RFC 9110 §5.6.7 IMF-fixdate)", () => {
    // 0000-01-01 is a Saturday (0001-01-01 is a Monday; year 0 has 366
    // days); 9999-12-31 is a Friday.
    it.each`
      value                        | expected
      ${"-000001-06-15T12:00:00Z"} | ${""}
      ${"+010000-01-01T00:00:00Z"} | ${""}
      ${"+275760-09-13T00:00:00Z"} | ${""}
      ${"0000-01-01T00:00:00Z"}    | ${"Sat, 01 Jan 0000 00:00:00 GMT"}
      ${"9999-12-31T23:59:59Z"}    | ${"Fri, 31 Dec 9999 23:59:59 GMT"}
    `(
      "$value → '$expected'",
      ({ value, expected }: { value: string; expected: string }) => {
        expect(formatHttpDate(value)).toBe(expected);
      },
    );
  });

  describe("output is identical across the locale matrix", () => {
    const valueByLocale = localeZonedDateTimeInputByLocale;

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
      "matches the fixed English IMF-fixdate grammar for $locale",
      ({ locale }: { locale: keyof typeof valueByLocale }) => {
        const utcValue = Temporal.ZonedDateTime.from(valueByLocale[locale])
          .toInstant()
          .toString();
        const result = formatHttpDate(utcValue);
        expect(httpDate.test(result)).toBe(true);
      },
    );
  });
});
