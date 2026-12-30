import {
  expectDateTimeEqual,
  expectOneOfIcu,
  MustTestLocales,
  oneOfIcu,
} from "../../test";
import { mockTemporalPlainTimeFromThrow } from "../../test/mocks";
import { formatTime } from "./formatTime";

describe("formatTime", () => {
  // en-US
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"2:30 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"2:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"02:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for en-US with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.enUS, options)).toEqual(
        expected,
      );
    },
  );

  // en-GB
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 pm"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for en-GB with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.enGB, options)).toEqual(
        expected,
      );
    },
  );

  // de-DE
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for de-DE with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.deDE, options)).toEqual(
        expected,
      );
    },
  );

  // fr-FR
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for fr-FR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.frFR, options)).toEqual(
        expected,
      );
    },
  );

  // es-ES
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 p. m."}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for es-ES with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.esES, options)).toEqual(
        expected,
      );
    },
  );

  // it-IT
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for it-IT with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.itIT, options)).toEqual(
        expected,
      );
    },
  );

  // pt-PT
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for pt-PT with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.ptPT, options)).toEqual(
        expected,
      );
    },
  );

  // pt-PT 12-hour day period — CLDR changed the wording from "da tarde"
  // (ICU 77 / CLDR 47) to "p.m." (ICU 78 / CLDR 48).
  it("formats valid time 14:30:45 for pt-PT with 12-hour day period (CLDR wording varies by ICU version)", () => {
    expectOneOfIcu(
      formatTime("14:30:45", MustTestLocales.ptPT, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      }),
      oneOfIcu("02:30:45 da tarde", "02:30:45 p.m."),
    );
  });

  // sv-SE
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 em"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for sv-SE with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.svSE, options)).toEqual(
        expected,
      );
    },
  );

  // is-IS
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 e.h."}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for is-IS with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.isIS, options)).toEqual(
        expected,
      );
    },
  );

  // zh-CN
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"下午02:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for zh-CN with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatTime(value, MustTestLocales.zhCN, options),
        expected,
      );
    },
  );

  // zh-TW
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"下午2:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"下午2:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"下午2:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"下午2:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"下午2:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"下午2:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"下午02:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"下午02:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"下午02:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for zh-TW with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatTime(value, MustTestLocales.zhTW, options),
        expected,
      );
    },
  );

  // ja-JP
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"午後02:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for ja-JP with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatTime(value, MustTestLocales.jaJP, options),
        expected,
      );
    },
  );

  // ko-KR
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"오후 2:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"오후 2:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"오후 2:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"오후 2:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"오후 2:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"오후 2:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"오후 02:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"오후 02:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"오후 02:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14시 30분 45초"}
  `(
    "formats valid time $value for ko-KR with options $options to $expected",
    ({ value, options, expected }) => {
      expectDateTimeEqual(
        formatTime(value, MustTestLocales.koKR, options),
        expected,
      );
    },
  );

  // ar-SA
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"٢:٣٠ م"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"٢:٣٠ م"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"٠٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"٠٢:٣٠ م"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"٠٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"١٤:٣٠:٤٥"}
  `(
    "formats valid time $value for ar-SA with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.arSA, options)).toEqual(
        expected,
      );
    },
  );

  // he-IL
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for he-IL with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.heIL, options)).toEqual(
        expected,
      );
    },
  );

  // ru-RU
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for ru-RU with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.ruRU, options)).toEqual(
        expected,
      );
    },
  );

  // tr-TR
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"ÖS 02:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for tr-TR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.trTR, options)).toEqual(
        expected,
      );
    },
  );

  // fa-IR
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"۱۴:۳۰:۴۵"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"۱۴:۳۰:۴۵"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"۱۴:۳۰:۴۵"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"۱۴:۳۰"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"۱۴:۳۰:۴۵"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"۱۴:۳۰"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"۱۴:۳۰:۴۵"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"۱۴:۳۰"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"۰۲:۳۰:۴۵ ب.ظ."}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"۱۴:۳۰:۴۵"}
  `(
    "formats valid time $value for fa-IR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.faIR, options)).toEqual(
        expected,
      );
    },
  );

  // th-TH
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for th-TH with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.thTH, options)).toEqual(
        expected,
      );
    },
  );

  // ar-EG
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"٢:٣٠ م"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"٢:٣٠ م"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"٠٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"٠٢:٣٠ م"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"٠٢:٣٠:٤٥ م"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"١٤:٣٠:٤٥"}
  `(
    "formats valid time $value for ar-EG with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.arEG, options)).toEqual(
        expected,
      );
    },
  );

  // fi-FI
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14.30.45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14.30.45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14.30.45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14.30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14.30.45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14.30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14.30.45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14.30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02.30.45 ip."}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14.30.45"}
  `(
    "formats valid time $value for fi-FI with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.fiFI, options)).toEqual(
        expected,
      );
    },
  );

  // pt-BR
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for pt-BR with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.ptBR, options)).toEqual(
        expected,
      );
    },
  );

  // hy-AM
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for hy-AM with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.hyAM, options)).toEqual(
        expected,
      );
    },
  );

  // vi-VN
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 CH"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for vi-VN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.viVN, options)).toEqual(
        expected,
      );
    },
  );

  // my-MM
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"၁၄:၃၀:၄၅"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"၁၄:၃၀:၄၅"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"၁၄:၃၀:၄၅"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"၁၄:၃၀"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"၁၄:၃၀:၄၅"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"၁၄:၃၀"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"၁၄:၃၀:၄၅"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"၁၄:၃၀"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"ညနေ ၀၂:၃၀:၄၅"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"၁၄:၃၀:၄၅"}
  `(
    "formats valid time $value for my-MM with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.myMM, options)).toEqual(
        expected,
      );
    },
  );

  // lo-LA
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 ຫຼັງທ່ຽງ"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for lo-LA with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.loLA, options)).toEqual(
        expected,
      );
    },
  );

  // km-KH
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"2:30 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"2:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"02:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for km-KH with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.kmKH, options)).toEqual(
        expected,
      );
    },
  );

  // bo-CN
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for bo-CN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.boCN, options)).toEqual(
        expected,
      );
    },
  );

  // bo-IN
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"2:30:45 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"2:30:45 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"2:30:45 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"2:30 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"2:30:45 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"2:30 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02:30:45 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"02:30 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 ཕྱི་དྲོ་"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for bo-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.boIN, options)).toEqual(
        expected,
      );
    },
  );

  // ms-MY
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"2:30:45 PTG"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"2:30:45 PTG"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"2:30:45 PTG"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"2:30 PTG"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"2:30:45 PTG"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"2:30 PTG"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02:30:45 PTG"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"02:30 PTG"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PTG"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for ms-MY with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.msMY, options)).toEqual(
        expected,
      );
    },
  );

  // id-ID
  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14.30.45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14.30.45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14.30.45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14.30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14.30.45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14.30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14.30.45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14.30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02.30.45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14.30.45"}
  `(
    "formats valid time $value for id-ID with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.idID, options)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"২:৩০:৪৫ PM"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"২:৩০:৪৫ PM"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"২:৩০:৪৫ PM"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"২:৩০ PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"২:৩০:৪৫ PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"২:৩০ PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"০২:৩০:৪৫ PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"০২:৩০ PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"০২:৩০:৪৫ PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"১৪:৩০:৪৫"}
  `(
    "formats valid time $value for bn-BD with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.bnBD, options)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"2:30:45 pm"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"2:30:45 pm"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"2:30:45 pm"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"2:30 pm"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"2:30:45 pm"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"2:30 pm"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02:30:45 pm"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"02:30 pm"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 pm"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for hi-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.hiIN, options)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"१४:३०:४५"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"१४:३०:४५"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"१४:३०:४५"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"१४:३०"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"१४:३०:४५"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"१४:३०"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"१४:३०:४५"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"१४:३०"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"०२:३०:४५ अपराह्न"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"१४:३०:४५"}
  `(
    "formats valid time $value for ne-NP with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.neNP, options)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"02:30 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"2:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"02:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for gu-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.guIN, options)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"2:30 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"2:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"2:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"02:30 PM"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 PM"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for pa-IN with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.paIN, options)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value         | options                                                                     | expected
    ${"14:30:45"} | ${{ timeStyle: "full" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "long" }}                                                    | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "medium" }}                                                  | ${"14:30:45"}
    ${"14:30:45"} | ${{ timeStyle: "short" }}                                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit" }}                | ${"14:30:45"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit" }}                                   | ${"14:30"}
    ${"14:30:45"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }}  | ${"02:30:45 Wengi"}
    ${"14:30:45"} | ${{ hour: "numeric", minute: "numeric", second: "numeric", hour12: false }} | ${"14:30:45"}
  `(
    "formats valid time $value for jv-ID with options $options to $expected",
    ({ value, options, expected }) => {
      expect(formatTime(value, MustTestLocales.jvID, options)).toEqual(
        expected,
      );
    },
  );

  it.each`
    value             | locale     | options
    ${"14:30:45.123"} | ${"en-GB"} | ${{ hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }}
  `("formats edge case time $value", ({ value, locale, options }) => {
    expect(formatTime(value, locale, options)).not.toBe("");
  });

  // Temporal ECMA-402 PlainTime format (CreateDateTimeFormat ~time~, ~time~;
  // GetDateTimeFormat inherit ~relevant~): `era` and `timeZoneName` are not
  // inherited, so the hour/minute/second defaults apply (test262
  // intl402/Temporal/PlainTime/prototype/toLocaleString/era.js), and a
  // `dateStyle` is a TypeError (…/datestyle-and-timestyle.js). Expected
  // values: native Intl.DateTimeFormat at UTC with the adjusted options.
  it.each`
    options                                       | expected        | reason
    ${{ era: "long" }}                            | ${"2:30:45 PM"} | ${"era is not inherited, defaults apply"}
    ${{ timeZoneName: "long" }}                   | ${"2:30:45 PM"} | ${"timeZoneName is not inherited, defaults apply"}
    ${{ hour: "numeric", era: "long" }}           | ${"2 PM"}       | ${"era dropped beside a time field"}
    ${{ dateStyle: "short", timeStyle: "short" }} | ${""}           | ${"dateStyle on a PlainTime is a TypeError"}
    ${{ dateStyle: "short" }}                     | ${""}           | ${"dateStyle on a PlainTime is a TypeError"}
    ${{ timeStyle: "short" }}                     | ${"2:30 PM"}    | ${"only the style that applies gives the pre-1.16.0 text"}
    ${{ timeStyle: "full" }}                      | ${"2:30:45 PM"} | ${"zone field removed from the full time style"}
    ${{ year: "numeric" }}                        | ${""}           | ${"only date fields: no PlainTime format"}
  `(
    "formats 14:30:45.123 in en-US with $options to '$expected' ($reason)",
    ({ options, expected }) => {
      expect(formatTime("14:30:45.123", MustTestLocales.enUS, options)).toBe(
        expected,
      );
    },
  );

  it.each`
    invalidValue             | label
    ${"not-a-time"}          | ${"'not-a-time'"}
    ${"24:00:00"}            | ${"'24:00:00'"}
    ${"2024-02-29T14:30:45"} | ${"'2024-02-29T14:30:45'"}
    ${""}                    | ${"''"}
    ${null}                  | ${"null"}
    ${undefined}             | ${"undefined"}
    ${true}                  | ${"true"}
  `("returns an empty string for invalid time $label", ({ invalidValue }) => {
    expect(formatTime(invalidValue as never)).toBe("");
  });

  it("returns empty string on failure", () => {
    mockTemporalPlainTimeFromThrow();
    const result = formatTime("00:00:00");
    expect(result).toBe("");
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale data
  // is used, and a malformed tag anywhere in the list is invalid input. Expected strings from native
  // Intl with the same list.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"14:30"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `("returns '$expected' for locale list $locale", ({ locale, expected }) => {
    expect(
      formatTime("14:30:45", locale, { hour: "2-digit", minute: "2-digit" }),
    ).toBe(expected);
  });
});

