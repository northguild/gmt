# Re-check of spikes B and C

Checked at 2f59538e, after Zoroastrian, Nanakshahi, Balinese Pawukon and Javanese landed. Probes ran from source on Node 26.12.1, ICU 78.3, CLDR 48. No build and no test suite was run. Node 22, Node 24, WebKit and Firefox were not checked.

Paths: `G/` is `packages/gmt/src/`, `D/` is `apps/dox/src/`, `guide` is `D/content/docs/guides/core-date-operations/calendar-systems.mdx`, `skill` is `packages/gmt/skills/gmt-arithmetic/references/computed-calendars.md`.

"Run" means a call was made and its output read. "Read" means the text at the line was read. "Inferred" is marked.

## 1. Spike B findings now

| Id | State | Severity | Evidence |
|---|---|---|---|
| B-F1 | Open | high | Run. `easterSunday(2024)` gives `"2024-03-31"`; with `{computus:"julian"}`, `"2024-05-05"`. An `easterRelative` rule with no computus gives `["2024-03-31"]`. `G/calendar/rules/easterSunday.ts:7,32-36,43-45`, `G/internal/holidayRules.ts:232`, `G/types/holiday-rule.ts:136-140`, `G/calendar/rules/holidayDates.ts:36` |
| B-F2 | Open | medium | Run. `easterSunday(2024,{computus:"gregory"})` gives `""`; the type is `"gregorian" \| "julian"` at `G/types/holiday-rule.ts:29` |
| B-F3 | Open, wider | medium | Run. A `calendarFixed` rule is invalid for armenian, javanese, zoroastrian, nanakshahi, balinese-pawukon and `"julian"`. The ids tried were the module names |
| B-F4 | Open | medium | Run. A chinese month 12 day 30 rule gives `[]` for 2025; a negative day is invalid, so "last day of the month" cannot be said |
| B-F5 | Open | high | Run. See section 2 |
| B-F6 | Open | low | Run. `formatDate("2024-03-20[u-ca=hebrew]","en",{dateStyle:"long"})` gives `""`; locale `en-u-ca-hebrew` gives `"10 Adar II 5784"`. No JSDoc points there: `G/plain/format/formatDate.ts:11-48`, `formatDateToParts.ts:10-60` |
| B-F7 | Open | low | Read. Two naming schemes remain. The four new calendars follow the computed scheme; the cycle finders use `build…OnOrBefore` and `build…OnOrAfter` |
| B-F8 | Open | medium | Run. `getLocaleEraNames("th-TH-u-ca-buddhist")` gives Gregorian eras. `G/plain/locale/getLocaleEraNames.ts:5-19`, `getLocaleMonthNames.ts:13-26` |
| B-F9 | Open | low | Read. `G/plain/convert/convertDateToCalendar.ts:31-33` leaves out chinese and dangi, though the call works. The `monthCode` doc near `G/types/holiday-rule.ts:76` lists only `M13` and `M05L` |
| B-F10 | Open | low | Grep. `guide:103` gives the Umm al-Qura range only. The Persian and dangi ranges are stated nowhere in the guide, `G/plain` or `G/types` |

## 2. B-F5: pattern parsers read a locale's own year as ISO

### Which locales

In `G/test/localeMatrix.ts` only two locales have a default calendar other than gregory:

| Locale | Default calendar | Default digits |
|---|---|---|
| `fa-IR` | persian | arabext |
| `th-TH` | buddhist | latn |

Outside the matrix, `ps-AF`, `ckb-IR` and `uz-AF` also default to persian.

### Calls and outputs (all run)

| Call | Output | Right answer |
|---|---|---|
| `formatDate("2024-03-20","th-TH",{dateStyle:"long"})` | `"20 มีนาคม 2567"` | correct |
| `parseDateWithPattern("20 มีนาคม 2567","d MMMM yyyy","th-TH")` | `"2567-03-20"` | 2024-03-20 |
| `parseDateWithPattern("20/03/2567","dd/MM/yyyy","th-TH")` | `"2567-03-20"` | 2024-03-20 |
| the same with `th-TH-u-ca-buddhist` | `"2567-03-20"` | 2024-03-20 |
| `parseDateWithPattern("۱۴۰۳/۰۱/۰۱","yyyy/MM/dd","fa-IR")` | `"1403-01-01"` | 2024-03-20 |
| `parseDateWithPattern("۱ فروردین ۱۴۰۳","d MMMM yyyy","fa-IR")` | `""` | 2024-03-20 |
| `parseDateWithPattern("29/02/2567","dd/MM/yyyy","th-TH")` | `""` | 2024-02-29 |
| `parseDateWithPattern("1403/02/31","yyyy/MM/dd","fa-IR")` | `""` | 2024-05-20 |
| `parseDateTimeWithPattern("20/03/2567 14:30","dd/MM/yyyy HH:mm","th-TH")` | `"2567-03-20T14:30:00"` | 2024-03-20T14:30:00 |
| `parseDateWithPattern("20/03/67","dd/MM/yy","th-TH",{yearWindow:1950})` | `"1967-03-20"` | 2024-03-20 |
| `parseYearMonthWithPattern("มีนาคม 2567","MMMM yyyy","th-TH")` | `"2567-03"` | 2024-03 |
| `parseMonthDayWithPattern("۰۱/۰۱","MM/dd","fa-IR")` | `"--01-01"` | 1 Farvardin, not 1 January |

