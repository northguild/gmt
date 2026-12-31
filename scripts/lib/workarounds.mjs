/**
 * The workaround groups GMT keeps for `temporal-polyfill` and runtime-ICU defects: each one's
 * removal trigger and removal steps (temporalCompat README). `scripts/temporal-compat.mjs` prints
 * and snapshots them on Node; `scripts/lib/native-suite-compat.mjs` judges them in each browser of
 * the native suite. Both read this one list, so no engine can disagree about what a group is.
 *
 * A group with `engines` is a defect only those engines show; its probes passing anywhere else
 * proves nothing (see `workaroundState`). The ids are the ones in `ENGINE_IDS`, one per JavaScript
 * engine, so the same group reads the same on Node and on Chromium, which both run V8.
 *
 * A group with `releases` is a defect only some releases of a runtime show, said in words; its
 * probes passing proves only that this run is on another release.
 *
 * Node built-ins only, no command on import, so a test can import it.
 */
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
/** packages/gmt, where the polyfill is installed and resolved from. */
export const GMT_DIR = join(ROOT, "packages/gmt");
const COMPAT_README = "packages/gmt/src/internal/temporalCompat/README.md";

/**
 * The JavaScript engine each native-suite leg runs on, as a group's `engines` names it. Node and
 * Chromium are both V8: a defect in V8 or in the ICU it bundles reads the same on both. WebKit
 * runs on two hosts (Playwright's build on Linux, and on macOS the ICU and time zone data Apple
 * ships), so it has two legs of one engine. `node-next` is the newest Node, also V8. Bun
 * embeds JavaScriptCore, so `bun` is WebKit's engine. The keys are
 * the native-suite legs, in leg order: the one list every canary script derives its legs from.
 * @type {Readonly<Record<
 *   "node" | "chromium" | "firefox" | "webkit" | "webkit-macos" | "node-next" | "bun",
 *   "v8" | "firefox" | "webkit">>}
 */
export const ENGINE_IDS = Object.freeze({
  node: "v8",
  chromium: "v8",
  firefox: "firefox",
  webkit: "webkit",
  "webkit-macos": "webkit",
  "node-next": "v8",
  bun: "webkit",
});

/** Legs that Node itself runs. They have no `temporal-compat-<leg>` verdict: the Node workaround
 * check runs the oldest V8 that GMT covers, and that one decides. */
export const NODE_LEGS = Object.freeze(["node", "node-next"]);