// Plan #14: ECMA-402 CoerceOptionsToObject throws TypeError for null options and wraps any other
// primitive with ToObject, which carries no formatting fields, so a string or number formats with
// the defaults. Expected strings from native Chromium 153 (`toLocaleString("en-US", 1)` and
// `new Intl.DateTimeFormat("en-US", null)`, which throws).
describe("formatTime with primitive options", () => {
  it.each`
    options   | expected
    ${null}   | ${""}
    ${"long"} | ${"2:30:00 PM"}
    ${1}      | ${"2:30:00 PM"}
  `("returns '$expected' for options $options", ({ options, expected }) => {
    expect(formatTime("14:30:00", MustTestLocales.enUS, options as never)).toBe(
      expected,
    );
  });
});

// ECMA-402 GetOption step 1 is Get(options, property), which follows the prototype chain, so an
// inherited option is read exactly as the same option held as an own property. Here 20:05:00 with a
// 2-digit hour and minute on the 24-hour cycle is 20:05.
describe("formatTime with inherited options", () => {
  it.each`
    label          | options
    ${"own"}       | ${{ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }}
    ${"inherited"} | ${Object.create({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}
  `(
    "formats with $label options { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, an inherited option being read like an own one",
    ({ options }) => {
      expect(formatTime("20:05:00", "en-US", options)).toBe("20:05");
    },
  );
});