Two forms work today: `th-TH-u-ca-gregory` or `fa-IR-u-ca-gregory` with Gregorian text, and `"۱۵ مارس ۲۰۲۴"` with `fa-IR`, which gives `"2024-03-15"` and is documented and tested.

**B-F11 (new, high).** The year-month and month-day parsers have the same fault. A month-day value has no year, so the caller cannot notice it. The JSDoc at `G/plain/parse/parseYearMonthWithPattern.ts:41` and `parseMonthDayWithPattern.ts:47-48` mentions the `-u-ca-` override but not the wrong read.

A detail that affects the fix: `formatDate` writes the locale's own calendar, but `formatYearMonth` and `formatMonthDay` write Gregorian for the same locales (`formatYearMonth("2024-03","th-TH")` gives `"มีนาคม 2024"`). Those two parsers therefore read GMT's own output back correctly today.

### Right behaviour

| Rule | Source clause |
|---|---|
| A locale with no `-u-ca-` and no option takes its calendar from the host's locale data | ECMA-402, `ResolveLocale` and `CreateDateTimeFormat` |
| Pattern letter `y` is the year of the calendar in use, not the Gregorian year | UTS #35 Part 4, date field symbols |
| TH prefers buddhist first; IR and AF prefer persian first | CLDR `calendarPreferenceData`, releases 44 to 48 opened |
| That data changes: SA was islamic-umalqura first in 44 and 45, gregorian first from 46 | same files |
| Date digits in an ISO string stay ISO; `u-ca` is only an annotation | RFC 9557 §3.3 |

So `2567` typed for `th-TH` is a Buddhist year, and `"2567-03-20"` is wrong. Reading by the host's default is also unsafe: the same call could change its answer with the host's ICU, as the SA row shows (inferred for GMT; the CLDR change itself was read).

Recommended:

1. The resolved calendar is not gregory or iso8601, and the caller wrote no `-u-ca-`: return `""`.
2. The caller wrote `-u-ca-gregory`: read Gregorian text in that language, as today.
3. The caller wrote another `-u-ca-<id>`: read the text in that calendar. If that is not done in this story, return `""`.
4. No locale: stays `"en"`.

Rule 3 is feasible. The builder already gives the right days (run): `buildCalendarDateFromYear` for buddhist 2567 `M02` 29 gives `"2024-02-29[u-ca=buddhist]"`, and for persian 1403 `M02` 31 gives `"2024-05-20[u-ca=persian]"`. It shares the month and era name work with B-F8.

This breaks the documented `"۱۵ مارس ۲۰۲۴"`, `fa-IR` example, which then needs `fa-IR-u-ca-gregory`.

### Files a fix touches

- Code: `G/internal/patternToken.ts` (`parseValueWithPattern`, from about line 665), `localeMonthNames.ts` and `localeNames.ts`, which force `calendar:"gregory"`.
- JSDoc: `G/plain/parse/parse{Date,DateTime,YearMonth,MonthDay}WithPattern.ts`.
- Tests: `parse{Date,DateTime,YearMonth,MonthDay}WithPattern.test.ts`, `parseWithPatternNativeDigits.test.ts`, `parseWithPatternTextForms.test.ts`.
- Docs: `packages/gmt/skills/gmt-basics/SKILL.md:139-155`, the guides `parsing.mdx:82` onward and `month-day-values.mdx:58-72`, `context/coding-standards/string-grammars.md:5-17`.
- Changesets: `keep-joiners-read-native-digits.md`, `parse-pattern-text-forms.md`, and a new one.

## 3. Spike C findings now

