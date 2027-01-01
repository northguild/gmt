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
 *   setup is the cause, not Temporal. One group per cause, matched by pattern. A runtime with a
 *   newer CLDR than Node's is grouped here; the tests keep the text of the CLDR that Node has.
 *
 * `TAGGED_MISMATCHES` in `scripts/temporal-compat.mjs` keys oracle rows and cannot key a test, so
 * these lists are separate. A defect behind both names the same `defect` anchor in both.
 *
 * A test that fails on the control and not natively is control-only, and no list tags it. GMT
 * ships the polyfill, and in each runtime the polyfill and the native engine read the same locale
 * and time zone data, so a control-only failure is a wrong answer GMT gives that runtime's users:
 * fix it in GMT (a temporalCompat workaround for a polyfill defect), never tag it.
 */

/** @typedef {"node" | "chromium" | "firefox" | "webkit" | "webkit-macos" | "node-next" | "bun"} Leg */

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
const WEBKIT_338044 = "https://bugs.webkit.org/show_bug.cgi?id=338044";
const WEBKIT_338090 = "https://bugs.webkit.org/show_bug.cgi?id=338090";
const WEBKIT_338092 = "https://bugs.webkit.org/show_bug.cgi?id=338092";
const WEBKIT_338095 = "https://bugs.webkit.org/show_bug.cgi?id=338095";
const D4_ANCHOR = "c-non-iso-calendars-port-and-release-request";
const ICU_23007 = "https://unicode-org.atlassian.net/browse/ICU-23007";
const AH_ANCHOR =
  "ah-webkit-throws-comparing-durations-when-the-days-go-past-the-date-range-webkit-only-engine";
const AI_ANCHOR =
  "ai-webkit-throws-rounding-from-a-zoned-origin-behind-utc-near-the-first-instant-webkit-only-engine";
const AL_ANCHOR =
  "al-javascriptcore-reads-1-tevet-of-hebrew-year-0-as-30-kislev-webkit-and-bun-engine";
const AJ_ANCHOR =
  "aj-webkit-counts-hebrew-and-islamic-months-one-at-a-time-webkit-only-engine";

/**
 * One test that fails natively and passes on the polyfill, for a known defect. `file` is
 * package-relative (`src/zoned/calculate/roundZoned.test.ts`); `test` is the Vitest `fullName`
 * exactly; `defect` is the heading anchor of the defect's record under
 * `context/domination/polyfill-bugs/`; `upstream` is the filed report's URL, or
 * `null` until one is filed.
 *
 * The 8 tests that fail on Node 26, Node 27 alpha and Chromium 153 (V8 on `temporal_rs`) and pass
 * on the polyfill are M (`temporal_rs` reads `islamic` as a calendar, boa-dev/temporal#529). The 14 tests
 * that fail on Firefox 155 (SpiderMonkey) and pass on the
 * polyfill are P: SpiderMonkey accepts a zoned string whose local date is -271821-04-19, where the
 * spec refuses it (Bugzilla 1998020). 111 tests fail on WebKit 26.6 (JavaScriptCore) and pass on
 * the polyfill, on both WebKit legs. They are S (six: JavaScriptCore adds a year to Dhu al-Hijjah 30 of a year before the Hijra as
 * 13 months) and T (one: it throws adding a year to the last day of Chaitra in a far-past Indian year);
 * both fail on Playwright's Linux build and on the Mac build, so the rows name both WebKit legs. S is filed
 * as WebKit 331725 and T as WebKit 331726; the ICU causes behind them are ICU-23626 and ICU-23627.
 * Two are AE, on both WebKit legs: ICU4C 75 or later (Apple's libicucore, and Ubuntu 26.04's ICU 78.2
 * under the Linux build) counts every Persian year before year 0 as a leap year, so adding a month to day 30
 * of Bahman, or subtracting one from day 30 of Farvardin, in a year before year 0 throws. Both are filed as
 * ICU-23609. Seventy-seven are D4 (§ C): ICU4C puts Hebrew years 0 and earlier a day off, and JavaScriptCore reads
 * the Hebrew calendar from ICU4C (ICU-23007). Eight are AH (`Duration.compare` throws when the days go past the
 * date range), twelve are AI (it throws rounding from a zoned origin behind UTC near the first instant) and three
 * are AJ (it counts Hebrew months one at a time, so a difference over the whole range is too slow). AH is filed as
 * WebKit 338092, AI as WebKit 338095 and AJ as WebKit 338090.
 * Evidence: the records.
 * Bun 1.5.0 is JavaScriptCore too and fails 24 of those rows, which also name the `bun` leg: T, AH, AI and AJ.
 * AL is JavaScriptCore's workaround for ICU's Hebrew year 0, which makes -003761-11-17 wrong on every ICU. It has
 * two rows on both WebKit legs, that day's text, and one on `bun`: the -003761-11-16 round trip that WebKit fails for
 * D4, and that Bun's ICU 79.1 would pass without the workaround. Filed as WebKit 338044.
 * Goose Bay day rounding is not here: Node 26.14.0 and later round it as test262 says, and CI's Node leg runs a
 * later 26.x. Node 26.10.0 to 26.13.1 throw; the repo pins `devEngines.runtime` to ^26.14.0.
 *
 * @type {ReadonlyArray<{ file: string, test: string, legs: Leg[], defect: string, upstream: string | null }>}
 */
export const KNOWN_NATIVE_FAILURES = [
  {
    file: "src/zoned/validate/isValidCalendarZonedDateTime.test.ts",
    test: "isValidCalendarZonedDateTime returns false for the unsupported calendar id islamic in 2024-01-10T12:00:00+00:00[UTC][u-ca=isl… (not in the proposal's calendar table)",
    legs: ["node", "chromium", "node-next"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/internal/calendarDateString.test.ts",
    test: "parseCalendarDateValue throws for 2024-10-03[u-ca=islamic] (not in the proposal's calendar table)",
    legs: ["node", "chromium", "node-next"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/validate/isValidCalendarDate.test.ts",
    test: "isValidCalendarDate returns false for the unsupported calendar id in 2024-10-03[u-ca=islamic] (not in the proposal's calendar table)",
    legs: ["node", "chromium", "node-next"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseDayFromCalendarDate.test.ts",
    test: "parseDayFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium", "node-next"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseEraFromCalendarDate.test.ts",
    test: "parseEraFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium", "node-next"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseEraYearFromCalendarDate.test.ts",
    test: "parseEraYearFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium", "node-next"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseMonthCodeFromCalendarDate.test.ts",
    test: "parseMonthCodeFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium", "node-next"],
    defect: M_ANCHOR,
    upstream: BOA_529,
  },
  {
    file: "src/plain/parse/parseYearFromCalendarDate.test.ts",
    test: "parseYearFromCalendarDate returns '' for '2024-03-20[u-ca=islamic]'",
    legs: ["node", "chromium", "node-next"],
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
    legs: ["webkit", "webkit-macos", "bun"],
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
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares P1Y104249991008D with P1D relative to 2000-01-01 as 1 (366 days of P1Y bring the days to the m…)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19 as -1 (the day before the first date is never …)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19[u-ca=gregory] as -1 (a calendar-annotated first date)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19T00:00[u-ca=gregory] as -1 (a calendar-annotated first date-time dr…)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1D with P1W relative to -271821-04-19[u-ca=iso8601] as -1 (an iso8601-annotated first date)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares P1M with P400D relative to +275760-08-13 as -1 (P1M ends on the last date)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/compare/compareDurations.test.ts",
    test: "compareDurations with a plain relativeTo and a day or time amount past the range compares -P1W with P1D relative to +275760-09-13 as -1 (the day after the last date is never re…)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AH_ANCHOR,
    upstream: WEBKIT_338092,
  },
  {
    file: "src/duration/calculate/totalDuration.test.ts",
    test: "totalDuration relative to the first days of the range totals -PT49H as -2.0416666666666665 days relative to -271821-04-22T19:03:58-04:56[America/Ne…",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/duration/calculate/totalDuration.test.ts",
    test: "totalDuration relative to the first days of the range totals -PT49H as -2.0416666666666665 days relative to -271821-04-22T13:28:34-10:31[Pacific/Ho…",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/internal/zonedWallClockDifference.test.ts",
    test: "durationTotal at the range limits totals -PT49H in day relative to -8639999740800000000000n in America/New_York as -2.0416666666666665 (polyfill throws)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/unix/format/formatRelativeUnix.test.ts",
    test: "formatRelativeUnix months in the first month of the range formats min + 5d against min + 30d at local 20:00 in America/New_York with floor as last month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/unix/format/formatRelativeUnix.test.ts",
    test: "formatRelativeUnix months in the first month of the range formats min + 5d against min + 30d at local 20:00 in America/New_York with ceil as this month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/unix/format/formatRelativeUnix.test.ts",
    test: "formatRelativeUnix months in the first month of the range formats min + 5d against min + 30d at local 20:00 in Pacific/Honolulu with floor as last month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/utc/format/formatRelativeUtc.test.ts",
    test: "formatRelativeUtc months in the first month of the range formats -271821-04-25T00:56:02Z against -271821-05-20T00:56:02Z in America/New_York with floor as last month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/utc/format/formatRelativeUtc.test.ts",
    test: "formatRelativeUtc months in the first month of the range formats -271821-04-25T00:56:02Z against -271821-05-20T00:56:02Z in America/New_York with ceil as this month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/utc/format/formatRelativeUtc.test.ts",
    test: "formatRelativeUtc months in the first month of the range formats -271821-04-25T06:31:26Z against -271821-05-20T06:31:26Z in Pacific/Honolulu with floor as last month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/zoned/format/formatRelativeZoned.test.ts",
    test: "formatRelativeZoned months in the first month of the range formats -271821-04-24T20:00:00-04:56[America/Ne… against -271821-05-19T20:00:00-04:56[America/Ne… with floor as last month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/zoned/format/formatRelativeZoned.test.ts",
    test: "formatRelativeZoned months in the first month of the range formats -271821-04-24T20:00:00-04:56[America/Ne… against -271821-05-19T20:00:00-04:56[America/Ne… with ceil as this month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/zoned/format/formatRelativeZoned.test.ts",
    test: "formatRelativeZoned months in the first month of the range formats -271821-04-24T20:00:00-10:31[Pacific/Ho… against -271821-05-19T20:00:00-10:31[Pacific/Ho… with floor as last month",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AI_ANCHOR,
    upstream: WEBKIT_338095,
  },
  {
    file: "src/internal/temporalCompat/largeMonthArithmetic.test.ts",
    test: 'D9 large non-ISO month arithmetic — differences, Duration relativeTo, zoned gmt.diffDate("2024-01-15[u-ca=hebrew]",… → 3_000_000 (hebrew: inverse of the addDate row)',
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AJ_ANCHOR,
    upstream: WEBKIT_338090,
  },
  {
    file: "src/internal/temporalCompat/monthRange.test.ts",
    test: "MAX_MONTHS_IN_RANGE covers every calendar hebrew: the whole date range is fewer months than the bound",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AJ_ANCHOR,
    upstream: WEBKIT_338090,
  },
  {
    file: "src/internal/temporalCompat/monthRange.test.ts",
    test: "MAX_MONTHS_IN_RANGE covers every calendar hebrew: the whole date range is 6,772,637 months (the largest of any calendar)",
    legs: ["webkit", "webkit-macos", "bun"],
    defect: AJ_ANCHOR,
    upstream: WEBKIT_338090,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-005000-06-15) is 15 Tamuz -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-003761-11-16) is 30 Kislev 0",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-003761-11-17) is 1 Tevet 0",
    legs: ["webkit", "webkit-macos"],
    defect: AL_ANCHOR,
    upstream: WEBKIT_338044,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-003761-09-07) is 19 Tishri 0",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-003761-08-20) is 1 Tishri 0",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-005002-10-18) is 30 Heshvan -1241",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-005000-01-04) is 1 Adar I -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-005000-02-02) is 30 Adar I -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(-005000-08-27) is 29 Elul -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(+084609-12-04) is 1 Tevet 88369",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(+084610-09-25) is 1 Tishri 88370",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(+189393-11-23) is 28 Elul 193151",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDate(+189393-11-24) is 29 Elul 193151",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day keeps the weekday",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatDateToParts gives the true day",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day prints a two-digit month-day-year",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatZonedDateTime(-005000-06-15T23:30:00+00:00[UTC]) keeps the time",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatZonedDateTime(+084610-09-25T00:15:00+00:00[UTC]) keeps the time",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew date the engine miscounts prints the true day formatZonedDateTime(+189393-11-23T10:00:00+00:00[UTC]) keeps the time",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatDateRange(-005000-06-15, -005000-06-16) is 15 - 16 Tamuz -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatDateRange(-005000-06-15, -004999-06-05) is 15 Tamuz -1240 - 15 Tamuz -1239",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatDateRange(-003761-11-16, -003761-11-17) is 30 Kislev - 1 Tevet 0",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatDateRange(-005002-11-17, -005001-11-06) is 30 Kislev -1241 - 1 Tevet -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatDateRange(-005000-06-15, 2024-03-15) is 15 Tamuz -1240 - 5 Adar II 5784",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatDateRange(+084610-09-24, +084610-09-25) is 29 Elul 88369 - 1 Tishri 88370",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatZonedRange(-005000-06-15, -005000-06-16) is 15 - 16 Tamuz -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a Hebrew range with a miscounted end prints the true days formatZonedRange(+189393-11-23, +189393-11-24) is 28 - 29 Elul 193151",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew text reads back parseDateWithPattern round-trips -003761-11-16",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew text reads back parseDateWithPattern round-trips -003761-11-16",
    legs: ["bun"],
    defect: AL_ANCHOR,
    upstream: WEBKIT_338044,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew text reads back parseDateWithPattern round-trips -003761-08-20",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a date the engine reads right keeps the engine's own text formatDate(-003761-11-17) is the engine's text",
    legs: ["webkit", "webkit-macos"],
    defect: AL_ANCHOR,
    upstream: WEBKIT_338044,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew range keeps the engine's layout formatZonedRange in he with { dateStyle: 'long' } is 15 - 16 בתמוז -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew range keeps the engine's layout formatZonedRange in he with { timeStyle: 'short' } is 15 בתמוז -1240, 10:20 - 16 בתמוז -1240,…",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew range keeps the engine's layout formatZonedRange in my with { year: 'numeric', …(2) } is AM ၁၅/၁၁/-၁၂၄၀ - AM ၁၆/၁၁/-၁၂၄၀",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew range keeps the engine's layout formatZonedRange in gl with { dateStyle: 'full' } is domingo, 15 de Tamuz de -1240 AM - luns…",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a repaired Hebrew range keeps the engine's layout names both zones and both dates with { timeStyle: 'long' }",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a two-digit year of a whole century before year 0 keeps its sign formatDateRange(-004861-10-30, -004861-11-02) with two-digit years is 9 - 12 Kislev -00",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a two-digit year of a whole century before year 0 keeps its sign formatDateRange(-004861-10-30, -004760-11-02) with two-digit years is 9 Kislev -00 - 19 Kislev -99",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a range from the first days of the supported range prints formatDateRange(-271821-04-20, -005000-06-15) from the range's edge is 5 Av -268058 - 15 Tamuz -1240",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a range from the first days of the supported range prints formatDateRange(-005000-06-15, -271821-04-20) from the range's edge is 15 Tamuz -1240 - 5 Av -268058",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDates.test.ts",
    test: "a range from the first days of the supported range prints prints it for zoned values",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/hebrewDatesDayPeriod.test.ts",
    test: "formatZonedRange with a day period prints the true Hebrew days",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/weekYearZoneNames.test.ts",
    test: "D24: a zone name with digits writes the gl Hebrew date and zone of +084610-09-26T10:20:30+01:00[Europe/Lon…",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/internal/weekYearZoneNames.test.ts",
    test: "D24: a zone name with digits writes the gl Hebrew date and zone of -005000-06-15T10:20:30+09:18:59[Asia/To…",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/plain/parse/parseWithPatternCalendar.test.ts",
    test: "parseDateWithPattern reading year 0 of a calendar returns '-003761-08-24' for '0 Tishri 5' against 'yyyy MMMM d' in en-u-ca-hebrew",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/zoned/format/formatZonedRangeDayPeriod.test.ts",
    test: "formatZonedRange on the day period branch prints the true days of en-u-ca-hebrew -005000-06-15 to -005000-06-16",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/zoned/format/formatZonedRangeDayPeriod.test.ts",
    test: "formatZonedRange on the day period branch prints the true days of en-u-ca-hebrew -005000-06-15 to -005000-06-15",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/zoned/format/formatZonedRangeDayPeriod.test.ts",
    test: "formatZonedRange on the day period branch an engine that writes AM in a range writes the flexible day period for en-u-ca-hebrew -005000-06-15 to -005000-06-16",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/zoned/format/formatZonedRangeDayPeriod.test.ts",
    test: "formatZonedRange on the day period branch an engine that writes AM in a range writes the flexible day period for en-u-ca-hebrew -005000-06-15 to -005000-06-15",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
  {
    file: "src/zoned/format/formatZonedRangeDayPeriod.test.ts",
    test: "formatZonedRange where AM is also the era's name writes the flexible day period and keeps the era",
    legs: ["webkit", "webkit-macos"],
    defect: D4_ANCHOR,
    upstream: ICU_23007,
  },
];