// ECMA-402 GetOption would turn an object option into its ToString. A function accepts a
// string for a string option and nothing else, so it returns its sentinel and the caller's
// toString() is never run.
describe("formatTime with an option that is an object", () => {
  it("returns the sentinel for hour given as an object, and never calls its toString()", () => {
    let coercions = 0;
    const hour = {
      toString() {
        coercions += 1;
        return coercions === 1 ? "2-digit" : "numeric";
      },
    };
    const out = formatTime("20:05:00", "en-US", {
      hour,
      minute: "2-digit",
    } as never);
    expect({ out, coercions }).toEqual({ out: "", coercions: 0 });
  });
});

// A plain time has no zone, so a "long" timeStyle is written without one (AdjustDateTimeStyleFormat
// removes the zone field): 20:05:00 in en-US is "8:05:00 PM". A String object is not the string
// the type names, so it is refused with the sentinel, where 1.17 treated it as the string it holds.
describe("formatTime with a timeStyle that is a String object", () => {
  it('formats 20:05:00 with timeStyle "long" as 8:05:00 PM, with no zone name', () => {
    expect(formatTime("20:05:00", "en-US", { timeStyle: "long" })).toBe(
      "8:05:00 PM",
    );
  });

  it('returns "" for 20:05:00 with timeStyle new String("long")', () => {
    expect(
      formatTime("20:05:00", "en-US", {
        timeStyle: new String("long"),
      } as never),
    ).toBe("");
  });
});
