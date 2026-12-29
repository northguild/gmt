import { Temporal } from "../../internal/temporal";
import { MustTestLocales } from "../../test";
import { mockTemporalNowInstantThrow } from "../../test/mocks";
import { hostileProxy, revokedProxy } from "../../test/hostileValues";
import { expectOneOfIcu, oneOfIcu } from "../../test/icuVariants";
import { utcMs } from "../../test/utcMs";
import { getLocaleEraNames } from "../locale/getLocaleEraNames";
import { formatDate } from "../format/formatDate";
import { parseDateWithPattern } from "./parseDateWithPattern";

// A weekday name straight from `Intl`, so these rows do not depend on a locale's first day (a
// region whose week data runtimes dispute has none, but its names still parse).
/**
 * March 2024's name in the host's own `Intl.DateTimeFormat`, so the text a row parses is what the
 * host prints (a round trip) and the parsed date is asserted exactly on every host. `context` picks
 * the format form (read from a date with a day) or the stand-alone form.
 * The Gregorian calendar is named because the pattern parser reads Gregorian dates, and some hosts
 * default ar-SA to the Umm al-Qura calendar, whose month names are different months.
 */
const marchName = (
  locale: string,
  month: "long" | "short",
  context: "standAlone" | "format",
): string => {
  const march = utcMs("2024-03-15T00:00:00Z");
  const standAlone = new Intl.DateTimeFormat(locale, {
    calendar: "gregory",
    month,
    timeZone: "UTC",
  }).format(march);
  if (context === "standAlone") {
    return standAlone;
  }
  // A date with a day prints the format form. Where it prints the month as digits (zh, ja, pt-PT
  // short), the language has no separate form and the stand-alone text is the name.
  const printed =
    new Intl.DateTimeFormat(locale, {
      calendar: "gregory",
      day: "numeric",
      month,
      timeZone: "UTC",
    })
      .formatToParts(march)
      .find((part) => part.type === "month")?.value ?? standAlone;
  return /\d/u.test(printed) ? standAlone : printed;
};

const mondayName = (locale: string, weekday: "long" | "short"): string =>
  new Intl.DateTimeFormat(locale, { weekday, timeZone: "UTC" }).format(
    utcMs("2024-01-15T00:00:00Z"),
  );

