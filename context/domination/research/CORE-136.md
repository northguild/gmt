# CORE-136 pre-audit: calendar accuracy, consistency, sensitivity and neutrality

The research spike for CORE-136 (#674), run on main at `97cb9260` before CORE-132 to CORE-135
were built. Three passes, each with its own findings file holding the evidence, the source and a
proposed fix:

- [spike-a-computed-calendars.md](CORE-136/spike-a-computed-calendars.md) — the calendars GMT
  computes itself (`calendrical/*`, the CORE-118 base, astronomy, chinese and dangi).
- [spike-b-temporal-calendars.md](CORE-136/spike-b-temporal-calendars.md) — the Temporal
  calendars and the code that takes a calendar (fields, strings, formatting, holiday rules,
  parsers).
- [spike-c-sensitivity.md](CORE-136/spike-c-sensitivity.md) — names, defaults, ordering, sources
  and tone in code, JSDoc, changesets, skills, Dox and the CORE-132 to CORE-135 issues.

When CORE-136 starts (after CORE-135 merges), re-check each finding on the new main first: a
later story may have fixed or moved it. Then fix every one still present, and run the independent
audit without showing this file to the auditor.

## Re-check on main at `2f59538e`

Run after CORE-132 to CORE-135 merged. Where a re-check disagrees with the tables below, the
re-check is right:

- [recheck-a.md](CORE-136/recheck-a.md) — computed calendars, the four new ones, and a matrix of
  all 23. A4 is not a defect; A5 is a proved wrong result; A9 to A11 are new.
- [recheck-b-c.md](CORE-136/recheck-b-c.md) — Temporal calendars, wording and Vietnam. None of
  B-F1 to B-F10 is fixed; B-F11 and C-F16 to C-F19 are new.
- [dox-audit.md](CORE-136/dox-audit.md) — tool findings T1 to T17 and the four page proposals.
- [library-survey.md](CORE-136/library-survey.md) — calendar support in other npm packages.

## Decisions

Chosen by the owner:

- **B-F5, B-F11:** a pattern parser returns `""` when the locale's default calendar is not
  Gregorian and the caller named none. `-u-ca-` names it; a named calendar is read in that
  calendar. The documented `fa-IR` example becomes `fa-IR-u-ca-gregory`.
- **A2:** Baháʼí Ayyám-i-Há is `M19` and ʿAláʾ is `M20`. The docs say the community counts ʿAláʾ
  as month 19.
- **A7, B-F3:** a holiday rule for a computed calendar takes that calendar's own functions from the
  caller, so it cannot be stored as JSON. `julianFixed` and `revisedJulianFixed` go.
- **A6:** the year fields of Nepal Sambat 1148 stay `null`.
- **A9:** Nanakshahi docs name no religious body. Islamic calendars keep that name.
- **Tagline:** "The most tested date and time library for JavaScript. Time zones, transport and
  the world's calendars."

Settled by a standard or a rule already in #674:

- **A1:** `MnnL` follows `Mnn` everywhere (Intl Era and Month Code §4.1.14), with one leap code
  across the three Hindu reckonings.
- **A5:** Hindu lunisolar add, subtract and diff require `reckoning`.
- **A6:** every result with a year carries Temporal's PlainDate core fields.
- **B-F1, B-F2:** `computus` is required, and Gregorian has one spelling.
- **A3, C-F3:** a documented limit for South Vietnam, 1968 to 1975, pointing to `chinese`. No
  variant, because no Southern almanac could be opened to test one.
- **B-F7, A8:** function and variant names stay. A Temporal calendar is an id passed to one
  function; a computed calendar is its own import. Variant names are each field's own term.
- **T1 to T3:** calendar lists are alphabetical by the name readers see, and say so.

## Findings

IDs are `A`, `B` or `C` for the pass, then its own number. Two passes that found the same thing
share a row.

### Wrong answers

| ID | Finding | Fix |
| --- | --- | --- |
| B-F5 | `parseDateWithPattern` and `parseDateTimeWithPattern` read a locale's own year as ISO. `formatDate("2024-03-20", "th-TH", …)` gives `20 มีนาคม 2567`; parsing it back gives `2567-03-20`, also with `th-TH-u-ca-buddhist`. `fa-IR` `۱۴۰۳/۰۱/۰۱` gives `1403-01-01`. Reproduced by the coordinator. | Read the year in the locale's calendar, or return `""` when that calendar is not ISO-year based; test every matrix locale whose default calendar is not `gregory`. |
| A4 | Hindu solar `"odia"` starts 1 Vaisakha 2025 on 13 April; the almanac the code cites, and Odisha's observance, have 14 April. Four Odia month starts differ. | Re-run the 576-start almanac comparison with the midnight rule the almanac uses. |
| A3, C-F3 | Vietnamese dates from 1968 to 1975 follow North Vietnam (UTC+7). The South kept UTC+8 until 1975, so Tết 1968 and 1969 and two other month starts differ. The docs tell only the North's history. | Find a primary source; then either add the South as a caller-named variant for that span or state the limit in the docs and Dox. |

### GMT decides for the caller

| ID | Finding | Fix |
| --- | --- | --- |
| B-F1, C-F2 | `easterSunday` and the `easterRelative` rule default `computus` to `"gregorian"`, the Western churches' date. | Make `computus` required, as the crescent calendar makes `criterion` required. |
| C-F1 | #671 calls the 2003 version "the Nanakshahi calendar"; the SGPC and Akal Takht use the 2010 amended version. | Done in #671: the title, the function names and the docs name the version, and sources from each side are cited. CORE-136 checks that the built code follows it. |
| C-F5, C-F4 | `hindu-lunisolar` JSDoc presents the 1955 reform committee's method as the Hindu calendar; Dox calls it "India's calendar", though India's national calendar is `indian` (Saka). | Name the method as one reckoning among several; drop "India's calendar". |
| C-F6, C-F7 | Tibetan JSDoc names only the Dharamsala Men-Tsee-Khang; only `bo-CN` is tested. | Describe Phugpa as the most widely used reckoning inside and outside Tibet (Janson §1); add `bo-IN`. |
| C-F8 | #670 tests only `gu-IN`, not Iranian Zoroastrians. | Done in #670: `fa-IR` rows, and the docs say who keeps each variant once a source confirms it. CORE-136 checks the built code. |

### Consistency

| ID | Finding | Fix |
| --- | --- | --- |
| A1 | Leap-month codes sit on two sides: Burmese, Thai, Lao, Khmer, Vietnamese and Japanese put `MnnL` after `Mnn` (Intl Era and Month Code §4.1.14); Tibetan, Mongolian, Nepal Sambat and Hindu amanta put it before. | One rule, the proposal's; drop the second sort key in `monthCode.ts`. |
| A2 | Baháʼí codes Ayyám-i-Há `M18L`, though it occurs every year; Armenian, Coptic and Ethiopic use `M13` for such days. | A plain month code, no `L`. |
| B-F3, A7 | Holiday rules take Temporal calendars, Julian and Revised Julian only; 17 computed calendars need a precomputed date list. | One rule kind over the `ComputedCalendar` contract. |
| B-F4 | A rule cannot say "last day of the month", so Chinese New Year's Eve has no rule. | `day: -1`, as RFC 5545 §3.3.10 BYMONTHDAY. |
| B-F2 | `computus: "gregorian"` vs calendar id `"gregory"`. | One spelling. |
| B-F7 | Temporal side: `buildCalendarDateFrom*`, `parse*FromCalendarDate`; computed side: `buildDateFrom<X>Calendar*`, `convertDateTo<X>Calendar`. Add and diff differ the same way. | One naming scheme; breaking changes are allowed in this release. |
| A6 | Result objects differ: `monthsInYear`, `inLeapYear`, `month`, `daysInMonth`, `era` each missing somewhere; Nepal Sambat fields can be `null`. | Every result carries Temporal's PlainDate core fields. |
| A5 | Hindu lunisolar add, subtract and diff take no `reckoning`; the docs claim it does not matter, untested for krishna-paksha starts. | Pass the reckoning, or prove the claim with tests. |
| A8 | Variant parameter names differ: `rule`, `reckoning`, `resolution`, `criterion`, `correlation`. | One name, or a recorded reason for each. |
| B-F8 | `getLocaleEraNames` and `getLocaleMonthNames` are Gregorian only. | Take a calendar. |

### Docs and wording

| ID | Finding | Fix |
| --- | --- | --- |
| B-F6 | `formatDate` returns `""` for the `[u-ca=]` strings `convertDateToCalendar` writes; no doc says what to call instead. | Accept them, or point to the right formatter. |
| B-F9 | `convertDateToCalendar` id list omits chinese and dangi; the month-code doc omits `M01L`–`M12L`. | Complete both lists. |
| B-F10 | Data-range limits documented for Umm al-Qura only, not Persian (1206–1498 AP) or dangi (1900–2050). | Document each. |
| C-F9 | The 1 Shawwal example uses Umm al-Qura unlabelled. | Label it as Saudi Arabia's civil calendar; point sighting dates to the `dates` kind. |
| C-F10 | "Chinese-style calendar of Inner Mongolia" drops Janson's hedge. | Restore the hedge. |
| C-F11 | Burmese and Myanmar used interchangeably. | One term per meaning, stated once. |
| C-F12 | `hindu-solar` is named for a religion but covers regional civil calendars used by every faith. | Rename, or say so in the docs. |
| C-F13 | Baháʼí apostrophes mix U+02BC, U+2019 and ASCII in about 20 files. | One character, from the community's own usage. |
| C-F14 | #673 says "courts" for the palaces (kraton). | Done in #673. CORE-136 checks the built docs. |
| C-F15 | `buildBusinessCalendar` example names 25 December "Winter day" and 1 May "Spring day". | Neutral example names. |

### Upstream

None yet. Every date check in pass B matched native Temporal (129,405 dates, 15 calendars).

## Not covered by the spike

The independent audit must cover these:

- The Dox slides, `calendar-systems.mdx` lines 573 to 818, and six calendar tool pages.
- The bundle `absent` lists for every convert entry.
- A line-by-line comparison of the two lunisolar code paths.
- Thai, Lao and Khmer festival dates against government gazettes.
- Full reads of two sources that would not load: the Texas Tech PDF and the WCC Aleppo text.
- About 40 of pass A's spot dates were checked against remembered published dates, not re-opened
  tables. Re-check them against the tables.
