import { Temporal } from "../../internal/temporal";
import {
  battleTestTimeZones,
  dateLineCrossingAt,
  dateLineCrossingTimeZones,
  localeZonedDateTimeInputByLocale,
  MustTestLocales,
} from "../../test";
import { mockTemporalZonedDateTimeFromThrow } from "../../test/mocks";
import { getLocaleZonedStartOfWeek } from "./getLocaleZonedStartOfWeek";
import { runtimeWeekInfo } from "../../test/runtimeWeekInfo";

// Shared instant for local-week-boundary coverage: 2024-02-03T23:00:00Z is
// Saturday in UTC, but zones at a positive offset (Europe/Berlin eastward
// through Pacific/Chatham and Pacific/Apia) have already rolled to Sunday
// local time, while zones at a non-positive offset (Europe/Lisbon westward
// through Pacific/Niue) are still Saturday. For a Sunday-first locale, this
// puts the two groups in different weeks entirely.
const saturdayRollsToSundayInstant = "2024-02-03T23:00:00Z";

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

describe("getLocaleZonedStartOfWeek", () => {
  // Full week coverage for a Sunday-first locale (en-US, firstDay 7), fixed at UTC.
  it.each`
    value                               | expected
    ${"2024-02-25T12:00:00+00:00[UTC]"} | ${"2024-02-25T00:00:00+00:00[UTC]"}
    ${"2024-02-26T12:00:00+00:00[UTC]"} | ${"2024-02-25T00:00:00+00:00[UTC]"}
    ${"2024-02-27T12:00:00+00:00[UTC]"} | ${"2024-02-25T00:00:00+00:00[UTC]"}
    ${"2024-02-28T12:00:00+00:00[UTC]"} | ${"2024-02-25T00:00:00+00:00[UTC]"}
    ${"2024-02-29T12:00:00+00:00[UTC]"} | ${"2024-02-25T00:00:00+00:00[UTC]"}
    ${"2024-03-01T12:00:00+00:00[UTC]"} | ${"2024-02-25T00:00:00+00:00[UTC]"}
    ${"2024-03-02T12:00:00+00:00[UTC]"} | ${"2024-02-25T00:00:00+00:00[UTC]"}
    ${"2024-03-03T12:00:00+00:00[UTC]"} | ${"2024-03-03T00:00:00+00:00[UTC]"}
  `(
    "returns $expected for $value in en-US (Sunday-first)",
    ({ value, expected }) => {
      expect(getLocaleZonedStartOfWeek(value, MustTestLocales.enUS)).toBe(
        expected,
      );
    },
  );

  // Full week coverage for a Monday-first locale (fr-FR, firstDay 1), fixed at UTC.
  it.each`
    value                               | expected
    ${"2024-02-25T12:00:00+00:00[UTC]"} | ${"2024-02-19T00:00:00+00:00[UTC]"}
    ${"2024-02-26T12:00:00+00:00[UTC]"} | ${"2024-02-26T00:00:00+00:00[UTC]"}
    ${"2024-02-27T12:00:00+00:00[UTC]"} | ${"2024-02-26T00:00:00+00:00[UTC]"}
    ${"2024-02-28T12:00:00+00:00[UTC]"} | ${"2024-02-26T00:00:00+00:00[UTC]"}
    ${"2024-02-29T12:00:00+00:00[UTC]"} | ${"2024-02-26T00:00:00+00:00[UTC]"}
    ${"2024-03-01T12:00:00+00:00[UTC]"} | ${"2024-02-26T00:00:00+00:00[UTC]"}
    ${"2024-03-02T12:00:00+00:00[UTC]"} | ${"2024-02-26T00:00:00+00:00[UTC]"}
    ${"2024-03-03T12:00:00+00:00[UTC]"} | ${"2024-02-26T00:00:00+00:00[UTC]"}
  `(
    "returns $expected for $value in fr-FR (Monday-first)",
    ({ value, expected }) => {
      expect(getLocaleZonedStartOfWeek(value, MustTestLocales.frFR)).toBe(
        expected,
      );
    },
  );

  // Local week must govern, not UTC week: at a single fixed instant, zones
  // with a positive UTC offset have already rolled to Sunday local time
  // while non-positive-offset zones are still Saturday. For a Sunday-first
  // locale, that puts the two groups a full week apart. Run across every
  // battle-test timeZone (UTC, half-hour/quarter-hour offsets, and the
  // -11/+13/+13:45 extremes, including Pacific/Apia and Pacific/Niue).
  it.each(
    battleTestTimeZones.map((timeZone) => ({
      timeZone,
      expected: zonesRolledForward.has(timeZone)
        ? "2024-02-04T00:00:00" // rolled forward: start of the NEW week (Sunday)
        : "2024-01-28T00:00:00", // still Saturday: start of the PRIOR week
    })),
  )(
    "returns start-of-week with date $expected for $timeZone at the Sat/Sun rollover instant (en-US)",
    ({ timeZone, expected }) => {
      const value = Temporal.Instant.from(saturdayRollsToSundayInstant)
        .toZonedDateTimeISO(timeZone)
        .toString();
      const result = getLocaleZonedStartOfWeek(value, MustTestLocales.enUS);
      expect(result.startsWith(expected)).toBe(true);
    },
  );

  // One representative Saturday check per must-test locale, using the shared locale-zoned fixture
  // (2024-02-03, a Saturday, per timeZone/offset). is-IS is intentionally excluded from this static
  // table: its weekInfo.firstDay is CLDR-version-dependent (Monday on ICU 77 (CLDR 47), Sunday on
  // ICU 78 (CLDR 48)), unlike every other locale here, which is stable across the Node versions
  // this package supports. Asserted dynamically below instead.
  it.each`
    locale                  | expected
    ${MustTestLocales.enUS} | ${"2024-01-28T00:00:00-05:00[America/New_York]"}
    ${MustTestLocales.enGB} | ${"2024-01-29T00:00:00+00:00[Europe/London]"}
    ${MustTestLocales.deDE} | ${"2024-01-29T00:00:00+01:00[Europe/Berlin]"}
    ${MustTestLocales.frFR} | ${"2024-01-29T00:00:00+01:00[Europe/Paris]"}
    ${MustTestLocales.esES} | ${"2024-01-29T00:00:00+01:00[Europe/Madrid]"}
    ${MustTestLocales.itIT} | ${"2024-01-29T00:00:00+01:00[Europe/Rome]"}
    ${MustTestLocales.ptPT} | ${"2024-01-28T00:00:00+00:00[Europe/Lisbon]"}
    ${MustTestLocales.svSE} | ${"2024-01-29T00:00:00+01:00[Europe/Stockholm]"}
    ${MustTestLocales.zhCN} | ${"2024-01-29T00:00:00+08:00[Asia/Shanghai]"}
    ${MustTestLocales.zhTW} | ${"2024-01-28T00:00:00+08:00[Asia/Taipei]"}
    ${MustTestLocales.jaJP} | ${"2024-01-28T00:00:00+09:00[Asia/Tokyo]"}
    ${MustTestLocales.koKR} | ${"2024-01-28T00:00:00+09:00[Asia/Seoul]"}
    ${MustTestLocales.arSA} | ${"2024-01-28T00:00:00+03:00[Asia/Riyadh]"}
    ${MustTestLocales.heIL} | ${"2024-01-28T00:00:00+02:00[Asia/Jerusalem]"}
    ${MustTestLocales.ruRU} | ${"2024-01-29T00:00:00+03:00[Europe/Moscow]"}
    ${MustTestLocales.trTR} | ${"2024-01-29T00:00:00+03:00[Europe/Istanbul]"}
    ${MustTestLocales.faIR} | ${"2024-02-03T00:00:00+03:30[Asia/Tehran]"}
    ${MustTestLocales.thTH} | ${"2024-01-28T00:00:00+07:00[Asia/Bangkok]"}
    ${MustTestLocales.arEG} | ${"2024-02-03T00:00:00+02:00[Africa/Cairo]"}
    ${MustTestLocales.fiFI} | ${"2024-01-29T00:00:00+02:00[Europe/Helsinki]"}
    ${MustTestLocales.ptBR} | ${"2024-01-28T00:00:00-03:00[America/Sao_Paulo]"}
    ${MustTestLocales.hyAM} | ${"2024-01-29T00:00:00+04:00[Asia/Yerevan]"}
    ${MustTestLocales.viVN} | ${"2024-01-29T00:00:00+07:00[Asia/Ho_Chi_Minh]"}
    ${MustTestLocales.myMM} | ${"2024-01-28T00:00:00+06:30[Asia/Yangon]"}
    ${MustTestLocales.loLA} | ${"2024-01-28T00:00:00+07:00[Asia/Vientiane]"}
    ${MustTestLocales.kmKH} | ${"2024-01-28T00:00:00+07:00[Asia/Phnom_Penh]"}
    ${MustTestLocales.boCN} | ${"2024-01-29T00:00:00+08:00[Asia/Shanghai]"}
    ${MustTestLocales.boIN} | ${"2024-01-28T00:00:00+05:30[Asia/Kolkata]"}
    ${MustTestLocales.bnBD} | ${"2024-01-28T00:00:00+06:00[Asia/Dhaka]"}
    ${MustTestLocales.msMY} | ${"2024-01-29T00:00:00+08:00[Asia/Kuala_Lumpur]"}
    ${MustTestLocales.idID} | ${"2024-01-28T00:00:00+07:00[Asia/Jakarta]"}
    ${MustTestLocales.hiIN} | ${"2024-01-28T00:00:00+05:30[Asia/Kolkata]"}
    ${MustTestLocales.neNP} | ${"2024-01-28T00:00:00+05:45[Asia/Kathmandu]"}
    ${MustTestLocales.guIN} | ${"2024-01-28T00:00:00+05:30[Asia/Kolkata]"}
    ${MustTestLocales.paIN} | ${"2024-01-28T00:00:00+05:30[Asia/Kolkata]"}
    ${MustTestLocales.jvID} | ${"2024-01-28T00:00:00+07:00[Asia/Jakarta]"}
  `(
    "returns $expected for the shared locale fixture in $locale",
    ({ locale, expected }) => {
      expect(
        getLocaleZonedStartOfWeek(
          localeZonedDateTimeInputByLocale[
            locale as keyof typeof localeZonedDateTimeInputByLocale
          ],
          locale,
        ),
      ).toBe(expected);
    },
  );

  it("returns the correct start-of-week for is-IS regardless of its CLDR-version-dependent firstDay", () => {
    const firstDay = runtimeWeekInfo(MustTestLocales.isIS).firstDay;
    const expected =
      firstDay === 1
        ? "2024-01-29T00:00:00+00:00[Atlantic/Reykjavik]"
        : "2024-01-28T00:00:00+00:00[Atlantic/Reykjavik]";
    expect(
      getLocaleZonedStartOfWeek(
        localeZonedDateTimeInputByLocale[MustTestLocales.isIS],
        MustTestLocales.isIS,
      ),
    ).toBe(expected);
  });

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
  `('returns "" for invalid value $value', ({ value }) => {
    expect(getLocaleZonedStartOfWeek(value, MustTestLocales.enUS)).toBe("");
  });

  it.each`
    locale               | label
    ${"not-a-locale-!!"} | ${"'not-a-locale-!!'"}
    ${""}                | ${"''"}
    ${null}              | ${"null"}
    ${undefined}         | ${"undefined"}
  `("returns '' for invalid locale $label", ({ locale }) => {
    expect(
      getLocaleZonedStartOfWeek("2024-02-03T12:00:00+00:00[UTC]", locale),
    ).toBe("");
  });

  it('returns "" when Temporal.ZonedDateTime.from throws', () => {
    mockTemporalZonedDateTimeFromThrow();
    expect(
      getLocaleZonedStartOfWeek(
        "2024-02-03T12:00:00+00:00[UTC]",
        MustTestLocales.enUS,
      ),
    ).toBe("");
  });

  // A Sunday-first locale's week in America/Sao_Paulo starts on 2018-11-04, whose midnight is a
  // gap (00:00 -> 01:00). The week starts at that Sunday's first real instant — Temporal's
  // `startOfDay()`. Verified on temporal-polyfill 1.0.8.
  it("returns the real week start across a midnight gap", () => {
    expect(
      getLocaleZonedStartOfWeek(
        "2018-11-07T12:00:00-02:00[America/Sao_Paulo]",
        MustTestLocales.enUS,
      ),
    ).toBe("2018-11-04T01:00:00-02:00[America/Sao_Paulo]");
  });

  // `disambiguation` and `offset` were removed in 1.16.0: they were ignored, because a boundary is
  // always a real instant and TC39's `startOfDay()` takes neither. Passing one is a type error, and a
  // JavaScript caller's stray property changes nothing.
  it("treats the removed disambiguation option as a type error and ignores it at runtime", () => {
    expect(
      getLocaleZonedStartOfWeek(
        "2018-11-07T12:00:00-02:00[America/Sao_Paulo]",
        MustTestLocales.enUS,
        {
          // @ts-expect-error -- `disambiguation` was removed in 1.16.0
          disambiguation: "reject",
        },
      ),
    ).toBe("2018-11-04T01:00:00-02:00[America/Sao_Paulo]");
  });
  it("treats the removed offset option as a type error and ignores it at runtime", () => {
    expect(
      getLocaleZonedStartOfWeek(
        "2018-11-07T12:00:00-02:00[America/Sao_Paulo]",
        MustTestLocales.enUS,
        {
          // @ts-expect-error -- `offset` was removed in 1.16.0
          offset: "reject",
        },
      ),
    ).toBe("2018-11-04T01:00:00-02:00[America/Sao_Paulo]");
  });
});

// The week is the real local bucket in the
// value's own zone, so its start is never after the value. Expected values recomputed directly
// on temporal-polyfill 1.0.8: week labels from wall-clock dates, and `startOfDay()` for Santiago.
describe("getLocaleZonedStartOfWeek across zone transitions with default options", () => {
  it.each`
    value                                               | locale                  | expected                                            | description
    ${"2010-11-06T23:30:00-04:00[America/Goose_Bay]"}   | ${MustTestLocales.enUS} | ${"2010-11-06T23:01:00-04:00[America/Goose_Bay]"}   | ${"Goose Bay fell back at 00:01 Sunday into Saturday, re-opening the week before"}
    ${"2010-11-06T23:30:00-04:00[America/Goose_Bay]"}   | ${MustTestLocales.frFR} | ${"2010-11-01T00:00:00-03:00[America/Goose_Bay]"}   | ${"a Monday-first week runs straight through the same transition"}
    ${"2024-09-11T12:00:00-03:00[America/Santiago]"}    | ${MustTestLocales.enUS} | ${"2024-09-08T01:00:00-03:00[America/Santiago]"}    | ${"Santiago skipped that Sunday's midnight"}
    ${"+275760-09-12T21:00:00-03:00[America/Santiago]"} | ${MustTestLocales.enUS} | ${"+275760-09-07T01:00:00-03:00[America/Santiago]"} | ${"the maximum instant; its Sunday's midnight was skipped, so the week starts at the transition"}
    ${"+275760-09-12T21:00:00-03:00[America/Santiago]"} | ${MustTestLocales.frFR} | ${"+275760-09-08T00:00:00-03:00[America/Santiago]"} | ${"the maximum instant; a Monday-first week starts after that transition"}
  `(
    "returns $expected for $value in $locale ($description)",
    ({ value, locale, expected }) => {
      expect(getLocaleZonedStartOfWeek(value, locale)).toBe(expected);
    },
  );

  // A well-formed tag with no locale data is not invalid input: ECMA-402 `ResolveLocale` falls
  // back instead of throwing, so the sentinel would be wrong here. Only a malformed tag such as
  // "not-a-locale-!!" is invalid. The expected value comes from the runtime's own week data.
  it("falls back for a well-formed tag with no locale data instead of returning the sentinel", () => {
    const { firstDay } = runtimeWeekInfo("not-a-locale");
    const date = Temporal.PlainDate.from("2024-02-29");
    const offset = (date.dayOfWeek - firstDay + 7) % 7;
    expect(
      getLocaleZonedStartOfWeek(
        "2024-02-29T12:00:00+00:00[UTC]",
        "not-a-locale",
      ).slice(0, 10),
    ).toBe(date.subtract({ days: offset }).toString());
  });

  // ECMA-402 CanonicalizeLocaleList: `locale` may be a preference list; the first tag with locale
  // data is read (en-US weeks start on Sunday, fr-FR on Monday, ar-EG weekends are Friday and
  // Saturday: Intl.Locale#getWeekInfo), and a malformed tag anywhere in the list is invalid input.
  it.each`
    locale                                          | expected
    ${[MustTestLocales.enUS, MustTestLocales.frFR]} | ${"2024-05-12T00:00:00+02:00[Europe/Berlin]"}
    ${[MustTestLocales.frFR, MustTestLocales.enUS]} | ${"2024-05-13T00:00:00+02:00[Europe/Berlin]"}
    ${[MustTestLocales.frFR, "not a locale!!"]}     | ${""}
  `(
    "returns '$expected' for 2024-05-15T12:00 Berlin with locale list $locale",
    ({ locale, expected }) => {
      expect(
        getLocaleZonedStartOfWeek(
          "2024-05-15T12:00:00+02:00[Europe/Berlin]",
          locale,
        ),
      ).toBe(expected);
    },
  );
});

// The 1844 date-line crossings: Asia/Manila, Pacific/Guam, Saipan, Kosrae and Palau
// skipped 1844-12-31, jumping a whole day forward at local 1844-12-31T00:00 in LMT. Expected values
// are Chromium 153 native Temporal, never the polyfill (whose transition search starts at
// 1847-01-01). `dateLineCrossingAt(zone, h)` is the zone h hours from its crossing, from exact time.

describe("getLocaleZonedStartOfWeek across the 1844 date-line crossings", () => {
  // en-GB weeks start on Monday (CLDR weekData), so 1845-01-02's week starts on 1844-12-30.
  it.each(dateLineCrossingTimeZones)(
    "starts the en-GB week of 1845-01-02T12:00 in $timeZone on Monday 1844-12-30",
    (crossing) => {
      expect(
        getLocaleZonedStartOfWeek(
          dateLineCrossingAt(crossing, 36).toString(),
          MustTestLocales.enGB,
        ),
      ).toBe(dateLineCrossingAt(crossing, -24).toString());
    },
  );
});
