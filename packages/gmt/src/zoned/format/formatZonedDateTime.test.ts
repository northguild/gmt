import { normalizeDateTime } from "../../internal";
import {
  expectDateTimeEqual,
  expectOneOfDateTimeIcu,
  expectOneOfIcu,
  viNgayVariants,
  localeZonedDateTimeInputByLocale,
  MustTestLocales,
  oneOfIcu,
  sameInstantBattleCases,
} from "../../test";
import { formatZonedDateTime } from "./formatZonedDateTime";

describe("formatZonedDateTime", () => {
  const valueByLocale = localeZonedDateTimeInputByLocale;

  // en-US
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.enUS]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Saturday, February 3, 2024 at 2:30:45 PM Eastern Standard Time"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"February 3, 2024 at 2:30:45 PM EST"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"Feb 3, 2024, 2:30:45 PM"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2/3/24, 2:30 PM"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "shortOffset" }}                                                         | ${"2:30 PM GMT-5"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ hour: "numeric", minute: "numeric", timeZoneName: "longOffset" }}                                                          | ${"2:30 PM GMT-05:00"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"February 3, 2024 at 2:30:45 PM"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"Feb 3, 2024, 2:30 PM"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02/03/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"02/03/2024, 02:30 PM"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02/03/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.enUS]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2/3/2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for en-US with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.enUS, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // en-GB
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.enGB]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Saturday, 3 February 2024 at 14:30:45 Greenwich Mean Time"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 February 2024 at 14:30:45 GMT"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Feb 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 February 2024 at 14:30:45"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Feb 2024, 14:30"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 pm"}
    ${valueByLocale[MustTestLocales.enGB]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03/02/2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for en-GB with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.enGB, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // de-DE
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.deDE]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Samstag, 3. Februar 2024 um 14:30:45 Mitteleuropäische Normalzeit"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3. Februar 2024 um 14:30:45 MEZ"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"03.02.2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03.02.24, 14:30"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3. Februar 2024 um 14:30:45"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3. Feb. 2024, 14:30"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.deDE]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3.2.2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for de-DE with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.deDE, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // fr-FR
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.frFR]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"samedi 3 février 2024 à 14:30:45 heure normale d’Europe centrale"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 février 2024 à 14:30:45 UTC+1"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 févr. 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/2024 14:30"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 février 2024 à 14:30:45"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 févr. 2024, 14:30"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024 14:30:45"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024 14:30"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.frFR]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03/02/2024 14:30:45"}
  `(
    "formats valid zoned datetime $value for fr-FR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.frFR, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // es-ES
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.esES]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"sábado, 3 de febrero de 2024, 14:30:45 (hora estándar de Europa central)"}
    ${valueByLocale[MustTestLocales.esES]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 feb 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.esES]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 14:30"}
    ${valueByLocale[MustTestLocales.esES]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 feb 2024, 14:30"}
    ${valueByLocale[MustTestLocales.esES]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.esES]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.esES]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 p. m."}
    ${valueByLocale[MustTestLocales.esES]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for es-ES with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.esES, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // es-ES dateStyle:"long" — CLDR changed the date/time connector from a
  // comma (ICU 77 / CLDR 47) to " a las " (ICU 78 / CLDR 48).
  it.each`
    options                                                                                                      | expectedVariants
    ${{ dateStyle: "long", timeStyle: "long" }}                                                                  | ${oneOfIcu(normalizeDateTime("3 de febrero de 2024, 14:30:45 CET"), normalizeDateTime("3 de febrero de 2024 a las 14:30:45 CET"))}
    ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }} | ${oneOfIcu(normalizeDateTime("3 de febrero de 2024, 14:30:45"), normalizeDateTime("3 de febrero de 2024 a las 14:30:45"))}
  `(
    "formats valid zoned datetime for es-ES with options $options as one of the known ICU variants",
    ({ options, expectedVariants }) => {
      expectOneOfIcu(
        formatZonedDateTime(
          valueByLocale[MustTestLocales.esES],
          MustTestLocales.esES,
          options,
        ),
        expectedVariants,
      );
    },
  );

  // it-IT
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.itIT]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"sabato 3 febbraio 2024 alle ore 14:30:45 Ora standard dell’Europa centrale"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 febbraio 2024 alle ore 14:30:45 CET"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 feb 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/24, 14:30"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 febbraio 2024 alle ore 14:30:45"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 feb 2024, 14:30"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.itIT]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03/02/2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for it-IT with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.itIT, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // pt-PT
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"sábado, 3 de fevereiro de 2024 às 14:30:45 Hora padrão da Europa Ocidental"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 de fevereiro de 2024 às 14:30:45 WET"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/24, 14:30"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 de fevereiro de 2024 às 14:30:45"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.ptPT]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03/02/2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for pt-PT with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.ptPT, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // pt-PT 12-hour day period — CLDR changed the wording from "da tarde"
  // (ICU 77 / CLDR 47) to "p.m." (ICU 78 / CLDR 48).
  it("formats valid zoned datetime for pt-PT with 12-hour day period as one of the known ICU variants", () => {
    expectOneOfIcu(
      formatZonedDateTime(
        valueByLocale[MustTestLocales.ptPT],
        MustTestLocales.ptPT,
        {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
        },
      ),
      oneOfIcu(
        normalizeDateTime("03/02/2024, 02:30:45 da tarde"),
        normalizeDateTime("03/02/2024, 02:30:45 p.m."),
      ),
    );
  });

  // sv-SE
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.svSE]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"lördag 3 februari 2024 kl. 14:30:45 centraleuropeisk normaltid"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 februari 2024 kl. 14:30:45 CET"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 feb. 2024 14:30:45"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024-02-03 14:30"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 februari 2024 kl. 14:30:45"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 feb. 2024 14:30"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024-02-03 14:30:45"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024-02-03 14:30"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024-02-03 02:30:45 em"}
    ${valueByLocale[MustTestLocales.svSE]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024-02-03 14:30:45"}
  `(
    "formats valid zoned datetime $value for sv-SE with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.svSE, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // is-IS
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.isIS]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"laugardagur, 3. febrúar 2024 kl. 14:30:45 Greenwich-staðaltími"}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3. feb. 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3.2.2024, 14:30"}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3. febrúar 2024 kl. 14:30:45"}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3. feb. 2024, 14:30"}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 e.h."}
    ${valueByLocale[MustTestLocales.isIS]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3.2.2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for is-IS with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.isIS, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // is-IS long/long GMT offset display — CLDR changed the UTC time zone
  // name from "GMT" (ICU 77 / CLDR 47) to "GMT+0" (ICU 78 / CLDR 48).
  it("formats valid zoned datetime for is-IS with dateStyle/timeStyle long as one of the known ICU variants", () => {
    expectOneOfIcu(
      formatZonedDateTime(
        valueByLocale[MustTestLocales.isIS],
        MustTestLocales.isIS,
        {
          dateStyle: "long",
          timeStyle: "long",
        },
      ),
      oneOfIcu(
        normalizeDateTime("3. febrúar 2024 kl. 14:30:45 GMT"),
        normalizeDateTime("3. febrúar 2024 kl. 14:30:45 GMT+0"),
      ),
    );
  });

  // zh-CN
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024年2月3日星期六 中国标准时间 14:30:45"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"2024年2月3日 GMT+8 14:30:45"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024年2月3日 14:30:45"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024/2/3 14:30"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"2024年2月3日 14:30:45"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024年2月3日 14:30"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024/02/03 14:30:45"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024/02/03 14:30"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024/02/03 下午02:30:45"}
    ${valueByLocale[MustTestLocales.zhCN]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024/2/3 14:30:45"}
  `(
    "formats valid zoned datetime $value for zh-CN with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatZonedDateTime(value, MustTestLocales.zhCN, options),
        normalizeDateTime(expected),
      );
    },
  );

  // zh-TW
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024年2月3日 星期六 下午2:30:45 [台北標準時間]"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"2024年2月3日 下午2:30:45 [GMT+8]"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024年2月3日 下午2:30:45"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024/2/3 下午2:30"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"2024年2月3日 下午2:30:45"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024年2月3日 下午2:30"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024/02/03 下午02:30:45"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024/02/03 下午02:30"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024/02/03 下午02:30:45"}
    ${valueByLocale[MustTestLocales.zhTW]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024/2/3 14:30:45"}
  `(
    "formats valid zoned datetime $value for zh-TW with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatZonedDateTime(value, MustTestLocales.zhTW, options),
        normalizeDateTime(expected),
      );
    },
  );

  // ja-JP
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024年2月3日土曜日 14時30分45秒 日本標準時"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"2024年2月3日 14:30:45 JST"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024/02/03 14:30:45"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024/02/03 14:30"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"2024年2月3日 14:30:45"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024年2月3日 14:30"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024/02/03 14:30:45"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024/02/03 14:30"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024/02/03 午後02:30:45"}
    ${valueByLocale[MustTestLocales.jaJP]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024/2/3 14:30:45"}
  `(
    "formats valid zoned datetime $value for ja-JP with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatZonedDateTime(value, MustTestLocales.jaJP, options),
        normalizeDateTime(expected),
      );
    },
  );

  // ko-KR
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.koKR]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"2024년 2월 3일 오후 2시 30분 45초 GMT+9"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024. 2. 3. 오후 2:30:45"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"24. 2. 3. 오후 2:30"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"2024년 2월 3일 오후 2:30:45"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024년 2월 3일 오후 2:30"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024. 02. 03. 오후 02:30:45"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024. 02. 03. 오후 02:30"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024. 02. 03. 오후 02:30:45"}
    ${valueByLocale[MustTestLocales.koKR]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024. 2. 3. 14시 30분 45초"}
  `(
    "formats valid zoned datetime $value for ko-KR with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatZonedDateTime(value, MustTestLocales.koKR, options),
        normalizeDateTime(expected),
      );
    },
  );

  // ko-KR dateStyle:"full" long time zone name — CLDR shortened the
  // South Korea Standard Time name from "대한민국 표준시" (ICU 77 / CLDR 47)
  // to "한국 표준시" (ICU 78 / CLDR 48).
  it("formats valid zoned datetime for ko-KR with dateStyle/timeStyle full as one of the known ICU variants", () => {
    expectOneOfDateTimeIcu(
      formatZonedDateTime(
        valueByLocale[MustTestLocales.koKR],
        MustTestLocales.koKR,
        { dateStyle: "full", timeStyle: "full" },
      ),
      oneOfIcu(
        normalizeDateTime(
          "2024년 2월 3일 토요일 오후 2시 30분 45초 대한민국 표준시",
        ),
        normalizeDateTime(
          "2024년 2월 3일 토요일 오후 2시 30분 45초 한국 표준시",
        ),
      ),
    );
  });

  // ar-SA
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.arSA]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"السبت، ٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م التوقيت العربي الرسمي"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م غرينتش+٣"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"٠٣/٠٢/٢٠٢٤، ٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"٣/٢/٢٠٢٤، ٢:٣٠ م"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"٣ فبراير ٢٠٢٤، ٢:٣٠ م"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠ م"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arSA]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"٣/٢/٢٠٢٤، ١٤:٣٠:٤٥"}
  `(
    "formats valid zoned datetime $value for ar-SA with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.arSA, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // he-IL
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.heIL]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"יום שבת, 3 בפברואר 2024 בשעה 14:30:45 שעון ישראל (חורף)"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 בפברואר 2024 בשעה 14:30:45 GMT‎+2‎"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 בפבר׳ 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3.2.2024, 14:30"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 בפברואר 2024 בשעה 14:30:45"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 בפבר׳ 2024, 14:30"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.heIL]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3.2.2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for he-IL with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.heIL, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // ru-RU
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"суббота, 3 февраля 2024 г. в 14:30:45 Москва, стандартное время"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 февраля 2024 г. в 14:30:45 GMT+3"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 февр. 2024 г., 14:30:45"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03.02.2024, 14:30"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 февраля 2024 г. в 14:30:45"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 февр. 2024 г., 14:30"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.ruRU]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03.02.2024, 14:30:45"}
  `(
    "formats valid zoned datetime $value for ru-RU with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.ruRU, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // tr-TR
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.trTR]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 Şubat 2024 14:30:45 GMT+3"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Şub 2024 14:30:45"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3.02.2024 14:30"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 Şubat 2024 14:30:45"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Şub 2024 14:30"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024 14:30:45"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024 14:30"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024 ÖS 02:30:45"}
    ${valueByLocale[MustTestLocales.trTR]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03.02.2024 14:30:45"}
  `(
    "formats valid zoned datetime $value for tr-TR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.trTR, options)).toBe(
        normalizeDateTime(expected),
      );
    },
  );

  // fa-IR
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.faIR]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"۱۴۰۲ بهمن ۱۴, شنبه ساعت ۱۴:۳۰:۴۵ (وقت عادی ایران)"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"۱۴ بهمن ۱۴۰۲ ساعت ۱۴:۳۰:۴۵ (+۳:۳۰ گرینویچ)"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"۱۴ بهمن ۱۴۰۲، ۱۴:۳۰:۴۵"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"۱۴ بهمن ۱۴۰۲ ساعت ۱۴:۳۰:۴۵"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"۱۴ بهمن ۱۴۰۲، ۱۴:۳۰"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰:۴۵"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰"}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"۱۴۰۲/۱۱/۱۴, ۰۲:۳۰:۴۵ ب.ظ."}
    ${valueByLocale[MustTestLocales.faIR]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰:۴۵"}
    ${valueByLocale[MustTestLocales.faIR]} | ${undefined}                                                                                                                   | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰:۴۵ (+۳:۳۰ گرینویچ)"}
  `(
    "formats valid zoned datetime $value for fa-IR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.faIR, options)).toBe(
        expected,
      );
    },
  );

  // 2024-02-06 is a Tuesday; CLDR 48 fa.xml spells it with U+200C between heh and sheen
  // (Unicode 16.0 §23.2), so the joiner must survive in zoned output.
  it("keeps the zero width non-joiner in the fa-IR weekday of a zoned value", () => {
    expect(
      formatZonedDateTime(
        "2024-02-06T14:30:45+03:30[Asia/Tehran]",
        MustTestLocales.faIR,
        { weekday: "long" },
      ),
    ).toBe("\u0633\u0647\u200C\u0634\u0646\u0628\u0647");
  });

  // th-TH
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.thTH]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"วันเสาร์ที่ 3 กุมภาพันธ์ พ.ศ. 2567 เวลา 14 นาฬิกา 30 นาที 45 วินาที เวลาอินโดจีน"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 กุมภาพันธ์ 2567 เวลา 14 นาฬิกา 30 นาที 45 วินาที GMT+7"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ก.พ. 2567 14:30:45"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/67 14:30"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 กุมภาพันธ์ 2567 เวลา 14:30:45"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ก.พ. 2567 14:30"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2567 14:30:45"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2567 14:30"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2567 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.thTH]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2567 14:30:45"}
    ${valueByLocale[MustTestLocales.thTH]} | ${undefined}                                                                                                                   | ${"3/2/2567 14 นาฬิกา 30 นาที 45 วินาที GMT+7"}
  `(
    "formats valid zoned datetime $value for th-TH with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.thTH, options)).toBe(
        expected,
      );
    },
  );

  // ar-EG
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.arEG]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"السبت، ٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م توقيت شرق أوروبا الرسمي"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م غرينتش+٢"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"٠٣/٠٢/٢٠٢٤، ٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"٣/٢/٢٠٢٤، ٢:٣٠ م"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"٣ فبراير ٢٠٢٤، ٢:٣٠ م"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠ م"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠:٤٥ م"}
    ${valueByLocale[MustTestLocales.arEG]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"٣/٢/٢٠٢٤، ١٤:٣٠:٤٥"}
    ${valueByLocale[MustTestLocales.arEG]} | ${undefined}                                                                                                                   | ${"٣/٢/٢٠٢٤، ٢:٣٠:٤٥ م غرينتش+٢"}
  `(
    "formats valid zoned datetime $value for ar-EG with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.arEG, options)).toBe(
        expected,
      );
    },
  );

  // fi-FI
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"lauantai 3. helmikuuta 2024 klo 14.30.45 Itä-Euroopan normaaliaika"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3. helmikuuta 2024 klo 14.30.45 UTC+2"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3.2.2024 klo 14.30.45"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3.2.2024 klo 14.30"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3. helmikuuta 2024 klo 14.30.45"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3.2.2024 klo 14.30"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024 klo 14.30.45"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024 klo 14.30"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024 klo 02.30.45 ip."}
    ${valueByLocale[MustTestLocales.fiFI]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3.2.2024 klo 14.30.45"}
    ${valueByLocale[MustTestLocales.fiFI]} | ${undefined}                                                                                                                   | ${"3.2.2024 klo 14.30.45 UTC+2"}
  `(
    "formats valid zoned datetime $value for fi-FI with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.fiFI, options)).toBe(
        expected,
      );
    },
  );

  // pt-BR
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"sábado, 3 de fevereiro de 2024 às 14:30:45 Horário Padrão de Brasília"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 de fevereiro de 2024 às 14:30:45 BRT"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 de fev. de 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 de fevereiro de 2024 às 14:30:45"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 de fev. de 2024, 14:30"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.ptBR]} | ${undefined}                                                                                                                   | ${"03/02/2024, 14:30:45 BRT"}
  `(
    "formats valid zoned datetime $value for pt-BR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.ptBR, options)).toBe(
        expected,
      );
    },
  );

  // hy-AM
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024 թ. փետրվարի 3, շաբաթ, 14:30:45 Հայաստանի ստանդարտ ժամանակ"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"03 փետրվարի, 2024 թ., 14:30:45 GMT+4"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"03 փտվ, 2024 թ., 14:30:45"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03.02.24, 14:30"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 փետրվարի, 2024 թ., 14:30:45"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 փտվ, 2024 թ., 14:30"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03.02.2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.hyAM]} | ${undefined}                                                                                                                   | ${"03.02.2024, 14:30:45 GMT+4"}
  `(
    "formats valid zoned datetime $value for hy-AM with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.hyAM, options)).toBe(
        expected,
      );
    },
  );

  // vi-VN
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.viVN]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"lúc 14:30:45 Giờ Đông Dương Thứ Bảy, 3 tháng 2, 2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"lúc 14:30:45 GMT+7 3 tháng 2, 2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"14:30:45 3 thg 2, 2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"14:30 3/2/24"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"lúc 14:30:45 3 tháng 2, 2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"14:30 3 thg 2, 2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45 03/02/2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30 03/02/2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 CH 03/02/2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45 3/2/2024"}
    ${valueByLocale[MustTestLocales.viVN]} | ${undefined}                                                                                                                   | ${"14:30:45 GMT+7 3/2/2024"}
  `(
    "formats valid zoned datetime $value for vi-VN with options $options to $expected",
    ({ value, options, expected }) => {
      expectOneOfIcu(
        formatZonedDateTime(value, MustTestLocales.viVN, options),
        viNgayVariants(expected),
      );
    },
  );

  // my-MM
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.myMM]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ စနေ မြန်မာ အချိန် ၁၄:၃၀:၄၅"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ GMT+၆:၃၀ ၁၄:၃၀:၄၅"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"၂၀၂၄ ဖေ ၃ ၁၄:၃၀:၄၅"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"၃/၂/၂၄ ၁၄:၃၀"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ ၁၄:၃၀:၄၅"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"၂၀၂၄ ဖေ ၃ ၁၄:၃၀"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"၀၃/၀၂/၂၀၂၄ ၁၄:၃၀:၄၅"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"၀၃/၀၂/၂၀၂၄ ၁၄:၃၀"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"၀၃/၀၂/၂၀၂၄ ညနေ ၀၂:၃၀:၄၅"}
    ${valueByLocale[MustTestLocales.myMM]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"၃/၂/၂၀၂၄ ၁၄:၃၀:၄၅"}
    ${valueByLocale[MustTestLocales.myMM]} | ${undefined}                                                                                                                   | ${"၃/၂/၂၀၂၄ GMT+၆:၃၀ ၁၄:၃၀:၄၅"}
  `(
    "formats valid zoned datetime $value for my-MM with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.myMM, options)).toBe(
        expected,
      );
    },
  );

  // lo-LA
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.loLA]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"ວັນເສົາ, 3 ກຸມພາ 2024, 14 ໂມງ 30 ນາທີ 45 ວິນາທີ ເວລາອິນດູຈີນ"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 ກຸມພາ 2024, 14 ໂມງ 30 ນາທີ 45 ວິນາທີ GMT+7"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ກ.ພ. 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/2024, 14:30"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 ກຸມພາ 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ກ.ພ. 2024, 14:30"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 ຫຼັງທ່ຽງ"}
    ${valueByLocale[MustTestLocales.loLA]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.loLA]} | ${undefined}                                                                                                                   | ${"3/2/2024, 14 ໂມງ 30 ນາທີ 45 ວິນາທີ GMT+7"}
  `(
    "formats valid zoned datetime $value for lo-LA with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.loLA, options)).toBe(
        expected,
      );
    },
  );

  // km-KH
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"សៅរ៍ 3 កុម្ភៈ 2024 នៅម៉ោង 2:30:45 PM ម៉ោងនៅឥណ្ឌូចិន"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 កុម្ភៈ 2024 នៅម៉ោង 2:30:45 PM ម៉ោងសកល +7"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 កុម្ភៈ 2024, 2:30:45 PM"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 2:30 PM"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 កុម្ភៈ 2024 នៅម៉ោង 2:30:45 PM"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 កុម្ភៈ 2024, 2:30 PM"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 PM"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.kmKH]} | ${undefined}                                                                                                                   | ${"3/2/2024, 2:30:45 PM ម៉ោងសកល +7"}
  `(
    "formats valid zoned datetime $value for km-KH with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.kmKH, options)).toBe(
        expected,
      );
    },
  );

  // bo-CN
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.boCN]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024 ཟླ་བ་གཉིས་པའི་ཚེས་3, གཟའ་སྤེན་པ་ 14:30:45 GMT+08:00"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 14:30:45 GMT+8"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024 ལོའི་ཟླ་༢ཚེས་3 14:30:45"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024-02-03 14:30"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 14:30:45"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024 ལོའི་ཟླ་༢ཚེས་3 14:30"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024-02-03 14:30:45"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024-02-03 14:30"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024-02-03 02:30:45 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boCN]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024-02-03 14:30:45"}
    ${valueByLocale[MustTestLocales.boCN]} | ${undefined}                                                                                                                   | ${"2024-02-03 14:30:45 GMT+8"}
  `(
    "formats valid zoned datetime $value for bo-CN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.boCN, options)).toBe(
        expected,
      );
    },
  );

  // bo-IN
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.boIN]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024 ཟླ་བ་གཉིས་པའི་ཚེས་3, གཟའ་སྤེན་པ་ 2:30:45 ཕྱི་དྲོ་ GMT+05:30"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 2:30:45 ཕྱི་དྲོ་ GMT+5:30"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024 ལོའི་ཟླ་༢ཚེས་3 2:30:45 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024-02-03 2:30 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 2:30:45 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024 ལོའི་ཟླ་༢ཚེས་3 2:30 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024-02-03 02:30:45 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024-02-03 02:30 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024-02-03 02:30:45 ཕྱི་དྲོ་"}
    ${valueByLocale[MustTestLocales.boIN]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024-02-03 14:30:45"}
    ${valueByLocale[MustTestLocales.boIN]} | ${undefined}                                                                                                                   | ${"2024-02-03 2:30:45 ཕྱི་དྲོ་ GMT+5:30"}
  `(
    "formats valid zoned datetime $value for bo-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.boIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"শনিবার, ৩ ফেব্রুয়ারি, ২০২৪ এ ২:৩০:৪৫ PM বাংলাদেশ মানক সময়"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"৩ ফেব্রুয়ারি, ২০২৪ এ ২:৩০:৪৫ PM GMT +৬"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"৩ ফেব, ২০২৪, ২:৩০:৪৫ PM"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"৩/২/২৪, ২:৩০ PM"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"৩ ফেব্রুয়ারি, ২০২৪ এ ২:৩০:৪৫ PM"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"৩ ফেব, ২০২৪, ২:৩০ PM"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"০৩/০২/২০২৪, ০২:৩০:৪৫ PM"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"০৩/০২/২০২৪, ০২:৩০ PM"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"০৩/০২/২০২৪, ০২:৩০:৪৫ PM"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"৩/২/২০২৪, ১৪:৩০:৪৫"}
    ${valueByLocale[MustTestLocales.bnBD]} | ${undefined}                                                                                                                   | ${"৩/২/২০২৪, ২:৩০:৪৫ PM GMT +৬"}
  `(
    "formats valid zoned datetime $value for bn-BD with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.bnBD, options)).toBe(
        expected,
      );
    },
  );

  // ms-MY
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.msMY]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Sabtu, 3 Februari 2024 pada 2:30:45 PTG Waktu Malaysia"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 Februari 2024 pada 2:30:45 PTG MYT"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Feb 2024, 2:30:45 PTG"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/02/24, 2:30 PTG"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 Februari 2024 pada 2:30:45 PTG"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Feb 2024, 2:30 PTG"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 PTG"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 PTG"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PTG"}
    ${valueByLocale[MustTestLocales.msMY]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.msMY]} | ${undefined}                                                                                                                   | ${"3/2/2024, 2:30:45 PTG MYT"}
  `(
    "formats valid zoned datetime $value for ms-MY with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.msMY, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"शनिवार, 3 फ़रवरी 2024 को 2:30:45 pm भारतीय मानक समय बजे"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 फ़रवरी 2024 को 2:30:45 pm IST बजे"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 फ़र॰ 2024, 2:30:45 pm"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 2:30 pm"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 फ़रवरी 2024 को 2:30:45 pm बजे"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 फ़र॰ 2024, 2:30 pm"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 pm"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 pm"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 pm"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.hiIN]} | ${undefined}                                                                                                                   | ${"3/2/2024, 2:30:45 pm IST"}
  `(
    "formats valid zoned datetime $value for hi-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.hiIN, options)).toBe(
        expected,
      );
    },
  );

  // id-ID
  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.idID]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Sabtu, 03 Februari 2024 pukul 14.30.45 Waktu Indonesia Barat"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 Februari 2024 pukul 14.30.45 WIB"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Feb 2024, 14.30.45"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/24, 14.30"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 Februari 2024 pukul 14.30.45"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Feb 2024, 14.30"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14.30.45"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14.30"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02.30.45 PM"}
    ${valueByLocale[MustTestLocales.idID]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14.30.45"}
    ${valueByLocale[MustTestLocales.idID]} | ${undefined}                                                                                                                   | ${"3/2/2024, 14.30.45 WIB"}
  `(
    "formats valid zoned datetime $value for id-ID with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.idID, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.neNP]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"२०२४ फेब्रुअरी ३, शनिबार: १४:३०:४५ नेपाली समय"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"२०२४ फेब्रुअरी ३: १४:३०:४५ GMT+५:४५"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"२०२४ फेब्रुअरी ३, १४:३०:४५"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"२४/२/३, १४:३०"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"२०२४ फेब्रुअरी ३: १४:३०:४५"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"२०२४ फेब्रुअरी ३, १४:३०"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"२०२४-०२-०३, १४:३०:४५"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"२०२४-०२-०३, १४:३०"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"२०२४-०२-०३, ०२:३०:४५ अपराह्न"}
    ${valueByLocale[MustTestLocales.neNP]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"२०२४-०२-०३, १४:३०:४५"}
    ${valueByLocale[MustTestLocales.neNP]} | ${undefined}                                                                                                                   | ${"२०२४-०२-०३, १४:३०:४५ GMT+५:४५"}
  `(
    "formats valid zoned datetime $value for ne-NP with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.neNP, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.guIN]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"શનિવાર, 3 ફેબ્રુઆરી, 2024 02:30:45 PM ભારતીય માનક સમય"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 ફેબ્રુઆરી, 2024 02:30:45 PM IST"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ફેબ્રુ, 2024 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24 02:30 PM"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 ફેબ્રુઆરી, 2024 2:30:45 PM"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ફેબ્રુ, 2024 2:30 PM"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024 02:30 PM"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.guIN]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024 14:30:45"}
    ${valueByLocale[MustTestLocales.guIN]} | ${undefined}                                                                                                                   | ${"3/2/2024 2:30:45 PM IST"}
  `(
    "formats valid zoned datetime $value for gu-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.guIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.paIN]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"ਸ਼ਨੀਵਾਰ, 3 ਫ਼ਰਵਰੀ 2024 2:30:45 PM ਭਾਰਤੀ ਮਿਆਰੀ ਵੇਲਾ"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 ਫ਼ਰਵਰੀ 2024 2:30:45 PM IST"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ਫ਼ਰ 2024, 2:30:45 PM"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 2:30 PM"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 ਫ਼ਰਵਰੀ 2024 2:30:45 PM"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ਫ਼ਰ 2024, 2:30 PM"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 PM"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${valueByLocale[MustTestLocales.paIN]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.paIN]} | ${undefined}                                                                                                                   | ${"3/2/2024, 2:30:45 PM IST"}
  `(
    "formats valid zoned datetime $value for pa-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.paIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                                  | options                                                                                                                        | expected
    ${valueByLocale[MustTestLocales.jvID]} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Sabtu, 3 Februari 2024 ing 14:30:45 Wektu Indonesia sisih Kulon"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 Februari 2024 ing 14:30:45 GMT+7"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Feb 2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03-02-2024, 14:30"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 Februari 2024 ing 14:30:45"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Feb 2024, 14:30"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03-02-2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03-02-2024, 14:30"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03-02-2024, 02:30:45 Wengi"}
    ${valueByLocale[MustTestLocales.jvID]} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03-02-2024, 14:30:45"}
    ${valueByLocale[MustTestLocales.jvID]} | ${undefined}                                                                                                                   | ${"03-02-2024, 14:30:45 GMT+7"}
  `(
    "formats valid zoned datetime $value for jv-ID with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatZonedDateTime(value, MustTestLocales.jvID, options)).toBe(
        expected,
      );
    },
  );

  // tr-TR dateStyle:"full" long time zone name — CLDR changed the offset
  // display "GMT+03:00" (ICU 77 / CLDR 47) to the named zone
  // "Türkiye Standart Saati" (ICU 78 / CLDR 48).
  it("formats valid zoned datetime for tr-TR with dateStyle/timeStyle full as one of the known ICU variants", () => {
    expectOneOfIcu(
      formatZonedDateTime(
        valueByLocale[MustTestLocales.trTR],
        MustTestLocales.trTR,
        { dateStyle: "full", timeStyle: "full" },
      ),
      oneOfIcu(
        normalizeDateTime("3 Şubat 2024 Cumartesi 14:30:45 GMT+03:00"),
        normalizeDateTime(
          "3 Şubat 2024 Cumartesi 14:30:45 Türkiye Standart Saati",
        ),
      ),
    );
  });

  // Invalid input
  it.each`
    invalidValue              | label
    ${"not a zoned datetime"} | ${"'not a zoned datetime'"}
    ${"2024-02-03T14:30:45"}  | ${"'2024-02-03T14:30:45'"}
    ${""}                     | ${"''"}
    ${null}                   | ${"null"}
    ${undefined}              | ${"undefined"}
  `("returns empty string for invalid input $label", ({ invalidValue }) => {
    expect(formatZonedDateTime(invalidValue)).toBe("");
  });

  // Battle tests for DST coverage
  for (const { timeZone, value } of sameInstantBattleCases) {
    it(`formats a battle-test zoned datetime in ${timeZone}`, () => {
      expect(formatZonedDateTime(value, MustTestLocales.enUS)).not.toBe("");
    });
  }

  // Locale-native smoke: every locale formatted using its canonical timeZone input
  for (const locale of Object.values(MustTestLocales)) {
    it(`smoke: formats zoned datetime for locale ${locale} in its canonical timeZone`, () => {
      const value = localeZonedDateTimeInputByLocale[locale];
      expect(formatZonedDateTime(value, locale)).not.toBe("");
    });
  }

  // Temporal ECMA-402 ZonedDateTime format (GetDateTimeFormat ~any~,
  // ~zoned-date-time~, ~all~): the requested fields and widths are kept, `era`
  // alone still gets the date, time and short zone-name defaults, and a
  // `timeZone` option is a TypeError. Expected values: native
  // Intl.DateTimeFormat in America/New_York with the adjusted options.
  it.each`
    locale                   | options                               | expected                                  | reason
    ${"ja-JP-u-ca-japanese"} | ${{ year: "numeric", month: "long" }} | ${"令和6年2月"}                           | ${"requested long month kept"}
    ${"ko-KR-u-ca-hebrew"}   | ${{ year: "numeric", month: "long" }} | ${"AM 5784년 5월"}                        | ${"requested long month kept"}
    ${"en-US"}               | ${{ era: "long" }}                    | ${"2/3/2024 Anno Domini, 2:30:45 PM EST"} | ${"era alone gets the zoned defaults"}
    ${"en-US"}               | ${{ timeZone: "Asia/Tokyo" }}         | ${""}                                     | ${"a timeZone option is a TypeError"}
  `(
    "formats 2024-02-03T14:30:45-05:00[America/New_York] in $locale with $options to '$expected' ($reason)",
    ({ locale, options, expected }) => {
      expect(
        formatZonedDateTime(
          "2024-02-03T14:30:45-05:00[America/New_York]",
          locale,
          options,
        ),
      ).toBe(expected);
    },
  );

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"03/02/2024 14:30"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatZonedDateTime("2024-02-03T14:30:45+01:00[Europe/Paris]", locale, {
        dateStyle: "short",
        timeStyle: "short",
      }),
    ).toBe(normalizeDateTime(expected));
  });
});

// Plan #14: ECMA-402 CoerceOptionsToObject throws TypeError for null options and wraps any other
// primitive with ToObject, which carries no formatting fields, so a string or number formats with
// the defaults. Expected strings from native Chromium 153 (`toLocaleString("en-US", 1)` and
// `new Intl.DateTimeFormat("en-US", null)`, which throws).
describe("formatZonedDateTime with primitive options", () => {
  it.each`
    options   | expected
    ${null}   | ${""}
    ${"long"} | ${"2/3/2024, 2:30:00 PM EST"}
    ${1}      | ${"2/3/2024, 2:30:00 PM EST"}
  `("returns '$expected' for options $options", ({ options, expected }) => {
    expect(
      formatZonedDateTime(
        "2024-02-03T14:30:00-05:00[America/New_York]",
        MustTestLocales.enUS,
        options as never,
      ),
    ).toBe(expected);
  });
});

// ECMA-402 GetOption step 1 is Get(options, property), which follows the prototype chain, so an
// inherited option is read exactly as the same option held as an own property. Here the date is 15
// March 2024, a Friday, so dateStyle "full" in en-US names the weekday.
describe("formatZonedDateTime with inherited options", () => {
  it.each`
    label          | options
    ${"own"}       | ${{ dateStyle: "full" }}
    ${"inherited"} | ${Object.create({ dateStyle: "full" })}
  `(
    "formats with $label options { dateStyle: 'full' }, an inherited option being read like an own one (1.17 ignored an inherited option: 3/15/2024)",
    ({ options }) => {
      expect(
        formatZonedDateTime("2024-03-15T20:00:00+00:00[UTC]", "en-US", options),
      ).toBe("Friday, March 15, 2024");
    },
  );
});

// An option typed as a string is read once and must be a primitive string (CORE-113): a wrapped
// value, an object with a `toString`, returns the sentinel and is never asked for its value, so
// no second conversion can give another answer ("long" to the check, "narrow" to the formatter).
describe("formatZonedDateTime with an option that is an object", () => {
  it("returns the sentinel for month given as an object, and never calls its toString()", () => {
    let coercions = 0;
    const month = {
      toString() {
        coercions += 1;
        return coercions === 1 ? "long" : "narrow";
      },
    };
    const out = formatZonedDateTime("2024-03-15T20:00:00+00:00[UTC]", "en-US", {
      month,
      day: "numeric",
    } as never);
    expect({ out, coercions }).toEqual({ out: "", coercions: 0 });
  });
});
