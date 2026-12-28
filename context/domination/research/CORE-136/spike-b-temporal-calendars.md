# CORE-136 spike B: Temporal-backed calendars and their consumers

Scope: the 17 Temporal/CLDR calendar ids, the CORE-116 field build and read functions, calendar strings,
`formatDate` and `formatCalendar`, locale era and month names, the holiday rule engine, the pattern parsers
(#640, #668) and the runtime workarounds (frozen; reported only).

All paths are under `packages/gmt/src/` unless they say otherwise.
Probes were throwaway tsx scripts, not kept; each finding quotes the calls and outputs it rests on.
Host: Node v26.15.0, with native Temporal (V8 14.6, ICU 78.3) as the oracle. GMT runs on `temporal-polyfill` 1.0.9 from source. No build was run.

## Clean results (no finding)

- **Field reads match native on 129,405 samples.** Probe `cmp.ts`: 15 calendars, 42 years from -271820 to 275759, several days a year. It compares `parseEra/EraYear/Year/MonthCode/DayFromCalendarDate` and the round trips through `buildCalendarDateFromYear` and `buildCalendarDateFromEra`. Every calendar printed `OK`.
- **Era builder matches native on 41 edge cases.** Probe `e1.ts` covers:
  - Meiji 0, 5 and 46; Reiwa -5; Showa 100; `bce 0`;
  - the `bc` and `ad` aliases;
  - `broc 0` and `roc -3`;
  - `bh 0` and `ah 0` in islamic-civil and islamic-umalqura;
  - hebrew `am 0` and `-1`;
  - ethiopic `aa 5500 M13 6`, which is refused;
  - coptic `M13 6` in a common year, which is refused;
  - `saka`, which is refused (`shaka` is the code).
  Every case matches native, and every refusal gives `""`.
- **Edge dates match the Intl Era and Month Code proposal** (https://tc39.es/proposal-intl-era-monthcode/, Tables 2, 3, 4 and 6). Probe `s1.ts`:
  - Japanese: 1872-12-31 is `ce` and 1873-01-01 is `meiji 6`; each later era starts on the day the proposal gives.
  - Islamic epochs: civil 0622-07-19, tbla 0622-07-18.
  - Hebrew: 2024-03-01 is `M05L`.
  - Ethiopic: Pagume is `M13 6`.
  - Persian: 1403 `M12 30`.
  - Chinese: 2023 `M02L`, and 2033 `M11L` in both chinese and dangi.
- **Holiday engine.** Probe `h1.ts`:
  - Spring Festival 2025-01-29.
  - Purim 5784: `M06` is Adar II, giving 2024-03-24.
  - Rosh Hashanah 2024-10-03.
  - islamic-civil `M10 1` occurs twice in 2000.
  - Enkutatash 2023-09-12 and Nowruz 2025-03-21.
  - julianFixed `M12 25` gives 2024-01-07 and 2100-01-07.
  - revisedJulianFixed `M12 25` in 2800 gives 2800-12-24, because Revised Julian runs one day ahead from March 2800.
  - Julian Easter 2024-05-05.
  - Spring Festival and Nowruz agree with the public calendars of China and Iran. The rest agree with the published arithmetic of each calendar.
- **Runtime workarounds D25, D26, D27, D29, D30, D32 and D36** (`internal/temporalCompat/README.md`) give the spec's answer in every probe. Examples:
  - `ja-u-ca-japanese` prints 1868-10-23 as 西暦1868. That matches the proposal: Meiji is used from 1873.
  - `en-u-ca-islamic` prints the tbla date. The proposal's CreateDateTimeFormat maps `islamic` to `islamic-tbla`.
  - `en-u-ca-islamic-rgsa` prints the locale's default calendar.
  - An islamic-civil or umalqura date before the Hijra formats as `""` (D26).
  The approach is frozen; this spike reports it and proposes no change.
- **Locale default calendars come from the host, as `runtime-workarounds.md` step 4 requires.**
  - `fa-IR`, `fa-AF` and `ps-AF` print Persian, and `th-TH` prints Buddhist.
  - `ar-SA`, `he-IL`, `am-ET` and `ja-JP` print Gregorian.
  - Native `resolvedOptions().calendar` agrees for each one. GMT holds no calendar preference table.

---

## F1. easterRelative / easterSunday default to the Western (Gregorian) computus

- **Severity:** inconsistency (a default chosen for the caller)
- **Where:**
  - `internal/holidayRules.ts:232` (`computus: computus ?? "gregorian"`)
  - `calendar/rules/easterSunday.ts:34` (`@defaultValue "gregorian"`) and `:44`
  - `types/holiday-rule.ts:138` (`@defaultValue "gregorian"`)
- **Evidence:** probe `h1.ts`. `holidayDates({name:"E",kind:"easterRelative",offset:0}, 2024)` gives `["2024-03-31"]`. The same rule with `computus:"julian"` gives `["2024-05-05"]`. Leaving out `computus` silently picks the Western churches' date.
- **Source:**
  - Neither date is a standard's default. The First Council of Nicaea fixed the principle, not a computus. The Gregorian computus is the papal bull *Inter gravissimas* (1582). The Eastern Orthodox churches keep the Julian computus.
  - The house rule is `context/coding-standards/design-rules.md` § International authority first.
  - Peer API precedent in this repo: the crescent `criterion` is required and has no default (`context/dox/built/tier-2-crescent.md:9-10`).
  - Gregorian reform text, *Inter gravissimas*: https://la.wikisource.org/wiki/Inter_gravissimas
- **Fix:** make `computus` required on `easterRelative` and `easterSunday`, and remove the `@defaultValue`. This is a breaking change, and the memory notes allow it before 1.27.0.

## F2. The computus value "gregorian" collides with the calendar id "gregory"

- **Severity:** inconsistency (naming)
- **Where:**
  - `types/holiday-rule.ts:29` (`EasterComputus = "gregorian" | "julian"`)
  - `calendar/rules/easterSunday.ts:45`
  - `plain/convert/convertDateToCalendar.ts:18`, which refuses `"gregorian"` as a calendar id
- **Evidence:** probe `h1.ts`:
  - `easterSunday(2024, { computus: "gregory" })` gives `""`.
  - `convertDateToCalendar("2024-03-20", "gregorian")` gives `""`.
  - A caller who uses the CLDR id in one place and the English word in the other gets the sentinel both times.
- **Source:**
  - CLDR `bcp47/calendar.xml` gives `gregory` as the id and lists `gregorian` only as an alias: https://github.com/unicode-org/cldr/blob/main/common/bcp47/calendar.xml
  - Temporal CanonicalizeCalendar: https://tc39.es/proposal-temporal/#sec-temporal-canonicalizecalendar
- **Fix:** if F1 lands, rename the computus values to `"gregory" | "julian"`, matching the calendar ids `julian` and `gregory`. Otherwise, document the asymmetry on both functions.

## F3. HolidayRule cannot name any computed calendar except julian and revised-julian

- **Severity:** inconsistency (consumer gap between the Temporal and computed calendar APIs)
- **Where:**
  - `types/holiday-rule.ts:70-76` (`calendarFixed.calendar: CalendarSystem`)
  - `internal/holidayRules.ts:398` (`computedFixedDays`), which dispatches only `JULIAN_CALENDAR` (`:488`) and `REVISED_JULIAN_CALENDAR` (`:496`)
- **Evidence:**
  - Probe `h1.ts`: `isValidHolidayRule({kind:"calendarFixed",calendar:"armenian",monthCode:"M01",day:1,...})` gives `false`. `calendar:"julian"` also gives `false`; julian has its own `julianFixed` kind.
  - None of these can drive `holidayDates`, `isValidHolidayRule` or `buildBusinessCalendar` except as a precomputed `dates` list: Armenian, Bahá'í (its holy days are separate `calendrical/bahai/rules` functions), Bangla, Hindu solar and lunisolar, Bikram Sambat, Nepal Sambat, Islamic crescent, Burmese, Tibetan, Mongolian, Vietnamese, Japanese lunisolar, Thai, Lao, Khmer and Maya.
  - Two examples: Vietnamese Tết differs from Chinese Spring Festival in some years (UTC+7 against UTC+8), and Pohela Boishakh falls on Bangla `M01 1`. Neither can be written as a rule.
- **Source:**
  - RFC 7529 §3 (the RSCALE parameter: any CLDR-identified calendar can drive a recurrence): https://www.rfc-editor.org/rfc/rfc7529#section-3
  - Internal contract: `internal/computedCalendar/contract.ts`. The `ComputedCalendar` contract already gives what `computedFixedDays` needs.
- **Fix:** add one `computedFixed` kind that takes a computed calendar id plus monthCode and day. Dispatch it through the `ComputedCalendar` contract that julian and revised-julian already use. Calendars that need a caller parameter (criterion, place, reckoning) carry it in the rule. Retire `julianFixed` and `revisedJulianFixed` into this kind.

## F4. calendarFixed cannot express "last day of the month", so Chinese New Year's Eve (除夕) has no rule

- **Severity:** inconsistency (expressiveness gap)
- **Where:**
  - `types/holiday-rule.ts:77-81` (day: the day number, skipped when the month is shorter)
  - `internal/holidayRules.ts:428` (skip, never clamp)
- **Evidence:** probe `h1.ts`.
  - `holidayDates({kind:"calendarFixed",calendar:"chinese",monthCode:"M12",day:30,...}, 2025)` gives `[]`. In chinese 4722 the month M12 has 29 days, so New Year's Eve is 2025-01-28 (`M12 29`).
  - No rule kind gives "the day before `M01 1`" or "the last day of `M12`": `offset` exists only on `easterRelative`.
  - New Year's Eve has been a national public holiday in China since 2025-01-01.
- **Source:**
  - State Council Decree 795, 2024-11-12, art. 2(2): 春节，放假4天（农历除夕、正月初一至初三）. https://www.gov.cn/zhengce/content/202411/content_6986380.htm
  - RFC 5545 §3.3.10 BYMONTHDAY allows negative values (`-1` = last day of the month): https://www.rfc-editor.org/rfc/rfc5545#section-3.3.10
- **Fix:** accept `day: -1 … -31` on `calendarFixed`, `julianFixed` and `revisedJulianFixed` (and F3's kind), counting from the month's end as RFC 5545 BYMONTHDAY does. Give the authority only as a test fixture; keep it out of code, following the "GMT tracks no law" memory.

## F5. parseDateWithPattern reads the year as ISO even where the locale's own dates use another era (silent 543- and 621-year errors)

- **Severity:** defect, or at least a doc gap. The function returns a valid but wrong date with no sentinel.
- **Where:**
  - `plain/parse/parseDateWithPattern.ts:10-60`: the doc never says the year is Gregorian or that `-u-ca-` is overridden.
  - `parseYearMonthWithPattern.ts:41` and `parseMonthDayWithPattern.ts:47` do say it.
  - `parseDateTimeWithPattern.ts` says nothing either.
- **Evidence:** probe `p2.ts`. Each pair is `formatDate`, then `parseDateWithPattern` on its output:
  - `th-TH` long date: "20 มีนาคม 2567" parses as "2567-03-20". The real date is 2024-03-20, so the year is 543 too high.
  - `th-TH-u-ca-buddhist` with the same text: "2567-03-20", also wrong.
  - `fa-IR` numeric: "۱۴۰۳/۰۱/۰۱" parses as "1403-01-01". The real date is 2024-03-20.
  - `fa-IR` long: "۱ فروردین ۱۴۰۳" gives `""`, because Persian month names are not Gregorian names.
  - The numeric cases go wrong with no warning. The locale-digit support added in #668 makes the `fa-IR` case easier to hit.
- **Source:**
  - UTS #35 Part 4 §8 (the `y` field is the calendar year of the formatter's calendar, which is the locale default unless `-u-ca-` says otherwise): https://www.unicode.org/reports/tr35/tr35-dates.html#Date_Field_Symbol_Table
  - ECMA-402 locale default calendar: https://tc39.es/ecma402/#sec-createdatetimeformat
- **Fix:** add the same bullet to `parseDateWithPattern` and `parseDateTimeWithPattern`: "`yyyy`/`yy` are the proleptic Gregorian year and a `-u-ca-` extension is overridden; in `th-TH` or `fa-IR`, convert the locale's year first." Better still, return `""` when the locale's resolved default calendar is not `gregory` or `iso8601` and the pattern has a year token. That reads the host's preference and needs no GMT table.

## F6. formatDate and formatDateToParts refuse the calendar strings that convertDateToCalendar writes

- **Severity:** doc gap. Refusing them matches the strict-kinds rule, but neither doc says what to do instead.
- **Where:**
  - `plain/format/formatDate.ts:11-30`, which says "PlainDate ISO input" and names no path for a `[u-ca=]` string
  - `plain/convert/convertDateToCalendar.ts`
- **Evidence:** probe `f1.ts`.
  - `formatDate("2024-03-20[u-ca=hebrew]", "en", {dateStyle:"long"})` gives `""`.
  - `formatDate("2024-03-20", "en-u-ca-hebrew", {dateStyle:"long"})` gives "10 Adar II 5784".
  - A caller who chains convert and then format gets the sentinel.
- **Source:**
  - House rule `context/coding-standards/calendar-strings.md:77-84` (plain kinds take no annotation).
  - RFC 9557 §3.3 (the annotation names the presentation calendar): https://www.rfc-editor.org/rfc/rfc9557#section-3.3
- **Fix:** add one bullet and one `@example` to `formatDate`, `formatDateToParts` and `convertDateToCalendar`: "To print a calendar string, pass its ISO date and the calendar as `-u-ca-<id>` in `locale`."

## F7. Builder and reader names differ between the Temporal-backed and computed calendar APIs

- **Severity:** inconsistency (naming)
- **Where:**
  - `plain/convert/buildCalendarDateFromEra.ts:46`, `buildCalendarDateFromYear.ts:41` and `plain/parse/parse{Era,EraYear,Year,MonthCode,Day}FromCalendarDate.ts`
  - against `calendrical/*/buildDateFrom<X>CalendarYear`, `buildDateFrom<X>CalendarEra` and `convertDateTo<X>Calendar`, which return one object
- **Evidence:** probe `v1.ts`.
  - The Temporal side has five per-field readers, each returning a string or number. The computed side has one converter that returns `{year, month, monthCode, day, dayOfYear, daysInMonth, daysInYear, inLeapYear, era, eraYear}`.
  - Arithmetic differs too: the Temporal side uses generic `addDate`/`diffDate` on a `[u-ca=]` string, while each computed calendar has `addDateIn<X>Calendar`, `subtractDateIn<X>Calendar` and `diffDateAsDurationIn<X>Calendar`.
  - Era codes agree: `convertDateToJulianCalendar("0001-01-01")` gives `era:"ce"`, the same code gregory uses.
  - Source list: `ls packages/gmt/src/calendrical/*/` and `ls packages/gmt/src/plain/{convert,parse}`.
- **Source:** no external standard sets function names. The test is consistency inside the public API (`context/coding-standards/api-contract.md`). The era codes both sides return follow the proposal's Table 2: https://tc39.es/proposal-intl-era-monthcode/#table-eras
- **Fix:** choose one scheme before 1.27.0. Either rename the Temporal pair `buildDateFromCalendarYear` / `buildDateFromCalendarEra` to match `buildDateFrom<X>CalendarYear`, or add a `convertDateToCalendarFields` object reader beside the five readers.

## F8. getLocaleEraNames and getLocaleMonthNames are Gregorian-only and have no calendar parameter

- **Severity:** inconsistency (consumer gap)
- **Where:**
  - `plain/locale/getLocaleEraNames.ts:5-17`, which states it is Gregorian and ignores `-u-ca-`
  - `plain/locale/getLocaleMonthNames.ts`, which does the same
- **Evidence:**
  - `getLocaleEraNames("th-TH-u-ca-buddhist")` gives `["ปีก่อนคริสตกาล","คริสต์ศักราช"]`, the Gregorian era names. Thai civil dates use พ.ศ.
  - There is no way to list Hebrew, Persian, Islamic, Ethiopic or Chinese month names, or Japanese era names, except by formatting each date by hand.
- **Source:**
  - ECMA-402 DateTimeFormat honours `-u-ca-`: https://tc39.es/ecma402/#sec-createdatetimeformat
  - The proposal's Table 3 lists the month codes per calendar: https://tc39.es/proposal-intl-era-monthcode/#table-leap-months
- **Fix:** add an optional `calendar: CalendarSystem` argument that formats a reference year's months and eras through the host's `Intl.DateTimeFormat`, with no GMT name table. The memory note "no own CLDR/ICU tables" allows host names.

## F9. Docs: missing ids and month codes

- **Severity:** doc gap
- **Where:**
  - `plain/convert/convertDateToCalendar.ts:31`: the `@param calendar` list leaves out `"chinese"` and `"dangi"`.
  - `types/holiday-rule.ts:77`: the `monthCode` doc lists `M13` and `M05L` only. It leaves out chinese and dangi `M01L`–`M12L`, which `internal/holidayRules.ts` `isMonthCodeOf` accepts.
- **Evidence:** probe `h1.ts`.
  - `convertDateToCalendar("2024-03-20","chinese")` gives `"2024-03-20[u-ca=chinese]"`.
  - A calendarFixed rule `{calendar:"chinese",monthCode:"M02L",day:1}` is valid.
- **Source:** the proposal's Table 1 (calendar types) and Table 3 (leap month codes): https://tc39.es/proposal-intl-era-monthcode/
- **Fix:** add `"chinese" | "dangi"` to the `@param` list, and change the monthCode doc to "plus `M13` (coptic, ethiopic, ethioaa), `M05L` (hebrew) and `M01L`–`M12L` (chinese, dangi)".

## F10. The documented data ranges are incomplete (Persian and dangi)

- **Severity:** doc gap
- **Where:** `apps/dox/src/content/docs/guides/core-date-operations/calendar-systems.mdx:103` documents only the umalqura range (1300–1600 AH). Nothing in `plain/convert/*`, `types/calendar-system.ts` or `context/coding-standards/calendar-strings.md` gives the Persian or dangi limits.
- **Evidence:**
  - `grep -rn "1498\|2050" packages/gmt/src/plain packages/gmt/src/types` finds nothing.
  - GMT matches native in this range and outside it (probe `cmp.ts`). The values outside it are implementation-defined.
- **Source:** the proposal, §1.1 Table 1 notes:
  - persian follows the Iranian calendar authority's leap years for 1206–1498 AP and is an approximation outside;
  - dangi follows KASI data for 1900–2050;
  - chinese is computed by GMT from the ICU4X tables for 1900–2102, as `calendar-strings.md:58-61` says.
  https://tc39.es/proposal-intl-era-monthcode/#table-calendar-types
- **Fix:** add one line each for persian and dangi in the guide, next to umalqura, saying where the authority's data ends.