describe("parseDateWithPattern", () => {
  describe("numeric tokens", () => {
    it.each`
      value           | pattern         | expected
      ${"2024"}       | ${"yyyy"}       | ${""}
      ${"2024-03"}    | ${"yyyy-MM"}    | ${""}
      ${"10/2026"}    | ${"MM/yyyy"}    | ${""}
      ${"03/15/24"}   | ${"MM/dd/yy"}   | ${""}
      ${"03/15/2024"} | ${"MM/dd/yyyy"} | ${"2024-03-15"}
      ${"3/5/2024"}   | ${"M/d/yyyy"}   | ${"2024-03-05"}
      ${"3/15/2024"}  | ${"M/d/yyyy"}   | ${"2024-03-15"}
    `(
      "parses $value against $pattern to '$expected'",
      ({ value, pattern, expected }) => {
        expect(parseDateWithPattern(value, pattern)).toBe(expected);
      },
    );

    it("parses MM (exactly 2 digits, zero-padded) individually", () => {
      expect(parseDateWithPattern("2024-03-01", "yyyy-MM-dd")).toBe(
        "2024-03-01",
      );
    });

    it("parses M (1-2 digits) individually", () => {
      expect(parseDateWithPattern("2024-3-01", "yyyy-M-dd")).toBe("2024-03-01");
    });

    it("parses dd (exactly 2 digits, zero-padded) individually", () => {
      expect(parseDateWithPattern("2024-03-05", "yyyy-MM-dd")).toBe(
        "2024-03-05",
      );
    });

    it("returns '' for a month-name year-month with no day", () => {
      expect(parseDateWithPattern("octobre 2026", "MMMM yyyy", "fr")).toBe("");
    });

    it("parses d (1-2 digits) individually", () => {
      expect(parseDateWithPattern("2024-03-5", "yyyy-MM-d")).toBe("2024-03-05");
    });

    it("parses yyyy (exactly 4 digits) individually", () => {
      expect(parseDateWithPattern("0044-01-01", "yyyy-MM-dd")).toBe(
        "0044-01-01",
      );
    });
  });

  describe("two-digit year (yy) resolves in the caller's yearWindow", () => {
    // The window names a hundred consecutive years; exactly one ends in yy. Derived by hand and
    // checked against Temporal.PlainDate.from({ year, month: 3, day: 15 }) for each row.
    it.each`
      value         | yearWindow | expected
      ${"00-03-15"} | ${2000}    | ${"2000-03-15"}
      ${"99-03-15"} | ${2000}    | ${"2099-03-15"}
      ${"24-03-15"} | ${2000}    | ${"2024-03-15"}
      ${"50-03-15"} | ${1950}    | ${"1950-03-15"}
      ${"99-03-15"} | ${1950}    | ${"1999-03-15"}
      ${"00-03-15"} | ${1950}    | ${"2000-03-15"}
      ${"49-03-15"} | ${1950}    | ${"2049-03-15"}
      ${"69-03-15"} | ${1969}    | ${"1969-03-15"}
      ${"68-03-15"} | ${1969}    | ${"2068-03-15"}
      ${"01-03-15"} | ${0}       | ${"0001-03-15"}
      ${"99-03-15"} | ${9900}    | ${"9999-03-15"}
    `(
      "parses $value against yy-MM-dd with yearWindow $yearWindow to $expected",
      ({ value, yearWindow, expected }) => {
        expect(
          parseDateWithPattern(value, "yy-MM-dd", undefined, { yearWindow }),
        ).toBe(expected);
      },
    );

    it.each`
      options                                     | description
      ${undefined}                                | ${"options omitted"}
      ${{}}                                       | ${"yearWindow absent"}
      ${{ yearWindow: undefined }}                | ${"yearWindow undefined"}
      ${{ yearWindow: null }}                     | ${"null"}
      ${{ yearWindow: 1.5 }}                      | ${"a non-integer"}
      ${{ yearWindow: -1 }}                       | ${"negative"}
      ${{ yearWindow: 9901 }}                     | ${"past the last four-digit window"}
      ${{ yearWindow: Number.NaN }}               | ${"NaN"}
      ${{ yearWindow: Number.POSITIVE_INFINITY }} | ${"Infinity"}
      ${{ yearWindow: "2000" }}                   | ${"a numeric string"}
      ${{ yearWindow: "Rolling" }}                | ${"wrong case"}
      ${{ yearWindow: "roll" }}                   | ${"a prefix of rolling"}
    `('returns "" for a yy pattern when $description', ({ options }) => {
      expect(
        parseDateWithPattern("24-03-15", "yy-MM-dd", undefined, options),
      ).toBe("");
    });

    it.each`
      options | description
      ${null} | ${"null"}
      ${"x"}  | ${"a string"}
      ${1}    | ${"a number"}
      ${true} | ${"a boolean"}
    `(
      'returns "" when the options argument is $description, even for a yyyy pattern',
      ({ options }) => {
        expect(
          parseDateWithPattern("2024-03-15", "yyyy-MM-dd", undefined, options),
        ).toBe("");
      },
    );

    it.each`
      options
      ${undefined}
      ${{}}
      ${{ yearWindow: 2000 }}
      ${{ yearWindow: 1950 }}
      ${{ yearWindow: "rolling" }}
      ${{ yearWindow: 9901 }}
    `(
      "a yyyy pattern gives 2024-03-15 with options $options: the window is ignored",
      ({ options }) => {
        expect(
          parseDateWithPattern("2024-03-15", "yyyy-MM-dd", undefined, options),
        ).toBe("2024-03-15");
      },
    );

    // A hostile bag is an Object, so it passes the GetOptionsObject guard; reading `yearWindow`
    // from it throws, and that is invalid input whatever the pattern.
    it.each`
      make                                                                | kind
      ${() => hostileProxy()}                                             | ${"a Proxy that throws on any trap"}
      ${() => revokedProxy()}                                             | ${"a revoked Proxy"}
      ${() => Object.defineProperty({}, "yearWindow", { get: throwing })} | ${"an object whose yearWindow getter throws"}
    `(
      'returns "" for a yy pattern and for a yyyy pattern with options that are $kind',
      ({ make }) => {
        expect(
          parseDateWithPattern(
            "24-03-15",
            "yy-MM-dd",
            undefined,
            make() as never,
          ),
        ).toBe("");
        expect(
          parseDateWithPattern(
            "2024-03-15",
            "yyyy-MM-dd",
            undefined,
            make() as never,
          ),
        ).toBe("");
      },
    );

    it("reads yearWindow once per call, for a yy pattern and for a yyyy pattern", () => {
      let reads = 0;
      const options = {
        get yearWindow(): number {
          reads += 1;
          return 2000;
        },
      };
      parseDateWithPattern("24-03-15", "yy-MM-dd", undefined, options);
      expect(reads).toBe(1);
      parseDateWithPattern("2024-03-15", "yyyy-MM-dd", undefined, options);
      expect(reads).toBe(2);
    });

    // A value the types reject returns the sentinel even when the pattern has no yy to use it.
    it.each`
      yearWindow               | label
      ${"2000"}                | ${"a numeric string"}
      ${"x"}                   | ${"a string that is not rolling"}
      ${new String("rolling")} | ${"a String object"}
      ${new Number(2000)}      | ${"a Number object"}
      ${true}                  | ${"a boolean"}
      ${null}                  | ${"null"}
    `(
      'returns "" for a yyyy pattern when yearWindow is $label',
      ({ yearWindow }) => {
        expect(
          parseDateWithPattern("15.03.2024", "dd.MM.yyyy", undefined, {
            yearWindow,
          } as never),
        ).toBe("");
      },
    );

    it("reads a function carrying yearWindow as the options object it is", () => {
      expect(
        parseDateWithPattern(
          "24-03-15",
          "yy-MM-dd",
          undefined,
          Object.assign(() => undefined, { yearWindow: 2000 }),
        ),
      ).toBe("2024-03-15");
    });

    describe('yearWindow "rolling" is the hundred years around the current UTC year', () => {
      afterEach(() => {
        vi.restoreAllMocks();
      });

      function setNow(instant: string): void {
        vi.spyOn(Temporal.Now, "instant").mockReturnValue(
          Temporal.Instant.from(instant),
        );
      }

      // GMT rule: the window runs from 50 years before the current UTC calendar year to 49
      // after it. 2050 - 50 = 2000, so at the UTC new year 2050 the window becomes 2000–2099
      // and 99 moves from 1999 to 2099. A fixed window gives the same answer at every date.
      // The last two rows are instants whose local date and UTC date fall in different years
      // (22:00Z on 31 December 2049; 04:59:59Z on 1 January 2050): the UTC year decides.
      it.each`
        now                            | windowStart | ninetyNine      | first           | last
        ${"2026-10-07T12:00:00Z"}      | ${1976}     | ${"1999-03-15"} | ${"1976-03-15"} | ${"2075-03-15"}
        ${"2049-12-31T23:59:59Z"}      | ${1999}     | ${"1999-03-15"} | ${"1999-03-15"} | ${"2098-03-15"}
        ${"2050-01-01T00:00:00Z"}      | ${2000}     | ${"2099-03-15"} | ${"2000-03-15"} | ${"2099-03-15"}
        ${"2050-01-01T00:00:00+02:00"} | ${1999}     | ${"1999-03-15"} | ${"1999-03-15"} | ${"2098-03-15"}
        ${"2049-12-31T23:59:59-05:00"} | ${2000}     | ${"2099-03-15"} | ${"2000-03-15"} | ${"2099-03-15"}
      `(
        "at $now the rolling window starts $windowStart: 99 → $ninetyNine, edges $first and $last; fixed 1950 still gives 1999",
        ({ now, windowStart, ninetyNine, first, last }) => {
          setNow(now);
          const rolling = { yearWindow: "rolling" as const };
          const yy = (year: number): string =>
            String(year % 100).padStart(2, "0");
          expect(
            parseDateWithPattern("99-03-15", "yy-MM-dd", undefined, rolling),
          ).toBe(ninetyNine);
          expect(
            parseDateWithPattern(
              `${yy(windowStart)}-03-15`,
              "yy-MM-dd",
              undefined,
              rolling,
            ),
          ).toBe(first);
          expect(
            parseDateWithPattern(
              `${yy(windowStart + 99)}-03-15`,
              "yy-MM-dd",
              undefined,
              rolling,
            ),
          ).toBe(last);
          expect(
            parseDateWithPattern("99-03-15", "yy-MM-dd", undefined, {
              yearWindow: 1950,
            }),
          ).toBe("1999-03-15");
        },
      );

      // The rolling window holds 2024 from UTC 1975 (1925–2024) through UTC 2074 (2024–2123): 24
      // is 1924 one second before that span and 2124 one second after it.
      it.each`
        now                       | window         | expected
        ${"1974-12-31T23:59:59Z"} | ${"1924–2023"} | ${"1924-03-15"}
        ${"1975-01-01T00:00:00Z"} | ${"1925–2024"} | ${"2024-03-15"}
        ${"2074-12-31T23:59:59Z"} | ${"2024–2123"} | ${"2024-03-15"}
        ${"2075-01-01T00:00:00Z"} | ${"2025–2124"} | ${"2124-03-15"}
      `(
        "at $now the rolling window is $window: 03/15/24 against MM/dd/yy is $expected",
        ({ now, expected }) => {
          setNow(now);
          expect(
            parseDateWithPattern("03/15/24", "MM/dd/yy", undefined, {
              yearWindow: "rolling",
            }),
          ).toBe(expected);
        },
      );

      // A pattern with no yy token never resolves the window, so the clock a rolling window needs
      // is never read for it: the result is the one the same call gives with no options.
      it("a yyyy pattern gives 2024-03-15 with a rolling window when the clock cannot be read", () => {
        mockTemporalNowInstantThrow();
        expect(
          parseDateWithPattern("2024-03-15", "yyyy-MM-dd", undefined, {
            yearWindow: "rolling",
          }),
        ).toBe("2024-03-15");
      });

      it('returns "" for a rolling window when the clock cannot be read', () => {
        mockTemporalNowInstantThrow();
        expect(
          parseDateWithPattern("24-03-15", "yy-MM-dd", undefined, {
            yearWindow: "rolling",
          }),
        ).toBe("");
      });
    });
  });

  describe("month name tokens (MMMM / MMM) — locale matrix", () => {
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
      ${"fa-IR-u-ca-gregory"}
      ${"th-TH-u-ca-gregory"}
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
    `("resolves MMMM/MMM month name for $locale to month 03", ({ locale }) => {
      const long = marchName(locale, "long", "standAlone");
      const short = marchName(locale, "short", "standAlone");
      expect(
        parseDateWithPattern(`${long} 15, 2024`, "MMMM d, yyyy", locale),
      ).toBe("2024-03-15");
      expect(
        parseDateWithPattern(`${short} 15, 2024`, "MMM d, yyyy", locale),
      ).toBe("2024-03-15");
    });

    it("defaults to en-US when locale is omitted but a name token is present", () => {
      expect(parseDateWithPattern("March 15, 2024", "MMMM d, yyyy")).toBe(
        "2024-03-15",
      );
    });
  });

  describe("month names in the format context and the stand-alone context (UTS #35 Part 4, Parsing Dates and Times)", () => {
    it.each`
      value              | pattern           | locale     | expected
      ${"15 марта 2024"} | ${"d MMMM yyyy"}  | ${"ru-RU"} | ${"2024-03-15"}
      ${"15 март 2024"}  | ${"d MMMM yyyy"}  | ${"ru-RU"} | ${"2024-03-15"}
      ${"15 мая 2024"}   | ${"d MMM yyyy"}   | ${"ru-RU"} | ${"2024-05-15"}
      ${"15 МАРТА 2024"} | ${"d MMMM yyyy"}  | ${"ru-RU"} | ${"2024-03-15"}
      ${"15 MÄRZ 2024"}  | ${"d MMM yyyy"}   | ${"de-DE"} | ${"2024-03-15"}
      ${"15 März 2024"}  | ${"d MMM yyyy"}   | ${"de-DE"} | ${"2024-03-15"}
      ${"15 Mär 2024"}   | ${"d MMM yyyy"}   | ${"de-DE"} | ${"2024-03-15"}
      ${"15. Juni 2024"} | ${"d. MMM yyyy"}  | ${"de-DE"} | ${"2024-06-15"}
      ${"15 марта 2024"} | ${"d LLLL yyyy"}  | ${"ru-RU"} | ${"2024-03-15"}
      ${"15 март 2024"}  | ${"d LLLL yyyy"}  | ${"ru-RU"} | ${"2024-03-15"}
      ${"15 марта 2024"} | ${"d LLLLL yyyy"} | ${"ru-RU"} | ${""}
    `(
      "reads $value against $pattern in $locale as '$expected'",
      ({ value, pattern, locale, expected }) => {
        expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
      },
    );

    it.each`
      value           | pattern        | expected
      ${"15 3 2024"}  | ${"d L yyyy"}  | ${"2024-03-15"}
      ${"15 03 2024"} | ${"d LL yyyy"} | ${"2024-03-15"}
      ${"15 3 2024"}  | ${"d LL yyyy"} | ${""}
      ${"15 13 2024"} | ${"d L yyyy"}  | ${""}
    `(
      "reads the numeric stand-alone token: $value against $pattern is '$expected'",
      ({ value, pattern, expected }) => {
        expect(parseDateWithPattern(value, pattern)).toBe(expected);
      },
    );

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
      ${MustTestLocales.trTR}
      ${"fa-IR-u-ca-gregory"}
      ${"th-TH-u-ca-gregory"}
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
      "resolves the format-context name for $locale (not ru-RU, which has its own rows) to month 03",
      ({ locale }) => {
        const long = marchName(locale, "long", "format");
        const short = marchName(locale, "short", "format");
        expect(
          parseDateWithPattern(`15 ${long} 2024`, "d MMMM yyyy", locale),
        ).toBe("2024-03-15");
        expect(
          parseDateWithPattern(`15 ${short} 2024`, "d MMM yyyy", locale),
        ).toBe("2024-03-15");
      },
    );

    it.each`
      pattern         | token
      ${"d MMM yyyy"} | ${"MMM"}
      ${"d LLL yyyy"} | ${"LLL"}
    `(
      "reads the ru-RU short March that the engine writes beside a day for $token",
      ({ pattern }) => {
        // Chromium and Node print `мар.`; WebKit 26.6's locale data prints `марта`.
        const march = utcMs("2024-03-15T00:00:00Z");
        const printed = new Intl.DateTimeFormat("ru-RU", {
          month: "short",
          day: "numeric",
          calendar: "gregory",
          timeZone: "UTC",
        })
          .formatToParts(march)
          .find((part) => part.type === "month")?.value;
        const standalone = new Intl.DateTimeFormat("ru-RU", {
          month: "short",
          calendar: "gregory",
          timeZone: "UTC",
        })
          .formatToParts(march)
          .find((part) => part.type === "month")?.value;
        expectOneOfIcu(printed ?? "", oneOfIcu("мар.", "марта"));
        expect(
          parseDateWithPattern(`15 ${printed} 2024`, pattern, "ru-RU"),
        ).toBe("2024-03-15");
        // `мар.` is a March name only where the engine prints it in a context.
        const known = printed === "мар." || standalone === "мар.";
        expect(parseDateWithPattern("15 мар. 2024", pattern, "ru-RU")).toBe(
          known ? "2024-03-15" : "",
        );
      },
    );
  });

  describe("weekday name tokens (EEEE / EEE) — consumed, not cross-validated", () => {
    // Weekday names are read live from Intl rather than
    // hardcoded, so this stays correct across ICU/CLDR wording
    // differences between Node versions.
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
      ${"fa-IR-u-ca-gregory"}
      ${"th-TH-u-ca-gregory"}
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
      "accepts any locale weekday name for $locale without checking it against the parsed date",
      ({ locale }) => {
        const long = mondayName(locale, "long");
        const short = mondayName(locale, "short");
        // 2024-03-15 is actually a Friday — using an arbitrary (possibly
        // mismatched) weekday name still parses successfully, proving
        // EEEE/EEE are consumed but not cross-validated.
        expect(
          parseDateWithPattern(
            `${long}, 2024-03-15`,
            "EEEE, yyyy-MM-dd",
            locale,
          ),
        ).toBe("2024-03-15");
        expect(
          parseDateWithPattern(
            `${short}, 2024-03-15`,
            "EEE, yyyy-MM-dd",
            locale,
          ),
        ).toBe("2024-03-15");
      },
    );

    it("documents the deliberate mismatch: 'Monday' against an actual Friday still parses", () => {
      // 2024-03-15's real ISO weekday is Friday (dayOfWeek 5).
      expect(
        parseDateWithPattern("Monday, 2024-03-15", "EEEE, yyyy-MM-dd"),
      ).toBe("2024-03-15");
    });
  });

  // UTS #35 Part 4, Date Field Symbol Table: `E` is the format context and `c` the stand-alone
  // one. A date writes the format name; 1905-01-02 was a Monday and 1905-01-03 a Tuesday.
  describe("weekday names in the format context and the stand-alone context", () => {
    it.each`
      locale     | context          | value                      | pattern            | expected
      ${"fi"}    | ${"format"}      | ${"tiistaina 3.1.1905"}    | ${"EEEE d.M.yyyy"} | ${"1905-01-03"}
      ${"fi"}    | ${"stand-alone"} | ${"tiistai 3.1.1905"}      | ${"EEEE d.M.yyyy"} | ${"1905-01-03"}
      ${"yo"}    | ${"format"}      | ${"Ọjọ́ Ìsẹ́gun 3.1.1905"}   | ${"EEEE d.M.yyyy"} | ${"1905-01-03"}
      ${"yo"}    | ${"stand-alone"} | ${"Ìsẹ́gun 3.1.1905"}       | ${"EEEE d.M.yyyy"} | ${"1905-01-03"}
      ${"km"}    | ${"format"}      | ${"ច័ន្ទ 2.1.1905"}           | ${"EEEE d.M.yyyy"} | ${"1905-01-02"}
      ${"km"}    | ${"stand-alone"} | ${"ចន្ទ 2.1.1905"}           | ${"EEEE d.M.yyyy"} | ${"1905-01-02"}
      ${"ml"}    | ${"format"}      | ${"ചൊവ്വാഴ്ച 3.1.1905"}       | ${"EEEE d.M.yyyy"} | ${"1905-01-03"}
      ${"ml"}    | ${"stand-alone"} | ${"ചൊവ്വാഴ്\u200cച 3.1.1905"} | ${"EEEE d.M.yyyy"} | ${"1905-01-03"}
      ${"de-DE"} | ${"format"}      | ${"Di. 3.1.1905"}          | ${"EEE d.M.yyyy"}  | ${"1905-01-03"}
      ${"de-DE"} | ${"stand-alone"} | ${"Di 3.1.1905"}           | ${"EEE d.M.yyyy"}  | ${"1905-01-03"}
    `(
      "reads the $context weekday name of $locale",
      ({ value, pattern, locale, expected }) => {
        expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
      },
    );
  });

  describe("era name tokens (GG / GGGG) — locale matrix", () => {
    // Era labels are looked up live via getLocaleEraNames (the same
    // lookup parseDateWithPattern uses internally) rather than hardcoded,
    // so this stays correct across ICU/CLDR wording differences between
    // Node versions.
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
      ${"fa-IR-u-ca-gregory"}
      ${"th-TH-u-ca-gregory"}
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
      "resolves BCE year = 1 - parsedYear, CE year unchanged for $locale",
      ({ locale }) => {
        const [bceLong, ceLong] = getLocaleEraNames(locale, "long");
        const [bceShort, ceShort] = getLocaleEraNames(locale, "short");

        // CE always leaves the parsed year unchanged.
        expect(
          parseDateWithPattern(
            `0044-01-01 ${ceLong}`,
            "yyyy-MM-dd GGGG",
            locale,
          ),
        ).toBe("0044-01-01");
        expect(
          parseDateWithPattern(
            `0044-01-01 ${ceShort}`,
            "yyyy-MM-dd GG",
            locale,
          ),
        ).toBe("0044-01-01");

        // A minority of locales render the same label for both BCE and
        // CE (e.g. de-DE, zh-CN) — there the BCE branch is inherently
        // indistinguishable from CE, so resolution deliberately treats it
        // as CE (no adjustment) rather than guessing "always BCE". Only
        // locales with genuinely distinct labels can prove the year
        // subtraction.
        if (bceLong.toLowerCase() !== ceLong.toLowerCase()) {
          expect(
            parseDateWithPattern(
              `0044-01-01 ${bceLong}`,
              "yyyy-MM-dd GGGG",
              locale,
            ),
          ).toBe("-000043-01-01");
        }
        if (bceShort.toLowerCase() !== ceShort.toLowerCase()) {
          expect(
            parseDateWithPattern(
              `0044-01-01 ${bceShort}`,
              "yyyy-MM-dd GG",
              locale,
            ),
          ).toBe("-000043-01-01");
        }
      },
    );
  });

  describe("literal text", () => {
    it("matches a literal separator not requiring quoting", () => {
      expect(parseDateWithPattern("2024/03/15", "yyyy/MM/dd")).toBe(
        "2024-03-15",
      );
    });

    it("matches a quoted literal segment verbatim", () => {
      expect(
        parseDateWithPattern("Date: 2024-03-15", "'Date: 'yyyy-MM-dd"),
      ).toBe("2024-03-15");
    });

    it("matches a doubled '' inside a quoted segment as one literal quote character", () => {
      expect(
        parseDateWithPattern("it's 2024-03-15", "'it''s' yyyy-MM-dd"),
      ).toBe("2024-03-15");
    });

    // UTS #35 Part 4, Date Format Patterns: "Two adjacent single vertical
    // quotes (''), which represent a literal single quote, either inside or
    // outside quoted text."
    it.each`
      value               | pattern                 | expected        | why
      ${"2024'01'15"}     | ${"yyyy''MM''dd"}       | ${"2024-01-15"} | ${"'' between fields is one literal quote"}
      ${"20240115"}       | ${"yyyy''MM''dd"}       | ${""}           | ${"the literal quotes are missing from the value"}
      ${"'2024-01-15'"}   | ${"''yyyy-MM-dd''"}     | ${"2024-01-15"} | ${"'' at the start and end of the pattern"}
      ${"2024-01-15"}     | ${"''yyyy-MM-dd''"}     | ${""}           | ${"the leading and trailing quotes are missing"}
      ${"''2024-01-15"}   | ${"''''yyyy-MM-dd"}     | ${"2024-01-15"} | ${"'''' is two '' pairs, two literal quotes"}
      ${"'2024-01-15"}    | ${"''''yyyy-MM-dd"}     | ${""}           | ${"'''' needs two literal quotes, not one"}
      ${"'T2024-01-15"}   | ${"'''T'yyyy-MM-dd"}    | ${"2024-01-15"} | ${"''' is a literal quote, then an opening quote"}
      ${"'2024-01-15"}    | ${"'''yyyy-MM-dd"}      | ${""}           | ${"''' leaves the third quote unterminated"}
      ${"a'' 2024-01-15"} | ${"'a'''' 'yyyy-MM-dd"} | ${"2024-01-15"} | ${"two '' pairs inside quoted text"}
    `(
      'returns "$expected" for "$value" against "$pattern" ($why)',
      ({ value, pattern, expected }) => {
        expect(parseDateWithPattern(value, pattern)).toBe(expected);
      },
    );

    it("reads the UTS #35 pattern example table row, '' before yy, with a window", () => {
      expect(
        parseDateWithPattern(
          "Wed, Jul 10, '96",
          "EEE, MMM d, ''yy",
          undefined,
          {
            yearWindow: 1950,
          },
        ),
      ).toBe("1996-07-10");
    });

    it('returns "" for an unterminated quote (malformed pattern)', () => {
      expect(parseDateWithPattern("2024-03-15", "yyyy-MM-dd'")).toBe("");
    });
  });

  describe("shape-valid but calendar-invalid input (Temporal handoff regression)", () => {
    it('returns "" for 02/31/2024 against MM/dd/yyyy — regex matches the shape, Temporal rejects the date', () => {
      expect(parseDateWithPattern("02/31/2024", "MM/dd/yyyy")).toBe("");
    });

    it('returns "" for a February 30th', () => {
      expect(parseDateWithPattern("2024-02-30", "yyyy-MM-dd")).toBe("");
    });

    it('returns "" for month 13', () => {
      expect(parseDateWithPattern("2024-13-01", "yyyy-MM-dd")).toBe("");
    });
  });

  describe("ambiguous adjacent variable-width tokens", () => {
    it("documents the actual (greedy/backtracking) resolution of 'Mdyyyy' against '1122024'", () => {
      // With no literal separator, the regex engine's alternation order
      // resolves this as month=01, day=12 — not the "obvious" month=11,
      // day=2 a reader might expect. This is the documented behavior,
      // not a guarantee; zero-padded tokens or a separator avoid it.
      expect(parseDateWithPattern("1122024", "Mdyyyy")).toBe("2024-01-12");
    });

    it("resolves unambiguously when zero-padded tokens are used instead", () => {
      expect(parseDateWithPattern("11022024", "MMddyyyy")).toBe("2024-11-02");
    });
  });

  describe("value not matching pattern", () => {
    it.each`
      value            | pattern
      ${"03-15-2024"}  | ${"MM/dd/yyyy"}
      ${"not a date"}  | ${"MM/dd/yyyy"}
      ${"2024-03-15"}  | ${"MM/dd/yyyy"}
      ${"03/15/2024x"} | ${"MM/dd/yyyy"}
    `(
      'returns "" when $value does not match $pattern',
      ({ value, pattern }) => {
        expect(parseDateWithPattern(value, pattern)).toBe("");
      },
    );
  });

  describe("malformed pattern", () => {
    it.each`
      description                          | pattern
      ${"unrecognized letter Q"}           | ${"yyyy-QQ-dd"}
      ${"unsupported width yyy"}           | ${"yyy-MM-dd"}
      ${"unsupported width MMMMM"}         | ${"MMMMM d, yyyy"}
      ${"unsupported width ddd"}           | ${"yyyy-MM-ddd"}
      ${"duplicate field (two yyyy runs)"} | ${"yyyy-yyyy-MM-dd"}
      ${"time token H in date pattern"}    | ${"yyyy-MM-dd HH"}
      ${"time token m in date pattern"}    | ${"yyyy-MM-dd mm"}
      ${"time token a in date pattern"}    | ${"yyyy-MM-dd a"}
      ${"empty pattern"}                   | ${""}
    `('returns "" for $description', ({ pattern }) => {
      expect(parseDateWithPattern("2024-03-15", pattern)).toBe("");
    });
  });

  describe("invalid input", () => {
    it.each`
      description                  | value           | pattern         | locale
      ${"non-string value"}        | ${123}          | ${"yyyy-MM-dd"} | ${undefined}
      ${"non-string value (null)"} | ${null}         | ${"yyyy-MM-dd"} | ${undefined}
      ${"non-string pattern"}      | ${"2024-03-15"} | ${123}          | ${undefined}
      ${"non-string locale"}       | ${"2024-03-15"} | ${"yyyy-MM-dd"} | ${42}
      ${"empty value"}             | ${""}           | ${"yyyy-MM-dd"} | ${undefined}
    `('returns "" when $description', ({ value, pattern, locale }) => {
      expect(
        parseDateWithPattern(
          value as unknown as string,
          pattern as unknown as string,
          locale as unknown as string,
        ),
      ).toBe("");
    });
  });

  // ECMA-402 CanonicalizeLocaleList: the pattern's names are read from the first tag of a locale list
  // with locale data; a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"2024-05-19"}
    ${[MustTestLocales.enUS, MustTestLocales.frFR]} | ${""}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `(
    "returns '$expected' for a French month name with locale list $locale",
    ({ locale, expected }) => {
      expect(parseDateWithPattern("19 mai 2024", "d MMMM yyyy", locale)).toBe(
        expected,
      );
    },
  );
});

describe("parseDateWithPattern reads back the Persian weekday formatDate writes", () => {
  it("round-trips a fa-IR EEEE weekday with its zero width non-joiner", () => {
    const tuesday = formatDate("2024-03-12", MustTestLocales.faIR, {
      weekday: "long",
    });
    expect(tuesday).toBe("\u0633\u0647\u200C\u0634\u0646\u0628\u0647");
    expect(
      parseDateWithPattern(
        `${tuesday} 12/03/2024`,
        "EEEE dd/MM/yyyy",
        "fa-IR-u-ca-gregory",
      ),
    ).toBe("2024-03-12");
  });
});

// Exact strings for the locales added to the matrix (CLDR 48 names, Gregorian calendar). fa-IR and
// ar-EG write Latin digits in the input here; their own digits are in parseWithPatternNativeDigits.test.ts. Era rows: a BCE year is 1 - parsedYear, so year 44 BCE is -43.
describe("parseDateWithPattern in fa-IR, th-TH, ar-EG, fi-FI and pt-BR", () => {
  it.each`
    locale                  | value                                     | pattern                    | expected
    ${"fa-IR-u-ca-gregory"} | ${"15 مارس 2024"}                         | ${"d MMMM yyyy"}           | ${"2024-03-15"}
    ${"fa-IR-u-ca-gregory"} | ${"15 مه 2024"}                           | ${"d MMM yyyy"}            | ${"2024-05-15"}
    ${"fa-IR-u-ca-gregory"} | ${"0044-01-01 قبل از میلاد"}               | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${"fa-IR-u-ca-gregory"} | ${"0044-01-01 ق.م."}                      | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${"fa-IR-u-ca-gregory"} | ${"0044-01-01 میلادی"}                     | ${"yyyy-MM-dd GGGG"}       | ${"0044-01-01"}
    ${"th-TH-u-ca-gregory"} | ${"15 มีนาคม 2024"}                        | ${"d MMMM yyyy"}           | ${"2024-03-15"}
    ${"th-TH-u-ca-gregory"} | ${"15 พ.ค. 2024"}                         | ${"d MMM yyyy"}            | ${"2024-05-15"}
    ${"th-TH-u-ca-gregory"} | ${"0044-01-01 ปีก่อนคริสตกาล"}               | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${"th-TH-u-ca-gregory"} | ${"0044-01-01 ก่อน ค.ศ."}                  | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${"th-TH-u-ca-gregory"} | ${"0044-01-01 ค.ศ."}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.arEG} | ${"15 مارس 2024"}                         | ${"d MMMM yyyy"}           | ${"2024-03-15"}
    ${MustTestLocales.arEG} | ${"15 مايو 2024"}                         | ${"d MMM yyyy"}            | ${"2024-05-15"}
    ${MustTestLocales.arEG} | ${"0044-01-01 قبل الميلاد"}                | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.arEG} | ${"0044-01-01 ق.م"}                       | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.arEG} | ${"0044-01-01 ميلادي"}                     | ${"yyyy-MM-dd GGGG"}       | ${"0044-01-01"}
    ${MustTestLocales.fiFI} | ${"15. maaliskuuta 2024"}                 | ${"d. MMMM yyyy"}          | ${"2024-03-15"}
    ${MustTestLocales.fiFI} | ${"15 maaliskuu 2024"}                    | ${"d MMMM yyyy"}           | ${"2024-03-15"}
    ${MustTestLocales.fiFI} | ${"15 touko 2024"}                        | ${"d MMM yyyy"}            | ${"2024-05-15"}
    ${MustTestLocales.fiFI} | ${"0044-01-01 ennen Kristuksen syntymää"} | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.fiFI} | ${"0044-01-01 eKr."}                      | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.fiFI} | ${"0044-01-01 jKr."}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.ptBR} | ${"15 de março de 2024"}                  | ${"d 'de' MMMM 'de' yyyy"} | ${"2024-03-15"}
    ${MustTestLocales.ptBR} | ${"15 mai. 2024"}                         | ${"d MMM yyyy"}            | ${"2024-05-15"}
    ${MustTestLocales.ptBR} | ${"0044-01-01 antes de Cristo"}           | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.ptBR} | ${"0044-01-01 a.C."}                      | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.ptBR} | ${"0044-01-01 d.C."}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.hyAM} | ${"15 մարտի, 2024 թ."}                    | ${"d MMMM, yyyy 'թ.'"}     | ${"2024-03-15"}
    ${MustTestLocales.hyAM} | ${"15 մյս, 2024 թ."}                      | ${"d MMM, yyyy 'թ.'"}      | ${"2024-05-15"}
    ${MustTestLocales.hyAM} | ${"0044-01-01 Քրիստոսից առաջ"}            | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.hyAM} | ${"0044-01-01 մ.թ.ա."}                    | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.hyAM} | ${"0044-01-01 մ.թ."}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.viVN} | ${"3 tháng 1, 2024"}                      | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.myMM} | ${"3 ဇန်နဝါရီ, 2024"}                       | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.viVN} | ${"3 tháng 10, 2024"}                     | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.myMM} | ${"3 အောက်တိုဘာ, 2024"}                      | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.viVN} | ${"3 tháng 11 2024"}                      | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.myMM} | ${"3 နိုဝင်ဘာ 2024"}                         | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.viVN} | ${"3 thg 12, 2024"}                       | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.myMM} | ${"3 ဒီ, 2024"}                            | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.viVN} | ${"3 thg 2, 2024"}                        | ${"d MMM, yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.myMM} | ${"3 ဖေ, 2024"}                           | ${"d MMM, yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.viVN} | ${"0044-01-01 Trước Chúa Giáng Sinh"}     | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.myMM} | ${"0044-01-01 ခရစ်တော် မပေါ်မီနှစ်"}            | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.viVN} | ${"0044-01-01 TCN"}                       | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.myMM} | ${"0044-01-01 ဘီစီ"}                        | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.viVN} | ${"0044-01-01 SCN"}                       | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.myMM} | ${"0044-01-01 အဒေီ"}                       | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.myMM} | ${"၃ ဇန်နဝါရီ ၂၀၂၄"}                        | ${"d MMMM yyyy"}           | ${"2024-01-03"}
    ${MustTestLocales.myMM} | ${"၂၀၂၄ ဖေ ၃"}                            | ${"yyyy MMM d"}            | ${"2024-02-03"}
    ${MustTestLocales.loLA} | ${"3 ມັງກອນ, 2024"}                        | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.loLA} | ${"3 ຕຸລາ, 2024"}                          | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.loLA} | ${"3 ພະຈິກ 2024"}                          | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.loLA} | ${"3 ທ.ວ., 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.loLA} | ${"3 ກ.ພ., 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.loLA} | ${"0044-01-01 ກ່ອນຄຣິດສັກກະລາດ"}             | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.loLA} | ${"0044-01-01 ກ່ອນ ຄ.ສ."}                  | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.loLA} | ${"0044-01-01 ຄ.ສ."}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.kmKH} | ${"3 មករា, 2024"}                         | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.bnBD} | ${"3 জানুয়ারি, 2024"}                        | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.kmKH} | ${"3 តុលា, 2024"}                          | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.bnBD} | ${"3 অক্টোবর, 2024"}                       | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.kmKH} | ${"3 វិច្ឆិកា 2024"}                          | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.bnBD} | ${"3 নভেম্বর 2024"}                        | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.kmKH} | ${"3 ធ្នូ, 2024"}                            | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.bnBD} | ${"3 ডিসে, 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.kmKH} | ${"3 កុម្ភៈ, 2024"}                          | ${"d MMM, yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.bnBD} | ${"3 ফেব, 2024"}                          | ${"d MMM, yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.kmKH} | ${"0044-01-01 មុន​គ្រិស្តសករាជ"}                | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.bnBD} | ${"0044-01-01 খ্রিস্টপূর্ব"}                  | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.kmKH} | ${"0044-01-01 មុន គ.ស."}                   | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.bnBD} | ${"0044-01-01 খ্রিস্টপূর্ব"}                  | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.kmKH} | ${"0044-01-01 គ.ស."}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་བ་དང་པོ་, 2024"}                    | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་བ་བཅུ་པ་, 2024"}                    | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་བ་བཅུ་གཅིག་པ་, 2024"}                | ${"d MMMM, yyyy"}          | ${"2024-11-03"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་བ་བཅུ་གཉིས་པ་, 2024"}                | ${"d MMMM, yyyy"}          | ${"2024-12-03"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་༡, 2024"}                          | ${"d MMM, yyyy"}           | ${"2024-01-03"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་༡༠, 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-10-03"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་༡༢, 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.boCN} | ${"3 ཟླ་༢, 2024"}                          | ${"d MMM, yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.boCN} | ${"0044-01-01 སྤྱི་ལོ་སྔོན་"}                   | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.boCN} | ${"0044-01-01 སྤྱི་ལོ་སྔོན་"}                   | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.boCN} | ${"0044-01-01 སྤྱི་ལོ་"}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.boCN} | ${"2024 ཟླ་བ་གཉིས་པའི་ཚེས་3"}                 | ${"yyyy MMMM'འི་ཚེས་'d"}     | ${"2024-02-03"}
    ${MustTestLocales.boCN} | ${"2024 ཟླ་བ་བཅུ་གཉིས་པའི་ཚེས་3"}              | ${"yyyy MMMM'འི་ཚེས་'d"}     | ${"2024-12-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་བ་དང་པོ་, 2024"}                    | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་བ་བཅུ་པ་, 2024"}                    | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་བ་བཅུ་གཅིག་པ་, 2024"}                | ${"d MMMM, yyyy"}          | ${"2024-11-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་བ་བཅུ་གཉིས་པ་, 2024"}                | ${"d MMMM, yyyy"}          | ${"2024-12-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་༡, 2024"}                          | ${"d MMM, yyyy"}           | ${"2024-01-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་༡༠, 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-10-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་༡༢, 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.boIN} | ${"3 ཟླ་༢, 2024"}                          | ${"d MMM, yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.boIN} | ${"0044-01-01 སྤྱི་ལོ་སྔོན་"}                   | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.boIN} | ${"0044-01-01 སྤྱི་ལོ་སྔོན་"}                   | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.boIN} | ${"0044-01-01 སྤྱི་ལོ་"}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.boIN} | ${"2024 ཟླ་བ་གཉིས་པའི་ཚེས་3"}                 | ${"yyyy MMMM'འི་ཚེས་'d"}     | ${"2024-02-03"}
    ${MustTestLocales.boIN} | ${"2024 ཟླ་བ་བཅུ་གཉིས་པའི་ཚེས་3"}              | ${"yyyy MMMM'འི་ཚེས་'d"}     | ${"2024-12-03"}
    ${MustTestLocales.bnBD} | ${"0044-01-01 খৃষ্টাব্দ"}                     | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.bnBD} | ${"৩ জানুয়ারি ২০২৪"}                         | ${"d MMMM yyyy"}           | ${"2024-01-03"}
    ${MustTestLocales.bnBD} | ${"২০২৪ ফেব ৩"}                           | ${"yyyy MMM d"}            | ${"2024-02-03"}
    ${MustTestLocales.msMY} | ${"3 Januari 2024"}                       | ${"d MMMM yyyy"}           | ${"2024-01-03"}
    ${MustTestLocales.msMY} | ${"3 Oktober 2024"}                       | ${"d MMMM yyyy"}           | ${"2024-10-03"}
    ${MustTestLocales.msMY} | ${"3 November 2024"}                      | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.msMY} | ${"3 Disember 2024"}                      | ${"d MMMM yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.msMY} | ${"3 Jan 2024"}                           | ${"d MMM yyyy"}            | ${"2024-01-03"}
    ${MustTestLocales.msMY} | ${"3 Okt 2024"}                           | ${"d MMM yyyy"}            | ${"2024-10-03"}
    ${MustTestLocales.msMY} | ${"3 Dis 2024"}                           | ${"d MMM yyyy"}            | ${"2024-12-03"}
    ${MustTestLocales.msMY} | ${"3 Feb 2024"}                           | ${"d MMM yyyy"}            | ${"2024-02-03"}
    ${MustTestLocales.msMY} | ${"0044-01-01 S.M."}                      | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.msMY} | ${"0044-01-01 S.M."}                      | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.msMY} | ${"0044-01-01 TM"}                        | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.idID} | ${"3 Januari 2024"}                       | ${"d MMMM yyyy"}           | ${"2024-01-03"}
    ${MustTestLocales.idID} | ${"3 Oktober 2024"}                       | ${"d MMMM yyyy"}           | ${"2024-10-03"}
    ${MustTestLocales.idID} | ${"3 November 2024"}                      | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.idID} | ${"3 Desember 2024"}                      | ${"d MMMM yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.idID} | ${"3 Jan 2024"}                           | ${"d MMM yyyy"}            | ${"2024-01-03"}
    ${MustTestLocales.idID} | ${"3 Okt 2024"}                           | ${"d MMM yyyy"}            | ${"2024-10-03"}
    ${MustTestLocales.idID} | ${"3 Des 2024"}                           | ${"d MMM yyyy"}            | ${"2024-12-03"}
    ${MustTestLocales.idID} | ${"3 Feb 2024"}                           | ${"d MMM yyyy"}            | ${"2024-02-03"}
    ${MustTestLocales.idID} | ${"0044-01-01 Sebelum Masehi"}            | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.idID} | ${"0044-01-01 SM"}                        | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.idID} | ${"0044-01-01 M"}                         | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.hiIN} | ${"3 जनवरी, 2024"}                        | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.hiIN} | ${"3 अक्टूबर, 2024"}                        | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.hiIN} | ${"3 नवंबर 2024"}                          | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.hiIN} | ${"3 दिस॰, 2024"}                         | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.hiIN} | ${"0044-01-01 ईसा-पूर्व"}                   | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.hiIN} | ${"0044-01-01 ईसा-पूर्व"}                   | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.hiIN} | ${"0044-01-01 ईस्वी"}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.neNP} | ${"3 जनवरी, 2024"}                        | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.neNP} | ${"3 अक्टोबर, 2024"}                       | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.neNP} | ${"3 नोभेम्बर 2024"}                        | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.neNP} | ${"3 डिसेम्बर, 2024"}                       | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.neNP} | ${"0044-01-01 ईसा पूर्व"}                   | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.neNP} | ${"0044-01-01 ईसा पूर्व"}                   | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.neNP} | ${"0044-01-01 सन्"}                        | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.neNP} | ${"३ फेब्रुअरी २०२४"}                        | ${"d MMMM yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.neNP} | ${"3 फेब्रुअरी 2024"}                        | ${"d MMMM yyyy"}           | ${"2024-02-03"}
    ${MustTestLocales.neNP} | ${"२०२४ फेब्रुअरी ३"}                        | ${"yyyy MMM d"}            | ${"2024-02-03"}
    ${MustTestLocales.guIN} | ${"3 જાન્યુઆરી, 2024"}                      | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.guIN} | ${"3 ઑક્ટોબર, 2024"}                       | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.guIN} | ${"3 નવેમ્બર 2024"}                         | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.guIN} | ${"3 ડિસે, 2024"}                          | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.guIN} | ${"0044-01-01 ઈસવીસન પૂર્વે"}                | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.guIN} | ${"0044-01-01 ઈ.સ.પૂર્વે"}                   | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.guIN} | ${"0044-01-01 ઈ.સ."}                      | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.guIN} | ${"શનિવાર, 3 ફેબ્રુઆરી, 2024"}               | ${"EEEE, d MMMM, yyyy"}    | ${"2024-02-03"}
    ${MustTestLocales.paIN} | ${"3 ਜਨਵਰੀ, 2024"}                        | ${"d MMMM, yyyy"}          | ${"2024-01-03"}
    ${MustTestLocales.paIN} | ${"3 ਅਕਤੂਬਰ, 2024"}                        | ${"d MMMM, yyyy"}          | ${"2024-10-03"}
    ${MustTestLocales.paIN} | ${"3 ਨਵੰਬਰ 2024"}                          | ${"d MMMM yyyy"}           | ${"2024-11-03"}
    ${MustTestLocales.paIN} | ${"3 ਦਸੰ, 2024"}                           | ${"d MMM, yyyy"}           | ${"2024-12-03"}
    ${MustTestLocales.paIN} | ${"0044-01-01 ਈਸਵੀ ਪੂਰਵ"}                  | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.paIN} | ${"0044-01-01 ਈ. ਪੂ."}                     | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.paIN} | ${"0044-01-01 ਸੰਨ"}                        | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
    ${MustTestLocales.jvID} | ${"3 Januari 2024"}                       | ${"d MMMM yyyy"}           | ${"2024-01-03"}
    ${MustTestLocales.jvID} | ${"3 Agt 2024"}                           | ${"d MMM yyyy"}            | ${"2024-08-03"}
    ${MustTestLocales.jvID} | ${"3 agustus 2024"}                       | ${"d MMMM yyyy"}           | ${"2024-08-03"}
    ${MustTestLocales.jvID} | ${"03-02-2024"}                           | ${"dd-MM-yyyy"}            | ${"2024-02-03"}
    ${MustTestLocales.jvID} | ${"0044-01-01 Sakdurunge Masehi"}         | ${"yyyy-MM-dd GGGG"}       | ${"-000043-01-01"}
    ${MustTestLocales.jvID} | ${"0044-01-01 SM"}                        | ${"yyyy-MM-dd GG"}         | ${"-000043-01-01"}
    ${MustTestLocales.jvID} | ${"0044-01-01 M"}                         | ${"yyyy-MM-dd GG"}         | ${"0044-01-01"}
  `(
    "reads $value against $pattern in $locale as '$expected'",
    ({ locale, value, pattern, expected }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe(expected);
    },
  );

  // फ़ has two encodings, one code point or फ and a combining nukta, which print alike.
  it.each`
    encoding           | value                                            | pattern          | expected
    ${"U+095E"}        | ${"3 \u095e\u0930\u0935\u0930\u0940 2024"}       | ${"d MMMM yyyy"} | ${"2024-02-03"}
    ${"U+092B U+093C"} | ${"3 \u092b\u093c\u0930\u0935\u0930\u0940 2024"} | ${"d MMMM yyyy"} | ${"2024-02-03"}
    ${"U+095E"}        | ${"3 \u095e\u0930\u0970 2024"}                   | ${"d MMM yyyy"}  | ${"2024-02-03"}
    ${"U+092B U+093C"} | ${"3 \u092b\u093c\u0930\u0970 2024"}             | ${"d MMM yyyy"}  | ${"2024-02-03"}
  `(
    "reads a hi-IN February written with $encoding against $pattern as '$expected'",
    ({ value, pattern, expected }) => {
      expect(parseDateWithPattern(value, pattern, MustTestLocales.hiIN)).toBe(
        expected,
      );
    },
  );

  // ਫ਼ has two encodings, one code point or ਫ and a combining nukta, which print alike.
  it.each`
    encoding           | value                                            | pattern          | expected
    ${"U+0A5E"}        | ${"3 \u0a5e\u0a30\u0a35\u0a30\u0a40 2024"}       | ${"d MMMM yyyy"} | ${"2024-02-03"}
    ${"U+0A2B U+0A3C"} | ${"3 \u0a2b\u0a3c\u0a30\u0a35\u0a30\u0a40 2024"} | ${"d MMMM yyyy"} | ${"2024-02-03"}
    ${"U+0A5E"}        | ${"3 \u0a5e\u0a30 2024"}                         | ${"d MMM yyyy"}  | ${"2024-02-03"}
    ${"U+0A2B U+0A3C"} | ${"3 \u0a2b\u0a3c\u0a30 2024"}                   | ${"d MMM yyyy"}  | ${"2024-02-03"}
  `(
    "reads a pa-IN February written with $encoding against $pattern as '$expected'",
    ({ value, pattern, expected }) => {
      expect(parseDateWithPattern(value, pattern, MustTestLocales.paIN)).toBe(
        expected,
      );
    },
  );
});

/** A getter that throws, for an options bag that cannot be read. */
function throwing(): never {
  throw new Error("hostile getter");
}

// Neither locale's default calendar is Gregorian, so its text could be in either calendar.
describe("parseDateWithPattern with a locale whose own calendar is not Gregorian", () => {
  it.each`
    locale                  | value              | pattern
    ${MustTestLocales.faIR} | ${"15 مارس 2024"}  | ${"d MMMM yyyy"}
    ${MustTestLocales.thTH} | ${"15 มีนาคม 2024"} | ${"d MMMM yyyy"}
  `(
    "returns '' for '$value' against '$pattern' in $locale with no -u-ca- keyword",
    ({ locale, value, pattern }) => {
      expect(parseDateWithPattern(value, pattern, locale)).toBe("");
    },
  );
});
