# CORE-136 spike A: the calendars GMT computes itself

Scope: `packages/gmt/src/calendrical/*` (19 calendars), `internal/computedCalendar/`,
`internal/lunisolar/`, `internal/astronomy/` and the chinese/dangi computation, at main `97cb9260`.

Harness: each probe was a throwaway tsx script importing `packages/gmt/src` directly. The scripts
were not kept; each finding quotes the calls and outputs it rests on. No build was run.

Severity key:
- **defect**: the output is wrong against a primary source.
- **inconsistency**: calendars disagree on the same contract point.
- **doc gap**: the code is defensible, but the JSDoc does not say what it does.

---

## Findings

### A1. Leap month codes put MnnL on two different sides of Mnn: inconsistency (highest priority)

- **Files**
  - Follow the spec (MnnL comes *after* Mnn, named by the month before it):
    - `calendrical/burmese/convert/convertDateToBurmeseCalendar.ts:13`. Here "1st Waso" is `M03L` and sits before Waso `M04`.
    - `calendrical/thai-lunar/convert/convertDateToThaiLunarCalendar.ts:15-16`. The first month 8 is `M07L`, before `M08`. Lao and Khmer do the same.
    - Vietnamese and Japanese, which use the chinese style.
  - Contradict the spec (MnnL comes *before* Mnn):
    - `calendrical/tibetan/convert/convertDateToTibetanCalendar.ts:19`
    - `calendrical/mongolian/convert/convertDateToMongolianCalendar.ts:19`
    - `calendrical/nepal-sambat/convert/convertDateToNepalSambatCalendar.ts:17-18`. Here `M08L` comes before Tachhala `M08`, and the doc says "These codes are GMT's".
    - Hindu lunisolar amanta (adhika `MnnL` before nija `Mnn`). Purnimanta places adhika inside Mnn.
  - `internal/monthCode.ts` carries two sort keys, `monthCodeKey` and `leapFirstMonthCodeKey`, to serve both readings.
- **Evidence** (probe3/probe4, round-trip and ordering of month codes in a leap year):
  - Burmese and Thai: the leap month's ordinal is one more than its number. `M07L` comes right before `M08`, coded by the *preceding* month as the spec does.
  - Tibetan, Mongolian, Nepal Sambat and Hindu amanta: `MnnL` has ordinal n and `Mnn` has n+1. The leap month is coded by the *following* month.
  - Under `overflow: "constrain"`, every calendar sends a missing leap month to the month it is named for: Thai `M07L` to `M08`, Burmese `M03L` to `M04`, Tibetan `M09L` to `M09`, Vietnamese and Japanese `M04L` to `M04`. So "named for" means the next month in one group and the same-numbered month in the other.
- **Source**: Intl Era and Month Code proposal, §4.1.14, Table 5 ([[MonthCode]]). "MnnL" is "a leap month inserted after a month whose 1-based ordinal position in a common year of the calendar is p". Hebrew Adar I, which comes *before* Adar II, is therefore `M05L`, not `M06L`. Table 3 makes Hebrew `M05L` constrain forward to `M06`, which is the pattern Burmese and Thai already follow.
  https://tc39.es/proposal-intl-era-monthcode/
- **Proposed fix**: Recode Tibetan, Mongolian, Nepal Sambat and Hindu amanta leap months by the preceding month. For example, Tibetan doubled month 9 (first) becomes `M08L` and constrains forward to `M09`, as Hebrew does. Drop `leapFirstMonthCodeKey`. This is a breaking change, which the owner allows.

### A2. Bahá'í codes Ayyám-i-Há as `M18L`, but those days exist every year: inconsistency

- **File**: `calendrical/bahai/convert/convertDateToBahaiCalendar.ts:18-19`. Also `calendrical/bahai/calculate/addDateInBahaiCalendar.ts:15-19`.
- **Evidence** (probe2):
  - Ayyám-i-Há is present in every year, 172 to 361 BE. `month` is 19 for Ayyám-i-Há and 20 for ʿAláʾ.
  - `addDateInBahaiCalendar("2016-02-08", { months: 1 })` gives `"2016-02-27"` (M18 to M18L), as the doc example states.
  - Armenian, the other calendar with intercalary days every year, codes its epagomenal days `M13`, as Temporal's coptic and ethiopic do.
  - The Bahá'í result has no `monthsInYear` field. Every year has 20 month slots.
- **Source**: Intl Era and Month Code proposal §4.1.14. The "L" suffix marks a leap month "inserted" in some years. Epagomenal periods present in every year are `M13` (coptic and ethiopic, Table 2).
  https://tc39.es/proposal-intl-era-monthcode/