| Id | State | Severity | Where and what |
|---|---|---|---|
| C-F1 | Mostly followed | low | Every reference page names "the Nanakshahi calendar of 2003, also called Mool Nanakshahi" and says another is published under the name since 2010. Gaps: no body is named in public text; `guide:646` "official use since 14 April 2003" does not say whose; two chat starters, one at `D/lib/chat-constants.ts:1299`, name no version; no `pa-Arab-PK` |
| C-F2 | Open | high | Same as B-F1 |
| C-F3 | Open | medium | See section 5 |
| C-F4 | Open, moved | medium | "India" used for Hindu calendars: `D/content/docs/tools/india-and-nepal-day-by-day.mdx:3,21`, `chat-constants.ts:1251,1263,1269`, `skill:190`, `guide:671` |
| C-F5 | Partly eased | low | JSDoc names the Calendar Reform Committee's Central Station and says regional almanacs can differ. The guide from line 671 does not. Spike C's "Ujjain" is wrong and must not be used |
| C-F6 | Open | medium | "which the Men-Tsee-Khang almanacs follow": `G/calendrical/tibetan/convert/convertDateToTibetanCalendar.ts:13`, `buildDateFromTibetanCalendarYear.ts:25` |
| C-F7 | Open | low | `G/test/localeMatrix.ts:29` has `bo-CN` only |
| C-F8 | Partly followed | medium | Three required variants, no default. No text says which community keeps each (`guide:574-616`), though the plan asked for it once a source confirms it |
| C-F9 | Open | medium | `G/types/holiday-rule.ts:37-38`, `tools/crescent-month-starts.mdx:3,33,47`, `guide:103` |
| C-F10 | Open, moved | low | `G/calendrical/mongolian/calculate/` (subtract:25, diff:21, add:24), `mongolian/convert/` (build:25-26, convert:13-14); "Chinese-style" in the comment at `G/internal/computedCalendar/mongolian.ts:3-4` |
| C-F11 | Open | medium | Burmese and Myanmar mixed: `G/calendrical/burmese/index.ts:1,3`, `convertDateToBurmeseCalendar.ts:5,7,17`, `guide:306,308,318,319`, `.changeset/burmese-calendar-dates.md:7,11,13`, `chat-constants.ts:1137,1143,1149,1155`, `skill:48` |
| C-F12 | Open | low | "an Indian solar calendar": `G/calendrical/hindu-solar/calculate/` (add:8, subtract:8), `convert/` (convert:9, build:6), `G/types/hindu-solar-calendar-date.ts:2,15`. `D/lib/calendar-introductions.ts:28` already names the regions |
| C-F13 | Open, smaller | low | U+2019 remains only in the heading at `guide:232`. An ASCII apostrophe after `ʼu` in the name Baháʼu'lláh remains in about 15 files; `grep "ʼu'"` lists them |
| C-F14 | Followed | low | Text says "palaces". "The Mangkunegaran court" remains at `guide:831` and `convertDateToJavaneseCalendar.ts:7,24` |
| C-F15 | Open | low | `G/calendar/rules/buildBusinessCalendar.ts:47` still names 25 December "Winter day" |

Plan edits: C-F14 was followed. C-F1 was followed except for the names of the bodies. C-F8 was followed except for who keeps each variant.

## 4. New findings from the sweep

**C-F16 (high): the docs say GMT does not compute West Bengal's calendar. It does.**

- Run: `convertDateToHinduSolarCalendar("2026-04-14","bengali")` gives 30 Chaitra 1432; the next day is 1 Baishakh 1433. The Bangladesh 2019 rule already gives 1 Baishakh 1433 on 2026-04-14.
- The code says so too: `convertDateToHinduSolarCalendar.ts:29` calls `"bengali"` "West Bengal's astronomical calendar".
- False text: `guide:550-551` and `skill:136-137` ("GMT does not compute it"), and `tools/bangla-anniversary-dates.mdx:33` ("No tool here computes it"). When Each Solar Month Begins computes it: `D/lib/when-each-solar-month-begins.ts:47`.
- No pointer, though not false: the five `G/calendrical/bangla/` functions, `D/lib/calendar-introductions.ts` (bangla), `tools/bangla-rule-split.mdx:35`, `tools/printed-bangla-date-check.mdx:31`, `D/lib/printed-bangla-date-check.ts:52`.
- Fix: point each to `hindu-solar` with rule `"bengali"`.

**C-F17 (medium): the talk says four shipped calendars are still to come.**

- `D/slides/give-me-temporal/calendars.ts:134,137` prints "Coming to GMT: calendars Temporal does not cover, such as Hindu, Thai, Lao and Khmer." All four are in `G/calendrical/`. The speaker line at `Deck0.astro:409` repeats it.
- The guard at `calendars.test.ts:142-146` cannot catch it. It compares "Thai" with full labels such as "Thai lunar". Lines 136-139 also pin the old text.
- Fix: say what ships, and compare module ids in the guard.

**C-F18 (low):** Zoroastrian public text never says which community keeps which variant. Treat it with C-F8. It needs an opened source.

**C-F19 (low):** the Nanakshahi starters do not name the 2003 version. Treat it with C-F1.

### Read and found neutral

- The four new calendars:
  - Balinese says other sources spell some names differently, and does not confuse the cycle with the Saka calendar.
  - Javanese shows both counts side by side and prefers neither.
  - Zoroastrian has no default and says a family or community may celebrate on another day.
  - Nanakshahi reference pages state the version.
