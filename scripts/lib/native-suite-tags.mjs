/**
 * What the native-suite runner already knows about: failures of the GMT test suite on a native
 * Temporal engine that have a stated cause. A tag never skips a test. The test still runs on every
 * leg; a tag only sorts its failure for the reporter and goes stale, with a finding, once the test
 * stops failing that way.
 *
 * Node built-ins only and no `Date`: the runner and its tests import this file directly.
 *
 * Two lists, because there are two kinds of known failure (see `classify`):
 *
 * - `KNOWN_NATIVE_FAILURES`: a test fails on the native engine and passes on
 *   `temporal-polyfill` in the same runtime. One row per test, one defect per row.
 * - `KNOWN_HOST_FAILURES`: a test fails on both engines in one runtime, so the runtime's data or
 *   setup is the cause, not Temporal. One group per cause, matched by pattern.
 *
 * `TAGGED_MISMATCHES` in `scripts/temporal-compat.mjs` keys oracle rows and cannot key a test, so
 * these lists are separate. A defect behind both names the same `defect` anchor in both.
 *
 * A test that fails on the control and not natively is control-only, and no list tags it. GMT
 * ships the polyfill, and in each runtime the polyfill and the native engine read the same locale
 * and time zone data, so a control-only failure is a wrong answer GMT gives that runtime's users:
 * fix it in GMT (a temporalCompat workaround for a polyfill defect), never tag it.
 */

/** @typedef {"node" | "chromium" | "firefox" | "webkit" | "webkit-macos"} Leg */

const M_ANCHOR = "m-u-caislamic-is-accepted-instead-of-refused";
const P_ANCHOR =
  "p-spidermonkey-accepts-a-zoned-string-whose-local-date-is-271821-04-19-firefox-only-engine";
const BOA_529 = "https://github.com/boa-dev/temporal/issues/529";
const BUGZILLA_1998020 = "https://bugzilla.mozilla.org/show_bug.cgi?id=1998020";
const S_ANCHOR =
  "s-webkit-adds-a-year-to-the-30th-of-dhu-al-hijjah-before-the-hijra-as-13-months-webkit-only-engine";
const T_ANCHOR =
  "t-webkit-throws-adding-a-year-to-the-last-day-of-chaitra-in-far-past-indian-years-webkit-only-engine";
const AE_ANCHOR =
  "ae-icu4c-75-counts-every-persian-year-before-year-0-as-a-leap-year-webkit-engine";
const ICU_23609 = "https://unicode-org.atlassian.net/browse/ICU-23609";
const WEBKIT_331725 = "https://bugs.webkit.org/show_bug.cgi?id=331725";
const WEBKIT_331726 = "https://bugs.webkit.org/show_bug.cgi?id=331726";
const D4_ANCHOR = "c-non-iso-calendars-port-and-release-request";
const ICU_23007 = "https://unicode-org.atlassian.net/browse/ICU-23007";
const AH_ANCHOR =
  "ah-webkit-throws-comparing-durations-when-the-days-go-past-the-date-range-webkit-only-engine";
const AI_ANCHOR =
  "ai-webkit-throws-rounding-from-a-zoned-origin-behind-utc-near-the-first-instant-webkit-only-engine";
const AJ_ANCHOR =
  "aj-webkit-counts-hebrew-and-islamic-months-one-at-a-time-webkit-only-engine";

/**
 * One test that fails natively and passes on the polyfill, for a known defect. `file` is
 * package-relative (`src/zoned/calculate/roundZoned.test.ts`); `test` is the Vitest `fullName`
 * exactly; `defect` is the heading anchor of the defect's record under
 * `context/domination/polyfill-bugs/`; `upstream` is the filed report's URL, or
 * `null` until one is filed.
 *
 * The 8 tests that fail on Node 26 and Chromium 153 (V8 on `temporal_rs`) and pass on the
 * polyfill are M (`temporal_rs` reads `islamic` as a calendar, boa-dev/temporal#529). The 14 tests
 * that fail on Firefox 155 (SpiderMonkey) and pass on the
 * polyfill are P: SpiderMonkey accepts a zoned string whose local date is -271821-04-19, where the
 * spec refuses it (Bugzilla 1998020). 62 tests fail on WebKit 26.6 (JavaScriptCore) and pass on
 * the polyfill, on both WebKit legs. They are S (six: JavaScriptCore adds a year to Dhu al-Hijjah 30 of a year before the Hijra as
 * 13 months) and T (one: it throws adding a year to the last day of Chaitra in a far-past Indian year);
 * both fail on Playwright's Linux build and on the Mac build, so the rows name both WebKit legs. S is filed
 * as WebKit 331725 and T as WebKit 331726; the ICU causes behind them are ICU-23626 and ICU-23627.
 * Two are AE, on both WebKit legs: ICU4C 75 or later (Apple's libicucore, and Ubuntu 26.04's ICU 78.2
 * under the Linux build) counts every Persian year before year 0 as a leap year, so adding a month to day 30
 * of Bahman, or subtracting one from day 30 of Farvardin, in a year before year 0 throws. Both are filed as
 * ICU-23609. Thirty are D4 (§ C): ICU4C puts Hebrew years 0 and earlier a day off, and JavaScriptCore reads
 * the Hebrew calendar from ICU4C (ICU-23007). Eight are AH (`Duration.compare` throws when the days go past the
 * date range), twelve are AI (it throws rounding from a zoned origin behind UTC near the first instant) and three
 * are AJ (it counts Hebrew months one at a time, so a difference over the whole range is too slow). AH, AI and AJ are not filed yet.
 * Evidence: the records.
 * Goose Bay day rounding is not here: Node 26.14.0 and later round it as test262 says, and CI's Node leg runs a
 * later 26.x. Node 26.10.0 to 26.13.1 throw; the repo pins `devEngines.runtime` to ^26.14.0.
 *
 * @type {ReadonlyArray<{ file: string, test: string, legs: Leg[], defect: string, upstream: string | null }>}
 */
