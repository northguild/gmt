import { normalizeDateTime } from "../../internal";
import {
  expectDateTimeEqual,
  expectOneOfDateTimeIcu,
  expectOneOfIcu,
  MustTestLocales,
  oneOfIcu,
  viNgayVariants,
} from "../../test";
import { hostDateTimeText } from "../../test/hostIntl";
import { mockTemporalPlainDateTimeFromThrow } from "../../test/mocks";
import { formatDateTime } from "./formatDateTime";

describe("formatDateTime", () => {
  // en-US
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for en-US with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.enUS, options)).toBe(
        hostDateTimeText(MustTestLocales.enUS, options, value),
      );
    },
  );

  // en-GB
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for en-GB with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.enGB, options)).toBe(
        hostDateTimeText(MustTestLocales.enGB, options, value),
      );
    },
  );

  // de-DE
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Samstag, 3. Februar 2024 um 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3. Februar 2024 um 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"03.02.2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03.02.24, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3. Februar 2024 um 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3. Feb. 2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3.2.2024, 14:30:45"}
  `(
    "formats valid datetime $value for de-DE with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.deDE, options)).toEqual(
        expected,
      );
    },
  );

  // fr-FR
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for fr-FR with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.frFR, options)).toBe(
        hostDateTimeText(MustTestLocales.frFR, options, value),
      );
    },
  );

  // es-ES
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"sábado, 3 de febrero de 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 feb 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 feb 2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 p. m."}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
  `(
    "formats valid datetime $value for es-ES with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.esES, options)).toEqual(
        expected,
      );
    },
  );

  // es-ES dateStyle:"long" — CLDR changed the date/time connector from a
  // comma (ICU 77 / CLDR 47) to " a las " (ICU 78 / CLDR 48).
  it.each`
    options                                                                                                      | expectedVariants
    ${{ dateStyle: "long", timeStyle: "long" }}                                                                  | ${oneOfIcu("3 de febrero de 2024, 14:30:45", "3 de febrero de 2024 a las 14:30:45")}
    ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }} | ${oneOfIcu("3 de febrero de 2024, 14:30:45", "3 de febrero de 2024 a las 14:30:45")}
  `(
    "formats valid datetime 2024-02-03T14:30:45 for es-ES with options $options as one of the known ICU variants",
    ({ options, expectedVariants }) => {
      expectOneOfIcu(
        formatDateTime("2024-02-03T14:30:45", MustTestLocales.esES, options),
        expectedVariants,
      );
    },
  );

  // it-IT
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"sabato 3 febbraio 2024 alle ore 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 febbraio 2024 alle ore 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 feb 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/24, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 febbraio 2024 alle ore 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 feb 2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03/02/2024, 14:30:45"}
  `(
    "formats valid datetime $value for it-IT with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.itIT, options)).toEqual(
        expected,
      );
    },
  );

  // pt-PT
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for pt-PT with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.ptPT, options)).toBe(
        hostDateTimeText(MustTestLocales.ptPT, options, value),
      );
    },
  );

  // pt-PT 12-hour day period: the wording is the host's ("da tarde" in ICU 77, "p.m." in
  // ICU 78, "PM" in WebKit); the 14:30:45 value is the same on every host.
  it("formats valid datetime 2024-02-03T14:30:45 for pt-PT with a 12-hour day period in the host's wording", () => {
    const options = {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    } as const;
    expect(
      formatDateTime("2024-02-03T14:30:45", MustTestLocales.ptPT, options),
    ).toBe(
      hostDateTimeText(MustTestLocales.ptPT, options, "2024-02-03T14:30:45"),
    );
  });

  // sv-SE
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for sv-SE with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.svSE, options)).toBe(
        hostDateTimeText(MustTestLocales.svSE, options, value),
      );
    },
  );

  // is-IS
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for is-IS with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.isIS, options)).toBe(
        hostDateTimeText(MustTestLocales.isIS, options, value),
      );
    },
  );

  // zh-CN
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for zh-CN with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.zhCN, options)).toBe(
        hostDateTimeText(MustTestLocales.zhCN, options, value),
      );
    },
  );

  // zh-TW
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"2024年2月3日 下午2:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024年2月3日 下午2:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024/2/3 下午2:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"2024年2月3日 下午2:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024年2月3日 下午2:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024/02/03 下午02:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024/02/03 下午02:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024/02/03 下午02:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024/2/3 14:30:45"}
  `(
    "formats valid datetime $value for zh-TW with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatDateTime(value, MustTestLocales.zhTW, options),
        expected,
      );
    },
  );

  // zh-TW dateStyle:"full" — CLDR changed the weekday/time spacing
  // between ICU 77 (CLDR 47) and ICU 78 (CLDR 48).
  it("formats valid datetime 2024-02-03T14:30:45 for zh-TW with dateStyle/timeStyle full as one of the known ICU variants", () => {
    expectOneOfDateTimeIcu(
      formatDateTime("2024-02-03T14:30:45", MustTestLocales.zhTW, {
        dateStyle: "full",
        timeStyle: "full",
      }),
      oneOfIcu(
        "2024年2月3日 星期六 下午2:30:45",
        "2024年2月3日星期六 下午2:30:45",
      ),
    );
  });

  // ja-JP
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for ja-JP with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.jaJP, options)).toBe(
        hostDateTimeText(MustTestLocales.jaJP, options, value),
      );
    },
  );

  // ko-KR
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for ko-KR with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.koKR, options)).toBe(
        hostDateTimeText(MustTestLocales.koKR, options, value),
      );
    },
  );

  // ar-SA
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for ar-SA with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.arSA, options)).toBe(
        hostDateTimeText(MustTestLocales.arSA, options, value),
      );
    },
  );

  // he-IL
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for he-IL with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.heIL, options)).toBe(
        hostDateTimeText(MustTestLocales.heIL, options, value),
      );
    },
  );

  // ru-RU
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"суббота, 3 февраля 2024 г. в 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 февраля 2024 г. в 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 февр. 2024 г., 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03.02.2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 февраля 2024 г. в 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 февр. 2024 г., 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03.02.2024, 14:30:45"}
  `(
    "formats valid datetime $value for ru-RU with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.ruRU, options)).toEqual(
        expected,
      );
    },
  );

  // tr-TR
  it.each`
    value                    | options                                                                                                                        | label
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"dateStyle full, timeStyle full"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"dateStyle long, timeStyle long"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"dateStyle medium, timeStyle medium"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"dateStyle short, timeStyle short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"numeric fields, month long, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"numeric fields, month short"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2-digit fields, seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2-digit fields, no seconds"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2-digit fields, seconds, hour12 true"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"numeric fields, seconds, hour12 false"}
  `(
    "formats valid datetime $value for tr-TR with $label in the host's wording",
    ({ value, options }) => {
      expect(formatDateTime(value, MustTestLocales.trTR, options)).toBe(
        hostDateTimeText(MustTestLocales.trTR, options, value),
      );
    },
  );

  // fa-IR
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"۱۴۰۲ بهمن ۱۴, شنبه ساعت ۱۴:۳۰:۴۵"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"۱۴ بهمن ۱۴۰۲ ساعت ۱۴:۳۰:۴۵"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"۱۴ بهمن ۱۴۰۲، ۱۴:۳۰:۴۵"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"۱۴ بهمن ۱۴۰۲ ساعت ۱۴:۳۰:۴۵"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"۱۴ بهمن ۱۴۰۲، ۱۴:۳۰"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰:۴۵"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"۱۴۰۲/۱۱/۱۴, ۰۲:۳۰:۴۵ ب.ظ."}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"۱۴۰۲/۱۱/۱۴, ۱۴:۳۰:۴۵"}
  `(
    "formats valid datetime $value for fa-IR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.faIR, options)).toEqual(
        expected,
      );
    },
  );

  // th-TH
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"วันเสาร์ที่ 3 กุมภาพันธ์ พ.ศ. 2567 เวลา 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 กุมภาพันธ์ 2567 เวลา 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ก.พ. 2567 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/67 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 กุมภาพันธ์ 2567 เวลา 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ก.พ. 2567 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2567 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2567 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2567 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2567 14:30:45"}
  `(
    "formats valid datetime $value for th-TH with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.thTH, options)).toEqual(
        expected,
      );
    },
  );

  // ar-EG
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"السبت، ٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"٠٣/٠٢/٢٠٢٤، ٢:٣٠:٤٥ م"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"٣/٢/٢٠٢٤، ٢:٣٠ م"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"٣ فبراير ٢٠٢٤ في ٢:٣٠:٤٥ م"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"٣ فبراير ٢٠٢٤، ٢:٣٠ م"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠:٤٥ م"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠ م"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"٠٣/٠٢/٢٠٢٤، ٠٢:٣٠:٤٥ م"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"٣/٢/٢٠٢٤، ١٤:٣٠:٤٥"}
  `(
    "formats valid datetime $value for ar-EG with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.arEG, options)).toEqual(
        expected,
      );
    },
  );

  // fi-FI
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"lauantai 3. helmikuuta 2024 klo 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3. helmikuuta 2024 klo 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3.2.2024 klo 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3.2.2024 klo 14.30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3. helmikuuta 2024 klo 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3.2.2024 klo 14.30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024 klo 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024 klo 14.30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024 klo 02.30.45 ip."}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3.2.2024 klo 14.30.45"}
  `(
    "formats valid datetime $value for fi-FI with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.fiFI, options)).toEqual(
        expected,
      );
    },
  );

  // pt-BR
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"sábado, 3 de fevereiro de 2024 às 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 de fevereiro de 2024 às 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 de fev. de 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 de fevereiro de 2024 às 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 de fev. de 2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03/02/2024, 14:30:45"}
  `(
    "formats valid datetime $value for pt-BR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.ptBR, options)).toEqual(
        expected,
      );
    },
  );

  // hy-AM
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024 թ. փետրվարի 3, շաբաթ, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"03 փետրվարի, 2024 թ., 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"03 փտվ, 2024 թ., 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03.02.24, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 փետրվարի, 2024 թ., 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 փտվ, 2024 թ., 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03.02.2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03.02.2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03.02.2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03.02.2024, 14:30:45"}
  `(
    "formats valid datetime $value for hy-AM with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.hyAM, options)).toEqual(
        expected,
      );
    },
  );

  // vi-VN
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"lúc 14:30:45 Thứ Bảy, 3 tháng 2, 2024"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"lúc 14:30:45 3 tháng 2, 2024"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"14:30:45 3 thg 2, 2024"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"14:30 3/2/24"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"lúc 14:30:45 3 tháng 2, 2024"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"14:30 3 thg 2, 2024"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45 03/02/2024"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30 03/02/2024"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 CH 03/02/2024"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45 3/2/2024"}
  `(
    "formats valid datetime $value for vi-VN with options $options to $expected",
    ({ value, options, expected }) => {
      expectOneOfIcu(
        formatDateTime(value, MustTestLocales.viVN, options),
        viNgayVariants(expected),
      );
    },
  );

  // my-MM
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ စနေ ၁၄:၃၀:၄၅"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ ၁၄:၃၀:၄၅"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"၂၀၂၄ ဖေ ၃ ၁၄:၃၀:၄၅"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"၃/၂/၂၄ ၁၄:၃၀"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"၂၀၂၄ ဖေဖော်ဝါရီ ၃ ၁၄:၃၀:၄၅"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"၂၀၂၄ ဖေ ၃ ၁၄:၃၀"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"၀၃/၀၂/၂၀၂၄ ၁၄:၃၀:၄၅"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"၀၃/၀၂/၂၀၂၄ ၁၄:၃၀"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"၀၃/၀၂/၂၀၂၄ ညနေ ၀၂:၃၀:၄၅"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"၃/၂/၂၀၂၄ ၁၄:၃၀:၄၅"}
  `(
    "formats valid datetime $value for my-MM with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.myMM, options)).toBe(
        expected,
      );
    },
  );

  // lo-LA
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"ວັນເສົາ, 3 ກຸມພາ 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 ກຸມພາ 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ກ.ພ. 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 ກຸມພາ 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ກ.ພ. 2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 ຫຼັງທ່ຽງ"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
  `(
    "formats valid datetime $value for lo-LA with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.loLA, options)).toBe(
        expected,
      );
    },
  );

  // km-KH
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"សៅរ៍ 3 កុម្ភៈ 2024 នៅម៉ោង 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 កុម្ភៈ 2024 នៅម៉ោង 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 កុម្ភៈ 2024, 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 2:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 កុម្ភៈ 2024 នៅម៉ោង 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 កុម្ភៈ 2024, 2:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
  `(
    "formats valid datetime $value for km-KH with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.kmKH, options)).toBe(
        expected,
      );
    },
  );

  // bo-CN
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024 ཟླ་བ་གཉིས་པའི་ཚེས་3, གཟའ་སྤེན་པ་ 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024 ལོའི་ཟླ་༢ཚེས་3 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024-02-03 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024 ལོའི་ཟླ་༢ཚེས་3 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024-02-03 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024-02-03 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024-02-03 02:30:45 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024-02-03 14:30:45"}
  `(
    "formats valid datetime $value for bo-CN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.boCN, options)).toBe(
        expected,
      );
    },
  );

  // bo-IN
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"2024 ཟླ་བ་གཉིས་པའི་ཚེས་3, གཟའ་སྤེན་པ་ 2:30:45 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 2:30:45 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"2024 ལོའི་ཟླ་༢ཚེས་3 2:30:45 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"2024-02-03 2:30 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"སྤྱི་ལོ་2024 ཟླ་བ་གཉིས་པའི་ཚེས་3 2:30:45 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"2024 ལོའི་ཟླ་༢ཚེས་3 2:30 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"2024-02-03 02:30:45 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"2024-02-03 02:30 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"2024-02-03 02:30:45 ཕྱི་དྲོ་"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"2024-02-03 14:30:45"}
  `(
    "formats valid datetime $value for bo-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.boIN, options)).toBe(
        expected,
      );
    },
  );

  // ms-MY
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Sabtu, 3 Februari 2024 pada 2:30:45 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 Februari 2024 pada 2:30:45 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Feb 2024, 2:30:45 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/02/24, 2:30 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 Februari 2024 pada 2:30:45 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Feb 2024, 2:30 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PTG"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
  `(
    "formats valid datetime $value for ms-MY with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.msMY, options)).toBe(
        expected,
      );
    },
  );

  // id-ID
  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Sabtu, 03 Februari 2024 pukul 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 Februari 2024 pukul 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Feb 2024, 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03/02/24, 14.30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 Februari 2024 pukul 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Feb 2024, 14.30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 14.30.45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 14.30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02.30.45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14.30.45"}
  `(
    "formats valid datetime $value for id-ID with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.idID, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"শনিবার, ৩ ফেব্রুয়ারি, ২০২৪ এ ২:৩০:৪৫ PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"৩ ফেব্রুয়ারি, ২০২৪ এ ২:৩০:৪৫ PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"৩ ফেব, ২০২৪, ২:৩০:৪৫ PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"৩/২/২৪, ২:৩০ PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"৩ ফেব্রুয়ারি, ২০২৪ এ ২:৩০:৪৫ PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"৩ ফেব, ২০২৪, ২:৩০ PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"০৩/০২/২০২৪, ০২:৩০:৪৫ PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"০৩/০২/২০২৪, ০২:৩০ PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"০৩/০২/২০২৪, ০২:৩০:৪৫ PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"৩/২/২০২৪, ১৪:৩০:৪৫"}
  `(
    "formats valid datetime $value for bn-BD with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.bnBD, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"शनिवार, 3 फ़रवरी 2024 को 2:30:45 pm बजे"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 फ़रवरी 2024 को 2:30:45 pm बजे"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 फ़र॰ 2024, 2:30:45 pm"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 2:30 pm"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 फ़रवरी 2024 को 2:30:45 pm बजे"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 फ़र॰ 2024, 2:30 pm"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 pm"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 pm"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 pm"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
  `(
    "formats valid datetime $value for hi-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.hiIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"२०२४ फेब्रुअरी ३, शनिबार: १४:३०:४५"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"२०२४ फेब्रुअरी ३: १४:३०:४५"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"२०२४ फेब्रुअरी ३, १४:३०:४५"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"२४/२/३, १४:३०"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"२०२४ फेब्रुअरी ३: १४:३०:४५"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"२०२४ फेब्रुअरी ३, १४:३०"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"२०२४-०२-०३, १४:३०:४५"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"२०२४-०२-०३, १४:३०"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"२०२४-०२-०३, ०२:३०:४५ अपराह्न"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"२०२४-०२-०३, १४:३०:४५"}
  `(
    "formats valid datetime $value for ne-NP with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.neNP, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"શનિવાર, 3 ફેબ્રુઆરી, 2024 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 ફેબ્રુઆરી, 2024 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ફેબ્રુ, 2024 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24 02:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 ફેબ્રુઆરી, 2024 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ફેબ્રુ, 2024 2:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024 02:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024 14:30:45"}
  `(
    "formats valid datetime $value for gu-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.guIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"ਸ਼ਨੀਵਾਰ, 3 ਫ਼ਰਵਰੀ 2024 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 ਫ਼ਰਵਰੀ 2024 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 ਫ਼ਰ 2024, 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"3/2/24, 2:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 ਫ਼ਰਵਰੀ 2024 2:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 ਫ਼ਰ 2024, 2:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03/02/2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03/02/2024, 02:30 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03/02/2024, 02:30:45 PM"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"3/2/2024, 14:30:45"}
  `(
    "formats valid datetime $value for pa-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.paIN, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                    | options                                                                                                                        | expected
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "full", timeStyle: "full" }}                                                                                    | ${"Sabtu, 3 Februari 2024 ing 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "long", timeStyle: "long" }}                                                                                    | ${"3 Februari 2024 ing 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "medium", timeStyle: "medium" }}                                                                                | ${"3 Feb 2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ dateStyle: "short", timeStyle: "short" }}                                                                                  | ${"03-02-2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }}                   | ${"3 Februari 2024 ing 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "numeric" }}                                     | ${"3 Feb 2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"03-02-2024, 14:30:45"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }}                                   | ${"03-02-2024, 14:30"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"03-02-2024, 02:30:45 Wengi"}
    ${"2024-02-03T14:30:45"} | ${{ year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"03-02-2024, 14:30:45"}
  `(
    "formats valid datetime $value for jv-ID with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatDateTime(value, MustTestLocales.jvID, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    value                        | locale     | options
    ${"2024-02-29T14:30:45.123"} | ${"en-GB"} | ${{ year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }}
  `("formats edge case datetime $value", ({ value, locale, options }) => {
    expect(formatDateTime(value, locale, options)).not.toBe("");
  });

  // Temporal ECMA-402 PlainDateTime format (GetDateTimeFormat ~any~, ~all~,
  // inherit ~relevant~; AdjustDateTimeStyleFormat for styles): the requested
  // fields and style widths are kept, `era` alone still gets the date and time
  // defaults, and `timeZoneName` is not inherited. Expected values: native
  // Intl.DateTimeFormat at UTC with the adjusted options.
  it.each`
    locale                   | options                                                                                   | expected                              | reason
    ${"en-US"}               | ${{ dateStyle: "short", timeStyle: "full" }}                                              | ${"2/3/24, 2:30:45 PM"}               | ${"short date width kept, zone field removed"}
    ${"de-DE"}               | ${{ dateStyle: "medium", timeStyle: "long" }}                                             | ${"03.02.2024, 14:30:45"}             | ${"medium date width kept, zone field removed"}
    ${"ja-JP-u-ca-japanese"} | ${{ year: "numeric", month: "long", day: "numeric", hour: "numeric", minute: "numeric" }} | ${"令和6年2月3日 14:30"}              | ${"requested long month kept"}
    ${"en-US"}               | ${{ era: "long" }}                                                                        | ${"2/3/2024 Anno Domini, 2:30:45 PM"} | ${"era alone gets the date and time defaults"}
    ${"en-US"}               | ${{ era: "long", year: "numeric", month: "numeric", day: "numeric" }}                     | ${"2/3/2024 Anno Domini"}             | ${"date fields give the pre-1.16.0 era text"}
    ${"en-US"}               | ${{ timeZoneName: "long" }}                                                               | ${"2/3/2024, 2:30:45 PM"}             | ${"timeZoneName is not inherited, defaults apply"}
  `(
    "formats 2024-02-03T14:30:45 in $locale with $options to $expected ($reason)",
    ({ locale, options, expected }) => {
      expect(formatDateTime("2024-02-03T14:30:45", locale, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    invalidValue             | label
    ${"not-a-datetime"}      | ${"'not-a-datetime'"}
    ${"2024-02-29"}          | ${"'2024-02-29'"}
    ${"2024-02-29T24:00:00"} | ${"'2024-02-29T24:00:00'"}
    ${""}                    | ${"''"}
    ${null}                  | ${"null"}
    ${undefined}             | ${"undefined"}
    ${true}                  | ${"true"}
  `(
    "returns an empty string for invalid datetime $label",
    ({ invalidValue }) => {
      expect(formatDateTime(invalidValue as never)).toBe("");
    },
  );

  it("returns empty string on failure", () => {
    mockTemporalPlainDateTimeFromThrow();
    const result = formatDateTime("2024-02-29T00:00:00");
    expect(result).toBe("");
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"03/02/2024 14:30"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatDateTime("2024-02-03T14:30:45", locale, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
    ).toBe(normalizeDateTime(expected));
  });
});

// Plan #14: ECMA-402 CoerceOptionsToObject throws TypeError for null options and wraps any other
// primitive with ToObject, which carries no formatting fields, so a string or number formats with
// the defaults. Expected strings from native Chromium 153 (`toLocaleString("en-US", 1)` and
// `new Intl.DateTimeFormat("en-US", null)`, which throws).
describe("formatDateTime with primitive options", () => {
  it.each`
    options   | expected
    ${null}   | ${""}
    ${"long"} | ${"2/3/2024, 2:30:00 PM"}
    ${1}      | ${"2/3/2024, 2:30:00 PM"}
  `("returns '$expected' for options $options", ({ options, expected }) => {
    expect(
      formatDateTime(
        "2024-02-03T14:30:00",
        MustTestLocales.enUS,
        options as never,
      ),
    ).toBe(expected);
  });
});

// ECMA-402 GetOption step 1 is Get(options, property), which follows the prototype chain, so an
// inherited option is read exactly as the same option held as an own property. Here the date is 15
// March 2024, a Friday, so dateStyle "full" in en-US names the weekday.
describe("formatDateTime with inherited options", () => {
  it.each`
    label          | options
    ${"own"}       | ${{ dateStyle: "full" }}
    ${"inherited"} | ${Object.create({ dateStyle: "full" })}
  `(
    "formats with $label options { dateStyle: 'full' }, an inherited option being read like an own one",
    ({ options }) => {
      expect(formatDateTime("2024-03-15T20:00:00", "en-US", options)).toBe(
        "Friday, March 15, 2024",
      );
    },
  );
});

// ECMA-402 GetOption would turn an object option into its ToString. A function accepts a
// string for a string option and nothing else, so it returns its sentinel and the caller's
// toString() is never run.
describe("formatDateTime with an option that is an object", () => {
  it("returns the sentinel for month given as an object, and never calls its toString()", () => {
    let coercions = 0;
    const month = {
      toString() {
        coercions += 1;
        return coercions === 1 ? "long" : "narrow";
      },
    };
    const out = formatDateTime("2024-03-15T20:00:00", "en-US", {
      month,
      day: "numeric",
    } as never);
    expect({ out, coercions }).toEqual({ out: "", coercions: 0 });
  });
});

// A plain date-time has no zone, so a "full" timeStyle is written without one (AdjustDateTimeStyleFormat
// removes the zone field): 20:05:00 in en-US is "8:05:00 PM". A String object is not the string
// the type names, so it is refused with the sentinel, where 1.17 treated it as the string it holds.
describe("formatDateTime with a timeStyle that is a String object", () => {
  it('formats 2024-03-15T20:05:00 with timeStyle "full" as 8:05:00 PM, with no zone name', () => {
    expect(
      formatDateTime("2024-03-15T20:05:00", "en-US", { timeStyle: "full" }),
    ).toBe("8:05:00 PM");
  });

  it('returns "" for 2024-03-15T20:05:00 with timeStyle new String("full")', () => {
    expect(
      formatDateTime("2024-03-15T20:05:00", "en-US", {
        timeStyle: new String("full"),
      } as never),
    ).toBe("");
  });
});
