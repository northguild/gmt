import { runtimeWeekInfo } from "../../test/runtimeWeekInfo";
import { Temporal } from "../../internal/temporal";
import { battleTestTimeZones, MustTestLocales } from "../../test";
import { mockTemporalZonedDateTimeFromThrow } from "../../test/mocks";
import { isZonedWeekend } from "./isZonedWeekend";

// Shared instant for local-day-boundary coverage: 2024-02-03T23:00:00Z is
// Saturday in UTC, but zones at a positive offset (Europe/Berlin eastward
// through Pacific/Chatham and Pacific/Apia) have already rolled to Sunday
// local time, while zones at a non-positive offset (Europe/Lisbon westward
// through Pacific/Niue) are still Saturday. This single instant, spread
// across every battle-test timeZone (UTC, half-hour/quarter-hour offsets,
// and the -11/+13/+13:45 extremes), exercises the "local day governs, not
// UTC day" boundary far beyond a single zone.
const saturdayRollsToSundayInstant = "2024-02-03T23:00:00Z";

// Same idea one instant earlier: 2024-02-01T23:00:00Z is Thursday in UTC,
// with the same zone split rolling to Friday. Friday is a weekday in
// Sat/Sun-weekend locales but a weekend day in Fri/Sat-weekend locales,
// so this instant is what actually distinguishes the two locale families
// at the boundary (Saturday is a weekend day in both).
const thursdayRollsToFridayInstant = "2024-02-01T23:00:00Z";

const zonesRolledForward = new Set([
  "Asia/Anadyr",
  "Europe/Berlin",
  "Europe/Helsinki",
  "Europe/Istanbul",
  "Asia/Kolkata",
  "Asia/Kathmandu",
  "Asia/Shanghai",
  "Australia/Lord_Howe",
  "Pacific/Chatham",
  "Pacific/Apia",
]);