export const KNOWN_NATIVE_FAILURES = [
  {
    file: "src/zoned/validate/isValidCalendarZonedDateTime.test.ts",
    test: "isValidCalendarZonedDateTime returns false for the unsupported calendar id islamic in 2024-01-10T12:00:00+00:00[UTC][u-ca=isl… (not in the proposal's calendar table)",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/internal/calendarDateString.test.ts",
    test: "parseCalendarDateValue throws for 2024-10-03[u-ca=islamic] (not in the proposal's calendar table)",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/validate/isValidCalendarDate.test.ts",
    test: "isValidCalendarDate returns false for the unsupported calendar id in 2024-10-03[u-ca=islamic] (not in the proposal's calendar table)",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseDayFromCalendarDate.test.ts",
    test: "parseDayFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseEraFromCalendarDate.test.ts",
    test: "parseEraFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseEraYearFromCalendarDate.test.ts",
    test: "parseEraYearFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseMonthCodeFromCalendarDate.test.ts",
    test: "parseMonthCodeFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseYearFromCalendarDate.test.ts",
    test: "parseYearFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/internal/zonedWallClock.test.ts",
    test: "zonedDateTimeFrom the minimum instant throws for -271821-04-19T20:00:00-04:56:02[America… with offset=reject (CheckISODaysRange rejects -271821-04-19)",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/internal/zonedWallClock.test.ts",
    test: "zonedDateTimeFrom the minimum instant throws for -271821-04-19T20:00:00-04:56:02[America… with offset=prefer (CheckISODaysRange rejects -271821-04-19)",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/internal/zonedWallClock.test.ts",
    test: "zonedDateTimeFrom the minimum instant throws for -271821-04-19T19:03:58-04:56[America/Ne… with offset=reject (CheckISODaysRange rejects -271821-04-19)",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/test/minuteRoundedOffsets.test.ts",
    test: "zoned readers read a string written at the range limits zoned reads refuse -271821-04-19T23:59:00-00:01[Europe/Lon…, whose local date is before the ISO date range",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/test/minuteRoundedOffsets.test.ts",
    test: "zoned readers read a string written at the range limits zoned reads refuse -271821-04-19T23:58:45-00:01[Europe/Lon…, whose local date is before the ISO date range",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/internal/offsetInstantMinuteRounded.test.ts",
    test: "readZonedOffsetInstant: a minute-rounded offset in a zoned string returns null at the low limit for -271821-04-19T23:58:45-00:01[Europe/Lon… (a wall date outside the ISO days range)",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/test/minuteRoundedOffsets.test.ts",
    test: "zoned readers read a string written at the range limits zoned reads refuse -271821-04-19T19:04:13-04:56[America/Ne…, whose local date is before the ISO date range",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/test/storedOffsetValues.test.ts",
    test: "the limit of arithmetic at a stored offset with seconds roundUnix returns its sentinel at the first instant at -00:44:30 and at -00:45 alike",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/test/storedOffsetValues.test.ts",
    test: "the limit of arithmetic at a stored offset with seconds setUnix returns its sentinel at the first instant at -00:44:30 and at -00:45 alike",
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/zoned/convert/convertZonedToCalendar.test.ts",
    test: 'convertZonedToCalendar at the minimum instant behind UTC (CORE-6) returns "" converting -271821-04-19T12:00:00-12:00[Etc/GMT+12] to hebrew: its offset makes TC39 check the local date against the day range',
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/zoned/convert/convertZonedToCalendar.test.ts",
    test: 'convertZonedToCalendar at the minimum instant behind UTC (CORE-6) returns "" converting -271821-04-19T12:00:00-12:00[Etc/GMT+12] to iso8601: its offset makes TC39 check the local date against the day range',
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    // The `[u-ca=hebrew]` input is 53 characters: Vitest cuts it at 40 and ends it with `…`.
    file: "src/zoned/convert/convertZonedToCalendar.test.ts",
    test: 'convertZonedToCalendar at the minimum instant behind UTC (CORE-6) returns "" converting -271821-04-19T12:00:00-12:00[Etc/GMT+12… to iso8601: its offset makes TC39 check the local date against the day range',
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/zoned/convert/convertZonedToCalendar.test.ts",
    test: 'convertZonedToCalendar at the minimum instant behind UTC (CORE-6) returns "" converting -271821-04-19T19:03:58-04:56:02[America… to hebrew: its offset makes TC39 check the local date against the day range',
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/zoned/convert/convertZonedToCalendar.test.ts",
    test: 'convertZonedToCalendar at the minimum instant behind UTC (CORE-6) returns "" converting -271821-04-19T19:03:58-04:56:02[America… to iso8601: its offset makes TC39 check the local date against the day range',
    legs: ["firefox"],
    defect: P_ANCHOR,
    upstream: BUGZILLA_1998020,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P1Y5M23D in years from -271820-01-19[u-ca=islamic-civil] to -271819-06-27[u-ca=islamic-civil] (xscan islamic-civil min[275], 800 d ins…)",
    legs: ["webkit", "webkit-macos"],
    defect: S_ANCHOR,
    upstream: WEBKIT_331725,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P1Y5M24D in years from -271820-01-18[u-ca=islamic-tbla] to -271819-06-27[u-ca=islamic-tbla] (xscan islamic-tbla min[274], 800 d insi…)",
    legs: ["webkit", "webkit-macos"],
    defect: S_ANCHOR,
    upstream: WEBKIT_331725,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P1Y5M23D in years from -271820-01-19[u-ca=islamic-umalqura] to -271819-06-27[u-ca=islamic-umalqura] (xscan islamic-umalqura min[275], 800 d …)",
    legs: ["webkit", "webkit-macos"],
    defect: S_ANCHOR,
    upstream: WEBKIT_331725,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P2Y2M7D in years from -271821-04-20[u-ca=indian] to -271819-06-27[u-ca=indian] (xscan indian min[1], 800 d inside)",
    legs: ["webkit", "webkit-macos"],
    defect: T_ANCHOR,
    upstream: WEBKIT_331726,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271820-01-19[u-ca=islamic-civil] as '-271819-01-07[u-ca=islamic-civil]' (xscan islamic-civil min[275])",
    legs: ["webkit", "webkit-macos"],
    defect: S_ANCHOR,
    upstream: WEBKIT_331725,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271820-01-18[u-ca=islamic-tbla] as '-271819-01-06[u-ca=islamic-tbla]' (xscan islamic-tbla min[274])",
    legs: ["webkit", "webkit-macos"],
    defect: S_ANCHOR,
    upstream: WEBKIT_331725,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271820-01-19[u-ca=islamic-umalqura] as '-271819-01-07[u-ca=islamic-umalqura]' (xscan islamic-umalqura min[275])",
    legs: ["webkit", "webkit-macos"],
    defect: S_ANCHOR,
    upstream: WEBKIT_331725,
  },
  {
    file: "src/plain/calculate/addDate.test.ts",
    test: "addDate returns -271820-04-09[u-ca=persian] for -271820-03-11[u-ca=persian] + { months: 1 } (xscan persian min[327]: into the 29-day…)",
    legs: ["webkit", "webkit-macos"],
    defect: AE_ANCHOR,
    upstream: ICU_23609,
  },
  {
    file: "src/plain/calculate/subtractDate.test.ts",
    test: "subtractDate returns '-271820-04-09[u-ca=persian]' for -271820-05-09[u-ca=persian] - { months: 1 } (range limit persian (xscan min[386]))",
    legs: ["webkit", "webkit-macos"],
    defect: AE_ANCHOR,
    upstream: ICU_23609,
  },
  {
    file: "src/duration/calculate/totalDuration.test.ts",
    test: "totalDuration with a non-ISO calendar relativeTo (CORE-6) returns 355 for P1Y in days relative to -100000-01-01[u-ca=hebrew] (hebrew year <= 0: a 355-day year from M…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/holidayRules.test.ts",
    test: "holidayEpochDays at calendar year edges hebrew M06 1 in ISO year -271821 is [ -99999768 ]",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271821-04-19[u-ca=hebrew] as '-271820-05-06[u-ca=hebrew]' (xscan hebrew min[0])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271821-04-20[u-ca=hebrew] as '-271820-05-07[u-ca=hebrew]' (xscan hebrew min[1])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271821-05-19[u-ca=hebrew] as '-271820-06-05[u-ca=hebrew]' (xscan hebrew min[30])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271821-11-05[u-ca=hebrew] as '-271820-11-24[u-ca=hebrew]' (xscan hebrew min[200])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271820-05-31[u-ca=hebrew] as '-271819-05-21[u-ca=hebrew]' (xscan hebrew min[408])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { months: 1 } to -271820-06-01[u-ca=hebrew] as '-271820-06-30[u-ca=hebrew]' (xscan hebrew min[409])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271820-06-01[u-ca=hebrew] as '-271819-05-22[u-ca=hebrew]' (xscan hebrew min[409])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.edges.test.ts",
    test: "addDate next to the range limits (CORE-6 §4.4) adds { years: 1 } to -271820-06-12[u-ca=hebrew] as '-271819-06-02[u-ca=hebrew]' (xscan hebrew min[420])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.test.ts",
    test: "addDate returns -271818-02-11[u-ca=hebrew] for -271818-01-13[u-ca=hebrew] + { months: 1 } (stride hebrew k=0: Nisan 30 constrains …)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.test.ts",
    test: "addDate returns -271817-02-02[u-ca=hebrew] for -271818-01-13[u-ca=hebrew] + { years: 1 } (stride hebrew k=0: Nisan is ordinal 8 i…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.test.ts",
    test: "addDate returns -271820-06-15[u-ca=hebrew] for -271821-05-29[u-ca=hebrew] + { years: 1 } (xscan hebrew min[40]: Adar into leap -2…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/addDate.test.ts",
    test: "addDate returns -003759-09-09[u-ca=hebrew] for -003761-09-01[u-ca=hebrew] + { years: 2 } (from the corrected range into year 2: T…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P6M24D in months from -271821-04-19[u-ca=hebrew] to -271821-11-05[u-ca=hebrew] (xscan hebrew min[200])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P1Y7M8D in years from -271821-11-05[u-ca=hebrew] to -271819-06-27[u-ca=hebrew] (xscan hebrew min[200], 800 d inside)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P13M25D in months from -271821-04-19[u-ca=hebrew] to -271820-05-31[u-ca=hebrew] (xscan hebrew min[408])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P1Y1M7D in years from -271820-05-31[u-ca=hebrew] to -271819-06-27[u-ca=hebrew] (xscan hebrew min[408], 800 d inside)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P13M26D in months from -271821-04-19[u-ca=hebrew] to -271820-06-01[u-ca=hebrew] (xscan hebrew min[409])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P14M7D in months from -271821-04-19[u-ca=hebrew] to -271820-06-12[u-ca=hebrew] (xscan hebrew min[420])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.edges.test.ts",
    test: "diffDateAsDuration next to the range limits (CORE-6 §4.4) returns P1Y25D in years from -271820-06-12[u-ca=hebrew] to -271819-06-27[u-ca=hebrew] (xscan hebrew min[420], 800 d inside)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.test.ts",
    test: "diffDateAsDuration returns P1Y15D for years from -271818-01-13[u-ca=hebrew] to -271817-02-17[u-ca=hebrew] (negative year hebrew (stride k=0, +400 …)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.test.ts",
    test: "diffDateAsDuration returns P1Y1M17D for years from -003801-01-03[u-ca=hebrew] to -003800-02-07[u-ca=hebrew] (negative year hebrew (stride k=979, +40…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/diffDateAsDuration.test.ts",
    test: "diffDateAsDuration returns P13M17D for months from -271821-04-19[u-ca=hebrew] to -271820-05-23[u-ca=hebrew] (negative year hebrew from the minimum (…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/subtractDate.edges.test.ts",
    test: "subtractDate next to the range limits (CORE-6 §4.4) subtracts { years: 1 } from -271820-05-31[u-ca=hebrew] as '-271821-05-14[u-ca=hebrew]' (xscan hebrew min[408])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/subtractDate.edges.test.ts",
    test: "subtractDate next to the range limits (CORE-6 §4.4) subtracts { months: 1 } from -271820-06-01[u-ca=hebrew] as '-271820-05-02[u-ca=hebrew]' (xscan hebrew min[409])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/subtractDate.edges.test.ts",
    test: "subtractDate next to the range limits (CORE-6 §4.4) subtracts { years: 1 } from -271820-06-01[u-ca=hebrew] as '-271821-05-15[u-ca=hebrew]' (xscan hebrew min[409])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/subtractDate.edges.test.ts",
    test: "subtractDate next to the range limits (CORE-6 §4.4) subtracts { years: 1 } from -271820-06-12[u-ca=hebrew] as '-271821-05-26[u-ca=hebrew]' (xscan hebrew min[420])",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/subtractDate.test.ts",
    test: "subtractDate returns '-271821-05-06[u-ca=hebrew]' for -271820-05-23[u-ca=hebrew] - { years: 1 } (negative year hebrew: Adar of leap -268…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/calculate/subtractDate.test.ts",
    test: "subtractDate returns '-003761-09-01[u-ca=hebrew]' for -003759-09-09[u-ca=hebrew] - { years: 2 } (from year 2 into the corrected range (s…)",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares P104249991374D with P1Y relative to 2000-01-01 as 1 (the most whole days a duration holds)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares P1Y104249991008D with P1D relative to 2000-01-01 as 1 (366 days of P1Y bring the days to the m…)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19 as -1 (the day before the first date is never …)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19[u-ca=gregory] as -1 (a calendar-annotated first date)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19T00:00[u-ca=gregory] as -1 (a calendar-annotated first date-time dr…)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19[u-ca=iso8601] as -1 (an iso8601-annotated first date)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares P1M with P400D relative to +275760-08-13 as -1 (P1M ends on the last date)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1W with P1D relative to +275760-09-13 as -1 (the day after the last date is never re…)",
    legs: ["webkit", "webkit-macos"],
    defect: AH_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/calculate/totalDuration.test.ts",
    test: "totalDuration relative to the first days of the range totals -PT49H as -2.0416666666666665 days relative to -271821-04-22T19:03:58-04:56[America/Ne…",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/duration/calculate/totalDuration.test.ts",
    test: "totalDuration relative to the first days of the range totals -PT49H as -2.0416666666666665 days relative to -271821-04-22T13:28:34-10:31[Pacific/Ho…",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/internal/zonedWallClockDifference.test.ts",
    test: "durationTotal at the range limits totals -PT49H in day relative to -8639999740800000000000n in America/New_York as -2.0416666666666665 (polyfill throws)",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/unix/format/formatRelativeUnix.test.ts",
    test: "formatRelativeUnix months in the first month of the range formats min + 5d against min + 30d at local 20:00 in America/New_York with floor as last month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/unix/format/formatRelativeUnix.test.ts",
    test: "formatRelativeUnix months in the first month of the range formats min + 5d against min + 30d at local 20:00 in America/New_York with ceil as this month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/unix/format/formatRelativeUnix.test.ts",
    test: "formatRelativeUnix months in the first month of the range formats min + 5d against min + 30d at local 20:00 in Pacific/Honolulu with floor as last month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/utc/format/formatRelativeUtc.test.ts",
    test: "formatRelativeUtc months in the first month of the range formats -271821-04-25T00:56:02Z against -271821-05-20T00:56:02Z in America/New_York with floor as last month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/utc/format/formatRelativeUtc.test.ts",
    test: "formatRelativeUtc months in the first month of the range formats -271821-04-25T00:56:02Z against -271821-05-20T00:56:02Z in America/New_York with ceil as this month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/utc/format/formatRelativeUtc.test.ts",
    test: "formatRelativeUtc months in the first month of the range formats -271821-04-25T06:31:26Z against -271821-05-20T06:31:26Z in Pacific/Honolulu with floor as last month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/zoned/format/formatRelativeZoned.test.ts",
    test: "formatRelativeZoned months in the first month of the range formats -271821-04-24T20:00:00-04:56[America/Ne… against -271821-05-19T20:00:00-04:56[America/Ne… with floor as last month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/zoned/format/formatRelativeZoned.test.ts",
    test: "formatRelativeZoned months in the first month of the range formats -271821-04-24T20:00:00-04:56[America/Ne… against -271821-05-19T20:00:00-04:56[America/Ne… with ceil as this month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/zoned/format/formatRelativeZoned.test.ts",
    test: "formatRelativeZoned months in the first month of the range formats -271821-04-24T20:00:00-10:31[Pacific/Ho… against -271821-05-19T20:00:00-10:31[Pacific/Ho… with floor as last month",
    legs: ["webkit", "webkit-macos"],
    defect: AI_ANCHOR,
    upstream: null,
  },
  {
    file: "src/internal/temporalCompat/largeMonthArithmetic.test.ts",
    test: 'D9 large non-ISO month arithmetic — differences, Duration relativeTo, zoned gmt.diffDate("2024-01-15[u-ca=hebrew]",… → 3_000_000 (hebrew: inverse of the addDate row)',
    legs: ["webkit", "webkit-macos"],
    defect: AJ_ANCHOR,
    upstream: null,
  },
  {
    file: "src/internal/temporalCompat/monthRange.test.ts",
    test: "MAX_MONTHS_IN_RANGE covers every calendar hebrew: the whole date range is fewer months than the bound",
    legs: ["webkit", "webkit-macos"],
    defect: AJ_ANCHOR,
    upstream: null,
  },
  {
    file: "src/internal/temporalCompat/monthRange.test.ts",
    test: "MAX_MONTHS_IN_RANGE covers every calendar hebrew: the whole date range is 6,772,637 months (the largest of any calendar)",
    legs: ["webkit", "webkit-macos"],
    defect: AJ_ANCHOR,
    upstream: null,
  },
];
/**
 * A group of tests that fail on both engines in a runtime, for one stated reason. `id` is
 * kebab-case and unique; `reason` is one plain sentence naming the runtime and the data it lacks;
 * at least one of `file` and `test` is given, and both must match when both are. Never a pattern
 * that matches everything.
 *
 * @type {ReadonlyArray<{ id: string, legs: Leg[], reason: string, file?: RegExp, test?: RegExp }>}
 */