- **Proposed fix**: Code Ayyám-i-Há and ʿAláʾ as ordinal months (Ayyám-i-Há `M19`, ʿAláʾ `M20`), or keep `M18L` and state plainly in the docs that GMT departs from the spec's meaning of "L". Pick one, and do the same for any future calendar with intercalary days.

### A3. Vietnamese dates for 1968–1975 cover North Vietnam only: doc gap, possibly a defect for the South (from the coordinator's lead)

- **File**: `calendrical/vietnamese/convert/convertDateToVietnameseCalendar.ts:7,12,15-16`. The doc says months start "on the day of the new moon at UTC+7" from 1968, and "Before 1968 the year, month and day are those of the Chinese calendar". `internal/lunisolar/vietnamYears.ts:7` uses "UTC+8 before 1968-01-01 and at UTC+7 from then". Nothing mentions the Republic of Vietnam (the South).
- **Evidence**:
  - probe10:
    ```
    1968-01-29 1968 M01 1
    1968-01-30 1968 M01 2
    ```
    GMT puts Tết Mậu Thân on 29 January, the North's date.
  - probe11 compares GMT's Vietnamese month starts with GMT's own `chinese` (UTC+8) month starts for 1968–1975, using `buildDateFromVietnameseCalendarYear` against `buildCalendarDateFromYear(y, mc, 1, "chinese")`. Of 99 month starts, 4 differ:
    ```
    1968 M01: vietnamese 1968-01-29 chinese 1968-01-30
    1969 M01: vietnamese 1969-02-16 chinese 1969-02-17
    1974 M11: vietnamese 1974-12-13 chinese 1974-12-14
    1975 M03: vietnamese 1975-04-11 chinese 1975-04-12
    ```
    Three of these, Tết 1968, Tết 1969 and Tam Nguyệt 1975, fall while the South was still a separate state. A UTC+8 calculation is only a stand-in for Saigon's printed almanacs. No almanac was compared.
- **Sources**: I could not open a primary source in the time cap. The Leipzig pages by Hồ Ngọc Đức returned 404, and the JAHH 2019 paper PDF (Lâm et al., "The calendars of Southeast Asia. 3: Vietnam") could not be read. What I did reach is secondary and needs replacing with a primary text before any doc wording ships:
  - The North's change of standard time to UTC+7, 8 August 1967 (government decision, reported as No. 121-CP), and the South joining in 1975.
    https://en.wikipedia.org/wiki/Vietnamese_calendar
  - The IANA tz list notes that Hanoi and Saigon civil time differ until 1975.
    https://mm.icann.org/pipermail/tz/2011-May/008537.html
  - The journal paper to fetch is J. Astron. Hist. Herit. 22 (2019) 431.
    https://ui.adsabs.harvard.edu/abs/2019JAHH...22..431L
- **Proposed fix**: Add a doc line stating that 1968–1975 follows the North's UTC+7 calendar, and that the South kept a UTC+8 calendar until 1975, under which Tết 1968 was 30 January. Point callers who need the South's dates to the `chinese` calendar for those years. A separate "south" variant needs a primary almanac source first.

### A4. Hindu solar `"odia"` starts the month one day before GMT's own cited almanac in 4 starts: defect (candidate)

- **Files**:
  - `internal/lunisolar/hinduSolarMonths.ts:6-9`: "odia … the month starts on the sankranti's day", with a sunrise-to-sunrise day.
  - The doc admits the gap at `calendrical/hindu-solar/convert/convertDateToHinduSolarCalendar.ts:35-48`: "four Odia starts printed a day after", and "Odisha kept it on 14 April 2025".
- **Evidence** (probe8):
  ```
  hsolar tamil/mal/beng/odia 2025-04-14  ["5126 M01 1","1200 M09 1","1431 M12 31","5126 M01 2"]
  ```
  Odia 1 Vaisakha comes out as 2025-04-13. Mesha sankranti fell before sunrise on 14 April (IST), so the sunrise-day reading puts it on the 13th. _Rashtriya Panchang_, the almanac the code calibrates against, and Odisha's own observance both have 14 April. Elsewhere the doc says "The day changes at midnight here", while the Odia rule uses sunrise days.
- **Source**: _Rashtriya Panchang_, Positional Astronomy Centre, India Meteorological Department. This is the authority the code itself names, and it disagrees on these 4 starts. The Calendar Reform Committee report (Government of India, 1955) is the rule source.
  https://www.imdkolkata.gov.in/pac
  (I did not open the 1955 report text in this spike.)
- **Proposed fix**: Re-run the 576-start comparison with "the civil (midnight) day containing the sankranti" as the Odia rule. If it clears the 4 Odia mismatches without new ones, switch. If not, record why the Panchang is overridden. Under the zero-known-bugs rule, a known disagreement with the named authority has to be resolved, not just documented.