export const WORKAROUNDS = [
  {
    defects: ["D16"],
    title: "D16 — formatRange drops O and long zone-name widths (ICU-20548)",
    trigger:
      "an ICU release that fixes ICU-20548 is bundled by the floor of every Node line in engines.node and by every browser the native suite runs, so every D16 repro passes on every engine: this check reports the Node it runs on, the gmt-floor CI legs show each floor (every formatZonedRange row passes there with the repair deleted), and the weekly run's compat check in each browser (the temporal-compat-chromium, -firefox, -webkit, -webkit-macos and -bun verdicts) reports the rest; D16 is removable only when all of them say so",
    steps: [
      "Delete rangeWithRepairedZoneNames (internal/rangeZoneStyle.ts), the zoneNames branch of zonedRangeText and of rangeWithRepairedParts, isRangeZoneNameCompatNeeded in capabilities.ts and its export in index.ts, the D16 repros and the test blocks and stubs that name the gate. Only with D17 gone too, delete formatZonedRangeBranches.test.ts, repairRangeText.ts and repairRangeParts.ts with their tests, and all of rangeZoneStyle.ts but requestedZoneStyle, lacksZoneName and what they read and the Fields test blocks that read repairRangeParts; rangeSingles.ts stays.",
      "Keep every formatZonedRange row: their values are the field formats and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 16.`,
    ],
  },
  {
    defects: ["D17"],
    // SpiderMonkey only: on any other engine the probes pass because the defect is not there.
    engines: ["firefox"],
    title:
      "D17 — formatRange writes AM/PM for a flexible dayPeriod next to a timeZoneName (SpiderMonkey)",
    trigger:
      "the weekly run's compat check in Firefox (the temporal-compat-firefox verdict) reports D17 removable: every D17 repro passes in the Firefox the native suite runs, once Bugzilla 2085525 ships. Firefox is the only engine in D17's scope; this check runs on Node, where D17 is out of scope and never removable",
    steps: [
      "Delete the D17 repairs of internal/rangeDayPeriods.ts (keepingDayPeriods stays while D29 is live), the dayPeriods branch of zonedRangeText, isRangeDayPeriodCompatNeeded in capabilities.ts and its export in index.ts, the D17 repros, formatZonedRangeDayPeriod.test.ts, hebrewDatesDayPeriod.test.ts and the test blocks and stubs that name the gate. Only with D16 gone too, delete formatZonedRangeBranches.test.ts, repairRangeText.ts and repairRangeParts.ts with their tests, and all of rangeZoneStyle.ts but requestedZoneStyle, lacksZoneName and what they read and the Fields test blocks that read repairRangeParts; rangeSingles.ts stays.",
      "Keep every other formatZonedRange row: the values are the requested forms and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 17.`,
    ],
  },
  {
    defects: ["D19"],
    // A polyfill defect that shows only on an engine whose Intl.DateTimeFormat keeps a time zone
    // identifier as written: JavaScriptCore today. V8 and SpiderMonkey return the primary
    // identifier, so the probe passes there whatever the polyfill does.
    engines: ["webkit"],
    title:
      "D19 — ZonedDateTime#equals answers false for two identifiers of one zone where resolvedOptions keeps the identifier (JavaScriptCore)",
    trigger:
      "a temporal-polyfill release whose TimeZoneEquals finds the primary identifier on a host whose Intl.DateTimeFormat#resolvedOptions returns the identifier as written, so the D19 probe (Etc/UTC equals UTC, ECMA-402 §6.5) passes in the WebKit and Bun the native suite runs: the weekly run's compat check in both (the temporal-compat-webkit, temporal-compat-webkit-macos and temporal-compat-bun verdicts) reports it. JavaScriptCore, which WebKit and Bun run, is the only engine in D19's scope; this check runs on Node, where D19 is out of scope and never removable",
    steps: [
      "Delete timeZoneEquals.ts, its exports in index.ts, isTimeZoneEqualsCompatNeeded in capabilities.ts and the D19 repros; isCalendarDifferenceAcrossZones (internal/zonedWallClockDifference.ts) compares with new Temporal.ZonedDateTime(0n, id).equals(...) again, and zonedUntil calls one.until(two, options) without reading two in one's identifier first (the end variable).",
      "Keep every diffZoned and intervalLengthZoned row: the values are TimeZoneEquals answers and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 19.`,
    ],
  },
  {
    defects: ["D22"],
    title:
      "D22 — a zoned relativeTo or start in a repeated hour is measured from the wrong instant, so total, round and until in a date unit answer wrongly from the later pass, and wrongly or not at all from the earlier pass when the end falls in the later pass at a lower wall clock; where a TC39 Assert fails no value exists (tc39/proposal-temporal#3336), including after a skipped hour, and GMT returns its sentinel where the polyfill extrapolates",
    trigger:
      'a temporal-polyfill release on which every D22 repro passes, P7D with largestUnit "week" giving P1W among them, and which gives no value in totalsWithNoValue, noDayCorrection and emptyDaySpan, where TC39 Asserts (tc39/proposal-temporal#3336); if #3336 gives these lengths a value instead, the rows, the throws and the repros change together',
    steps: [
      "Delete the D22 repros and readOrNone in probeRepros.ts with readOrNone's tests in capabilities.test.ts, isNudgeOriginCompatNeeded in capabilities.ts and its export in index.ts, and internal/zonedDifference/nudgeOrigin.ts with its three calls in zonedWallClockDifference.ts (the originTotalBySpec and originRoundBySpec operands in durationTotal and durationRound, and untilTakesSpecPath with the block in zonedUntil that calls untilAtLimit), then internal/zonedDifference/operations.ts, the exports of possibleEpochNanoseconds, epochNanosecondsFor, utcEpochNanoseconds and isValidEpoch from zonedWallClock.ts that nothing else calls, WHAT_BREAKS.D22 in apps/dox/src/data/temporal-compat.ts, and this entry. Then drop the imports and locals tsc reports unused.",
      "Keep the throws' rows in test/laterPassOrigin.test.ts, test/noSpecValue.test.ts and the later-pass rows in internal/lengthFromNow.test.ts: the values are the specification's, but the repros are samples, so run these on the release first and keep D22 if a row fails.",
      `Full wording: ${COMPAT_README} § Removal steps 22.`,
    ],
  },
  {
    defects: ["D23"],
    // Judged on every engine. Only V8 aborts, but SpiderMonkey and JavaScriptCore also resolve no
    // `year` for these patterns, and JavaScriptCore types the part `unknown`.
    title:
      "D23 — formatToParts and formatRangeToParts abort V8 on a week-of-year year field (nodejs/node#67076)",
    trigger:
      "the D23 repro passes on every engine (a te-u-ca-buddhist formatter with year numeric and month long resolves that locale and a year): in this check, and in the temporal-compat-chromium, -firefox, -webkit, -webkit-macos and -bun verdicts; the Node child-process confirmation of scripts/canary/weekYear.mjs exits 0 with a year part, and the gmt-floor CI legs pass every week-year row on the floor of every Node line in engines.node with D23 deleted",
    steps: [
      "Delete weekYearSynth.ts and its test, the crash signal and path B in weekYearGuard.ts (a flagged formatter takes native parts with the year patched everywhere), and the D23 repro in repros.ts.",
      "Keep every expected-value row: the values are ECMA-402's and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 23.`,
    ],
  },
  {
    defects: ["D24"],
    title:
      "D24 — CLDR date patterns print the week-of-year year where the calendar year is meant (internal/weekYearGuard.ts)",
    trigger:
      "every engine's compat verdict passes every D24 repro, and the weekly sweep of scripts/canary/weekYear.mjs flags no locale, calendar or option set",
    steps: [
      "Delete weekYearGuard.ts, weekYearSynth.ts, weekYearText.ts, weekYearRange.ts and its tests, and the forgetWeekYearRange hook in rangeRepairs.ts (first move digitRuns, digitSetOf, digitsOf and DigitRun to a new module, and keep formatRangeChecked in another new module as a plain formatRange call) (rangeRepairs.ts and rangeHooks.ts stay while D25, D27 or D29 is live), the construct hook and forgetWeekYearVerdicts call in formatterCache.ts, weekYearSource.test.ts and the D24 repros in repros.ts.",
      "Keep every expected-value row (weekYearSingle.test.ts and the abort rows): the values are ECMA-402's and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 24.`,
    ],
  },
  {
    defects: ["D25"],
    title:
      "D25 — the japanese calendar prints Japanese eras before 1873-01-01 (internal/yearPrinting.ts)",
    trigger:
      "every engine's compat verdict passes both D25 repros: en-u-ca-japanese prints 2 BC for ISO -0001-07-10 and 1872 AD for 1872-12-31 (tc39/proposal-intl-era-monthcode#86, tc39/test262#4877)",
    steps: [
      "Delete the era branch of repairYearPrinting in yearPrinting.ts (beforeEras, datedParts, the Gregorian twin, the era flag), eraLayout.ts (first move FIRST_JAPANESE_ERA_YEAR to rangeFields.ts while D29 is live), addedEraName in yearPrinting.ts and rangeHooks.ts, the eras argument of rangeStandText.ts, the era branches of yearPrintingRange.ts (crossingRangeText, beforeErasRange, standLayout, eraStands; the file itself when D27 is also gone), isJapaneseEraCompatNeeded in capabilities.ts and its rows in yearPrintingProbes.test.ts, the crossingRange and addedRange hooks in rangeHooks.ts and rangeRepairs.ts with AddedRangeContext and addedRangeText in rangeAddedText.ts, rangeAddedFields.ts when D29 is also gone, rangeStandText.ts when D37 is also gone, rangeAddedText.ts and rangeZoneName.ts when D37, D38 and D39 are also gone, rangeFallback.ts with its test once nothing imports it, rangeFieldValues.ts when D29 is also gone, and the D25 repros in repros.ts.",
      "Keep every D25 row in yearPrinting.test.ts: the values are the proposal's and hold either way.",
      "repairedFormatter.ts stays while D29, D37, D38 or D39 is live.",
      `Full wording: ${COMPAT_README} § Removal steps 25.`,
    ],
  },
  {
    defects: ["D26"],
    title:
      "D26 — an islamic calendar prints a negative year before the Hijra (internal/yearPrinting.ts)",
    trigger:
      "every engine's compat verdict passes the D26 repro: en-u-ca-islamic-civil prints a different era text for ISO 600-07-10 and 2025-07-10",
    steps: [
      "Delete the Hijra branch of repairYearPrinting in yearPrinting.ts (beforeHijra, the islamic flag), isIslamicEraCompatNeeded in capabilities.ts and the D26 repro in repros.ts.",
      "Keep the D26 rows except those that assert the empty value, which a fixed engine replaces with the era's text.",
      `Full wording: ${COMPAT_README} § Removal steps 26.`,
    ],
  },
  {
    defects: ["D27"],
    title:
      "D27 — ja japanese leaves the era year unpadded under year 2-digit and in Latin digits under another numbering system (internal/yearPrinting.ts, internal/japaneseNumerals.ts)",
    trigger:
      "every engine's compat verdict passes both D27 repros: ja-u-ca-japanese with year 2-digit prints 令和06年 for 2024-07-10, and ja-u-ca-japanese-nu-arab with year numeric prints 令和٦年",
    steps: [
      "Delete the padding branch of repairYearPrinting in yearPrinting.ts (padPart, shiftOf, the pad flag), paddedRange in yearPrintingRange.ts, isJapaneseTwoDigitYearCompatNeeded in capabilities.ts, japaneseNumerals.ts and its call in guardedDateTimeFormat (formatterCache.ts), isJapaneseNumberingSystemCompatNeeded in capabilities.ts and the D27 repros in repros.ts.",
      "Keep every D27 row: 令和06年, 令和٦年 and 元 are the values either way.",
      `Full wording: ${COMPAT_README} § Removal steps 27.`,
    ],
  },
  {
    defects: ["D28"],
    title:
      "D28 — chinese and dangi pad the related year under year 2-digit (internal/yearPrinting.ts)",
    trigger:
      "every engine's compat verdict passes the D28 repro: en-u-ca-chinese with year 2-digit prints the related year 5 for ISO 0005-07-10",
    steps: [
      "Delete widenRelatedYear in yearPrinting.ts and its call in guardedDateTimeFormat (formatterCache.ts), isRelatedYearWidthCompatNeeded in capabilities.ts and the D28 repro in repros.ts; with D25 to D27 gone too, delete yearPrinting.ts and its hook in construct.",
      "Keep every D28 row: the related year at full width is ECMA-402's value.",
      `Full wording: ${COMPAT_README} § Removal steps 28.`,
    ],
  },
  {
    defects: ["D29"],
    title:
      "D29 — a range drops, repeats or garbles a field of one date (internal/rangeFields.ts)",
    trigger:
      "every engine's compat verdict passes every D29 repro (rangeFieldRepros.ts, one range per upstream defect and, in rangeLossCases, one per range wrong for its two dates alone, so the gate stays on while any one fails), and the weekly sweep of scripts/canary/rangeFields.mjs flags no locale, calendar or option set",
    steps: [
      "Delete rangeFields.ts, rangeDetector.ts, rangeLoss.ts and their tests (move the rows of rangeFields.test.ts and rangeLoss.test.ts that hold on every engine to a test of the format functions), isRangeFieldCompatNeeded, isRangeLossCompatNeeded and isBrokenRange in capabilities.ts, rangeFieldRepros.ts and the D29 repros in repros.ts, and scripts/canary/rangeFields.mjs with its entry in .fallowrc.jsonc. In formatDateRange.ts and formatDateTimeRange.ts replace formatRangeRepaired with ensureRangeHooks() and formatRangeChecked, both from internal/rangeRepairs, and in zonedRangeText (formatZonedRange.ts) delete the rangeFieldsText call and the branch that uses its text (its ensureRangeHooks call stays). When D24, D25 and D27 are also gone, delete rangeRepairs.ts, rangeHooks.ts and the module D24 made for formatRangeChecked with those calls. rangeFieldValues.ts stays while D25 is live (yearPrintingRange.ts imports rangeFieldsEqual); rangeFallback.ts stays while D16, D17 or D25 use it, patternKey.ts while D24 does. Remove the D29 rows of yearPrintingDormant.test.ts, the rangeVerdict rows of isoMonthNames.test.ts, the D29 row and the unsupported-locale block of yearPrintingProbes.test.ts, the isRangeFieldCompatNeeded test stubs, and the vi.mock of rangeFields in formatZonedRangeFields.test.ts with the row that forces a text. Drop the D29 half of the keepingDayPeriods gate (rangeDayPeriods.ts), and with D17 gone too delete that file and its calls.",
      "Keep every row of formatZonedRangeFields.test.ts: the ranges are ECMA-402's. A row whose range hit a broken pattern may now print CLDR's rewritten range text instead of the fallback; check it against the fixed engine's own formatRange and update that row.",
      `Full wording: ${COMPAT_README} § Removal steps 29.`,
    ],
  },
  {
    defects: ["D30"],
    title:
      "D30 — islamic and islamic-rgsa resolve as written (internal/formatterCache.ts)",
    trigger:
      "every engine's compat verdict passes both D30 repros: en-u-ca-islamic resolves islamic-tbla and en-u-ca-islamic-rgsa resolves a calendar other than islamic-rgsa (tc39/proposal-intl-era-monthcode#99)",
    steps: [
      "Delete islamicResolved and islamicTag and their call in construct (formatterCache.ts), isIslamicCalendarResolutionCompatNeeded in capabilities.ts and the D30 repros in repros.ts.",
      "Keep every row of islamicCalendarResolution.test.ts: the calendars are the proposal's and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 30.`,
    ],
  },
  {
    defects: ["D31"],
    title:
      "D31 — a coptic date before AM 1 prints 1 - year and no era (internal/copticEra.ts)",
    trigger:
      "every engine's compat verdict passes the D31 repro: en-u-ca-coptic prints the signed year -285 and the same era name as a later date for ISO -0001-07-10 (ICU-23277; unicode-org/icu#4081)",
    steps: [
      "Delete internal/copticEra.ts, its call in construct (formatterCache.ts), isCopticEraCompatNeeded in capabilities.ts and the D31 repro in repros.ts.",
      "Keep every row of copticEra.test.ts and the coptic rows of weekYearRange.test.ts and weekYearRangeText.test.ts: the signed years are Intl era/monthCode Table 2's and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 31.`,
    ],
  },
  {
    defects: ["D32"],
    // JavaScriptCore only: on any other engine the probe passes because the defect is not there.
    engines: ["webkit"],
    title:
      "D32 — the Islamic era changes in the middle of 1 Muharram of year 1 (internal/islamicEpochEra.ts)",
    trigger:
      "the weekly run's compat check in WebKit and Bun (the temporal-compat-webkit, temporal-compat-webkit-macos and temporal-compat-bun verdicts) passes the D32 repro: islamic-civil, islamic-tbla and islamic-umalqura print the same era at the first and the last hour of their epoch day in UTC (WebKit 331724)",
    steps: [
      "Delete internal/islamicEpochEra.ts, its call in construct (formatterCache.ts), its call in localFieldsOf (rangeFieldValues.ts), isIslamicEpochEraCompatNeeded in capabilities.ts and the D32 repro in repros.ts.",
      "Keep every row of islamicEpochEra.test.ts: the epoch day and the era are Intl era/monthCode Table 2's and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 32.`,
    ],
  },
  {
    defects: ["D34"],
    // JavaScriptCore only: on any other engine the probe passes because the defect is not there.
    engines: ["webkit"],
    title:
      "D34 — the Coptic era changes in the middle of 1 Tout AM 1 (internal/copticEra.ts)",
    trigger:
      "the weekly run's compat check in WebKit and Bun (the temporal-compat-webkit, temporal-compat-webkit-macos and temporal-compat-bun verdicts) passes the D34 repro: en-u-ca-coptic prints the same era at the first and the last hour of ISO 0284-08-29 in UTC (WebKit/WebKit#81144, bug 331724)",
    steps: [
      "Delete isCopticEpochEraCompatNeeded in capabilities.ts, its term in repairCopticEra's activation and atRisk (copticEra.ts), copticEpochTwin, copticFieldTwin and its call in localFieldsOf (rangeFieldValues.ts), and the D34 repro in repros.ts.",
      "Keep every D34 row of copticEra.test.ts: the era is Intl era/monthCode Table 2's and holds either way.",
      `Full wording: ${COMPAT_README} § Removal steps 34.`,
    ],
  },
  {
    defects: ["D36"],
    title:
      "D36 — the polyfill folds case, strips characters and accepts one-letter aliases in an era before matching it (temporalCompat/eraCode.ts throws first)",
    trigger:
      'a temporal-polyfill release throws RangeError for PlainDate.from({ calendar: "japanese", era: "REIWA", eraYear: 6, monthCode: "M03", day: 20 }) for era: " reiwa" and for era: "a", as Intl era/monthCode §4.1.2 requires',
    steps: [
      "Delete eraCode.ts and eraCode.test.ts, its export in index.ts, isEraCodeCompatNeeded in capabilities.ts and its export in index.ts, the D36 repros in probeRepros.ts (and D36 in DefectId), the assertEraCode call and its gate in calendarDateFromEra.ts, WHAT_BREAKS.D36 in apps/dox/src/data/temporal-compat.ts and the D36 row in apps/dox/src/data/temporal-compat.json, and this entry.",
      "Keep every D36 row of buildCalendarDateFromEra.test.ts and calendarDateFromEra.test.ts: they are spec values and hold either way.",
      `Full wording: ${COMPAT_README} § Removal steps 36.`,
    ],
  },
  {
    defects: ["D9"],
    title:
      "D9 — an out-of-range non-ISO month amount throws only after work linear in the amount (temporalCompat/monthRange.ts throws first)",
    trigger:
      "a temporal-polyfill release throws for an out-of-range month amount in bounded time: hebrew 2024-01-15 + 40,000,000 months throws in at most 5,000 ms (an absolute ceiling that fails the repro at once), and + 400,000,000 months throws in under 3 × the time of + 40,000,000 months + 10 ms",
    steps: [
      "Delete monthRange.ts, its export in index.ts, its calls (calendarDateAdd in calendarDateArithmetic.ts, addToZoned and subtractFromZoned in zonedWallClockOperations.ts, durationTotal, durationRound and durationCompare in zonedWallClockDifference.ts, and the others in the monthRange.ts header's call-site table), and the D9 repro with millisecondsToThrow in repros.ts.",
      "Keep largeMonthArithmetic.test.ts: its rows are spec values and must still pass, in bounded time, on the fixed polyfill.",
      `Full wording: ${COMPAT_README} § Removal steps 9.`,
    ],
  },
  {
    defects: ["D37"],
    title:
      "D37 — buddhist, roc and japanese dates before 1582-10-15 print with Julian months and days (internal/julianCutover.ts)",
    trigger:
      "every engine's compat verdict passes every D37 repro: en-u-ca-buddhist, en-u-ca-roc and en-u-ca-japanese print 12/29 for ISO 1549-12-29",
    steps: [
      "Move the rows of julianCutover.test.ts, julianCutoverStandIn.test.ts and julianCutoverCrash.test.ts to a test of the format functions (they are spec values), then delete julianCutover.ts (first move beforeChangeDate to rangeLoss.ts while D29 is live), julianCutoverRange.ts, the repairJulianCutover calls in formatterCache.ts and rangeFieldValues.ts, the cutoverRange hook in rangeHooks.ts and rangeRepairs.ts (CutoverRangeContext stays while D25 is live), isJulianCutoverCompatNeeded in capabilities.ts, the D37 repros in repros.ts and the D37 rows of weekYearSource.test.ts, yearPrintingProbes.test.ts and yearPrintingDormant.test.ts, WHAT_BREAKS.D37 in apps/dox/src/data/temporal-compat.ts and the D37 row in apps/dox/src/data/temporal-compat.json, and this entry.",
      "rangeStandText.ts stays while D25 is live, rangeAddedText.ts and rangeZoneName.ts while D25, D38 or D39 is, rangeAddedFields.ts while D25 or D29 is; repairedFormatter.ts while D25, D29, D38 or D39 is.",
      `Full wording: ${COMPAT_README} § Removal steps 37.`,
    ],
  },
  {
    defects: ["D38"],
    title:
      "D38 — Hebrew dates before year 1 and some far future ones print a day or two early (internal/hebrewDates.ts)",
    trigger:
      "every engine's compat verdict passes every D38 repro: en-u-ca-hebrew prints day 15 for ISO -005000-06-15, day 1 for ISO +084610-09-25 (both need unicode-org/icu PR 4069: ICU-23007, ICU-23070, ICU-22441, ships in ICU 79.1) and day 25 for ISO 2045-12-04 (ICU-23069, fixed in ICU 78.1)",
    steps: [
      "Move the rows of hebrewDates.test.ts and hebrewDatesCrash.test.ts to a test of the format functions (they are spec values), then delete hebrewDates.ts, hebrewDatesRange.ts, hebrewDatesDayPeriod.test.ts, the repairHebrewDates calls in formatterCache.ts and rangeFieldValues.ts, the hebrewRange hooks in rangeHooks.ts and rangeRepairs.ts, the isDateRepaired check and the rangeWithRepairedDayPeriods path of zoned/format/formatZonedRange.ts, isHebrewDateCompatNeeded and isHebrewNearDateCompatNeeded in capabilities.ts, the D38 repros in repros.ts and the D38 rows of weekYearSource.test.ts, yearPrintingProbes.test.ts and yearPrintingDormant.test.ts, WHAT_BREAKS.D38 in apps/dox/src/data/temporal-compat.ts and the D38 row in apps/dox/src/data/temporal-compat.json, and this entry.",
      "rangeAddedText.ts and rangeZoneName.ts stay while D25, D37 or D39 is live, repairedFormatter.ts while D25, D29, D37 or D39 is.",
      `Full wording: ${COMPAT_README} § Removal steps 38.`,
    ],
  },
  {
    defects: ["D39"],
    title:
      "D39 — ISO 8601 calendar dates print no month name (internal/isoMonthNames.ts)",
    releases: "some Node 22 releases",
    trigger:
      "the supported Node 22 minimum carries nodejs/node#64678 (or Node 22 is no longer supported), and every engine's compat verdict passes the D39 repro: en-u-ca-iso8601 prints February for 2024-02-24",
    steps: [
      "Move the rows of isoMonthNames.test.ts to a test of the format functions, then delete isoMonthNames.ts, isoMonthNamesRange.ts, the repairIsoMonthNames call in formatterCache.ts, both fieldCheckOptions calls in rangeFields.ts (the UTC clone and completesOwnDates), the isoMonthRange hook in rangeHooks.ts and rangeRepairs.ts, isIsoMonthNameCompatNeeded in capabilities.ts, the D39 repro in repros.ts and the D39 rows of weekYearSource.test.ts, yearPrintingProbes.test.ts and yearPrintingDormant.test.ts, WHAT_BREAKS.D39 in apps/dox/src/data/temporal-compat.ts and the D39 row in apps/dox/src/data/temporal-compat.json, and this entry.",
      `Full wording: ${COMPAT_README} § Removal steps 39.`,
    ],
  },
];

/** The installed `temporal-polyfill` entry (`import` condition), as packages/gmt resolves it. */
export function polyfillEntry() {
  return createRequire(join(GMT_DIR, "package.json")).resolve(
    "temporal-polyfill",
  );
}

/** The installed `temporal-polyfill` version, resolved the way packages/gmt resolves it. */
export function polyfillVersion() {
  const entry = polyfillEntry();
  for (let dir = dirname(entry); dir !== dirname(dir); dir = dirname(dir)) {
    const manifest = join(dir, "package.json");
    if (!existsSync(manifest)) continue;
    const { name, version } = JSON.parse(readFileSync(manifest, "utf8"));
    if (name === "temporal-polyfill") return version;
  }
  return "unknown";
}