describe("isZonedWeekend", () => {
  // Full week boundary coverage for a Saturday/Sunday-weekend locale.
  it.each`
    value                                            | expected
    ${"2024-02-02T10:00:00-05:00[America/New_York]"} | ${false}
    ${"2024-02-03T10:00:00-05:00[America/New_York]"} | ${true}
    ${"2024-02-04T10:00:00-05:00[America/New_York]"} | ${true}
    ${"2024-02-05T10:00:00-05:00[America/New_York]"} | ${false}
    ${"2024-02-06T10:00:00-05:00[America/New_York]"} | ${false}
    ${"2024-02-07T10:00:00-05:00[America/New_York]"} | ${false}
    ${"2024-02-08T10:00:00-05:00[America/New_York]"} | ${false}
  `(
    "returns $expected for $value in en-US (Sat/Sun weekend)",
    ({ value, expected }) => {
      expect(isZonedWeekend(value, MustTestLocales.enUS)).toBe(expected);
    },
  );

  // Full week boundary coverage for a Friday/Saturday-weekend locale.
  it.each`
    value                                          | expected
    ${"2024-02-02T10:00:00+02:00[Asia/Jerusalem]"} | ${true}
    ${"2024-02-03T10:00:00+02:00[Asia/Jerusalem]"} | ${true}
    ${"2024-02-04T10:00:00+02:00[Asia/Jerusalem]"} | ${false}
    ${"2024-02-05T10:00:00+02:00[Asia/Jerusalem]"} | ${false}
    ${"2024-02-06T10:00:00+02:00[Asia/Jerusalem]"} | ${false}
    ${"2024-02-07T10:00:00+02:00[Asia/Jerusalem]"} | ${false}
    ${"2024-02-08T10:00:00+02:00[Asia/Jerusalem]"} | ${false}
  `(
    "returns $expected for $value in he-IL (Fri/Sat weekend)",
    ({ value, expected }) => {
      expect(isZonedWeekend(value, MustTestLocales.heIL)).toBe(expected);
    },
  );

  // Friday 2024-02-02 10:00 local in each new locale's own zone. CLDR 48 weekData: weekend is
  // Friday only for fa-IR, Friday-Saturday for ar-EG, Saturday-Sunday for th-TH, fi-FI and pt-BR.
  it.each`
    locale                  | value                                             | expected
    ${MustTestLocales.faIR} | ${"2024-02-02T10:00:00+03:30[Asia/Tehran]"}       | ${true}
    ${MustTestLocales.arEG} | ${"2024-02-02T10:00:00+02:00[Africa/Cairo]"}      | ${true}
    ${MustTestLocales.thTH} | ${"2024-02-02T10:00:00+07:00[Asia/Bangkok]"}      | ${false}
    ${MustTestLocales.fiFI} | ${"2024-02-02T10:00:00+02:00[Europe/Helsinki]"}   | ${false}
    ${MustTestLocales.ptBR} | ${"2024-02-02T10:00:00-03:00[America/Sao_Paulo]"} | ${false}
    ${MustTestLocales.hyAM} | ${"2024-02-02T10:00:00+04:00[Asia/Yerevan]"}      | ${false}
    ${MustTestLocales.viVN} | ${"2024-02-02T10:00:00+07:00[Asia/Ho_Chi_Minh]"}  | ${false}
    ${MustTestLocales.myMM} | ${"2024-02-02T10:00:00+06:30[Asia/Yangon]"}       | ${false}
    ${MustTestLocales.loLA} | ${"2024-02-02T10:00:00+07:00[Asia/Vientiane]"}    | ${false}
    ${MustTestLocales.kmKH} | ${"2024-02-02T10:00:00+07:00[Asia/Phnom_Penh]"}   | ${false}
    ${MustTestLocales.boCN} | ${"2024-02-02T10:00:00+08:00[Asia/Shanghai]"}     | ${false}
    ${MustTestLocales.boIN} | ${"2024-02-02T10:00:00+05:30[Asia/Kolkata]"}      | ${false}
    ${MustTestLocales.bnBD} | ${"2024-02-02T10:00:00+06:00[Asia/Dhaka]"}        | ${false}
    ${MustTestLocales.msMY} | ${"2024-02-02T10:00:00+08:00[Asia/Kuala_Lumpur]"} | ${false}
    ${MustTestLocales.idID} | ${"2024-02-02T10:00:00+07:00[Asia/Jakarta]"}      | ${false}
    ${MustTestLocales.hiIN} | ${"2024-02-02T10:00:00+05:30[Asia/Kolkata]"}      | ${false}
    ${MustTestLocales.neNP} | ${"2024-02-02T10:00:00+05:45[Asia/Kathmandu]"}    | ${false}
    ${MustTestLocales.guIN} | ${"2024-02-02T10:00:00+05:30[Asia/Kolkata]"}      | ${false}
    ${MustTestLocales.paIN} | ${"2024-02-02T10:00:00+05:30[Asia/Kolkata]"}      | ${false}
    ${MustTestLocales.jvID} | ${"2024-02-02T10:00:00+07:00[Asia/Jakarta]"}      | ${false}
  `(
    "returns $expected for Friday $value in $locale",
    ({ locale, value, expected }) => {
      expect(isZonedWeekend(value, locale)).toBe(expected);
    },
  );

  // Local day must govern, not UTC day: at a single fixed instant, zones
  // with a positive UTC offset have already rolled to the next calendar
  // day while non-positive-offset zones haven't. Run across every
  // battle-test timeZone (UTC, half-hour/quarter-hour offsets, and the
  // -11/+13/+13:45 extremes) for a Sat/Sun-weekend locale, where Saturday
  // and Sunday are both weekend days so this isolates the day-boundary
  // behavior from locale weekend-day differences.
  it.each(
    battleTestTimeZones.map((timeZone) => ({
      timeZone,
      expected: true, // every zone lands on Sat or Sun at this instant
    })),
  )(
    "returns true for $timeZone at the Sat/Sun UTC-day-rollover instant (en-US)",
    ({ timeZone, expected }) => {
      const value = Temporal.Instant.from(saturdayRollsToSundayInstant)
        .toZonedDateTimeISO(timeZone)
        .toString();
      expect(isZonedWeekend(value, MustTestLocales.enUS)).toBe(expected);
    },
  );

  // Same day-boundary instant one day earlier: zones split between
  // Thursday (weekday everywhere) and Friday (weekend only for
  // Fri/Sat-weekend locales), so this is what actually exercises the
  // boundary differently per locale family, across every offset shape.
  it.each(
    battleTestTimeZones.flatMap((timeZone) => [
      {
        timeZone,
        locale: MustTestLocales.enUS,
        expected: false, // Thu and Fri are both weekdays for Sat/Sun locales
      },
      {
        timeZone,
        locale: MustTestLocales.heIL,
        expected: zonesRolledForward.has(timeZone), // Fri is weekend for Fri/Sat locales
      },
    ]),
  )(
    "returns $expected for $timeZone at the Thu/Fri UTC-day-rollover instant ($locale)",
    ({ timeZone, locale, expected }) => {
      const value = Temporal.Instant.from(thursdayRollsToFridayInstant)
        .toZonedDateTimeISO(timeZone)
        .toString();
      expect(isZonedWeekend(value, locale)).toBe(expected);
    },
  );

  // One representative Saturday check per must-test locale, fixed at UTC.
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
    ${MustTestLocales.jvID} | ${true}
  `(
    "returns $expected for Saturday 2024-02-03T12:00:00+00:00[UTC] in $locale",
    ({ locale, expected }) => {
      expect(isZonedWeekend("2024-02-03T12:00:00+00:00[UTC]", locale)).toBe(
        expected,
      );
    },
  );

  // Sunday: distinguishes Fri/Sat-weekend locales (ar-SA, he-IL) from the rest.
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${true}
    ${MustTestLocales.arSA} | ${false}
    ${MustTestLocales.faIR} | ${false}
    ${MustTestLocales.arEG} | ${false}
    ${MustTestLocales.heIL} | ${false}
  `(
    "returns $expected for Sunday 2024-02-04T12:00:00+00:00[UTC] in $locale",
    ({ locale, expected }) => {
      expect(isZonedWeekend("2024-02-04T12:00:00+00:00[UTC]", locale)).toBe(
        expected,
      );
    },
  );

  it.each`
    value
    ${"invalid-zoned"}
    ${"2024-02-03T12:00:00"}
    ${"2024-06-30T23:59:60+00:00[UTC]"}
    ${null}
    ${undefined}
    ${12}
    ${true}
    ${false}
  `("returns false for invalid value $value", ({ value }) => {
    expect(isZonedWeekend(value, MustTestLocales.enUS)).toBe(false);
  });

  it.each`
    locale               | label
    ${"not-a-locale-!!"} | ${"'not-a-locale-!!'"}
    ${""}                | ${"''"}
    ${null}              | ${"null"}
    ${undefined}         | ${"undefined"}
  `("returns false for invalid locale $label", ({ locale }) => {
    expect(isZonedWeekend("2024-02-03T12:00:00+00:00[UTC]", locale)).toBe(
      false,
    );
  });

  it("returns false when Temporal.ZonedDateTime.from throws", () => {
    mockTemporalZonedDateTimeFromThrow();
    expect(
      isZonedWeekend("2024-02-03T12:00:00+00:00[UTC]", MustTestLocales.enUS),
    ).toBe(false);
  });

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back instead of throwing, so the sentinel would be wrong here. Only a malformed tag such as
  // "not-a-locale-!!" is invalid. The expected value comes from the runtime's own week data.
  it("falls back for a well-formed tag with no locale data instead of returning the sentinel", () => {
    const { weekend } = runtimeWeekInfo("not-a-locale");
    const date = Temporal.PlainDate.from("2024-02-03");
    expect(
      isZonedWeekend(
        "2024-02-03T10:00:00-05:00[America/New_York]",
        "not-a-locale",
      ),
    ).toBe(weekend.includes(date.dayOfWeek));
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
      expect(
        isZonedWeekend("2024-05-17T12:00:00+02:00[Europe/Berlin]", locale),
      ).toBe(expected);
    },
  );
});