### A5. Hindu lunisolar add, subtract and diff take no `reckoning`, unlike every other variant calendar: inconsistency

- **File**: `calendrical/hindu-lunisolar/calculate/addDateInHinduLunisolarCalendar.ts`. The doc says: "No reckoning is passed: every reckoning labels the same days". The same applies to the subtract and diff siblings.
- **Evidence** (probe7, add-arity sweep):
  - Add takes 4 arguments for Bangla (`rule`), HinduSolar (`rule`), Japanese (`resolution`) and IslamicCrescent (`criterion` plus `options.monthStarts`).
  - HinduLunisolar takes 3 arguments, but its convert and build functions take `reckoning` ("shaka-amanta", "vikram-purnimanta" or "vikram-kartikadi").
  - Amanta and purnimanta month boundaries are a fortnight apart (probe8 2026-11-08: amanta `M07`, purnimanta `M08`). "Add 1 month" from a krishna-paksha day can therefore cross a different boundary. I did not test whether the doc's "same result" claim holds for every krishna-paksha start.
- **Source**: Calendar Reform Committee report (1955) on the amanta and purnimanta month definitions. Not opened in this spike. This finding concerns API shape, not a sourced rule.
- **Proposed fix**: Either add the `reckoning` argument so the shape matches its siblings, or add a test proving add/diff invariance across reckonings for krishna-paksha starts and cite it in the doc.

### A6. Result objects carry different field sets for the same concepts: inconsistency

- **Files**: `packages/gmt/src/types/*-calendar-date.ts` and `types/southeast-asian-lunar-date.ts`.
- **Evidence** (read of the types and probe1 outputs):
  - `monthsInYear` is missing on Armenian, Bahá'í, Bangla, Bikram Sambat, HinduSolar, Julian and Revised Julian. It is present on Burmese, Japanese, Vietnamese, Thai, Lao, Khmer, Tibetan and Mongolian.
  - `IslamicCrescentCalendarDate` has no `inLeapYear` or `monthsInYear`.
  - HinduLunisolar and NepalSambat have no `month` or `daysInMonth`. They use `fortnight` plus `repeatedDay`. NepalSambat's `daysInYear`, `monthsInYear` and `inLeapYear` can be `null`.
  - Only Julian and Revised Julian have `era`/`eraYear`.
- **Source**: Temporal's PlainDate field set (`monthsInYear`, `inLeapYear`, `daysInMonth`, `daysInYear` are always present).
  https://tc39.es/proposal-temporal/#sec-temporal.plaindate
- **Proposed fix**: Give every computed result the Temporal core set (`year`, `month`, `monthCode`, `day`, `dayOfYear`, `daysInMonth`, `daysInYear`, `monthsInYear`, `inLeapYear`). Keep calendar extras as extra fields, and use `null` only where the source truly leaves a value undefined (NS outside its table).

### A7. Holiday-rule kinds cover only two computed calendars: doc gap / inconsistency

- **File**: `internal/holidayRules.ts:265-266, 486-494`. Only `julianFixed` and `revisedJulianFixed` exist.
- **Evidence**:
  - A holiday fixed in Bangla, Bikram Sambat, Tibetan, Burmese, Thai, Vietnamese or Hindu calendars can only be given as `{ kind: "dates" }` lists.
  - Bahá'í ships rule functions instead (`bahai/rules/birthOfTheBab`, `birthOfBahaullah`).
  - None of the computed calendars' docs say how to express a holiday in that calendar.
- **Source**: the house contract in `context/coding-standards/api-contract.md` (one way per concept). No external spec applies.
- **Proposed fix**: Either add one generic `computedFixed` kind that takes a calendar id plus month code and day, or document in each calendar's convert JSDoc that holidays use `dates` (and Bahá'í's rule functions).

### A8. Variant parameters each have a different name and position: inconsistency (low)

- **Files**: the convert, build and add functions of bangla and hindu-solar (`rule`), hindu-lunisolar (`reckoning`), japanese-lunisolar (`resolution`), islamic-crescent (`criterion`) and maya (`correlation`).
- **Evidence**:
  - The variant is a positional argument in every case.
  - Islamic crescent alone also takes an `options.monthStarts` override.
  - Builders with `options.repeatedDay` exist on hindu-lunisolar, nepal-sambat, tibetan and mongolian only. Hindu-lunisolar and nepal-sambat builders also take a positional `fortnight`, with different literals: "shukla"/"krishna" and "thva"/"ga".
- **Source**: house rule against catch-all functions (each kind gets its own narrow union). The names may well be right per calendar, so this is listed for the owner's awareness, not as a breach.
- **Proposed fix**: None needed if each name is deliberate. Add one line to `context/coding-standards/calendar-strings.md` listing the variant-parameter names so the next calendar picks the right one.