export const KNOWN_HOST_FAILURES = [
  {
    // Evidence, Chromium 153.0.8010.12 under Playwright: `Intl.DateTimeFormat.supportedLocalesOf` is `[]`
    // for is, yo, fur, brx, gd, gl, ksh, sc, my, lg, luy, sg and ksb, and
    // `new Intl.DateTimeFormat("yo").resolvedOptions().locale` is "en-US" (as is `Intl.RelativeTimeFormat`'s),
    // so a range or date in them prints in English, for example `Wed, 7/10/2024 - Thu, 7/11/2024` where yo
    // gives `10/7/2024, Ọjọ́rú - 11/7/2024, Ọjọ́bọ`; `lg-u-ca-buddhist` resolves to en-US and gregory.
    // kok is supported but its data is cut down: `kok-u-ca-roc` prints `ROC 113-07-10, Wed` where the
    // full CLDR data gives `बुधवार, 10-7-113 ROC`. The locales GMT tests in other files are all supported.
    // Node 26 (ICU 78.3) has all of them.
    // syr (Syriac) is the same case: Chromium 153.0.8010.12's `supportedLocalesOf(["syr"])` is `[]` and
    // `new Intl.DateTimeFormat("syr").resolvedOptions().locale` is "en-US", so a 2:30 PM time prints `2:30 PM`
    // where Node 26.12.1 (CLDR 48.0) and Mac WebKit 26.6 print `2:30 ܏ܒܛ‌` with U+070F. fa-IR, th-TH, ar-EG,
    // fi-FI and pt-BR are all supported. hy-AM (Armenian) is the same case: Chromium 153.0.8010.12's
    // `Intl.DateTimeFormat.supportedLocalesOf(["hy-AM"])` is `[]` and it prints `Saturday, February 3, 2024`
    // where Node 26.15.0 (ICU 78.3, CLDR 48.0) and Mac WebKit 26.6 print `2024 թ. փետրվարի 3, շաբաթ`.
    // my-MM (Burmese) is the same case: Chromium 153.0.8010.12's `supportedLocalesOf(["my-MM"])` is `[]` and it prints
    // `Saturday, February 3, 2024` for `dateStyle: "full"` (resolved locale "en-US") where Node 26 (ICU 78.3, CLDR 48.0) prints Burmese text with `mymr` digits.
    // lo-LA (Lao) and km-KH (Khmer) are the same case: Chromium 153.0.8010.12's
    // `Intl.DateTimeFormat.supportedLocalesOf(["lo-LA"])` and `(["km-KH"])` are `[]`, as are
    // `Intl.NumberFormat`'s and `Intl.RelativeTimeFormat`'s, and each resolves to "en-US"; Node 24.22.3,
    // Node 26.15.0 and Mac WebKit 26.6 carry both.
    // bo-CN (Tibetan) is the same case: Chromium 153.0.8010.12's `supportedLocalesOf(["bo-CN"])` is `[]` and it prints
    // `Saturday, February 3, 2024` for `dateStyle: "full"` (resolved locale "en-US") where Node 26.15.0 (ICU 78.3, CLDR 48.0)
    // and Mac WebKit 26.6 print `2024 ཟླ་བ་གཉིས་པའི་ཚེས་3, གཟའ་སྤེན་པ་`.
    // bo-IN uses the same `bo` data, so it is the same case.
    // ne-NP (Nepali) is the same case: Chromium 153.0.8010.12's `Intl.DateTimeFormat.supportedLocalesOf(["ne-NP", "ne"])`
    // is `[]`, as are `Intl.NumberFormat`'s and `Intl.RelativeTimeFormat`'s for ne-NP, and it prints
    // `Saturday, February 3, 2024` for `dateStyle: "full"` (resolved locale "en-US") where Node 26.12.1 (CLDR 48.0)
    // and Mac WebKit 26.6 print `२०२४ फेब्रुअरी ३, शनिबार`.
    // jv-ID (Javanese) is the same case: Chromium 153.0.8010.12 has no `jv` data, resolves jv-ID to "en-US" and
    // prints English where Node 26.12.1 (CLDR 48.0) and Mac WebKit 26.6 print `Sabtu, 3 Februari 2024`.
    // pa-IN (Punjabi) is the kok case: Chromium 153.0.8010.12's `Intl.DateTimeFormat.supportedLocalesOf(["pa-IN"])`
    // lists it, but it resolves to "pa" with cut-down data: `dateStyle: "full"` prints `2024 M02 3, Sat` and yesterday
    // prints in English, where Node 26.12.1 (CLDR 48.0) and Mac WebKit 26.6 print Punjabi.
    id: "chromium-reduced-locale-data",
    legs: ["chromium"],
    reason:
      "Chromium ships no locale data for Icelandic (is), Armenian (hy), Yoruba (yo), Friulian (fur), Bodo (brx), Scottish Gaelic (gd), Galician (gl), Colognian (ksh), Sardinian (sc), Burmese (my), Lao (lo), Khmer (km), Tibetan (bo), Nepali (ne), Javanese (jv), Ganda (lg), Luyia (luy), Sango (sg), Shambala (ksb) or Syriac (syr) and only reduced Konkani (kok) and Punjabi (pa) data, so formats in them fall back to English or to the reduced patterns.",
    test: /\b(?:is-IS|hy-AM|my-MM|lo-LA|km-KH|bo-CN|bo-IN|ne-NP|pa-IN|jv-ID)\b|(?:^|[\s'(])(?:yo|fur|brx|gd|gl|ksh|sc|my|bo|ne|pa|jv|lg|luy|sg|ksb|syr|kok)(?:-[A-Za-z0-9-]+)?(?=[\s')]|$)|gives the calendar year from format|makes formatRangeToParts throw|prints the calendar year beside a zone name, in a child process/,
  },
  {
    // Evidence, Firefox 155.0 (Playwright 1.63.0), CI run 43900915538, both engines: kok prints the
    // numeric date with `/` (`18/11/5491 - 18/11/5493 AA`, `बुधवार, 10/7/113 - शुक्रार, 12/7/113`) where Node 26
    // (ICU 78.3, CLDR 48) prints `-` (`18-11-5491 - 18-11-5493 AA`); ja prints the chinese and dangi year
    // name in a numeric pattern (`甲辰/05/10(土)～乙巳/05/20(日)`) where Node prints `甲辰年5月10日(土)～乙巳年5月20日(日)`;
    // ja's Gregorian-era range is `西暦1700年7月10日～12日` where Node prints `西暦1700/07/10～1700/07/12`;
    // and en's range with a two-digit year prints `1:25 PM` where Node prints `1:25 in the afternoon`.
    // These are the range and date patterns of Firefox's bundled locale data.
    id: "firefox-locale-pattern-data",
    legs: ["firefox"],
    reason:
      "Firefox's bundled locale data has other date and range patterns than CLDR 48 for Konkani (kok) numeric dates, Japanese chinese-calendar year names and Gregorian-era ranges, and English two-digit-year ranges.",
    test: /(?:^|[\s'(])kok(?:-[A-Za-z0-9-]+)?(?=[\s')]|$)|'ja-u-ca-(?:chinese|dangi)'|in a ja japanese (?:date-time )?range before 1873|ja japanese range before 1873|a century apart that print the same two-digit year/,
  },
  {
    // Evidence, Chromium 153.0.8010.12 under Playwright: for America/New_York with
    // `timeZoneName: "shortGeneric"`, es-ES gives "hora de New York" (expected "hora de Nueva York"),
    // ko-KR "New York 시간", ru-RU "New York", and ja-JP, zh-CN, ar-SA, he-IL, pt-PT the same English
    // city. `timeZoneName: "short"` and `longGeneric` are localised. Only the localised exemplar city
    // name is missing. Firefox 155.0 (Playwright 1.63.0) gives the same strings byte for byte:
    // es-ES "hora de New York", pt-PT "Hora de New York", zh-CN "New York时间", ja-JP "New York時間",
    // ko-KR "New York 시간", ar-SA "توقيت New York", he-IL "שעון New York", ru-RU "New York".
    // Node 26.12.1 (ICU 78.3, CLDR 48.0) and WebKit 26.6 localise the city.
    id: "browser-zone-city-names",
    legs: ["chromium", "firefox"],
    reason:
      "Chromium and Firefox ship no localised exemplar city names for time zones, so a generic zone name shows the English city (New York) in every locale.",
    file: /\/formatTimeZoneName\.test\.ts$/,
    test: /season-independent styles \(shortGeneric\/longGeneric\) returns the same name in January and July for /,
  },
  {
    // Evidence: at 2026-11-15T17:00Z, Chromium 153.0.8010.12 under Playwright 1.63.0 gives
    // America/Vancouver -08:00 and America/Winnipeg -06:00 (tz data before 2026b), and Chromium
    // 156.0.8078.4 under Playwright 1.64.1 gives Vancouver -07:00 but Winnipeg -06:00 (before
    // 2026e). Firefox 155.0 under Playwright 1.63.0 fails the same 17 rows of this file: at
    // 2026-11-01T08:00Z it gives America/Edmonton -07:00 (Edmonton changed in 2026c, so its data
    // predates 2026c), and at 2026-11-01T07:00Z America/Winnipeg -06:00 (before 2026e). Node 26.12.1 (tz 2026e) gives -07:00 and -05:00.
    // Playwright's Linux WebKit 26.6 (ubuntu-26.04, the runner's libicu78 78.2) fails all 37 rows of this
    // file on both engines. tzdb 2026e gives America/Winnipeg -05:00 at 2026-11-01T07:00Z (its NEWS:
    // Manitoba's 2026-03-08 spring forward was its last foreseeable clock change, as it moved to permanent
    // -05 thereafter; it temporarily models the change on 2026-11-01 at 02:00). Mac WebKit 26.6 on the
    // macos-26-arm64 runner (image 20261117, macOS 26.7.2) passes every row.
    // The group goes stale once a Playwright Chromium, Firefox and Linux WebKit all carry 2026e.
    id: "browser-canada-2026-tz-data",
    legs: ["chromium", "firefox", "webkit"],
    reason:
      "Chromium's, Firefox's and Linux WebKit's time zone data predates tzdb 2026e, so some of the Canadian zones that stopped changing their clocks in 2026 still turn back on 2026-11-01.",
    file: /\/oh-canada\.test\.ts$/,
  },
  {
    // Evidence: under Playwright 1.63.0, Chromium 153.0.8010.12 gives Africa/Casablanca and
    // Africa/El_Aaiun +01:00 at 2026-09-20T01:00Z, 2026-11-02T12:00Z and 2027-06-01T12:00Z, and
    // +00:00 at 2027-02-22T12:00Z (tz data before 2026c). Chromium 156.0.8078.4 under Playwright
    // 1.64.1, Mac WebKit 26.6 on macOS 27.0.1 and Node 26.12.1 (tz 2026e) give +00:00 at all four.
    // Firefox 155.0 under Playwright 1.63.0 fails the same 44 rows of this file: it gives
    // Africa/Casablanca +01:00 at 2026-09-20T01:00Z, where tz data from 2026c gives +00:00.
    // Playwright's Linux WebKit 26.6 (ubuntu-26.04, the runner's libicu78 78.2) fails the same 44 rows
    // on both engines. Mac WebKit 26.6 on the macos-26-arm64 runner (image 20261117, macOS 26.7.2) passes
    // every row. The group goes stale once a Playwright Chromium, Firefox and Linux WebKit all carry 2026c.
    id: "browser-morocco-2026-tz-data",
    legs: ["chromium", "firefox", "webkit"],
    reason:
      "Chromium's, Firefox's and Linux WebKit's time zone data predates tzdb 2026c, so Morocco and Western Sahara still read +01:00 outside the old Ramadan weeks.",
    file: /\/oh-morocco\.test\.ts$/,
  },
  {
    // Evidence, Mac WebKit 26.6 (the macos-26-arm64 runner from image 20261117, macOS 26.7.2; also macOS
    // 27.0.1, and Safari there): `new Intl.DateTimeFormat("en", { timeZone: "EST5EDT" })` throws `RangeError: invalid
    // time zone: EST5EDT`, and `Temporal.ZonedDateTime.from("2024-07-15T12:00:00-04:00[EST5EDT]")` throws
    // `RangeError` too; the same for CST6CDT, MST7MDT and PST8PDT. Node 26.12.1, Chromium 153 and
    // Firefox 155 accept all four. IANA's `backward` file (tzdb 2026e) defines them as zones
    // (`Zone EST5EDT -5:00 USback E%sT`, and the same for CST6CDT, MST7MDT and PST8PDT), and ECMA-402
    // § 6.5 makes each Zone of the IANA Time Zone Database a primary time zone identifier.
    // Filed as https://bugs.webkit.org/show_bug.cgi?id=330688. Playwright's Linux WebKit 26.6 on
    // ubuntu-26.04 (the runner's libicu78 78.2) accepts all four, so the group names the Mac leg only.
    id: "webkit-posix-zone-ids",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit refuses the tzdb legacy zone ids CST6CDT, EST5EDT, MST7MDT and PST8PDT as invalid time zones, so the rows that pass them through fail.",
    file: /\/(isValidTimeZone|toOffsetInstant|fromOffsetInstant|getTimeZoneOffset)\.test\.ts$/,
    test: /\b(CST6CDT|EST5EDT|MST7MDT|PST8PDT)\b/,
  },
  {
    // Evidence, Mac WebKit 26.6, both engines:
    // `new Intl.DateTimeFormat("ar-SA").resolvedOptions().calendar` is "islamic-umalqura" and
    // `{ dateStyle: "long" }` prints 2024-02-03 as "٢٢ رجب، ١٤٤٥ هـ". Node 26.12.1 (CLDR 48), Chromium 153
    // and Firefox 155 resolve "gregory" and print "٣ فبراير ٢٠٢٤", which the expected values carry.
    // The lookahead leaves out the three ar-SA rows that are not about the calendar (relative tomorrow,
    // the date and time connector, the weekday names): `webkit-macos-ar-sa-relative-connector` and
    // `webkit-macos-ar-sa-weekday-names` explain them. Playwright's Linux WebKit 26.6 on ubuntu-26.04 (the
    // runner's libicu78 78.2) resolves "gregory" and passes every row.
    id: "webkit-ar-sa-islamic-default-calendar",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit's default calendar for ar-SA is islamic-umalqura where Node, Chromium and Firefox use gregory, so ar-SA rows that name no calendar print Hijri dates.",
    test: /^(?!.*(tomorrow for ar-SA|ar-SA's connector|getLocaleWeekdayNames)).*\bar-SA\b/,
  },
  {
    // Evidence, Mac WebKit 26.6: `new Intl.RelativeTimeFormat("pa-IN", { numeric: "auto" }).format(-1, "day")`
    // is "ਕੱਲ੍ਹ" where Node 26.12.1 (CLDR 48.0) prints "ਬੀਤਿਆ ਕੱਲ੍ਹ".
    id: "webkit-macos-pa-in-yesterday",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit writes yesterday in Punjabi as ਕੱਲ੍ਹ where CLDR 48 writes ਬੀਤਿਆ ਕੱਲ੍ਹ.",
    file: /\/formatRelativeDate\.test\.ts$/,
    test: /for pa-IN with numeric auto, yesterday/,
  },
  {
    // Evidence, Mac WebKit 26.6 (macOS 27.0.1, Apple's libicucore), the same call in Node 26.12.1 (ICU 78.3,
    // CLDR 48.0) in brackets: `{ dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" }` for
    // 2024-02-03T14:30:45Z prints "Feb 3, 2024 at 2:30:45 PM" (en-US; "Feb 3, 2024, 2:30:45 PM"), "3 Feb 2024
    // at 14:30:45" (en-GB) and "3 févr. 2024 à 14:30:45" (fr-FR; "3 févr. 2024, 14:30:45"). CLDR 48 en.xml
    // (gregorian dateTimeFormats) gives medium and short `{1}, {0}` in all three variants and the "at" form
    // `{1} 'at' {0}` only for full and long; fr.xml's medium standard pattern is `{1}, {0}` and en_GB.xml
    // inherits en_001, which inherits en. The two formatUnix rows name no locale because they pass
    // MustTestLocales.enUS with `{ dateStyle: "medium", timeStyle: "short" }` and fail on "Feb 29, 2024 at 12:00 AM".
    id: "webkit-macos-medium-date-time-connector",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit joins a medium date and a time with the word at (à in French) where CLDR 48 uses a comma, in en-US, en-GB and fr-FR.",
    file: /\/(formatDateTime|formatZonedDateTime|formatUtc|formatUnix|formatDateTimeToParts|formatZonedToParts)\.test\.ts$/,
    test: /\b(en-US|en-GB|fr-FR)\b.*(dateStyle: 'medium'| to (Feb 3, 2024, 2:30 PM|3 Feb 2024, 14:30|3 févr\. 2024, 14:30)$)|medium\/short \(UTC\) formats for (en-US|en-GB|fr-FR)|style variants \(UTC\) formats \{ dateStyle: 'medium'|formatUnix (epochUnit: seconds formats a unix-seconds value identically to the ms equivalent|numeric string input accepts a numeric ms string)$|dateStyle\/timeStyle returns exact parts for (en-US|en-GB|fr-FR)|returns '3 févr\. 2024, 14:30' \(parts joined\)/,
  },
  {
    // Evidence, Mac WebKit 26.6: `{ dateStyle: "long", timeStyle: "long" }` in sv-SE prints "3 februari 2024
    // 14:30:45" where Node 26.12.1 (CLDR 48.0) prints "3 februari 2024 kl. 14:30:45"; `Intl.RelativeTimeFormat
    // ("sv-SE", { numeric: "auto" }).format(1, "day")` is "imorgon" where Node prints "i morgon". CLDR 48
    // sv.xml has the atTime pattern `{1} 'kl'. {0}` for full and long dates and `<relative type="1">i morgon`.
    id: "webkit-macos-sv-se-connector-and-tomorrow",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit leaves out kl. between a long Swedish date and the time, and spells tomorrow imorgon where CLDR 48 has i morgon.",
    file: /\/(formatDateTime|formatZonedDateTime|formatCalendar|formatCalendarUnix|formatCalendarZoned|formatCalendarUtc)\.test\.ts$/,
    test: /tomorrow for sv-SE|sv-SE's connector|for sv-SE with options \{ (dateStyle: '(full|long)'|year: 'numeric', month: 'long')/,
  },
  {
    // Evidence, Mac WebKit 26.6: `new Intl.DateTimeFormat("ar-SA", { dateStyle: "long", timeStyle: "short",
    // timeZone: "UTC" })` keeps the Hijri calendar (`webkit-ar-sa-islamic-default-calendar`), and
    // `Intl.RelativeTimeFormat` with `numeric: "auto"` plus a time prints tomorrow at 14:30 as "غدًا، ٢:٣٠ م"
    // where Node 26.12.1 (CLDR 48.0) prints "غدًا في ٢:٣٠ م". CLDR 48 ar.xml has the atTime pattern
    // `{1} في {0}` for full and long dates and `<relative type="1">غدًا`. ar-EG is the same on Mac WebKit 26.6
    // (macOS 27.0.1): tomorrow at 14:30 prints "غدًا، ٢:٣٠ م" where Node prints "غدًا في ٢:٣٠ م".
    id: "webkit-macos-ar-sa-relative-connector",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit joins tomorrow and the time in Arabic with a comma where CLDR 48 has the word في.",
    test: /tomorrow for ar-(SA|EG)|ar-(SA|EG)'s connector/,
  },
  {
    // Evidence, Mac WebKit 26.6 and Node 26.12.1 (CLDR 48.0): `new Intl.Locale("zh-CN").getWeekInfo()` is
    // `{ firstDay: 7, weekend: [6, 7] }` on Mac WebKit and `{ firstDay: 1, weekend: [6, 7] }` in Node.
    // CLDR 48 supplementalData.xml lists CN in `<firstDay day="mon" territories="001 AD AE ... CH CL CM CN CR ...">`,
    // so weeks in zh-CN start on Monday. bo-CN is the same territory: Mac WebKit 26.6 gives it `firstDay: 7`
    // and Node 26.15.0 gives `firstDay: 1`.
    id: "webkit-macos-zh-cn-week-start",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit starts the week on Sunday for zh-CN and bo-CN where CLDR 48 starts it on Monday.",
    file: /\/(getLocaleFirstDayOfWeek|getLocaleDayOfWeek|getLocaleStartOfWeek|getLocaleEndOfWeek|getLocaleZonedStartOfWeek|getLocaleZonedEndOfWeek|getLocaleWeekdayNames|isThisUnit|isZonedThisUnit|getWeekOfMonth|getWeeksInMonth)\.test\.ts$/,
    test: /(\bin (?:zh|bo)-CN( \(locale matrix\)| \(explicit firstDay\)| -> false)?|for locale (?:zh|bo)-CN|for (?:zh|bo)-CN in locale-first-day order)$/,
  },
  {
    // Evidence, Mac WebKit 26.6 against Node 26.12.1 (CLDR 48.0): ru-RU abbreviated weekdays print "Пн"
    // (CLDR 48 ru.xml gregorian abbreviated format days: пн, вт, ср, чт, пт, сб, вс), en-GB's September
    // abbreviation prints "Sep" (en_001.xml: `<month type="9">Sept</month>`, en_GB inherits it), and the
    // ru-RU narrow relative day prints "-3 дн" (ru.xml day-narrow few: `-{0} дн.`).
    id: "webkit-macos-ru-gb-short-names",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit capitalises the Russian short weekday names, drops the full stop of the Russian narrow day unit and spells September Sep in en-GB, where CLDR 48 has lower case, дн. and Sept.",
    test: /getLocaleWeekdayNames returns 7 weekday names \(long\/short\/narrow\) for ru-RU|getLocaleMonthNames returns 12 Gregorian month names \(long\/short\/narrow\) for en-GB|formatRelativeDate formats 2024-03-\d\d for ru-RU with style narrow/,
  },
  {
    // Evidence, Mac WebKit 26.6: the short ar-SA weekday names come back as "أحد", "اثنين", "ثلاثاء", ...
    // where Node 26.12.1 returns "الأحد", "الاثنين", "الثلاثاء", ...; the long width passes (the failing
    // assertion is the short one). CLDR 48 ar.xml gregorian abbreviated format weekdays inherit the wide ones
    // (`<day type="sun">↑↑↑</day>`; wide `<day type="sun">الأحد</day>`, mon `الاثنين`, tue `الثلاثاء`).
    // ar-EG fails the same way: `new Intl.DateTimeFormat("ar-EG", { weekday: "short" })` on Mac WebKit 26.6 prints
    // "خميس", "جمعة", "سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء" (2024-01-04 to 2024-01-10), where Node 26.12.1
    // prints "الخميس", "الجمعة", "السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء".
    id: "webkit-macos-ar-sa-weekday-names",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit's short Arabic weekday names drop the article (أحد where CLDR 48 ar.xml has الأحد), so the short list differs from Node's.",
    test: /getLocaleWeekdayNames returns 7 weekday names \(long\/short\/narrow\) for ar-(SA|EG)/,
  },
  {
    // Evidence, Mac WebKit 26.6 (macOS 27.0.1) against Node 26.12.1 (CLDR 48.0), both resolving ar-EG to
    // gregory and arab digits: `{ dateStyle: "long" }` for 2024-02-03 prints "٣ فبراير، ٢٠٢٤" where Node and
    // Chromium 153 print "٣ فبراير ٢٠٢٤"; `{ dateStyle: "full" }` prints "السبت، ٣ فبراير، ٢٠٢٤" where Node prints
    // "السبت، ٣ فبراير ٢٠٢٤"; and with a time, `{ dateStyle: "long", timeStyle: "short" }` prints "٣ فبراير، ٢٠٢٤، ٢:٣٠ م"
    // where Node prints "٣ فبراير ٢٠٢٤ في ٢:٣٠ م". CLDR 48 ar.xml gives the long and full gregorian date
    // `d MMMM y` (no comma) and the atTime pattern `{1} في {0}`. `ar-SA-u-ca-gregory` prints the same
    // comma on Mac WebKit, so it is the Arabic gregorian pattern, not an ar-EG one. The lookahead leaves out the
    // rows `webkit-macos-ar-sa-relative-connector` and `webkit-macos-ar-sa-weekday-names` explain, and the
    // medium-style parts row `webkit-macos-ar-eg-parts-no-break-space` explains.
    id: "webkit-macos-ar-eg-gregorian-date-commas",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit puts a comma between the month and the year of a long Arabic (ar-EG) gregorian date, and joins that date and the time with commas, where CLDR 48 has no comma and the word في.",
    // The files are those whose ar-EG rows failed on Mac WebKit 26.6; the other ar-EG rows pass there.
    file: /\/(formatCalendar|formatDate|formatDateTime|formatDateTimeRange|formatZonedDateTime|formatZonedRange)\.test\.ts$/,
    test: /^(?!.*(tomorrow for ar-EG|ar-EG's connector|getLocaleWeekdayNames|returns exact parts for ar-EG)).*\bar-EG\b/,
  },
  {
    // Evidence, Mac WebKit 26.6 (macOS 27.0.1) against Node 26.12.1 (CLDR 48.0):
    // `new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Cairo" })
    // .formatToParts` gives the literal before the day period as U+00A0 on Mac WebKit and U+0020 in Node and
    // Chromium 153; the formatted string GMT returns is the same once spaces are compared alike, the parts are not.
    id: "webkit-macos-ar-eg-parts-no-break-space",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit separates the Arabic (ar-EG) time from its day period with a no-break space in formatToParts where CLDR 48 has a space.",
    file: /\/formatZonedToParts\.test\.ts$/,
    test: /returns exact parts for ar-EG/,
  },
  {
    // Evidence, Mac WebKit 26.6 (macOS 27.0.1) against Node 26.12.1 (CLDR 48.0) and Chromium 153:
    // `new Intl.ListFormat("th-TH", { style: "long", type: "conjunction" }).format(["1 วัน", "2 ชั่วโมง", "30 นาที"])`
    // is "1 วัน 2 ชั่วโมง และ 30 นาที" on Mac WebKit and "1 วัน 2 ชั่วโมง และ30 นาที" on the other two. CLDR 48
    // th.xml's conjunction end pattern is `{0} และ{1}`, with no space after และ.
    id: "webkit-macos-th-list-and-space",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit puts a space after the Thai word และ in a list of three where CLDR 48's list pattern has none.",
    file: /\/formatDuration\.test\.ts$/,
    test: /renders P1DT2H30M for locale th-TH/,
  },
  {
    // Evidence, Mac WebKit 26.6 on the macos-26-arm64 runner (macOS 26.7.2): the pt-PT short weekday
    // list fails `expected [ Array(7) ] to deeply equal [ 'domingo', 'segunda', 'terça', …(4) ]`; the
    // runner's report does not print the names it got. Node 26.12.1 (CLDR 48.0) and Mac WebKit 26.6 on
    // macOS 27.0.1 return domingo, segunda, terça, quarta, quinta, sexta, sábado. On the runner the long
    // list passes and the short one fails (the narrow one is not reached), so this is the older macOS's
    // locale data.
    id: "webkit-macos-26-pt-pt-short-weekdays",
    legs: ["webkit-macos"],
    reason:
      "The Mac runner's macOS 26 locale data gives other short Portuguese (pt-PT) weekday names than CLDR 48's domingo, segunda, terça.",
    test: /getLocaleWeekdayNames returns 7 weekday names \(long\/short\/narrow\) for pt-PT/,
  },
  {
    // Evidence, Mac WebKit 26.6 against Node 26.12.1 (CLDR 48.0), 12-hour day periods: zh-CN and zh-TW at
    // 03:30 and 00:30 print "凌晨" where Node prints "上午" (zh.xml gregorian abbreviated am "上午", pm "下午");
    // he-IL prints "אח׳" for PM where Node prints "PM" (he.xml inherits root's `PM`); pt-PT prints "PM" where
    // Node prints "p.m." (pt_PT.xml am "a.m.", pm "p.m.").
    id: "webkit-macos-day-period-words",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit prints other day period words than CLDR 48 for zh-CN, zh-TW, he-IL and pt-PT: 凌晨 for the early morning, אח׳ for PM in Hebrew and PM for Portuguese.",
    file: /\/(getLocaleMeridiems|formatDateTime|formatZonedDateTime|formatTime)\.test\.ts$/,
    test: /getLocaleMeridiems (returns \[(上午, 下午|AM, PM|AM-label, PM-label)\] for (zh-CN|zh-TW|he-IL|pt-PT)|varies by locale)|for he-IL with options \{ (year: 'numeric'|hour: '2-digit'), .* to (03\.02\.2024, )?02:30:45 PM$|for (he-IL|pt-PT) with 12-hour day period|pt-PT with 12-hour day period/,
  },
  {
    // Evidence, Mac WebKit 26.6: `{ year: "numeric", month: "numeric", day: "numeric" }` in tr-TR prints
    // "3.02.2024" where Node 26.12.1 (CLDR 48.0) prints "03.02.2024". CLDR 48 tr.xml `<dateFormatItem
    // id="yMd">dd.MM.y</dateFormatItem>`.
    id: "webkit-macos-tr-day-padding",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit leaves the day of a numeric Turkish date without its leading zero where CLDR 48 has dd.MM.y.",
    file: /\/(formatDate|formatDateTime|formatZonedDateTime|formatDateToParts)\.test\.ts$/,
    test: /for tr-TR with options (\{ year: 'numeric'|year (numeric|2-digit), month numeric)|returns exact parts for tr-TR$/,
  },
  {
    // Evidence, Mac WebKit 26.6 against Node 26.12.1 (CLDR 48.0): `{ dateStyle: "full" }` for 2024-02-03 in
    // zh-CN prints "2024年2月3日 星期六" (a space before the weekday) and in ja-JP "2024年2月3日 土曜日"; Node
    // prints "2024年2月3日星期六" and "2024年2月3日土曜日". CLDR 48 zh.xml and ja.xml: full date pattern
    // `y年M月d日EEEE`, no space. The zh-CN zoned full/full row in formatZonedDateTime shows this cause and the
    // one of `webkit-macos-zh-time-zone-name-position`: Mac prints "2024年2月3日 星期六 中国标准时间14:30:45"
    // where Node prints "2024年2月3日星期六 中国标准时间 14:30:45".
    id: "webkit-macos-zh-ja-full-date-weekday-space",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit puts a space before the weekday of a full zh-CN or ja-JP date where CLDR 48 has none.",
    file: /\/(formatDate|formatDateTime|formatZonedDateTime)\.test\.ts$/,
    test: /for (zh-CN|ja-JP) with options (\{ dateStyle: 'full'|dateStyle full)/,
  },
  {
    // Evidence, Mac WebKit 26.6 against Node 26.12.1 (CLDR 48.0): zh-CN `{ dateStyle: "long", timeStyle:
    // "long", timeZone: "Asia/Shanghai" }` prints "2024年2月3日 GMT+814:30:45" (no space between the zone and
    // the time) where Node prints "2024年2月3日 GMT+8 14:30:45" (zh.xml time long `z HH:mm:ss`); zh-TW prints the
    // zone first ("GMT+8 下午2:30:45") where Node prints "下午2:30:45 [GMT+8]" (zh_Hant.xml time long
    // `Bh:mm:ss [z]`, full `Bh:mm:ss [zzzz]`). The zh-CN zoned full/full row in formatZonedDateTime also
    // shows the weekday space of `webkit-macos-zh-ja-full-date-weekday-space`: both causes are in its text.
    id: "webkit-macos-zh-time-zone-name-position",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit puts the time zone name of a Chinese long or full time in another place or with another spacing than CLDR 48.",
    file: /\/(formatZonedDateTime|formatZonedRange)\.test\.ts$/,
    test: /for zh-(CN|TW) with options \{ dateStyle: '(full|long)', timeStyle|for zh-TW with \{ (dateStyle: 'long'|hour: 'numeric')/,
  },
  {
    // Evidence, Mac WebKit 26.6 against Node 26.12.1 (CLDR 48.0): `{ dateStyle: "short" }` for 2024-02-03 in
    // ko-KR prints "2024. 2. 3." where Node prints "24. 2. 3.". CLDR 48 ko.xml short date `yy. M. d.`.
    id: "webkit-macos-ko-short-date-year",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit prints the year of a short ko-KR date in four digits where CLDR 48 has two.",
    file: /\/(formatDate|formatDateTime|formatZonedDateTime|formatDateRange|formatDateTimeRange|formatZonedRange)\.test\.ts$/,
    test: /\bko-KR\b.*(dateStyle: 'short'|dateStyle short)|ko-KR with \{ dateStyle: 'short'/,
  },
  {
    // Evidence, Mac WebKit 26.6 against Node 26.12.1 (ICU 78.3, CLDR 48.0): `{ year: "numeric", month: "long" }`
    // in ko-KR-u-ca-hebrew prints "AM 5784년 스밧월" where Node and Chromium print "AM 5784년 5월". CLDR 48 ko.xml
    // has no hebrew availableFormats; root.xml aliases them to the generic calendar, whose `yyyyMMMM` is
    // `G y년 M월` (a numeric month). Apple's ICU data for ko has generic `yyyyMMMM` `G y년 MMMM` and hebrew format
    // wide month 5 `스밧월` where CLDR has `스밧`.
    id: "webkit-macos-ko-hebrew-year-month",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit uses Apple's own ICU data for ko, which writes a Hebrew year and month with the month name where CLDR 48 has the month number (G y년 M월).",
    test: /in ko-KR-u-ca-hebrew with \{ year: 'numeric', month: 'long' \}/,
  },
  {
    // Evidence, Mac WebKit 26.6 against Node 26.12.1 (CLDR 48.0): zh-TW relative times print "30分鐘前"
    // where Node prints "30 分鐘前" (zh_Hant.xml minute relativeTimePattern past `{0} 分鐘前`, with a space);
    // zh-TW and ja-JP durations print "1天、2小時和30分鐘" and "1日、2時間、30分" where Node prints "1 天、2 小時和30 分鐘"
    // and "1 日、2 時間、30 分"; he-IL prints "יום אחד" where Node prints "1 יום" (he.xml duration-day one
    // `{0} יום`); tr-TR prints a narrow no-break space "1 gün" (U+202F) where Node prints "1 gün".
    id: "webkit-macos-unit-spacing-and-words",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit spaces relative times and durations differently from CLDR 48 in zh-TW, ja-JP and tr-TR, and writes one day in Hebrew as יום אחד where CLDR 48 has 1 יום.",
    file: /\/(formatDuration|formatRelativeDate|formatRelativeDateTime|formatRelativeTime|formatRelativeUtc|formatRelativeUnix|formatRelativeZoned)\.test\.ts$/,
    test: /for zh-TW|for locale (zh-TW|ja-JP|he-IL|tr-TR)/,
  },
  {
    // Evidence, Mac WebKit 26.6 on the macos-26-arm64 runner from image 20261117 (macOS 26.7.2, Apple's
    // libicucore 78.1), both engines: Europe/London in winter, en-GB, `{ dateStyle: "long", timeStyle:
    // "long" }` prints "3 February 2024 at 14:30:45 GMT+0" for "… GMT", and the D16 range with
    // `timeZoneName: "long"` prints "28/03/2026, 12:00 GMT+00:00 - …" for "… Greenwich Mean Time - …"; the
    // full/full row differs at the zone name too. The runner's previous image (20261102), macOS 27.0.1 and
    // Node 26.12.1 (ICU 78.3, CLDR 48.0) print "GMT" and "Greenwich Mean Time", the names of CLDR's GMT
    // metazone.
    id: "webkit-macos-london-zone-name-as-offset",
    legs: ["webkit-macos"],
    reason:
      "The Mac runner names Europe/London's winter time in en-GB by its offset (GMT+0, GMT+00:00) where CLDR 48 has GMT and Greenwich Mean Time.",
    file: /\/(formatZonedDateTime|formatZonedRangeBranches)\.test\.ts$/,
    test: /\[Europe\/London\] for en-GB with options \{ dateStyle: '(full|long)', timeStyle: '(full|long)' \}|D16 alone writes each endpoint's long zone name/,
  },
  {
    // Evidence, Mac WebKit 26.6 (macOS 27.0.1) against Node 26.15.0:
    // `new Intl.DateTimeFormat("bn-BD").resolvedOptions().numberingSystem` is "latn" on Mac WebKit and "beng" in
    // Node, so 2024-02-03 as `{ dateStyle: "long" }` prints "3 ফেব্রুয়ারি, 2024" where Node prints "৩ ফেব্রুয়ারি, ২০২৪";
    // the words are the same, and `bn-BD-u-nu-beng` gives the Bengali digits on both. `bn`, `bn-IN` and `mr-IN`
    // also resolve to "latn" there. The parsers read a locale's own digits, so they return "" for text in
    // Bengali digits. CLDR 48 bn.xml gives `defaultNumberingSystem` beng.
    id: "webkit-macos-bn-bd-latin-digits",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit uses Latin digits by default for Bangla (bn-BD), where CLDR 48 uses Bengali digits: formatted text prints Latin digits and the parsers do not read Bengali ones.",
    // The files are those whose bn-BD rows failed on this digit default; the other bn-BD rows pass there.
    file: /\/(formatCalendar|formatCalendarUnix|formatCalendarUtc|formatCalendarZoned|formatDate|formatDateRange|formatDateTime|formatDateTimeRange|formatDuration|formatMonthDay|formatRelativeDate|formatRelativeDateTime|formatRelativeTime|formatRelativeUnix|formatRelativeUtc|formatRelativeZoned|formatTime|formatUnix|formatYearMonth|formatZonedDateTime|formatZonedRange|formatZonedToParts|parseDateTimeWithPattern|parseDateWithPattern|parseTimeWithPattern)\.test\.ts$/,
    test: /^(?=.*\bbn-BD\b)(?=.*[০-৯])|^formatDuration renders P1DT2H30M for locale bn-BD$|^formatZonedRange formats valid zoned datetime range for bn-BD with |^formatZonedToParts .* returns exact parts for bn-BD$/,
  },
  {
    // Evidence, Mac WebKit 26.6 (macOS 27.0.1) against Node 26.15.0: the `weekend` of
    // `new Intl.Locale("bn-BD").getWeekInfo()` is [5, 6] (Friday and Saturday) on Mac WebKit and [6, 7] in
    // Node. Friday and Saturday is Bangladesh's weekend, so the host is right and the matrix rows state the
    // answer of the other engines. Reported as CLDR-19917.
    id: "webkit-macos-bn-bd-weekend",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit gives Friday and Saturday as the bn-BD weekend, where CLDR 48 gives Saturday and Sunday (CLDR-19917).",
    file: /\/(getLocaleWeekendDays|isWeekend|isZonedWeekend)\.test\.ts$/,
    test: /^(getLocaleWeekendDays returns expected weekend days for locale|isWeekend returns (false for Friday 2024-02-02|true for Sunday 2024-02-04) in|isZonedWeekend returns false for Friday 2024-02-02T10:00:00\+06:00\[Asia\/Dhaka\] in) bn-BD$/,
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright), both engines, against Node 26 (ICU 78.3, CLDR 48):
    // `P1DT2H30M` in the narrow style is `1h, 2j dan 30m` in ms-MY (Node `1 h, 2 j dan 30 min`) and
    // `1 hr, 2 j, dan 30m` in id-ID (Node `1 hr, 2 j, dan 30 mnt`); and the numeric month-day and
    // year-month of ms-MY are `25/12` and `10/2026` (Node `25-12` and `10-2026`). Every other ms-MY and
    // id-ID row passes there, and Chromium 153.0.8010.12 passes them all.
    id: "webkit-macos-malay-indonesian-patterns",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit's locale data has other narrow duration units for Malay (ms-MY) and Indonesian (id-ID) than CLDR 48, and writes Malay numeric month-days and year-months with a slash instead of a hyphen.",
    file: /\/(formatDuration|formatMonthDay|formatYearMonth)\.test\.ts$/,
    test: /^formatDuration renders P1DT2H30M in the narrow style for locale (ms-MY|id-ID)$|^formatMonthDay formats --12-25 for ms-MY as |^formatYearMonth formats 2026-10 for ms-MY as /,
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines, hi-IN, against Node 26.12.1
    // (CLDR 48.0): the day period is a Hindi word before the time (`दोप॰ 2:30:45`, `रात 12:00`; Node `2:30:45 pm`,
    // `12:00 am`), so a time range repeats it (`दोप॰ 2:30 - शाम 4:46`; Node `2:30-4:46 pm`); a full or long date
    // is joined to its time by a comma (`3 फ़रवरी 2024, दोप॰ 2:30:45`; Node `3 फ़रवरी 2024 को 2:30:45 pm बजे`);
    // a list has no comma before `और` (`1 दिन, 2 घंटे और 30 मिनट`); tomorrow is `आने वाला कल` (Node `कल`); and
    // October is `अक्तूबर` (Node `अक्टूबर`), so text with Node's words does not parse (`''`). Every other hi-IN
    // row passes there. Chromium 153.0.8010.12 passes all but the zone city name, which
    // `browser-zone-city-names` covers.
    id: "webkit-macos-hindi-patterns",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit's Hindi (hi-IN) data has other day periods, date-time connector, list pattern, word for tomorrow and spelling of October than CLDR 48, so formatted text differs and the CLDR 48 text does not parse.",
    file: /\/(formatCalendar|formatCalendarUnix|formatCalendarUtc|formatCalendarZoned|formatDateTime|formatDateTimeRange|formatDuration|formatRelativeDate|formatTime|formatUnix|formatZonedDateTime|formatZonedRange|formatZonedToParts|getLocaleMeridiems|parseDateWithPattern|parseTimeWithPattern|parseYearMonthWithPattern)\.test\.ts$/,
    test: /^formatDuration renders P1DT2H30M for locale hi-IN$|^formatCalendar(?:Unix|Utc|Zoned)? locale matrix formats tomorrow for hi-IN as |^formatCalendar locale matrix beyond-threshold absolute fallback for hi-IN as |^formatCalendar connector is locale-native, not hardcoded English hi-IN's connector |^formatDateTime formats valid datetime \S+ for hi-IN with options .* pm(?: बजे)?$|^formatZonedDateTime formats valid zoned datetime \S+ for hi-IN with options .* pm(?: IST| भार…)?(?: बजे)?$|^formatDateTimeRange formats a valid datetime range for locale hi-IN with options .* pm$|^formatZonedRange formats valid zoned datetime range for hi-IN with \{ (?:dateStyle: 'long', timeStyle: 'long'|dateStyle: 'short', …\(1\)|hour: 'numeric', …\(2\)) \}$|^formatZonedToParts locale matrix — dateStyle\/timeStyle returns exact parts for hi-IN$|^formatTime formats valid time \S+ for hi-IN with options .* pm$|^formatRelativeDate formats 2024-03-16 for hi-IN |^formatUnix locale coverage — medium\/short \(UTC\) formats for hi-IN as |^getLocaleMeridiems returns \[am, pm\] for hi-IN$|^parseDateWithPattern .* reads 3 अक्टूबर, 2024 against d MMMM, yyyy in hi-IN as |^parseTimeWithPattern .* reads 02:30 (?:am|pm) against hh:mm a in hi-IN as |^parseYearMonthWithPattern .* reads the (?:long|short) October '[^']+' against 'MMMM? yyyy' in 'hi-IN'$/,
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines, gu-IN, against
    // Node 26.15.0 (ICU 78.3, CLDR 48.0): a full date puts the weekday last (`3 ફેબ્રુઆરી, 2024, શનિવાર`
    // for `શનિવાર, 3 ફેબ્રુઆરી, 2024`), the hour with the day period has one digit (`2:30 PM` for
    // `02:30 PM`), short and numeric dates pad the day and month (`03/02/24` for `3/2/24`, `10-26` for
    // `10/26` as a short year and month), and short month names are cut and end in `૰` (`ફેબ૰` for
    // `ફેબ્રુ`, `ડિસ૰` for `ડિસે`), so CLDR 48 short names do not parse (`''`). Every other gu-IN row
    // passes there.
    id: "webkit-macos-gujarati-patterns",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit's Gujarati (gu-IN) data has other date and time patterns and short month names than CLDR 48, so formatted text differs and the CLDR 48 short names do not parse.",
    file: /\/(formatCalendar|formatCalendarUnix|formatCalendarUtc|formatCalendarZoned|formatDate|formatDateTime|formatDateTimeRange|formatMonthDay|formatTime|formatUnix|formatYearMonth|formatZonedDateTime|formatZonedRange|formatZonedToParts|getLocaleMonthNames|parseDateWithPattern|parseMonthDayWithPattern|parseYearMonthWithPattern)\.test\.ts$/,
    test: /^formatCalendar(?:Unix|Utc|Zoned)? locale matrix formats tomorrow for gu-IN as |^formatCalendar locale matrix beyond-threshold absolute fallback for gu-IN as |^formatDate formats valid date \S+ for gu-IN with options (?:dateStyle (?:full|medium|short) |year (?:numeric|2-digit), month (?:short|numeric), )|^format(?:Zoned)?DateTime formats valid (?:zoned )?datetime \S+ for gu-IN with options .* to (?:શનિવાર, |3 ફેબ્રુ, |3 ફેબ્રુઆરી, 2024 02:|3\/2\/)|^formatDateTimeRange formats a valid datetime range for locale gu-IN with options \{ dateStyle: 'short', …\(1\) \} |^formatZonedRange formats valid zoned datetime range for gu-IN with \{ (?:dateStyle: 'long', timeStyle: 'long'|dateStyle: 'short', …\(1\)) \}$|^formatZonedToParts locale matrix — dateStyle\/timeStyle returns exact parts for gu-IN$|^formatTime formats valid time \S+ for gu-IN with options \{ timeStyle: |^formatMonthDay formats --12-25 for gu-IN as |^formatYearMonth formats 2026-10 for gu-IN as |^formatUnix locale coverage — medium\/short \(UTC\) formats for gu-IN as |^getLocaleMonthNames returns 12 Gregorian month names \(long\/short\/narrow\) for gu-IN$|^parseDateWithPattern .* reads 3 ડિસે, 2024 against d MMM, yyyy in gu-IN as |^parseMonthDayWithPattern .* reads the short December '[^']+' against 'd MMM' in 'gu-IN'$|^parseYearMonthWithPattern .* reads the short October '[^']+' against 'MMM yyyy' in 'gu-IN'$/,
  },
  {
    // Evidence, CI run 50014980949, both engines, zh and ja rows: Linux WebKit 26.6 and
    // Mac WebKit 26.6 on macOS 26.7.3 print the day of a chinese or dangi date in Latin digits
    // (`2017丁酉年二月1星期日`, `丁酉年二月1日 10:30`) where Node 26.12.1 (ICU 78.3, CLDR 48) prints the traditional
    // numeral (`2017丁酉年二月初一星期日`, `丁酉年二月一日 10:30`). GMT prints the host's words: the locale matrix
    // of the same file compares the same dates in zh-CN and ja-JP with the host's own text and passes. Two
    // more causes show in the same rows: the zh range joiner is `-` where Node has ` - `, and Mac ja has the
    // space before the weekday of `webkit-macos-zh-ja-full-date-weekday-space`. Mac WebKit 26.6 on
    // macOS 27.0.1 prints the zh numerals as Node does, and still fails the ja rows.
    id: "webkit-lunisolar-day-numerals",
    legs: ["webkit", "webkit-macos"],
    reason:
      "WebKit's locale data prints the day of a Chinese or Japanese chinese-calendar or dangi date in Latin digits where CLDR 48 has the traditional numeral.",
    file: /\/test\/lunisolarText\.test\.ts$/,
    test: /\b(?:zh-u-ca-(?:chinese|dangi) (?:as|are|join to|falls back to two dates:)|ja-u-ca-(?:chinese|dangi) (?:as|are)) '/,
  },
  {
    // Evidence, Linux WebKit 26.6, CI run 50014980949, both engines: a time beside a chinese or dangi date in
    // ko prints `정유년 2월 1일 AM 10:30` where Node 26.12.1 (ICU 78.3, CLDR 48) and Mac WebKit 26.6 print
    // `정유년 2월 1일 오전 10:30`. The ko rows with no time of day pass, and so does the locale matrix, which
    // compares ko-KR dates and times with the host's own text.
    id: "webkit-ko-lunisolar-day-period",
    legs: ["webkit"],
    reason:
      "Linux WebKit prints the day period beside a Korean chinese-calendar or dangi date as AM where CLDR 48 has 오전.",
    file: /\/test\/lunisolarText\.test\.ts$/,
    test: /\bko-u-ca-(?:chinese|dangi) (?:are|falls back to two dates:) '.*오전/,
  },
];

/** The pseudo test name a file that failed to load counts as. */
const FILE_DID_NOT_LOAD = "(file did not load)";

/**
 * The pseudo test name a file counts as when Vitest marks the file failed but no test in it failed:
 * a `beforeAll` or `afterAll` hook threw, or a test left an error behind.
 */
const FILE_FAILED = "(file failed)";

/** The pseudo file and test an error no test caught counts as. */
const VITEST_FILE = "(vitest)";
const UNHANDLED_ERROR = "(unhandled error)";

const HOOK_SKIPPED = "did not run natively (skipped by a failed hook)";

const FILE_FAILED_MESSAGE =
  "The file failed without a failed test: a hook threw or an error was left unhandled. See the Vitest report.";

/**
 * @typedef {{ file: string, test: string, message: string }} Failure
 * @typedef {{ file: string, test: string, defect: string }} TaggedFailure
 * @typedef {{ kind: "divergence", file: string, test: string, defect: string, upstream: string | null }
 *   | { kind: "host", group: string, reason: string }} StaleTag
 * @typedef {{
 *   counts: { files: number, tests: number, passed: number, skipped: number, tagged: number, untagged: number,
 *             hostTagged: number, hostUntagged: number, controlOnly: number, staleTags: number },
 *   tagged: TaggedFailure[], untagged: Failure[],
 *   hostTagged: { group: string, count: number, reason: string }[], hostUntagged: Failure[],
 *   controlOnly: Failure[], staleTags: StaleTag[],
 * }} Classification
 */

/**
 * A failure message up to its stack, so an issue shows the assertion and not the paths of the
 * machine that ran it. A frame is `    at ...` (V8) or `name@url:line:column` (Firefox, Safari);
 * a Firefox stack carries no message line, so its first frame can start the text.
 * @param {string} message
 */
function withoutStack(message) {
  return message.split(/\n\s+at |(?:^|\n)[^\s@]*@\S+:\d+:\d+/)[0].trim();
}

/**
 * A Vitest JSON report with the captured messages put back where a failed test's stack has none.
 * Firefox's `failureMessages[0]` is the stack alone; the reporter's `{ file, fullName, message }`
 * records (`native-suite-reporter.mjs`) carry the `Name: message` line. A record that already
 * starts with its message is left as it was.
 * @param {any} report
 * @param {ReadonlyArray<{ file: string, fullName: string, message: string }>} messages
 * @returns {any}
 */
export function withFailureMessages(report, messages) {
  const byTest = new Map(
    messages.map((m) => [`${m.file}\0${m.fullName}`, m.message]),
  );
  return {
    ...report,
    testResults: (report?.testResults ?? []).map(
      (/** @type {any} */ suite) => ({
        ...suite,
        assertionResults: (suite.assertionResults ?? []).map(
          (/** @type {any} */ r) => {
            const message = byTest.get(`${suite.name}\0${r.fullName}`);
            const first = String((r.failureMessages ?? [])[0] ?? "");
            if (
              r.status !== "failed" ||
              message === undefined ||
              first.startsWith(message)
            )
              return r;
            return {
              ...r,
              failureMessages: [
                `${message}\n${first}`,
                ...(r.failureMessages ?? []).slice(1),
              ],
            };
          },
        ),
      }),
    ),
  };
}

/** What a failed test shows when its report holds a stack and no message. */
const STACK_ONLY_MESSAGE = "(the report holds a stack and no message)";

/**
 * @typedef {{ file: string, test: string, n: number, passed: number, skipped: number,
 *             failed: boolean, message: string }} Entry
 */

/**
 * @typedef {(file: string, test: string, status: "passed" | "failed" | "skipped", message: string,
 *   key?: string, hookSkipped?: boolean) => void} AddTest
 */

/**
 * An `add` that merges the tests sharing a key into `out`.
 * @param {Map<string, Entry>} out
 * @returns {AddTest}
 */
function tallyInto(out) {
  return (file, test, status, message, key = "", hookSkipped = false) => {
    const id = `${file} > ${test}${key}`;
    const e = out.get(id) ?? {
      file,
      test,
      n: 0,
      passed: 0,
      skipped: 0,
      failed: false,
      message: "",
    };
    e.n += 1;
    if (status === "passed") e.passed += 1;
    else if (status === "skipped") e.skipped += 1;
    if ((status === "failed" || hookSkipped) && !e.failed) {
      e.failed = true;
      e.message = message;
    }
    out.set(id, e);
  };
}

/** @param {string} name  a suite's path, absolute or not */
function packageRelative(name) {
  const at = name.lastIndexOf("packages/gmt/");
  return at === -1 ? name : name.slice(at + "packages/gmt/".length);
}

/** @param {string} status  a Vitest assertion status */
function testStatus(status) {
  return status === "passed" || status === "failed" ? status : "skipped";
}

/**
 * The message of a failed test: Vitest's first failure message without its stack. A stack-only
 * entry (Firefox) leaves nothing, which reads as the stated placeholder; a passing test has none.
 * @param {any} r  the assertion result
 */
function failureText(r) {
  const text = withoutStack(String((r.failureMessages ?? [])[0] ?? ""));
  return text === "" && r.status === "failed" ? STACK_ONLY_MESSAGE : text;
}

/**
 * Adds one test of a suite. Vitest skips the tests a failed hook leaves unrun: a failure, not a
 * skip.
 * @param {AddTest} add
 * @param {string} file
 * @param {boolean} fileFailed
 * @param {string} message  the suite's message
 * @param {any} r  the assertion result
 */
function addAssertion(add, file, fileFailed, message, r) {
  const test = String(r.fullName ?? r.title ?? "");
  if (r.status === "skipped" && fileFailed) {
    const detail = message === "" ? "" : `: ${message}`;
    add(file, test, "skipped", `${HOOK_SKIPPED}${detail}`, "", true);
    return;
  }
  add(file, test, testStatus(r.status), failureText(r));
}

/**
 * A failed file gets its own row when it carries a message (a hook threw, even beside failing
 * tests; an ordinary test failure leaves the file's message empty), or when no test of it failed
 * or was left unrun, so nothing else says why the file failed.
 * @param {AddTest} add
 * @param {string} file
 * @param {string} message
 * @param {any[]} results
 */
function addFileRow(add, file, message, results) {
  const explained = results.some((r) =>
    ["failed", "skipped"].includes(r.status),
  );
  if (message === "" && explained) return;
  add(
    file,
    results.length === 0 ? FILE_DID_NOT_LOAD : FILE_FAILED,
    "failed",
    message === "" && results.length > 0 ? FILE_FAILED_MESSAGE : message,
  );
}

/**
 * Every test of a parsed Vitest JSON report, keyed `<file> > <fullName>`, with the tests that share
 * a key merged: the key failed when any test under it failed (keeping that test's message), and
 * counts the tests under it. The file is made package-relative (everything up to `packages/gmt/`
 * is dropped).
 *
 * A file Vitest marks failed with no failed test in it is one failed test, `(file did not load)`
 * when it has no test results at all and `(file failed)` otherwise, carrying the file's message.
 *
 * @param {any} report
 * @param {ReadonlyArray<{ message: string }>} [errors]  the run's unhandled errors, each one a
 *   failed `(unhandled error)` told apart by its message
 * @returns {Map<string, Entry>}
 */
function testsOf(report, errors = []) {
  /** @type {Map<string, Entry>} */
  const out = new Map();
  const add = tallyInto(out);
  for (const suite of report?.testResults ?? []) addSuite(add, suite);
  for (const e of errors) {
    const message = withoutStack(String(e.message ?? ""));
    add(VITEST_FILE, UNHANDLED_ERROR, "failed", message, `: ${message}`);
  }
  return out;
}

/**
 * @param {AddTest} add
 * @param {any} suite  one file of a Vitest JSON report
 */
function addSuite(add, suite) {
  const file = packageRelative(String(suite.name ?? ""));
  const results = suite.assertionResults ?? [];
  const fileFailed = suite.status === "failed";
  const message = withoutStack(String(suite.message ?? ""));
  for (const r of results) addAssertion(add, file, fileFailed, message, r);
  if (fileFailed) addFileRow(add, file, message, results);
}

/** @param {RegExp | undefined} pattern @param {string} text */
function matches(pattern, text) {
  if (!pattern) return true;
  pattern.lastIndex = 0;
  return pattern.test(text);
}

/**
 * The tags that matched nothing.
 * @param {ReadonlyArray<typeof KNOWN_NATIVE_FAILURES[number]>} rows
 * @param {Set<unknown>} usedRows
 * @param {ReadonlyArray<typeof KNOWN_HOST_FAILURES[number]>} groups
 * @param {Map<string, number>} hostCounts
 * @returns {StaleTag[]}
 */
function staleTagsOf(rows, usedRows, groups, hostCounts) {
  return [
    ...rows
      .filter((r) => !usedRows.has(r))
      .map((r) => ({
        kind: /** @type {const} */ ("divergence"),
        file: r.file,
        test: r.test,
        defect: r.defect,
        upstream: r.upstream,
      })),
    ...groups
      .filter((g) => !hostCounts.has(g.id))
      .map((g) => ({
        kind: /** @type {const} */ ("host"),
        group: g.id,
        reason: g.reason,
      })),
  ];
}

/**
 * Sorts every failing test of the native pass by the control pass (the polyfill, same runtime),
 * then lists the tests that failed on the control alone. Pure: parsed Vitest JSON reports in,
 * lists out. A test absent from the control counts as passing there, and one absent from the
 * native pass as passing natively, so a control failure is never lost. A divergence is never
 * matched against host groups, and a host failure never against divergence rows.
 *
 * @param {any} nativeResults  Vitest JSON report of the native pass
 * @param {any} controlResults  Vitest JSON report of the control (polyfill) pass
 * @param {Leg} leg
 * @param {ReadonlyArray<typeof KNOWN_NATIVE_FAILURES[number]>} divergenceRows
 * @param {ReadonlyArray<typeof KNOWN_HOST_FAILURES[number]>} hostGroups
 * @param {ReadonlyArray<{ message: string }>} [nativeErrors]  unhandled errors of the native pass
 * @param {ReadonlyArray<{ message: string }>} [controlErrors]  unhandled errors of the control pass
 * @returns {Classification}
 */
export function classify(
  nativeResults,
  controlResults,
  leg,
  divergenceRows,
  hostGroups,
  nativeErrors = [],
  controlErrors = [],
) {
  const native = testsOf(nativeResults, nativeErrors);
  const control = testsOf(controlResults, controlErrors);
  const rows = divergenceRows.filter((r) => r.legs.includes(leg));
  const groups = hostGroups.filter((g) => g.legs.includes(leg));

  /** @type {TaggedFailure[]} */
  const tagged = [];
  /** @type {Failure[]} */
  const untagged = [];
  /** @type {Failure[]} */
  const hostUntagged = [];
  /** @type {Map<string, number>} */
  const hostCounts = new Map();
  const usedRows = new Set();
  let hostTaggedTests = 0;
  let passed = 0;
  let skipped = 0;
  let tests = 0;

  /** @param {Entry} t  a test that failed natively and not on the control */
  const sortDivergence = ({ file, test, message }) => {
    const row = rows.find((r) => r.file === file && r.test === test);
    if (row) {
      usedRows.add(row);
      tagged.push({ file, test, defect: row.defect });
    } else {
      untagged.push({ file, test, message });
    }
  };
  /** @param {Entry} t  a test that failed natively and on the control */
  const sortHostFailure = ({ file, test, message }) => {
    const hit = groups.filter(
      (g) => matches(g.file, file) && matches(g.test, test),
    );
    if (hit.length === 0) {
      hostUntagged.push({ file, test, message });
      return;
    }
    hostTaggedTests += 1;
    for (const g of hit) hostCounts.set(g.id, (hostCounts.get(g.id) ?? 0) + 1);
  };

  for (const [id, t] of native) {
    tests += t.n;
    passed += t.passed;
    skipped += t.skipped;
    if (!t.failed) continue;
    if (control.get(id)?.failed === true) sortHostFailure(t);
    else sortDivergence(t);
  }
  /** @type {Failure[]} */
  const controlOnly = [...control]
    .filter(([id, t]) => t.failed && native.get(id)?.failed !== true)
    .map(([, { file, test, message }]) => ({ file, test, message }));

  const staleTags = staleTagsOf(rows, usedRows, groups, hostCounts);
  const hostTagged = groups
    .filter((g) => hostCounts.has(g.id))
    .map((g) => ({
      group: g.id,
      count: hostCounts.get(g.id) ?? 0,
      reason: g.reason,
    }));

  return {
    counts: {
      files: new Set([...native.values()].map((t) => t.file)).size,
      tests,
      passed,
      skipped,
      tagged: tagged.length,
      untagged: untagged.length,
      hostTagged: hostTaggedTests,
      hostUntagged: hostUntagged.length,
      controlOnly: controlOnly.length,
      staleTags: staleTags.length,
    },
    tagged,
    untagged,
    hostTagged,
    hostUntagged,
    controlOnly,
    staleTags,
  };
}