- The pages spike C skipped: Rokuyō, Maya, Bangla (apart from C-F16), Thai, Lao, Khmer, the nineteen-day year, and the Watat map, which marks the years before 1950 as a reconstruction.
- Slides: "Chinese New Year" is used only for the `chinese` calendar. No disputed territory is named. C-F17 is the only fault.
- No statute, section or docket appears in the pages swept.

## 5. Vietnam, 1968 to 1975 (A3, C-F3)

### What differs

Run: GMT's Vietnamese calendar against the `chinese` calendar, every day from 1968-01-01 to 1976-02-29. Exactly 120 days in four months differ. Each month starts one day earlier at UTC+7.

| Month | Start at UTC+7 | Start at UTC+8 | Last day that differs |
|---|---|---|---|
| Month 1, Mậu Thân (Tết) | 1968-01-29 | 1968-01-30 | 1968-02-27 |
| Month 1, Kỷ Dậu (Tết) | 1969-02-16 | 1969-02-17 | 1969-03-17 |
| Month 11, Giáp Dần | 1974-12-13 | 1974-12-14 | 1975-01-11 |
| Month 3, Ất Mão | 1975-04-11 | 1975-04-12 | 1975-05-10 |

The new year differs only in 1968 and 1969.

### Sources opened and read

| Rule | Source clause |
|---|---|
| The North counted at UTC+8 to 1967 and at UTC+7 from 1968. The South counted at UTC+8. All Vietnam has counted at UTC+7 from 1976 | Hồ Ngọc Đức, "Âm lịch Việt Nam qua các thời kỳ lịch sử" |
| In 1968 the North kept Tết on 29 January and the South on 30 January | Aslaksen, "The Mathematics of the Chinese Calendar", pp. 28-29 |
| The same four months differ, checked by that site against Saigon newspaper mastheads | licham.net method page (secondary; its scans were not opened) |

- https://web.archive.org/web/2016/http://www.informatik.uni-leipzig.de/~duc/amlich/histcal.html
- https://web.archive.org/web/20190828014234/https://www.math.nus.edu.sg/aslaksen/calendar/cal.pdf
- https://licham.net/phuong-phap-tinh

**What the sources do not give.** No Southern almanac could be opened. The rule rests on Hồ Ngọc Đức, the 1968 date on a scholarly text, and the other three months on the rule plus the computation above, with licham.net agreeing.

**Drop one citation.** Spike C cites Hieu (Texas Tech). The PDF was opened and says nothing about the calendar change.

### Recommendation: a documented limit, no variant

- Southern dates of those years are the `chinese` calendar's year, month and day. GMT already reads them with `convertDateToCalendar(date, "chinese")`.
- A required variant would ask every caller a question that matters for 120 days.

Proposed wording: "Months start at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam since 1976. Until then Southern Vietnam counted at UTC+8, so four of its months between 1968 and 1975 start a day later, Tết of 1968 and 1969 among them. For those dates use the `chinese` calendar." Name no decree.

Files: `G/calendrical/vietnamese/calculate/` (`addDateInVietnameseCalendar.ts:20`, `subtractDateInVietnameseCalendar.ts:20`, `diffDateAsDurationInVietnameseCalendar.ts:19`), `convert/` (`convertDateToVietnameseCalendar.ts:7,15`, `buildDateFromVietnameseCalendarYear.ts:15`), `.changeset/vietnamese-calendar-dates.md:5`, `guide:286`, `skill:26-27`, and the vietnamese paragraph in `D/lib/calendar-introductions.ts`. Comments: `G/internal/lunisolar/vietnamYears.ts:7`, `G/internal/computedCalendar/vietnamese.ts:3,10`.

## 6. Decisions for the owner

| Question | Recommended answer |
|---|---|
| B-F5 and B-F11: what does a pattern parser do with a locale whose calendar is not Gregorian? | Return `""` unless the caller names the calendar in the locale |
| B-F5: does an explicit `-u-ca-buddhist` get read, or refused? | Read it. Refusing with `""` is the smaller fallback |
| B-F1: must the caller name the Easter reckoning? | Yes, required in `easterSunday` and in `easterRelative` rules |
| C-F3: Vietnam 1968 to 1975, a variant or a documented limit? | A documented limit that points to `chinese` |
| C-F1: do the Nanakshahi docs name the bodies on each side? | Yes, both sides in one neutral sentence, once a source for each is opened. The function names stay |
| C-F11: Burmese or Myanmar? | "Burmese calendar" for the calendar, "Myanmar" for the country, stated once |
| B-F7: one naming scheme for all calendar functions? | Decide before 1.27.0, because a rename is cheapest now. This re-check did not design one |