### A9. Maya `correlation` accepts any integer, and the epoch is 0.0.0.0.0: no defect, noted

- **File**: `calendrical/maya/convert/convertDateToMayaLongCount.ts:17-23`.
- **Evidence** (probe2): correlation 123 gives `"17.1.2.12.0"`. The doc says "Any integer naming a day in Temporal's range is accepted". That matches. No finding.

---

## Checks that passed (no finding)

- **Range ends** (probe5): for every calendar and variant, `first - 1` gives the sentinel, `first` reads, `last` reads, and `last + 1` gives the sentinel. Each matches its JSDoc range: Bahá'í 2015-03-21 to 2205-03-20, BS 1943-04-14 (2000 M01 1) to 2123-04-15 (2179 M12 30), Hindu lunisolar 1983-04-14 to 2123-03-27, Hindu solar per rule, Islamic crescent 1438–1631 AH, Japanese 1888-02-12 to 2103-02-06, NS 2025-04-14 to 2028-10-18, and Burmese, Thai, Lao, Khmer, Tibetan and Mongolian from their start to +275760.
- **Round trip** (probe4): `build(convert(d)) === d` for all 24 calendar/variant combinations, at both range ends and on 400 random samples each.
- **Invalid-input sentinels** (probe7, all 18 add functions and 18 diff functions):
  - Each of these gives `""` everywhere: empty units, time units, singular keys, fractions, mixed signs, `null`/string/array units, `options: null` or a string, a bad `overflow`, `1e12` days, and a date-time input.
  - `options` as a function is accepted, the same as plain `addDate` (probe12), so the namespaces agree.
  - Diff accepts singular and plural units and returns `""` for `"hours"`, `undefined` and `"auto"`. The output is identical across all 18 calendars.
- **Spot dates against published dates** (probe1, probe2, probe8):
  - Julian: 1582-10-15 is Julian 5 October 1582. ISO 0000-12-30 is 1 January AD 1 Julian. Julian year 0 has 29 February.
  - Revised Julian: Gregorian 2800-02-29 is RJ 2800-03-01, and RJ 2800 is not a leap year.
  - Maya (584283): 2012-12-21 is 13.0.0.0.0, 4 Ajaw 3 Kʼankʼin.
  - Armenian epoch: ISO 0552-07-13, which is 11 July 552 Julian.
  - Bahá'í: Naw-Rúz 2015, 2016 and 2026. Twin Birthdays 2016–2026.
  - Bangla `"2019"`: 21 February is 8 Falgun, 16 December is 1 Poush, and 26 March is 12 Chaitra in every year probed. These are the anchor days the 2019 revision fixed. `"1994"` gives 9 Falgun, which is the drift the revision removed.
  - BS new years: 2080 on 2023-04-14, 2081 on 2024-04-13, 2082 on 2025-04-14, 2083 on 2026-04-14.
  - Tibetan Losar: 2024-02-10, 2025-02-28, 2026-02-18, 2027-02-07. Mongolian Tsagaan Sar is the same, except 2025-03-01, a day after Losar.
  - Nepal Sambat new year: 1146 on 2025-10-22, 1147 on 2026-11-10.
  - Vietnamese Tết: 1985-01-21, 2007-02-17, 2030-02-02 (China has 3 February), 2033-01-31.
  - Dangi new year a day after China: 1997-02-08 and 2027-02-07.
  - The 2033 leap-month problem: chinese `M11L` starts 2033-12-22. Japanese resolutions give `M11L` 2033-12-22, `M07L` 2033-08-25, or no leap month.
  - Caveat: I checked these against the dates the authorities publish, as I recall them. Within the time cap I re-opened only the tables the repo's own tests cite (bahaiWorldCentreRows and the BS and Hindu tables). The Bahá'í 2015 Twin Birthdays (13/14 November) were not re-checked against bahai.org.

## Not covered in the time cap

- The bundle-size `absent` lists. My `scripts/bundle-size.budgets.json` walk printed nothing for the calendar names, so the key layout differs from what I assumed. Someone should check that each arithmetic calendar lists all six astronomy modules as `absent`, as `context/coding-standards/calendrical-astronomy.md` requires.
- Duplicated logic between `internal/lunisolar/` (its own `lunisolarCalendar()` adapter) and `internal/computedCalendar/`. These are two bases for the same contract. I did not compare them line by line.
- Thai, Lao and Khmer festival days (Makha, Visakha and Asalha Bucha 2024–2026 probed in probe8). The outputs are internally consistent with their docs, but I did not compare them with government gazettes.