/**
 * A pattern that matches these full test names and nothing else.
 * @param {...string} names
 */
function exactly(...names) {
  const escaped = names.map((name) =>
    name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  return new RegExp(`^(?:${escaped.join("|")})$`);
}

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
    // Evidence, Mac WebKit 26.6 on the macOS 26.7.3 runner, both engines, beside Node 26.15.0 (ICU 78.3,
    // CLDR 48): vi writes the hour `01h` for `01 giờ`, and gd `07u` for `07`. Linux WebKit's ICU 78.2 writes
    // the same two. Mac WebKit 26.6 on macOS 27.0.1 has CLDR 48's text for both, so this is the older macOS's
    // locale data.
    id: "webkit-macos-26-hour-patterns",
    legs: ["webkit-macos"],
    reason:
      "The Mac runner's macOS 26 locale data writes the hour in Vietnamese and Scottish Gaelic in another way than CLDR 48.",
    file: /\/(?:formatZonedRange|rangeZoneName)\.test\.ts$/,
    test: exactly(
      "a repaired range with its date and hour across a clock change names both zones in vi-u-ca-hebrew",
      "formatZonedRange where a zone name changes its digits across the range writes 2023-05-01T07:30:00+01:00[Africa/Casabl… to 2025-03-12T18:45:00+00:00[Africa/Casabl… in gd with both zone names",
    ),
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
    // Bun 1.5.0 (ICU 79.1) prints `2017丁酉年二月1星期日` and `丁酉年二月1日 10:30` too.
    id: "webkit-lunisolar-day-numerals",
    legs: ["webkit", "webkit-macos", "bun"],
    reason:
      "WebKit's and Bun's locale data print the day of a Chinese or Japanese chinese-calendar or dangi date in Latin digits where CLDR 48 has the traditional numeral.",
    file: /\/test\/lunisolarText\.test\.ts$/,
    test: /\b(?:zh-u-ca-(?:chinese|dangi) (?:as|are|join to|falls back to two dates:)|ja-u-ca-(?:chinese|dangi) (?:as|are)) '/,
  },
  {
    // Evidence, Linux WebKit 26.6 (Playwright 1.63.0), both engines, CI runs 50014980949 and 52716894284: it reads
    // Ubuntu 26.04's ICU 78.2, whose ko data has `AM` and `PM` where Node 26.15.0 (ICU 78.3, CLDR 48) and Mac
    // WebKit 26.6 have `오전` and `오후`: `PM 2시` for `오후 2시`, `정유년 2월 1일 AM 10:30` for `정유년 2월 1일 오전 10:30`.
    // So a Korean day period also does not parse there, in either Unicode form. The other ko rows allow both spellings.
    id: "webkit-ko-day-period",
    legs: ["webkit"],
    reason:
      "Linux WebKit's Korean data has AM and PM where CLDR 48 has 오전 and 오후, so formatted text differs and the CLDR 48 text does not parse.",
    file: /\/(?:lunisolarText|parseWithPatternTextForms)\.test\.ts$/,
    test: /\bko-u-ca-(?:chinese|dangi) (?:are|falls back to two dates:) '.*오전|^pattern parsers read canonically equivalent text alike parseTimeWithPattern reads NFD '[^']+' against 'a hh:mm' in ko-KR as '14:30:00'$/,
  },
  {
    // Evidence, Firefox 155.0 and Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines: with
    // `-u-ca-iso8601` the runtime's own text has an era name or a 24-hour time that Node 26.15.0 (ICU 78.3,
    // CLDR 48) leaves out: `AD 2024 Feb` for `2024 Feb`, `d.Hr. sâm.` for `sâm.`, and
    // `2024 February 24, 12:00-17:00` for `2024 February 24, 12:00-5:00 PM`. The month names are right in all.
    // Chromium 153.0.8010.12 is the same case (`AD 2024 Feb`, `d.Hr. sâm.`), and Linux WebKit 26.6 (Playwright 1.63.0,
    // Ubuntu 26.04's ICU 78.2) is for the 24-hour time (`2024 February 24 at 12:00 - …`), both on both engines.
    // Chromium has no data for some of the languages here (bih, dz, ha, ks, tn-BW, tzm, za), so it prints those rows in English.
    id: "iso8601-calendar-text",
    legs: ["chromium", "firefox", "webkit", "webkit-macos"],
    reason:
      "Chromium, Firefox and WebKit write an era name or a 24-hour time in ISO 8601 calendar texts where CLDR 48 has none.",
    file: /\/isoMonthNames\.test\.ts$/,
    test: exactly(
      "a month name an era adds to an ISO 8601 numeric month formatDateTimeRange adds both names beside a shared year text",
      "a month name an era adds to an ISO 8601 numeric month formatDateTimeRange adds both names for a 2-digit month in af-u-ca-iso8601",
      "a month name an era adds to an ISO 8601 numeric month formatDateTimeRange adds both names for a narrow month in af-u-ca-iso8601",
      "a month name an era adds to an ISO 8601 numeric month is a part of formatDateToParts",
      "a month name an era adds to an ISO 8601 numeric month is printed by formatDate",
      "a month name an era adds to an ISO 8601 numeric month is printed by formatDateRange",
      "a month name in an ISO 8601 range formatDateTimeRange prints '101 July 10 at 2 PM - 2025 July 10 at 2…' for across eras in en-US-u-ca-iso8601",
      "a month name in an ISO 8601 range formatDateTimeRange prints '2024 February 24, 12:00-5:00 PM'",
      "a month name in an ISO 8601 range formatDateTimeRange prints 'lúc 14 101 tháng 7 10 - lúc 14 2025 thá…' for across eras in vi-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'Jumamosi' in sw-KE-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'dissabte 08' in oc-ES-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'sáb, 8:05' in es-PY-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'sâm.' in ro-u-ca-iso8601",
      "an ISO 8601 month whose empty place stands before a joining word formatZonedDateTime prints the month before the word",
      "an ISO 8601 range from before year 1 in Chinese digits is not empty",
      "an ISO 8601 range keeps a month whose number is also an hour or a time zone formatDateTimeRange prints both month names across the eras",
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'مايو ١٥ في ١:٢٥ م - يونيو ٢٠ في ٤:٤٠ م' for 2024-05-15T13:25 to 2024-06-20T16:40 in ar-EG-u-ca-iso8601 with no day",
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'मई १५ १:२५ PM - जून २० ४:४० PM' for 2024-05-15T13:25 to 2024-06-20T16:40 in bih-u-ca-iso8601 with no day",
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'মে ১৫ এ ১:২৫ PM - জুন ২০ এ ৪:৪০ PM' for 2024-05-15T13:25 to 2024-06-20T16:40 in bn-u-ca-iso8601 with no day",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months of a zoned range",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a narrow era and a year",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era across two years",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era and a year",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era in one year",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era, a year and a day",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'maig dg. - desembre dt.' for a month and weekday in ca-u-ca-iso8601",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'май вс - декабрь вт' for a month and weekday in ru-u-ca-iso8601",
      "an ISO 8601 range the engine writes without a month name formatDateRange keeps '01 f. 2 - 74 x. 17' in gl-u-ca-iso8601",
      "an ISO 8601 range the engine writes without a month name formatDateRange keeps '05-05 - 06-06' in tn-BW-u-ca-iso8601",
      "an ISO 8601 range with a day writes the month in the form it takes beside one formatDateTimeRange prints the Dzongkha month as the number it takes beside a day",
      "an ISO 8601 range with a day writes the month in the form it takes beside one formatZonedRange prints the Vietnamese short month across years in Chinese digits",
      "an ISO 8601 range writes a name where the single date with a day counts the month formatDateTimeRange prints the short month name across a day",
      "an ISO 8601 range writes a name where the single date with a day counts the month formatZonedRange does not take an added day for the month across the eras",
      "the month names of an ISO 8601 range of two dates with times are both printed by formatDateTimeRange",
      "the month names of an ISO 8601 range of two dates with times are both printed by formatZonedRange with a full time",
      "the order of an ISO 8601 year and month beside a time and an era keeps the month after the year where the calendar writes it there",
      "the order of an ISO 8601 year and month beside a time and an era keeps the year first",
      "the place of an ISO 8601 month beside a time formatDateTime prints '9:00 AM पेठ (माह: जून)' in ks-Deva",
      "the place of an ISO 8601 month beside a time formatDateTime prints '۳:۰۵ PM پٮ۪ٹھؠ (رؠتھ: فرؤری)' in ks-Arab-IN",
    ),
  },
  {
    // Evidence, Firefox 155.0 (Playwright 1.63.0), both engines: its own ranges in the ISO 8601 calendar
    // have the years in a month-only range (`2024 December - 2025 March`), no day in a month and hour range
    // (`June at 11:00 PM - July at 1:00 AM`), and a labelled month beside a weekday (`жс (ай: Мамыр)`),
    // where Node 26.15.0 (ICU 78.3, CLDR 48) prints `December - March`, `June 30 at 11:00 PM - July 1 at 1:00 AM`
    // and `Мамыр жс`.
    id: "firefox-iso8601-calendar-text",
    legs: ["firefox"],
    reason:
      "Firefox's ISO 8601 calendar ranges show other fields, and join a month to a weekday in another way, than CLDR 48.",
    file: /\/isoMonthNames\.test\.ts$/,
    test: exactly(
      "a month name in an ISO 8601 range formatDateRange prints '12月 - 3月' for month in ja-JP-u-ca-iso8601",
      "a month name in an ISO 8601 range formatDateRange prints 'December - March' for month in en-US-u-ca-iso8601",
      "a month name in an ISO 8601 range formatDateRange prints 'March - March' for month in en-US-u-ca-iso8601",
      "a month name in an ISO 8601 range formatDateRange prints 'März - März' for month in de-DE-u-ca-iso8601",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTimeRange prints both Kashmiri months before their days",
      "an ISO 8601 range of dates loses no field writes the month in the form it takes beside a day",
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'June 30 at 11:00 PM - July 1 at 1:00 AM' for 2024-06-30T23:00 to 2024-07-01T01:00 in en-US-u-ca-iso8601 with no day",
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'ཟླ་ལྔ་པ་ ༡༥ ༡:༢༥ ཕྱི་ཆ་ - ཟླ་དྲུག་པ ༢༠ …' for 2024-05-15T13:25 to 2024-06-20T16:40 in dz-u-ca-iso8601 with no day",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'Май Б. - Декабр Ч.А.' for a month and weekday in az-Cyrl-u-ca-iso8601",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'Мамыр жс - Желтоқсан сс' for a month and weekday in kk-u-ca-iso8601",
    ),
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines: a date and a time in the
    // ISO 8601 calendar are joined in another way (`juin 30 à 23:00`, `ଜାନୁଆରୀ ବୁଧବାର, 12 AM`, `जून 3, 9:00 सुबह`)
    // than on Node 26.15.0 (ICU 78.3, CLDR 48): `juin 30, 23:00`, `12 AM ଠାରେ ଜାନୁଆରୀ ବୁଧବାର`, `जून 3 को 9:00 am बजे`.
    // es-CL prints `〇九:〇〇 a.m.` and `sep.` where Node prints `九:〇〇 a. m.` and `sept`.
    id: "webkit-macos-iso8601-calendar-text",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit joins a date to a time in ISO 8601 calendar texts in another way than CLDR 48.",
    file: /\/isoMonthNames\.test\.ts$/,
    test: exactly(
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'juin 30, 23:00 - juil. 1, 01:00' for 2024-06-30T23:00 to 2024-07-01T01:00 in fr-FR-u-ca-iso8601 with a time zone",
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'जून 3 को 9:00 am बजे - जून 5 को 10:30 a…' for 2024-06-03T09:00 to 2024-06-05T10:30 in hi-IN-u-ca-iso8601 with no day",
      "an ISO 8601 range with a day writes the month in the form it takes beside one formatZonedRange prints the Chilean short month without its stop across years in Chinese digits",
      "the place of an ISO 8601 month beside a time formatDateTime prints '12 AM ଠାରେ ଜାନୁଆରୀ ବୁଧବାର' in or-IN",
    ),
  },
  {
    // Evidence, Firefox 155.0 (Playwright 1.63.0), both engines: el prints `Ώρα (New York)` and, with
    // `shortOffset`, `GMT-4` in a range, where Node 26.15.0 (ICU 78.3, CLDR 48) prints `Ώρα (Νέα Υόρκη)` and
    // `GMT-04:00`. The missing city name is the one of `browser-zone-city-names`.
    id: "firefox-greek-zone-names",
    legs: ["firefox"],
    reason:
      "Firefox's Greek data has the English city name and a one-digit offset in a range's zone name.",
    file: /\/(?:julianCutoverStandIn|formatZonedRange)\.test\.ts$/,
    test: exactly(
      "a range whose locale names a zone differently alone and in a range names the true zone 'Ώρα (Νέα Υόρκη)' in the el buddhist range with { hour: 'numeric', …(1) }",
      "formatZonedRange where Greek names the zone writes the 24-hour range for el with timeZoneName shortOffset and calendar undefined",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-u-ca-buddhist with shortOffset",
    ),
  },
  {
    // Evidence, Firefox 155.0 (Playwright 1.63.0), both engines, its own text beside that of Node 26.15.0 (ICU
    // 78.3, CLDR 48): fi `4. - 5.3.1850 jKr.` for `4.3.1850-5.3.1850 jKr.`; ja `12月29日～3月5日` for `12/29～3/5`,
    // `午前0時05分～2時05分` for `午前12:05～…午前2:05` and `9時10分00秒` for `9:10:00`; vi with a comma before the year;
    // et `2.4 1700` for `2.4.1700`; eo-001 `1850-01-09` for `09 Jan 1850`; pa-PK with the era before the year;
    // gu-IN `02:30:45 PM` for `2:30:45 PM`; my with AM once in a
    // Hebrew range; and ro, whose own Hebrew range has `3 a.m.` where its own single dates have `03 a.m.`.
    id: "firefox-date-range-pattern-data",
    legs: ["firefox"],
    reason:
      "Firefox's bundled locale data has other date, time and range patterns than CLDR 48 for these locales.",
    file: /\/(?:hebrewDates|japaneseEraOrder|julianCutover|julianCutoverStandIn|normalizeDateTime|rangeFields|yearPrinting|formatZonedDateTime|formatZonedRangeZoneStyle)\.test\.ts$/,
    test: exactly(
      "D25: a date before 1873 keeps the japanese order of day and month formats the range of 4 and 5 March 1850 in fi-u-ca-japanese as 4.3.1850-5.3.1850 jKr.",
      "D25: a styled range on one day before 1873 keeps the date once beside a named zone formatZonedRange prints '西暦1549/12/29 9:10:00 GMT-04:56:02～16:20…' for 'ja-u-ca-japanese' with a long date and a full time",
      "D29: the engine's range stays when no end is at the hour a 12-hour cycle wraps formatDateTimeRange of 'ja' with era, year, month and time from '1990-04-02T00:05:00' is '西暦1990/4 午前12:05～西暦1990/4 午前2:05' (the start at midnight)",
      "a repaired Hebrew range keeps the engine's layout formatZonedRange in my with { year: 'numeric', …(2) } is AM ၁၅/၁၁/-၁၂၄၀ - AM ၁၆/၁၁/-၁၂၄၀",
      "a year before zero keeps its minus sign (U+2212) formatDateRange to -271821-04-21 in fi is '20.4.-271278-21.4.-271278 BE'",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+05:30[Asia/Kolkata] for gu-IN with options undefined to 3/2/2024 2:30:45 PM IST",
      "formatZonedRange: a range the year check cannot read is not blank writes both ends of a Hebrew range whose zone names differ in shape",
      "japanese field order before 1873 prints '1850-03-04' to '1850-03-05' in fi as '4.3.1850-5.3.1850 jKr.'",
      "japanese ranges across 1873 keeps the engine's text of the later date from '1582-10-11T09:00:00' to '2019-09-18T12:00:00' in pa-PK: '۱۱ 10 ۱۵۸۲ سں ۹ AM - ۱۸ 9 ۱ Reiwa ۱۲ PM'",
      'japanese same-day range whose narrow era is also the weekday writes the day once in et: "R, 2.4.1700 pKr 11 AM - 3 PM"',
      "japanese same-day time ranges before 1873 prints the day once from '1850-01-09T00:00:00' to '1850-01-09T09:00:00' in eo-001: 'm, 09 Jan 1850 n.e., 00-09'",
      "month-and-day ranges across two eras prints ja roc '1549-12-29' to '2024-03-05' as '12/29～3/5'",
      "ranges with a digit in the weekday name prints vi buddhist '1549-12-29' to '1549-12-31' with { weekday: 'short', …(3) } as 'Thứ 5, 29 thg 12 - Thứ 7, 31 thg 12 209…'",
    ),
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines: in the japanese calendar its
    // own text has the era before the year (`3/4/AD1850`, `December 29, AD 1549`, `BC 2`, `March Reiwa 6`,
    // es-PA `4/3/d.C. 1872`), where Node 26.15.0 (ICU 78.3, CLDR 48) prints `3/4/1850 AD`,
    // `December 29, 1549 AD`, `2 BC`, `March 6 Reiwa` and `04/03/1872 d.C.`.
    id: "webkit-macos-japanese-gregorian-era-order",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit writes the era before the year in japanese calendar dates where CLDR 48 has it after the year.",
    file: /\/(?:japaneseEraOrder|julianCutover|julianCutoverStandIn|yearPrinting|formatZonedRange|formatZonedRangeDayPeriod)\.test\.ts$/,
    test: exactly(
      "D25: a date before 1873 keeps the japanese order of day and month formats 1850-03-04 in en-u-ca-japanese with { year: 'numeric', …(2) } as 3/4/1850 AD",
      "D25: a styled range on one day before 1873 keeps the date once beside a named zone formatZonedRange prints '29. Dezember 1549 n. Chr., 09:10:00 GMT…' for 'de-u-ca-japanese' with a long date and a full time",
      "D25: a styled range on one day before 1873 keeps the date once beside a named zone formatZonedRange prints 'Dec 29, 1549 AD, 9:10:00 AM GMT-04:56:0…' for 'en-u-ca-japanese' with a medium date and a full time",
      "D25: a styled range on one day before 1873 keeps the date once beside a named zone formatZonedRange prints 'December 29, 1549 AD, 9:10:00 AM GMT+09…' for 'en-u-ca-japanese' with a long date and a full time",
      "D25: a styled range on one day before 1873 keeps the date once beside a named zone formatZonedRange prints 'December 29, 1549 AD, 9:10:00 AM GMT-04…' for 'en-u-ca-japanese' with a long date and a full time",
      "D25: japanese dates before 1873-01-01 print Gregorian eras prints a zoned date before 1873 with the Gregorian era",
      "D25: japanese dates before 1873-01-01 print Gregorian eras splits the Gregorian era and year of a pre-1873 date into era and year parts",
      "D25: more dates, locales and functions prints a plain date-time before 1873 with the Gregorian era",
      "D25: more dates, locales and functions types the year part of a pre-1873 date in a non-Latin numbering system as year",
      "fields a range adds dates a japanese time-only range with the true days: '12/29/1549 AD, 10:00 AM - 12/31/1549 AD…'",
      "formatZonedRange on the day period branch an engine that writes AM in a range writes the flexible day period for en-u-ca-japanese 1800-03-01 to 1800-03-02",
      "formatZonedRange on the day period branch prints the true days of en-u-ca-japanese 1800-03-01 to 1800-03-02",
      "formatZonedRange where a zone name has digits on some dates only keeps the range of the japanese calendar in Africa/Casablanca as March 6 Reiwa at 7 AM GMT+1 - July 6 Re…",
      "formatZonedRange where a zone name has digits on some dates only keeps the range of the japanese calendar in Africa/El_Aaiun as March 6 Reiwa at 7 AM GMT+01:00 - July …",
      "japanese dates a range adds take the engine's era width prints 1549-12-29 to 2024-02-29 with { hour: 'numeric' } as '12/29/1549 AD, 10 AM - 2/29/6 R, 10 AM'",
      "japanese dates a range adds take the engine's era width prints 1549-12-29 to 2024-02-29 with { timeStyle: 'short' } as '12/29/1549 AD, 10:00 AM - 2/29/6 R, 10:…'",
      "japanese field order before 1873 prints '1872-03-04' in es-PA as '04/03/1872 d.C.'",
      "japanese years a range adds before 1873 dates a time-only range across 1700 days with Gregorian eras",
    ),
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines: ja prints `西暦1872/12/31`,
    // `西暦1700/07/10`, `12/29～3/05` and `午前0時05分～2時05分`, where Node 26.15.0 (ICU 78.3, CLDR 48) prints
    // `西暦1872年12月31日`, `西暦1700/7/10`, `12/29～3/5` and `午前12:05～…午前2:05`.
    id: "webkit-macos-ja-date-patterns",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit's Japanese data has other date and time patterns than CLDR 48 for dates with an era.",
    file: /\/(?:julianCutover|rangeFields|yearPrinting|formatDateTimeRange)\.test\.ts$/,
    test: exactly(
      "D25: a range whose shifted twin would straddle a japanese era boundary formatZonedRange of 'ja-u-ca-japanese' 1589-01-07T09:00 to 1589-01-08T11:30 is '西暦1589/1/7 9:00～西暦1589/1/8 11:30'",
      "D25: a styled range with both ends before 1873 collapses and keeps its era the three range functions print 'ja-u-ca-japanese' { dateStyle: 'medium' } 1872-12-31 to 1872-12-31 as '西暦1872年12月31日'",
      "D29: the engine's range stays when no end is at the hour a 12-hour cycle wraps formatDateTimeRange of 'ja' with era, year, month and time from '1990-04-02T00:05:00' is '西暦1990/4 午前12:05～西暦1990/4 午前2:05' (the start at midnight)",
      "formatDateTimeRange with an option that is an object prints the Gregorian era in a ja japanese date-time range before 1873: 西暦1700/7/10 9:05～西暦1700/7/12 10:06",
    ),
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines: el prints `10 πμ - 12 μμ`
    // where Node 26.15.0 (ICU 78.3, CLDR 48) prints `10 π.μ. - 12 μ.μ.`. The zone names agree.
    id: "webkit-macos-greek-day-period",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit writes the Greek day periods without stops (πμ) where CLDR 48 has them (π.μ.).",
    file: /\/(?:julianCutoverStandIn|formatZonedRange)\.test\.ts$/,
    test: exactly(
      "a range whose locale names a zone differently alone and in a range prints the el buddhist same-day range with the zone's own name",
      "formatZonedRange where Greek names the zone names both zones across a clock change in the buddhist calendar",
      "formatZonedRange where Greek names the zone names both zones across a clock change in the japanese calendar",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-polyton-u-ca-roc with long",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-u-ca-buddhist with long",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-u-ca-buddhist with longGeneric",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-u-ca-buddhist with longOffset",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-u-ca-buddhist with shortOffset",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-u-ca-hebrew with long",
      "formatZonedRange where a single date and a range name the zone differently names the zone for el-u-ca-japanese with longOffset",
    ),
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines: Europe/London in winter is
    // `GMT+0` with `timeZoneName: "short"` and `GMT+00:00` with `long`, where Node 26.15.0 (ICU 78.3, CLDR 48)
    // prints `GMT` and `Greenwich Mean Time`. Its summer names agree (`GMT+1`, `British Summer Time`).
    id: "webkit-macos-london-winter-zone-name",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit names London's winter time by its offset, GMT+0, where CLDR 48 has GMT.",
    file: /\/formatZonedRangeClockChange\.test\.ts$/,
    test: exactly(
      "formatZonedRange: a same-day range across a clock change keeps one name where both ends have the same one",
      "formatZonedRange: a same-day range across a clock change keeps the engine's text where it names both zones already",
      "formatZonedRange: a same-day range across a clock change names both zones in en-US with a long name: 1:30 AM British Summer Time - 3:00 AM G…",
      "formatZonedRange: a same-day range across a clock change names both zones in en-US with a short name: 1:30 AM GMT+1 - 3:00 AM GMT",
      "formatZonedRange: a same-day range across a clock change tells the two passes of a repeated hour apart",
    ),
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 and Linux WebKit 26.6 on Ubuntu 26.04 (Playwright 1.63.0), both
    // engines: for the first day of year 1 of an Islamic calendar in az with `arab` digits, its own text says
    // `Before Hijra` beside the year 1. GMT prints `AH`, which is right: year 1 is in the era AH (Intl era/monthCode,
    // Table 1). The rows compare GMT with the host's text.
    // Bun 1.5.0 (ICU 79.1) writes `Before Hijra` there too.
    id: "webkit-az-arab-first-year-era",
    legs: ["webkit", "webkit-macos", "bun"],
    reason:
      "WebKit and Bun name the era of the first Islamic day Before Hijra where the year is 1 AH, so GMT's right text differs from the host's.",
    file: /\/decoratedYears\.test\.ts$/,
    test: exactly(
      "the first day of year 1 of an islamic calendar in az arab digits formatDate writes a 2-digit year as the host does",
      "the first day of year 1 of an islamic calendar in az arab digits formatDate writes a numeric year as the host does",
    ),
  },
  {
    // Evidence, Mac WebKit 26.6 on macOS 27.0.1 (Playwright 1.63.0), both engines, its own text beside that of Node
    // 26.15.0 (ICU 78.3, CLDR 48): zh-TW `民國前 363年` for `民國前363年`, `中午12時 - 晚上7時` for `下午12時 - 下午7時`,
    // and a date written once in a day's range; roc ranges in de, asa and fi (`v. VR China 363 Dezember`,
    // `Desemba 363`, `31.12.412-1.1.411`); vi `10h` for `10 giờ`; ur with the hour after the day period; en `AD, Thu`
    // for `AD Thu`, `Dec 29 at GMT-04:56:02`, and whole years where a japanese range has `2-digit`; es-CO `a.m.`;
    // ro, whose own Hebrew range has `3 a.m.` where its own single dates have `03 a.m.`; Hebrew days in
    // he as `14`; Chinese month days in Latin digits and `02月`.
    id: "webkit-macos-locale-pattern-data",
    legs: ["webkit-macos"],
    reason:
      "Mac WebKit's locale data has other date, day period and range patterns than CLDR 48 for these locales.",
    file: /\/(?:hebrewDates|julianCutover|julianCutoverStandIn|rangeFields|getLocaleMeridiems|parseWithPatternCalendar|formatZonedRangeZoneStyle)\.test\.ts$/,
    test: exactly(
      "D29: a broken time-only range across two days keeps both dates formatDateTimeRange and formatZonedRange print both dates (ur day period and hour)",
      "a Hebrew date the engine miscounts prints the true day prints the true day in he-u-ca-hebrew",
      "a flexible day period from a style or hour pattern is true of both ends formatDateTimeRange and formatZonedRange of 'zh-TW' with { dateStyle: 'short', …(1) } from '13:00' to '19:00' is '2024/5/15 下午1:00 - 2024/5/15 晚上7:00'",
      "a flexible day period from a style or hour pattern is true of both ends formatDateTimeRange and formatZonedRange of 'zh-TW' with { hour: 'numeric', hourCycle: 'h12' } from '12:00' to '19:00' is '下午12時 - 下午7時'",
      "a range collapses on equal field values, never on equal printed text (ECMA-402 PartitionDateTimeRangePattern) formatDateRange of japanese-calendar years before 1873 that print the same short year keeps both ends",
      "a range whose ends differ in a field a single date does not print formatDateTimeRange and formatZonedRange keep both hours (era, weekday and hour)",
      "formatDate before the ICU change date zh-TW roc prints 1549-12-29 as '民國前363年12月29日'",
      "formatDate short-month text parses back with MMM round-trips every month in zh-u-ca-buddhist",
      "formatDate text parses back to the date round-trips zh-CN-u-ca-chinese",
      "formatZonedRange: a range the year check cannot read is not blank writes both ends of a Hebrew range whose zone names differ in shape",
      "getLocaleMeridiems spells the es-CO labels as formatTime prints them",
      "ranges across two eras without a year writes the true zone name once",
      "ranges with a digit in the weekday name prints vi buddhist '1549-12-29' to '1549-12-31' with { weekday: 'short', hour: 'numeric' } as '10 giờ Thứ 5, ngày 29 - 10 giờ Thứ 7, n…'",
      "roc ranges before the change date keep the engine's layout prints asa '1549-12-29' to '1912-01-01' with { year: 'numeric', month: 'long' } as 'BROC 363 Desemba - ROC 1 Januari'",
      "roc ranges before the change date keep the engine's layout prints de '1549-12-29' to '1549-12-31' with { dateStyle: 'short' } as 'v. VR China 63-12-29 - 63-12-31'",
      "roc ranges before the change date keep the engine's layout prints de '1549-12-29' to '1912-01-01' with { year: 'numeric', month: 'long' } as 'BROC 363 Dezember - Minguo 1 Januar'",
      "roc ranges that add a year and era within one era prints a fi month-and-day range in the engine's own layout",
    ),
  },
  {
    // Evidence, Chromium 153.0.8010.12 (Playwright 1.63.0), both engines: its own text of any date in
    // `he-u-ca-hebrew` with a `dateStyle` is the year and a time, `57840524 12:00 AM` for 2024-02-03 in `full`,
    // `long`, `medium` and `short`. With `day`, `month` and `year` it prints `24 בשבט 5784`. Node 26.15.0 (ICU
    // 78.3, CLDR 48) prints Hebrew letters for the day in both.
    id: "chromium-hebrew-date-style",
    legs: ["chromium"],
    reason:
      "Chromium's Hebrew data has no date styles for the Hebrew calendar, so its own text is a run of digits and a time.",
    file: /\/hebrewDates\.test\.ts$/,
    test: exactly(
      "a Hebrew date the engine miscounts prints the true day prints the true day in he-u-ca-hebrew",
      "a repaired Hebrew range keeps the engine's layout formatZonedRange in he with { dateStyle: 'long' } is 15 - 16 בתמוז -1240",
    ),
  },
  {
    // Evidence, Chromium 153.0.8010.12 (Playwright 1.63.0), both engines: `Ώρα (New York)` where Node 26.15.0 (ICU
    // 78.3, CLDR 48) prints `Ώρα (Νέα Υόρκη)`. It is the missing city name of `browser-zone-city-names`, in a
    // range.
    id: "chromium-greek-zone-city",
    legs: ["chromium"],
    reason:
      "Chromium ships no localised city names for time zones, so a Greek range names New York in English.",
    file: /\/julianCutoverStandIn\.test\.ts$/,
    test: exactly(
      "a range whose locale names a zone differently alone and in a range names the true zone 'Ώρα (Νέα Υόρκη)' in the el buddhist range with { hour: 'numeric', …(1) }",
    ),
  },
  {
    // Evidence, Chromium 153.0.8010.12 (Playwright 1.63.0), both engines, its own text beside that of Node 26.15.0
    // (ICU 78.3, CLDR 48): vi `01h` for `01 giờ`, and ro, whose own Hebrew range has `3 a.m.` where its own single
    // dates have `03 a.m.`.
    id: "chromium-hour-patterns",
    legs: ["chromium"],
    reason:
      "Chromium's locale data writes the hour in another way than CLDR 48 in Vietnamese and in a Romanian Hebrew range.",
    file: /\/(?:formatZonedRangeZoneStyle|rangeZoneName)\.test\.ts$/,
    test: exactly(
      "a repaired range with its date and hour across a clock change names both zones in vi-u-ca-hebrew",
      "formatZonedRange: a range the year check cannot read is not blank writes both ends of a Hebrew range whose zone names differ in shape",
    ),
  },
  {
    // Evidence, Chromium 153.0.8010.12 (Playwright 1.63.0), both engines: its
    // `Intl.DateTimeFormat.supportedLocalesOf` lists az, az-Cyrl, bs and kk, but their data is cut down:
    // `dateStyle: "full"` prints `2024 M02 3, Sat` in az, bs and kk, and the short buddhist date is `BE
    // 2567-02-03`. az has no words around the digits of the `arab` system (`AM -٢٨٥ Epep ١٨` for `AM ١٨ Epep
    // -٢٨٥`), and az-Cyrl names the zone's country `FR` for `Франса`. Node 26.15.0 (ICU 78.3, CLDR 48) has the
    // full data.
    id: "chromium-reduced-calendar-data",
    legs: ["chromium"],
    reason:
      "Chromium has only reduced Azerbaijani (az), Bosnian (bs) and Kazakh (kk) data, so dates in them have the reduced patterns, month codes and zone names.",
    file: /\/(?:decoratedYears|isoMonthNames|julianCutoverStandIn|rangeFallback)\.test\.ts$/,
    test: exactly(
      "a coptic year before AM 1 in az arab digits formatDate writes a 2-digit year once, signed",
      "a coptic year before AM 1 in az arab digits formatDate writes a numeric year once, signed",
      "a coptic year before AM 1 in az arab digits formatDateRange writes each 2-digit year once up to -000001-08-20",
      "a coptic year before AM 1 in az arab digits formatDateRange writes each 2-digit year once up to 0000-08-20",
      "a coptic year before AM 1 in az arab digits formatDateRange writes each 2-digit year once up to 2000-08-20",
      "a coptic year before AM 1 in az arab digits formatDateRange writes each numeric year once up to 0000-08-20",
      "a coptic year before AM 1 in az arab digits formatDateRange writes each numeric year once up to 2000-08-20",
      "a negative year in a numbering system the engine decorates writes the sign of an az buddhist range before the words",
      "a negative year in a numbering system the engine decorates writes the sign of an az buddhist single date once, before the words",
      "a range in a numbering system the engine decorates dates an az buddhist range in arab digits",
      "a range written in hanidec digits, which are not Unicode decimal digits keeps both ends of a short Buddhist range",
      "a two-digit year in a numbering system the engine decorates prints the buddhist az range '1549-12-29' to '1549-12-29' with { numberingSystem: 'arab', …(3) } as [ '٢٩', '٩٢' ]",
      "a two-digit year in a numbering system the engine decorates prints the roc az range '1549-12-29' to '1549-12-29' with { numberingSystem: 'arab', …(3) } as [ '٢٩', '٦٣' ]",
      "a two-digit year in a numbering system the engine decorates prints the roc az range '1549-12-29' to '1551-12-29' with { numberingSystem: 'arab', …(3) } as [ '٢٩', '٦٣', '٢٩', '٦١' ]",
      "a two-digit year in a numbering system the engine decorates writes the two-digit year of an az zoned date and range",
      "an ISO 8601 range of dates loses no field writes the month in the form it takes beside a day",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'Мамыр жс - Желтоқсан сс' for a month and weekday in kk-u-ca-iso8601",
    ),
  },
  {
    // Evidence, Chromium 153.0.8010.12 (Playwright 1.63.0), both engines: `Intl.DateTimeFormat.supportedLocalesOf`
    // is `[]` for each language in these rows (asa, ast, bgc, br, doi, dz, eo, eu, fo, gl, hy, ia, ie, is, kde, kgp,
    // kl, km, ks, mg, mn, nd, nnh, or, ps, rm, sa, vai, yue, zu), so the runtime prints the text of en-US, its
    // default: `4/3/1850 AD` for `西元1850/4/3`. Node 26.15.0 (ICU 78.3, CLDR 48) has data for all of them. An `-AF`
    // tag also loses its Persian calendar, so ps-AF reads a Gregorian date. The languages of the locale matrices
    // are in `chromium-reduced-locale-data`.
    id: "chromium-missing-languages",
    legs: ["chromium"],
    reason:
      "Chromium ships no locale data for these languages, so dates in them are in English.",
    file: /\/(?:isoMonthNames|japaneseEraOrder|julianCutover|julianCutoverDigits|julianCutoverStandIn|parseDateWithPattern|parseWithPatternCalendar|rangeFields|weekYearZoneNames|yearPrinting)\.test\.ts$/,
    test: exactly(
      "D24: a zone name with digits writes the buddhist year beside GMT-04:56:02 in format and in the parts",
      "D24: a zone name with digits writes the hebrew year beside GMT+9:18:59 in format and in the parts",
      "D24: a zone name with digits writes the japanese year beside GMT+10:30 in format and in the parts",
      "D25: a date before 1873 keeps the japanese order of day and month formats 1850-03-04 in hy-u-ca-japanese with { year: 'numeric', …(2) } as 4 մրտ, 1850 թ., մ.թ.",
      "D25: a date before 1873 keeps the japanese order of day and month formats 1850-03-04 in yue-Hant-u-ca-japanese with { era: 'short', year: 'numeric', …(2) } as 西元 4/3/1850",
      "D25: a date before 1873 keeps the japanese order of day and month formats 1850-03-04 in yue-Hant-u-ca-japanese with { year: 'numeric', …(2) } as 西元1850/03/04",
      "D25: a date before 1873 keeps the japanese order of day and month formats 1850-03-04 in yue-Hant-u-ca-japanese with {} as 西元1850/3/4",
      "D25: a date before 1873 keeps the japanese order of day and month formats the range of 4 and 5 March 1850 in yue-Hant-u-ca-japanese as 西元 1850/3/4至1850/3/5",
      "D29: a broken time-only range across two days keeps both dates formatDateTimeRange and formatZonedRange print both dates (bgc buddhist across a year)",
      "D29: a broken time-only range across two days keeps both dates formatDateTimeRange and formatZonedRange print both dates (bgc day period and hour)",
      "D29: a broken time-only range across two days keeps both dates formatDateTimeRange and formatZonedRange print both dates (doi day period and hour)",
      "D29: a broken time-only range across two days keeps both dates formatDateTimeRange and formatZonedRange print both dates (sa day period and hour)",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTime prints the Kashmiri month after a time",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTime prints the Kashmiri month after the weekday's era gap",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTimeRange prints both Kashmiri months before their days",
      "an ISO 8601 month whose empty place shows only its separator formatDateTime prints '(kalo: M02)' in vai-Latn-u-ca-iso8601",
      "an ISO 8601 month whose empty place shows only its separator formatDateTime prints 'Mwedi wa Nnyano na Nnyano na M Liduva l…' in kde-u-ca-iso8601",
      "an ISO 8601 month whose empty place shows only its separator keeps the space between the month and the time",
      "an ISO 8601 range keeps its year when the year is also a month number formatDateRange prints '05 Mae - Mezh.' for 2005-05-06 to 2005-06-05 in br",
      "an ISO 8601 range of dates loses no field keeps both days of a range of times over two days",
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'ཟླ་ལྔ་པ་ ༡༥ ༡:༢༥ ཕྱི་ཆ་ - ཟླ་དྲུག་པ ༢༠ …' for 2024-05-15T13:25 to 2024-06-20T16:40 in dz-u-ca-iso8601 with no day",
      "an ISO 8601 range the engine writes without a month name formatDateRange keeps '12 - 6' in kl-u-ca-iso8601",
      "an ISO 8601 short month that is a number is the locale's own in Dzongkha with medium",
      "an ISO 8601 short month that is a number is the locale's own in Dzongkha with year month day",
      "japanese field order before 1873 prints '1850-04-03' in yue-Hant as '西元1850/4/3'",
      "japanese ranges across 1873 keeps the engine's text of the later date from '1500-11-28T15:30:00' to '2020-11-25T12:30:00' in kgp: '28/11/1500 C.kk. 15 - 25/11/2 Reiwa 12'",
      "japanese ranges across 1873 keeps the engine's text of the later date from '1872-12-19T00:00:00' to '2026-03-04T00:00:00' in ks-Deva-IN: 'AD 1872-12-19 - Reiwa 8-03-04'",
      "japanese ranges before 1873 that print an era their two dates do not prints '1700-03-04' to '1872-05-06' in fo with { year: 'numeric', month: 'short' } in the eras [ 'e.Kr.' ]",
      "japanese ranges whose narrow era is also a month keeps the month from '1500-10-05T21:00:09' to '2025-09-19T02:00:00' in ie: 'e.C. 1500 O 5 21 - R 7 S 19 02'",
      "japanese ranges whose narrow era is also a month keeps the month from '2025-09-19T02:00:00' to '1500-10-05T21:00:09' in ie: 'R 7 S 19 02 - e.C. 1500 O 5 21'",
      "japanese same-day time ranges before 1873 prints the day once from '1850-01-09T00:00:00' to '1850-01-09T09:00:00' in eo-001: 'm, 09 Jan 1850 n.e., 00-09'",
      "japanese same-day time ranges before 1873 prints the day once from '1850-09-20T00:00:00' to '1850-09-20T09:05:00' in eo: 've, 20 Sep 1850 n.e., 00-09'",
      "japanese same-day time ranges before 1873 prints the day once from '1850-09-20T00:00:00' to '1850-09-20T09:05:07' in mg-MG: 'AD 1850 Sep 20 00:00:00 - 09:05:07'",
      "parseDateWithPattern in the calendar the locale names returns '' for '2024-03-20' against 'yyyy-MM-dd' in ps-AF",
      "parseDateWithPattern weekday names in the format context and the stand-alone context reads the format weekday name of km",
      "parseDateWithPattern weekday names in the format context and the stand-alone context reads the stand-alone weekday name of km",
      "ranges that join a year's digits to the month's prints 1549-12-29 to 1549-12-31 in buddhist as '209212'",
      "ranges that join a year's digits to the month's prints 1549-12-29 to 1549-12-31 in buddhist as '9212'",
      "ranges that join a year's digits to the month's prints 1549-12-29 to 1550-03-04 in buddhist as '209212 ULwesine - 20933 UMgqibelo'",
      "ranges that join a year's digits to the month's prints 1549-12-29 to 2024-03-04 in roc as '36312 ULwesine - 1133 UMsombuluko'",
      "ranges that join a year's digits to the month's prints a zoned range with a two-digit year, a time and a zone name",
      "ranges with a two-digit year prints ast buddhist as 29/12/92 - 31/12/92 era budista",
      "roc ranges before the change date keep the engine's layout prints an asa zoned range with { hour: 'numeric' } as '29/12/363 10 - 31/12/363 10'",
      "roc ranges before the change date keep the engine's layout prints an asa zoned range with { timeStyle: 'short' } as '29/12/363 10:00 - 31/12/363 10:00'",
      "roc ranges before the change date keep the engine's layout prints asa '1549-12-29' to '1912-01-01' with { year: 'numeric', month: 'long' } as 'BROC 363 Desemba - ROC 1 Januari'",
      "the place of an ISO 8601 month beside a time formatDateTime prints '12 AM ଠାରେ ଜାନୁଆରୀ ବୁଧବାର' in or-IN",
      "the place of an ISO 8601 month beside a time formatDateTime prints '3 PM पेठ अगस्त बटवार' in ks-Deva",
    ),
  },
  {
    // Evidence, Chromium 153.0.8010.12 (Playwright 1.63.0), both engines: the languages of these rows (dz, eu, is,
    // mn, rm, yue) are among those without data in `chromium-missing-languages`, so the runtime resolves the tag to
    // en-US and drops its calendar: `formatDate("2024-07-10", "mn-u-ca-roc", ...)` is `Jul 10, 2024 AD`. The parser
    // reads a named calendar only where the runtime has it for that language, so it returns `""` for any text with
    // such a tag; `mn-u-ca-gregory` reads that one. Node does the same for `tlh-u-ca-buddhist`.
    id: "chromium-missing-languages-parsing",
    legs: ["chromium"],
    reason:
      "Chromium ships no locale data for these languages, so the parser refuses a tag that names another calendar and returns an empty string.",
    file: /\/parseWithPatternCalendar\.test\.ts$/,
    test: exactly(
      "formatDate short-month text parses back with MMM returns '2024-07-10' for '༡༠ ༧ ༢༥༦༧ BE' against 'd MMM yyyy GG' in dz-u-ca-buddhist",
      "formatDate short-month text parses back with MMM returns '2024-12-10' for '༡༠ 12 ༢༥༦༧ BE' against 'd MMM yyyy GG' in dz-u-ca-buddhist",
      "formatDate short-month text parses back with MMM round-trips every month in dz-u-ca-buddhist",
      "formatDate short-month text parses back with MMM round-trips every month in dz-u-ca-roc",
      "formatDate short-month text parses back with MMM round-trips every month in mn-u-ca-buddhist",
      "formatDate short-month text parses back with MMM round-trips every month in mn-u-ca-roc",
      "formatDate short-month text parses back with MMM round-trips every month in rm-u-ca-buddhist",
      "formatDate short-month text parses back with MMM round-trips every month in rm-u-ca-roc",
      "formatDate short-month text parses back with MMM round-trips every month in yue-u-ca-buddhist",
      "formatDate short-month text parses back with MMM round-trips every month in yue-u-ca-roc",
      "formatDate short-style text before an era's first year parses back round-trips 1549-12-29 in is-u-ca-roc",
      "formatDate short-style text before an era's first year parses back round-trips 1911-07-10 in is-u-ca-roc",
      "parseDateWithPattern reads one set of ISO month names in every year returns '1700-01-15' for 'K.o. 1700 urt. 15' in eu japanese",
      "parseDateWithPattern reads one set of ISO month names in every year returns '1700-01-15' for 'K.o. 1700 urtarrila 15' in eu japanese",
    ),
  },
  {
    // Evidence, Linux WebKit 26.6 (Playwright 1.63.0, Ubuntu 26.04's ICU 78.2), both engines, its own text beside
    // that of Node 26.15.0 (ICU 78.3, CLDR 48): vi `01h` for `01 giờ`; gd `07u` for `07`; Hebrew days in he as
    // `15` for `ט״ו` (the day is right on the polyfill); ja `午前0時05分～2時05分` for `午前12:05～…午前2:05`; ro, whose own
    // Hebrew range has `3 a.m.` where its own single dates have `03 a.m.`; and es-CL September as `〇九` for `九` in
    // Chinese digits.
    id: "webkit-locale-pattern-data",
    legs: ["webkit"],
    reason:
      "The ICU data under Linux WebKit has other hour, day and range patterns than CLDR 48 for these locales.",
    file: /\/(?:formatZonedRange|formatZonedRangeZoneStyle|hebrewDates|isoMonthNames|rangeFields|rangeZoneName)\.test\.ts$/,
    test: exactly(
      "D29: the engine's range stays when no end is at the hour a 12-hour cycle wraps formatDateTimeRange of 'ja' with era, year, month and time from '1990-04-02T00:05:00' is '西暦1990/4 午前12:05～西暦1990/4 午前2:05' (the start at midnight)",
      "a Hebrew date the engine miscounts prints the true day prints the true day in he-u-ca-hebrew",
      "a repaired range with its date and hour across a clock change names both zones in vi-u-ca-hebrew",
      "an ISO 8601 range with a day writes the month in the form it takes beside one formatZonedRange prints the Chilean short month without its stop across years in Chinese digits",
      "formatZonedRange where a zone name changes its digits across the range writes 2023-05-01T07:30:00+01:00[Africa/Casabl… to 2025-03-12T18:45:00+00:00[Africa/Casabl… in gd with both zone names",
      "formatZonedRange: a range the year check cannot read is not blank writes both ends of a Hebrew range whose zone names differ in shape",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1), both passes, its own Intl text beside that of Node 26 (ICU 78.3, CLDR 48).
    // CLDR 49 changes the patterns of hy (`2024 թ. փտվ 3` for `03 փտվ, 2024 թ.`, and spaces in ranges), th (`14:30 น.` for
    // `14:30`), ko (`2024/2/3` for `2024. 2. 3.`, `14:30:45` for `14시 30분 45초`), id (`3/2/24` for `03/02/24`), hi
    // (`3 फ़रवरी, 2024` for `3 फ़रवरी 2024`), vi (`3 tháng 2 2024` for `3 tháng 2, 2024`), is (`10.2026` for `10. 2026`),
    // tr (`3.2.2024` for `03.02.2024`), id and jv (ranges lose their spaces; jv also writes the numeric date `25-12` for
    // `25/12`), as (`২০২৩ মাৰ্চ ৫, দেও` for `৫ মাৰ্চ, ২০২৩, দেও`) and zu (the weekday first in a buddhist range). Bun's
    // text also has other patterns for en (`’24` for `24`, `Thu, AD, 6 AM` for `AD Thu, 6 AM`), my, af buddhist, eo,
    // and ja and tr japanese. The ja D29 row is an hour cycle and no pattern: `resolvedOptions().hourCycle` for ja with
    // `hour12: true` is `h11` on Bun and `h12` on Node, so a single time at 00:05 is `午前0:05`, the range
    // `午前0時05分～2時05分` agrees with it and GMT keeps the range.
    id: "bun-date-and-time-patterns",
    legs: ["bun"],
    reason:
      "Bun's locale data has other date and time patterns than CLDR 48 for these locales.",
    file: /\/(?:formatCalendar|formatCalendarUnix|formatCalendarUtc|formatCalendarZoned|formatDate|formatDateRange|formatDateTime|formatDateTimeRange|formatMonthDay|formatTime|formatUnix|formatYearMonth|formatZonedDateTime|formatZonedRange|formatZonedToParts|japaneseEraOrder|julianCutover|julianCutoverDigits|rangeFields|rangeLoss|yearPrinting)\.test\.ts$/,
    test: exactly(
      "D28: chinese and dangi related year at full width under year 2-digit leaves a gregory year 2-digit and a chinese year numeric untouched",
      "D29: the engine's range stays when no end is at the hour a 12-hour cycle wraps formatDateTimeRange of 'ja' with era, year, month and time from '1990-04-02T00:05:00' is '西暦1990/4 午前12:05～西暦1990/4 午前2:05' (the start at midnight)",
      "a month and day in two eras names no year tr prints both dates of a japanese range from before 1873 in full: 1860-03-05 to 2019-05-01",
      "a month and day in two eras names no year tr prints both dates of a japanese range from before 1873 in full: 1872-12-31 to 1873-01-01",
      "a range whose ends differ in a field a single date does not print formatDateTimeRange and formatZonedRange keep both hours (era, weekday and hour)",
      "a rebuilt range prints the field that tells its two dates apart formatDateRange of 'as' with weekday, month and day prints the year of dates a year apart",
      "formatCalendar locale matrix beyond-threshold absolute fallback for hy-AM as 22 մարտի, 2024 թ., 14:30",
      "formatCalendar locale matrix beyond-threshold absolute fallback for th-TH as 22 มีนาคม 2567 เวลา 14:30",
      "formatCalendar locale matrix formats tomorrow for th-TH as พรุ่งนี้ เวลา 14:30",
      "formatCalendarUnix locale matrix formats tomorrow for th-TH as พรุ่งนี้ เวลา 14:30",
      "formatCalendarUtc locale matrix formats tomorrow for th-TH as พรุ่งนี้ เวลา 14:30",
      "formatCalendarZoned locale matrix formats tomorrow for th-TH as พรุ่งนี้ เวลา 14:30",
      "formatDate before the ICU change date af buddhist prints 1549-12-29 as '12/29/2092 BE'",
      "formatDate formats valid date 2024-02-03 for hi-IN with options year numeric, month long, day numeric to 3 फ़रवरी 2024",
      "formatDate formats valid date 2024-02-03 for hy-AM with options dateStyle long to 03 փետրվարի, 2024 թ.",
      "formatDate formats valid date 2024-02-03 for hy-AM with options dateStyle medium to 03 փտվ, 2024 թ.",
      "formatDate formats valid date 2024-02-03 for hy-AM with options year numeric, month long, day numeric to 3 փետրվարի, 2024 թ.",
      "formatDate formats valid date 2024-02-03 for hy-AM with options year numeric, month short, day numeric to 3 փտվ, 2024 թ.",
      "formatDate formats valid date 2024-02-03 for id-ID with options dateStyle short to 03/02/24",
      "formatDate formats valid date 2024-02-03 for my-MM with options dateStyle full to ၂၀၂၄ ဖေဖော်ဝါရီ ၃ စနေ",
      "formatDate formats valid date 2024-02-03 for vi-VN with options year numeric, month long, day numeric to 3 tháng 2, 2024",
      "formatDateRange formats a valid date range for locale id-ID with options { dateStyle: 'short' } to 3/2/24 - 5/2/24",
      "formatDateRange formats a valid date range for locale jv-ID with options { dateStyle: 'long' } to 3 - 5 Februari 2024",
      "formatDateRange formats a valid date range for locale jv-ID with options { dateStyle: 'short' } to 03-02-2024 - 05-02-2024",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for hi-IN with options { year: 'numeric', month: 'long', …(4) } to 3 फ़रवरी 2024 को 2:30:45 pm बजे",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for hy-AM with options { dateStyle: 'long', timeStyle: 'long' } to 03 փետրվարի, 2024 թ., 14:30:45",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for hy-AM with options { dateStyle: 'medium', …(1) } to 03 փտվ, 2024 թ., 14:30:45",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for hy-AM with options { year: 'numeric', month: 'long', …(4) } to 3 փետրվարի, 2024 թ., 14:30:45",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for hy-AM with options { year: 'numeric', …(4) } to 3 փտվ, 2024 թ., 14:30",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for id-ID with options { dateStyle: 'short', …(1) } to 03/02/24, 14.30",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for my-MM with options { dateStyle: 'full', timeStyle: 'full' } to ၂၀၂၄ ဖေဖော်ဝါရီ ၃ စနေ ၁၄:၃၀:၄၅",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for th-TH with options { dateStyle: 'short', …(1) } to 3/2/67 14:30",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for th-TH with options { year: 'numeric', …(4) } to 03/02/2567 14:30",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for vi-VN with options { year: 'numeric', month: 'long', …(4) } to lúc 14:30:45 3 tháng 2, 2024",
      "formatDateTimeRange formats a valid datetime range for locale hi-IN with options { dateStyle: 'long', timeStyle: 'long' } to 3 फ़रवरी 2024, 2:30:45 pm - 4:46:15 pm",
      "formatDateTimeRange formats a valid datetime range for locale hy-AM with options { dateStyle: 'long', timeStyle: 'long' } to 3 փետրվարի, 2024 թ., 14:30:45 - 16:46:15",
      "formatDateTimeRange formats a valid datetime range for locale hy-AM with options { dateStyle: 'short', …(1) } to 03.02.24, 14:30-16:46",
      "formatDateTimeRange formats a valid datetime range for locale hy-AM with options { hour: 'numeric', minute: 'numeric' } to 14:30-16:46",
      "formatDateTimeRange formats a valid datetime range for locale id-ID with options { dateStyle: 'long', timeStyle: 'long' } to 3 Februari 2024 14.30.45 - 16.46.15",
      "formatDateTimeRange formats a valid datetime range for locale id-ID with options { dateStyle: 'short', …(1) } to 03/02/24 14.30-16.46",
      "formatDateTimeRange formats a valid datetime range for locale jv-ID with options { dateStyle: 'long', timeStyle: 'long' } to 3 Februari 2024, 14:30:45 - 16:46:15",
      "formatDateTimeRange formats a valid datetime range for locale jv-ID with options { dateStyle: 'short', …(1) } to 03-02-2024, 14:30 - 16:46",
      "formatDateTimeRange formats a valid datetime range for locale jv-ID with options { hour: 'numeric', minute: 'numeric' } to 14:30 - 16:46",
      "formatDateTimeRange formats a valid datetime range for locale vi-VN with options { dateStyle: 'long', timeStyle: 'long' } to 14:30:45 - 16:46:15 3 tháng 2, 2024",
      "formatMonthDay formats --12-25 for jv-ID as 25/12 with no options and short, 25 Des for medium, 25 Desember for full and long and 25 Desember for month long",
      "formatTime formats valid time 14:30:45 for ko-KR with options { hour: 'numeric', …(3) } to 14시 30분 45초",
      "formatTime formats valid time 14:30:45 for th-TH with options { hour: '2-digit', minute: '2-digit' } to 14:30",
      "formatTime formats valid time 14:30:45 for th-TH with options { timeStyle: 'short' } to 14:30",
      "formatUnix locale coverage — medium/short (UTC) formats for hy-AM as 29 փտվ, 2024 թ., 00:00",
      "formatUnix locale coverage — medium/short (UTC) formats for th-TH as 29 ก.พ. 2567 00:00",
      "formatYearMonth formats 2026-10 for is-IS as 10. 2026 with no options, 10. 2026 for short, okt. 2026 for medium, október 2026 for full and long and október 2026 for month long",
      "formatYearMonth formats 2026-10 for ko-KR as 2026. 10. with no options, Set { '26. 10.', '2026. 10.' } for short, 2026. 10. for medium, 2026년 10월 for full and long and 2026년 10월 for month long",
      "formatYearMonth formats 2026-10 for my-MM as ၂၀၂၆-၁၀ with no options, ၂၆-၁၀ for short, ၂၀၂၆ အောက် for medium, ၂၀၂၆ အောက်တိုဘာ for full and long and ၂၀၂၆ အောက်တိုဘာ for month long",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+03:00[Europe/Istanb… for tr-TR with options { year: 'numeric', …(6) } to 03.02.2024 14:30:45",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+04:00[Asia/Yerevan] for hy-AM with options { dateStyle: 'long', timeStyle: 'long' } to 03 փետրվարի, 2024 թ., 14:30:45 GMT+4",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+04:00[Asia/Yerevan] for hy-AM with options { dateStyle: 'medium', …(1) } to 03 փտվ, 2024 թ., 14:30:45",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+04:00[Asia/Yerevan] for hy-AM with options { year: 'numeric', month: 'long', …(4) } to 3 փետրվարի, 2024 թ., 14:30:45",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+04:00[Asia/Yerevan] for hy-AM with options { year: 'numeric', …(4) } to 3 փտվ, 2024 թ., 14:30",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+05:30[Asia/Kolkata] for hi-IN with options { year: 'numeric', month: 'long', …(4) } to 3 फ़रवरी 2024 को 2:30:45 pm बजे",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+06:30[Asia/Yangon] for my-MM with options { dateStyle: 'full', timeStyle: 'full' } to ၂၀၂၄ ဖေဖော်ဝါရီ ၃ စနေ မြန်မာ အချိန် ၁၄:…",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+07:00[Asia/Bangkok] for th-TH with options { dateStyle: 'short', …(1) } to 3/2/67 14:30",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+07:00[Asia/Bangkok] for th-TH with options { year: 'numeric', …(4) } to 03/02/2567 14:30",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+07:00[Asia/Ho_Chi_M… for vi-VN with options { year: 'numeric', month: 'long', …(4) } to lúc 14:30:45 3 tháng 2, 2024",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+07:00[Asia/Jakarta] for id-ID with options { dateStyle: 'short', …(1) } to 03/02/24, 14.30",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+09:00[Asia/Seoul] for ko-KR with options { year: 'numeric', …(4) } to 2024. 02. 03. 오후 02:30",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+09:00[Asia/Seoul] for ko-KR with options { year: 'numeric', …(5) } to 2024. 02. 03. 오후 02:30:45",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+09:00[Asia/Seoul] for ko-KR with options { year: 'numeric', …(6) } to 2024. 02. 03. 오후 02:30:45",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+09:00[Asia/Seoul] for ko-KR with options { year: 'numeric', …(6) } to 2024. 2. 3. 14시 30분 45초",
      "formatZonedRange formats valid zoned datetime range for hi-IN with { dateStyle: 'long', timeStyle: 'long' }",
      "formatZonedRange formats valid zoned datetime range for hy-AM with { dateStyle: 'long', timeStyle: 'long' }",
      "formatZonedRange formats valid zoned datetime range for hy-AM with { dateStyle: 'short', …(1) }",
      "formatZonedRange formats valid zoned datetime range for hy-AM with { hour: 'numeric', …(2) }",
      "formatZonedRange formats valid zoned datetime range for id-ID with { dateStyle: 'short', …(1) }",
      "formatZonedRange formats valid zoned datetime range for jv-ID with { dateStyle: 'long', timeStyle: 'long' }",
      "formatZonedRange formats valid zoned datetime range for jv-ID with { dateStyle: 'short', …(1) }",
      "formatZonedRange formats valid zoned datetime range for jv-ID with { hour: 'numeric', …(2) }",
      "formatZonedRange formats valid zoned datetime range for vi-VN with { dateStyle: 'long', timeStyle: 'long' }",
      "formatZonedToParts locale matrix — dateStyle/timeStyle returns exact parts for hy-AM",
      "formatZonedToParts locale matrix — dateStyle/timeStyle returns exact parts for th-TH",
      "japanese same-day time ranges before 1873 prints the day once from '1850-01-09T00:00:00' to '1850-01-09T09:00:00' in eo-001: 'm, 09 Jan 1850 n.e., 00-09'",
      "ranges that join a year's digits to the month's prints 1549-12-29 to 1550-03-04 in buddhist as '209212 ULwesine - 20933 UMgqibelo'",
      "ranges that join a year's digits to the month's prints 1549-12-29 to 2024-03-04 in roc as '36312 ULwesine - 1133 UMsombuluko'",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1) beside Node 26 (ICU 78.3, CLDR 48). CLDR 49 changes the names of my (the era
    // `အေဒီ` for `အဒေီ`), bn (`খ্রি.` for `খৃষ্টাব্দ`, and month names), fa (`ژانویه` for `ژانویهٔ`), jv (`AM` and `PM` for
    // `Isuk` and `Wengi`), af (`die middag` for `in die middag`) and the de roc era (`vdR` for `v. VR China`). Bun's text
    // also has `lauantai` for the fi `lauantaina`, and `فروری` for the Kashmiri `فرؤری`.
    id: "bun-month-era-and-day-period-names",
    legs: ["bun"],
    reason:
      "Bun's locale data spells these month, weekday, era and day period names in another way than CLDR 48.",
    file: /\/(?:formatDateTime|formatTime|formatZonedDateTime|getLocaleEraNames|getLocaleMeridiems|getLocaleMonthNames|isoMonthNames|japaneseEraOrder|julianCutoverStandIn|localeMonthNames|parseDateTimeWithPattern|parseDateWithPattern|parseTimeWithPattern|parseWithPatternTextForms|rangeFields|yearPrinting)\.test\.ts$/,
    test: exactly(
      "D25: a date before 1873 keeps the japanese order of day and month formats 1850-03-04 in my-u-ca-japanese with {} as အဒေီ ၀၄/၀၃/၁၈၅၀",
      "D29: a range whose pattern drops the day period both singles print formatDateTimeRange and formatZonedRange of 'af-NA' keep the period of both times",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTime prints the Kashmiri month after a time",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTimeRange prints both Kashmiri months before their days",
      "formatDateTime formats valid datetime 2024-02-03T14:30:45 for jv-ID with options { year: 'numeric', …(6) } to 03-02-2024, 02:30:45 Wengi",
      "formatTime formats valid time 14:30:45 for jv-ID with options { hour: '2-digit', …(3) } to 02:30:45 Wengi",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+07:00[Asia/Jakarta] for jv-ID with options { year: 'numeric', …(6) } to 03-02-2024, 02:30:45 Wengi",
      "getLocaleEraNames returns Gregorian era names (long/short/narrow) for bn-BD",
      "getLocaleEraNames returns Gregorian era names (long/short/narrow) for my-MM",
      "getLocaleMeridiems returns [Isuk, Wengi] for jv-ID",
      "getLocaleMonthNames returns 12 Gregorian month names (long/short/narrow) for bn-BD",
      "japanese field order before 1873 prints '1500-05-06' in my as 'အဒေီ ၀၆/၀၅/၀၀'",
      "japanese field order before 1873 prints '1850-05-06' in my as 'အဒေီ ၀၆/၀၅/၅၀'",
      "japanese field order before 1873 prints '1869-05-06' in my as 'အဒေီ ၀၆/၀၅/၆၉'",
      "localeMonthNames lists fa-IR month 0 as ژانویهٔ beside a year and ژانویهٔ in a full date",
      "parseDateTimeWithPattern weekday names in the format context reads fi's format weekday name, as a date writes it",
      "parseDateWithPattern in fa-IR, th-TH, ar-EG, fi-FI and pt-BR reads 0044-01-01 খৃষ্টাব্দ against yyyy-MM-dd GG in bn-BD as '0044-01-01'",
      "parseDateWithPattern in fa-IR, th-TH, ar-EG, fi-FI and pt-BR reads 0044-01-01 အဒေီ against yyyy-MM-dd GG in my-MM as '0044-01-01'",
      "parseDateWithPattern weekday names in the format context and the stand-alone context reads the format weekday name of fi",
      "parseTimeWithPattern meridiems and separators of the locales added to the matrix reads 2:30 Isuk against h:mm a in jv-ID as '02:30:00'",
      "parseTimeWithPattern meridiems and separators of the locales added to the matrix reads 2:30 PM against h:mm a in jv-ID as ''",
      "parseTimeWithPattern meridiems and separators of the locales added to the matrix reads 2:30 Wengi against h:mm a in jv-ID as '14:30:00'",
      "pattern parsers read canonically equivalent text alike parseDateWithPattern reads '15 ژانویهٔ 2024' of fa-IR-u-ca-gregory in NFC and NFD as '2024-01-15'",
      "pattern parsers read canonically equivalent text alike parseYearMonthWithPattern reads 'ژانویهٔ 2024' of fa-IR-u-ca-gregory in NFC and NFD as '2024-01'",
      "roc ranges before the change date keep the engine's layout prints de '1549-12-29' to '1549-12-31' with { dateStyle: 'short' } as 'v. VR China 63-12-29 - 63-12-31'",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1) beside Node 26 (ICU 78.3, CLDR 48). CLDR 49 changes the tr and fr zone names:
    // `TSİ` for `GMT+3`, `TU` for `UTC`. The pt `gmtFormat` goes from `GMT{0}` to `{0} GMT` (`-3 GMT`). zh-Hant, vi and
    // id drop the short generic name `ET` of America/New_York, so zh-TW, vi-VN and id-ID write `紐約時間`, `Giờ New York`
    // and `Waktu New York`. my gains names for the Greenland zones, so America/Scoresbysund has a summer name where Node
    // writes `GMT-၀၁:၀၀`. gl drops London's `hora de verán británica` in year 84610: `GMT+01:00`.
    id: "bun-zone-names",
    legs: ["bun"],
    reason:
      "Bun's locale data names these time zones in another way than CLDR 48.",
    file: /\/(?:formatTimeZoneName|formatZonedDateTime|formatZonedRange|formatZonedRangeDayPeriod|weekYearZoneNames)\.test\.ts$/,
    test: exactly(
      "D24: a zone name with digits writes the gl Hebrew date and zone of +084610-09-26T10:20:30+01:00[Europe/Lon…",
      "formatTimeZoneName season-independent styles (shortGeneric/longGeneric) returns the same name in January and July for id-ID",
      "formatTimeZoneName season-independent styles (shortGeneric/longGeneric) returns the same name in January and July for vi-VN",
      "formatTimeZoneName season-independent styles (shortGeneric/longGeneric) returns the same name in January and July for zh-TW",
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+03:00[Europe/Istanb… for tr-TR with options { dateStyle: 'long', timeStyle: 'long' } to 3 Şubat 2024 14:30:45 GMT+3",
      "formatZonedRange formats valid zoned datetime range for pt-BR with { hour: 'numeric', …(2) }",
      "formatZonedRange formats valid zoned datetime range for pt-PT with { hour: 'numeric', …(2) }",
      "formatZonedRange formats valid zoned datetime range for tr-TR with { dateStyle: 'long', timeStyle: 'long' }",
      "formatZonedRange where a range writes the period another way keeps the period and the dates for French, short width",
      "formatZonedRange where a zone name changes its digits across the range writes 2024-03-01T05:30:00-01:00[America/Score… to 2024-07-12T17:45:00-01:00[America/Score… in my with both zone names",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1) beside Node 26 (ICU 78.3, CLDR 48). CLDR 49 changes the he relative words
    // (`בשבוע שעבר` for `השבוע שעבר`). Bun's text also has `আগে` for the bn `পূর্বে`; `minggu kepungkur` for the jv
    // `pekan wingi`, and `3 dina kepungkur` for `3 dino kepungkur`; `ngày mai` for the vi `Ngày mai` and `2 tiếng` for
    // `2 giờ`; `घंटे और` for the hi `घंटे, और`; and `၁ ရက်၊ ၂ နာရီ နှင့်` for the my list `၁ ရက် - ၂ နာရီနှင့်`.
    id: "bun-relative-time-and-unit-words",
    legs: ["bun"],
    reason:
      "Bun's locale data has other relative time, unit and list words than CLDR 48 for these locales.",
    file: /\/(?:formatCalendar|formatCalendarUnix|formatCalendarUtc|formatCalendarZoned|formatDuration|formatRelativeDate|formatRelativeDateTime|formatRelativeTime)\.test\.ts$/,
    test: exactly(
      "formatCalendar locale matrix formats tomorrow for vi-VN as lúc 14:30 Ngày mai",
      "formatCalendarUnix locale matrix formats tomorrow for vi-VN as lúc 14:30 Ngày mai",
      "formatCalendarUtc locale matrix formats tomorrow for vi-VN as lúc 14:30 Ngày mai",
      "formatCalendarZoned locale matrix formats tomorrow for vi-VN as lúc 14:30 Ngày mai",
      "formatDuration renders P1DT2H30M for locale hi-IN",
      "formatDuration renders P1DT2H30M for locale my-MM",
      "formatDuration renders P1DT2H30M for locale vi-VN",
      "formatRelativeDate formats 2023-03-15 for he-IL with default options as השנה שעברה",
      "formatRelativeDate formats 2024-02-23 for jv-ID with largestUnit week, numeric always as 3 pekan kepungkur",
      "formatRelativeDate formats 2024-03-08 for he-IL with default options as השבוע שעבר",
      "formatRelativeDate formats 2024-03-08 for jv-ID with default options as pekan wingi",
      "formatRelativeDate formats 2024-03-12 for jv-ID with style narrow as 3 dino kepungkur",
      "formatRelativeDate formats 2024-03-22 for he-IL with default options as השבוע הבא",
      "formatRelativeDate formats 2024-03-22 for jv-ID with default options as pekan ngarep",
      "formatRelativeDate formats 2025-03-15 for he-IL with default options as השנה הבאה",
      "formatRelativeDateTime formats 2024-03-15T11:59:15 for bn-BD with default options as ৪৫ সেকেন্ড পূর্বে",
      "formatRelativeTime formats 11:58:30 for bn-BD with largestUnit second, numeric always as ৯০ সেকেন্ড পূর্বে",
      "formatRelativeTime formats 11:59:15 for bn-BD with default options as ৪৫ সেকেন্ড পূর্বে",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1) beside Node 26 (ICU 78.3, CLDR 48): with `-u-ca-iso8601` the month and the weekday
    // change places (`پنجشنبه سپتمبر` for `سپتمبر پنجشنبه` in fa-AF; the same in vi, ks, kde, kk, az-Cyrl, and in ru and ca
    // ranges of a month and a weekday). bg adds `ч.` to a time, and es-CL has a 24-hour time and `sep` for `sept`.
    id: "bun-iso8601-month-order",
    legs: ["bun"],
    reason:
      "Bun's ISO 8601 calendar texts order the month and the weekday, and write the time, in another way than CLDR 48.",
    file: /\/isoMonthNames\.test\.ts$/,
    test: exactly(
      "an ISO 8601 month beside a weekday alone formatDateTime prints 'Tháng 2 Thứ Bảy' in vi-u-ca-iso8601",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTime prints the Bulgarian short month of a date and time style",
      "an ISO 8601 month keeps the place and the form of a healthy release formatDateTime prints the Kashmiri month after the weekday's era gap",
      "an ISO 8601 month whose empty place shows only its separator formatDateTime prints 'Mwedi wa Nnyano na Nnyano na M Liduva l…' in kde-u-ca-iso8601",
      "an ISO 8601 month whose empty place shows only its separator formatDateTime prints 'اقپان جۇما, 08' in kk-CN-u-ca-iso8601",
      "an ISO 8601 month whose empty place shows only its separator formatDateTime prints 'سپتمبر پنجشنبه' in fa-AF-u-ca-iso8601",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'maig dg. - desembre dt.' for a month and weekday in ca-u-ca-iso8601",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'Май Б. - Декабр Ч.А.' for a month and weekday in az-Cyrl-u-ca-iso8601",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'Мамыр жс - Желтоқсан сс' for a month and weekday in kk-u-ca-iso8601",
      "an ISO 8601 range that writes no day or year takes its month names as the single texts do formatDateRange prints 'май вс - декабрь вт' for a month and weekday in ru-u-ca-iso8601",
      "an ISO 8601 range with a day writes the month in the form it takes beside one formatZonedRange prints the Chilean short month without its stop across years in Chinese digits",
      "the place of an ISO 8601 month beside a time formatDateTime prints '3 PM पेठ अगस्त बटवार' in ks-Deva",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1) beside Node 26 (ICU 78.3, CLDR 48): a Hebrew day is `15 בתמוז` for `ט״ו בתמוז`,
    // and az with `arab` digits writes `-١` where Node writes `-standart onluq kəsr١`.
    id: "bun-hebrew-and-az-digits",
    legs: ["bun"],
    reason:
      "Bun's locale data writes these numbers as plain digits where CLDR 48 has Hebrew numerals or words beside them.",
    file: /\/(?:hebrewDates|julianCutoverStandIn)\.test\.ts$/,
    test: exactly(
      "a Hebrew date the engine miscounts prints the true day prints the true day in he-u-ca-hebrew",
      "a negative year in a numbering system the engine decorates writes the sign of an az buddhist range before the words",
      "a negative year in a numbering system the engine decorates writes the sign of an az buddhist single date once, before the words",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1): its own `formatRange` prints `5734 (zi: 4), 3 a.m. WET (Casablanca) – …`, and GMT
    // prints the same. The test expects the two single texts, `03 a.m.`, which GMT writes where it repairs Hebrew
    // dates. That repair is idle on Bun: ICU 79.1 reads the far Hebrew days right that ICU 78.3 miscounts
    // (`isHebrewDateCompatNeeded` is false), so the engine's range stays.
    id: "bun-ro-hebrew-range-hour",
    legs: ["bun"],
    reason:
      "Bun needs no Hebrew date repair, so its range keeps the engine's one-digit hour where the test expects two single texts.",
    file: /\/formatZonedRangeZoneStyle\.test\.ts$/,
    test: exactly(
      "formatZonedRange: a range the year check cannot read is not blank writes both ends of a Hebrew range whose zone names differ in shape",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1) beside Node 26 (ICU 78.3, CLDR 48): with `-u-ca-iso8601` Bun's own text has an era
    // name or a 24-hour time that Node leaves out: `AD 2024 Feb` for `2024 Feb`, `d.Hr. sâm.` for `sâm.`, and
    // `2024 February 24, 12:00-17:00` for `2024 February 24, 12:00-5:00 PM`. The ks-Arab rows also spell February `فروری`
    // for `فرؤری`.
    id: "bun-iso8601-era-and-hour-cycle",
    legs: ["bun"],
    reason:
      "Bun's ISO 8601 calendar texts have an era name or a 24-hour time where CLDR 48 has none.",
    file: /\/isoMonthNames\.test\.ts$/,
    test: exactly(
      "a month name an era adds to an ISO 8601 numeric month formatDateTimeRange adds both names beside a shared year text",
      "a month name an era adds to an ISO 8601 numeric month formatDateTimeRange adds both names for a 2-digit month in af-u-ca-iso8601",
      "a month name an era adds to an ISO 8601 numeric month formatDateTimeRange adds both names for a narrow month in af-u-ca-iso8601",
      "a month name an era adds to an ISO 8601 numeric month is a part of formatDateToParts",
      "a month name an era adds to an ISO 8601 numeric month is printed by formatDate",
      "a month name an era adds to an ISO 8601 numeric month is printed by formatDateRange",
      "a month name in an ISO 8601 range formatDateTimeRange prints '101 July 10 at 2 PM - 2025 July 10 at 2…' for across eras in en-US-u-ca-iso8601",
      "a month name in an ISO 8601 range formatDateTimeRange prints '2024 February 24, 12:00-5:00 PM'",
      "a month name in an ISO 8601 range formatDateTimeRange prints 'lúc 14 101 tháng 7 10 - lúc 14 2025 thá…' for across eras in vi-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'Jumamosi' in sw-KE-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'dissabte 08' in oc-ES-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'sáb, 8:05' in es-PY-u-ca-iso8601",
      "an ISO 8601 layout with no month formatDateTime prints 'sâm.' in ro-u-ca-iso8601",
      "an ISO 8601 month whose empty place stands before a joining word formatZonedDateTime prints the month before the word",
      "an ISO 8601 range from before year 1 in Chinese digits is not empty",
      "an ISO 8601 range keeps a month whose number is also an hour or a time zone formatDateTimeRange prints both month names across the eras",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months of a zoned range",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a narrow era and a year",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era across two years",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era and a year",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era in one year",
      "an ISO 8601 range of times that adds dates to a weekday with an era writes both months with a short era, a year and a day",
      "an ISO 8601 range the engine writes without a month name formatDateRange keeps '01 f. 2 - 74 x. 17' in gl-u-ca-iso8601",
      "an ISO 8601 range the engine writes without a month name formatDateRange keeps '05-05 - 06-06' in tn-BW-u-ca-iso8601",
      "an ISO 8601 range with a day writes the month in the form it takes beside one formatDateTimeRange prints the Dzongkha month as the number it takes beside a day",
      "an ISO 8601 range with a day writes the month in the form it takes beside one formatZonedRange prints the Vietnamese short month across years in Chinese digits",
      "an ISO 8601 range writes a name where the single date with a day counts the month formatDateTimeRange prints the short month name across a day",
      "an ISO 8601 range writes a name where the single date with a day counts the month formatZonedRange does not take an added day for the month across the eras",
      "the month names of an ISO 8601 range of two dates with times are both printed by formatDateTimeRange",
      "the month names of an ISO 8601 range of two dates with times are both printed by formatZonedRange with a full time",
      "the order of an ISO 8601 year and month beside a time and an era keeps the month after the year where the calendar writes it there",
      "the order of an ISO 8601 year and month beside a time and an era keeps the year first",
      "the place of an ISO 8601 month beside a time formatDateTime prints '9:00 AM पेठ (माह: जून)' in ks-Deva",
      "the place of an ISO 8601 month beside a time formatDateTime prints '۳:۰۵ PM پٮ۪ٹھؠ (رؠتھ: فرؤری)' in ks-Arab-IN",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1): `Intl.DateTimeFormat.supportedLocalesOf(["bih"])` is empty and `bih` resolves to
    // `en-US`, so the range is `May 15 at 1:25 PM - June 20 at 4:40 PM`. Node 26 reads `bih` as `bho` and writes
    // `मई १५ १:२५ PM - जून २० ४:४० PM`.
    id: "bun-bihari-locale-missing",
    legs: ["bun"],
    reason:
      "Bun has no data for the bih locale tag and writes its dates in English.",
    file: /\/isoMonthNames\.test\.ts$/,
    test: exactly(
      "an ISO 8601 range of times keeps the engine's times and both months formatDateTimeRange prints 'मई १५ १:२५ PM - जून २० ४:४० PM' for 2024-05-15T13:25 to 2024-06-20T16:40 in bih-u-ca-iso8601 with no day",
    ),
  },
  {
    // Evidence, Bun 1.5.0 (ICU 79.1) beside Node 26 (ICU 78.3, CLDR 48): for Europe/London in winter, en-US writes
    // `GMT+0` and `GMT+00:00` where Node writes `GMT` and `Greenwich Mean Time`, and en-GB writes `GMT+00:00` for
    // `Greenwich Mean Time`: CLDR 49 takes Europe/London out of the GMT metazone.
    id: "bun-london-zone-name-as-offset",
    legs: ["bun"],
    reason:
      "Bun names London's winter time by its offset (GMT+0, GMT+00:00) where CLDR 48 has GMT and Greenwich Mean Time.",
    file: /\/(?:formatZonedDateTime|formatZonedRangeBranches|formatZonedRangeClockChange)\.test\.ts$/,
    test: exactly(
      "formatZonedDateTime formats valid zoned datetime 2024-02-03T14:30:45+00:00[Europe/London] for en-GB with options { dateStyle: 'full', timeStyle: 'full' } to Saturday, 3 February 2024 at 14:30:45 G…",
      "formatZonedRange — D16 and D17 branch order D16 alone writes each endpoint's long zone name and calls no range parts method",
      "formatZonedRange: a same-day range across a clock change keeps one name where both ends have the same one",
      "formatZonedRange: a same-day range across a clock change keeps the engine's text where it names both zones already",
      "formatZonedRange: a same-day range across a clock change names both zones in en-US with a long name: 1:30 AM British Summer Time - 3:00 AM G…",
      "formatZonedRange: a same-day range across a clock change names both zones in en-US with a short name: 1:30 AM GMT+1 - 3:00 AM GMT",
      "formatZonedRange: a same-day range across a clock change tells the two passes of a repeated hour apart",
    ),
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
