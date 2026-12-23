---
story: CORE-121
issue: 617
status: approved
dox: context/dox/specs/core-121/index.md
---

# CORE-121 — Tibetan and Mongolian calendar dates

## Scope

Story: [`issues/CORE-121.md`](../../issues/CORE-121.md) (#617). `Blocked by` is empty; the CORE-118
base has shipped. Nothing in `packages/gmt/src` reads either calendar today.

- **Two calendars, five functions each**, in the subpaths `calendrical/tibetan` and
  `calendrical/mongolian`. The function name names the calendar.
- **Tibetan is the Phugpa calendar.** Tsurphu, Bhutanese, Sherab Ling and the other versions are
  separate calendars and out of scope.
- **Mongolian is the New Genden calendar** (Tögsbuyant), epoch 1747, by Sumpa Khenpo Yeshe Paljor.
  Inner Mongolia's calendar is a different, Chinese-style one and is out of scope.
- **`bo-CN` joins `MustTestLocales`** and the Dox locale chart (issue #617, not in the issue file).
- No format function: no engine has these month names under a calendar id.

What differs from the Burmese story (CORE-122): lunar days are skipped and repeated, and the leap
month comes before its namesake. The shared arithmetic assumes neither, so slice 1 extends it.

## Signatures

```ts
// calendrical/tibetan (calendrical/mongolian has the same five with "Mongolian" in the name)
convertDateToTibetanCalendar(value: string): TibetanCalendarDate | null
buildDateFromTibetanCalendarYear(
  year: number, monthCode: string, day: number,
  options?: { repeatedDay?: "first" | "second" | null },
): string
addDateInTibetanCalendar(
  value: string, units: Partial<Record<DateDurationUnit, number>>, options?: { overflow?: Overflow },
): string
subtractDateInTibetanCalendar(/* same parameters */): string
diffDateAsDurationInTibetanCalendar(
  date1: string, date2: string, unit: DateDurationUnit | Temporal.DateUnit,
): string
```

Convert returns `null` on any bad input; the other four return `""`. None throws. Each is O(1).

| Field (`TibetanCalendarDate`, `MongolianCalendarDate`) | Meaning |
| --- | --- |
| `year` | Gregorian year in which the calendar year starts |
| `month`, `monthCode` | Ordinal 1–13; `M01`–`M12`, with `MnnL` the leap month **before** `Mnn` |
| `day` | The printed lunar day, 1–30. It is not the count of days into the month |
| `repeatedDay` | `"first"` or `"second"` when that number is printed on two days, else `null` |
| `dayOfYear`, `daysInMonth`, `daysInYear` | Counts of civil days: 1–385; 29 or 30; 354, 355, 383, 384 or 385 |
| `monthsInYear`, `inLeapYear` | 12 or 13; whether the year has a leap month |
| `rabjung`, `yearInRabjung` | The 60-year cycle (1 began in 1027) and the place in it, 1–60 |
| `royalYear` | Tibetan only: the printed year count, `year + 127` |

## Files

| File | Slice |
| --- | --- |
| `src/internal/computedCalendar/{contract,arithmetic,index,julianFamily,armenian,bahai}.ts`, `src/internal/lunisolar/arithmetic.ts` | [1](1-core.md) |
| `src/internal/computedCalendar/{kalacakra,tibetan,mongolian}.ts` + tests | [1](1-core.md) |
| `src/types/{tibetan,mongolian}-calendar-date.ts`, `src/calendrical/{tibetan,mongolian}/convert/*` | [2](2-convert-and-build.md) |
| `src/calendrical/{tibetan,mongolian}/calculate/*` | [3](3-arithmetic.md) |
| `src/test/computedCalendar/{oracle,tibetanCore,tibetanRows,mongolianCore,mongolianRows}.ts` | [4](4-oracle.md) |
| `src/test/localeMatrix.ts`, the locale suites, `apps/dox` chart data | [5](5-locale-bo.md) |
| `package.json` exports, `scripts/`, docs, canary, upstream drafts | [6](6-wiring-and-upstream.md) |

## Authority — what each rule rests on

"Janson" is Svante Janson, _Tibetan calendar mathematics_, arXiv:1401.6285. "Henning" is
kalacakra.org. "CC" is Reingold and Dershowitz, _Calendrical Calculations_, 4th ed.

| Rule | Source |
| --- | --- |
| Mean motions of date, sun and moon; the two correction tables; true date | Janson §7, Astronomical functions |
| Phugpa epoch 1927 values | Janson §A.1; Henning, _Tibetan Calendar Epochs_, "Essence of the Kalkī" (converted here, equal) |
| Mongolian epoch 1747 values | Janson §A.3; Henning, same page, "New Genden Calculations" (converted here, equal) |
| New Genden is the calendar used in Mongolia | Henning, `calendar/os_tib.htm`, version 1.06 note; Janson §A.3; 37 of 37 New Years in the Mongolian list for 1989–2025 |
| Moon anomaly step of 1/28 a day | Janson §7 (Phugpa) and §A.3 (Mongolian, same step). Agrees with 1,823 of 1,826 days of the FPMT calendar; see [slice 4](4-oracle.md) |
| Leap month at index 48–49 (Phugpa), 46–47 (Mongolian) | Janson §5 and §A.3 |
| The leap month takes the next month's number and comes first | Janson §5, Leap months; CC Tibetan chapter; ICU prototype unicode-org/icu#2296 |
| A day is named by the lunar day current at dawn; how days skip and repeat | Janson §6, Days |
| New Year is the first day of the year, whatever its number | Janson §8, Tibetan New Year |
| Year = Gregorian year at New Year; rabjung; `royalYear` | Janson §4 |
| `MnnL` month codes | Intl era/monthCode proposal, month codes; ICU prototype |
| Years, then months, then weeks and days; `constrain` and `reject` | Intl era/monthCode `NonISODateAdd`, `NonISODateUntil`, as the CORE-118 base |
| Leap month missing in the target year moves to the common month of that number | Same, `ConstrainMonthCode` |
| Fields `"first"` / `"second"`, never "leap day" | **GMT rule.** Sources disagree on which one is the leap day (Janson and the ICU prototype: first; CC and CLDR-13841: second). Position is a fact both share |
| Build picks the first of two when not told | **GMT rule**, after Janson §11: a feast on a repeated day is kept on the first |
| `constrain` moves a skipped day to the day before it, or to the month's first day for day 1 | **GMT rule**, after Janson §11 (a feast on a skipped day is kept the day before) and §8 (New Year) |
| A second occurrence stays second if the target has one, else becomes the only day | **GMT rule**: the nearest existing day, the same idea as a clamped day 31 |
| Range starts at year 1447 and 1747 | Janson §A.1 (Phugpa began in 1447); epoch of the New Genden text |

## Slices

| Slice | File | Depends on |
| --- | --- | --- |
| 1. Day hook in the shared arithmetic; the calendar core | [1-core.md](1-core.md) | — |
| 2. Convert, build and the two types | [2-convert-and-build.md](2-convert-and-build.md) | 1 |
| 3. Add, subtract and difference | [3-arithmetic.md](3-arithmetic.md) | 1 |
| 4. Oracle rows and the harness hook | [4-oracle.md](4-oracle.md) | 1 |
| 5. `bo-CN` | [5-locale-bo.md](5-locale-bo.md) | — |
| 6. Exports, size, canary, docs, upstream drafts | [6-wiring-and-upstream.md](6-wiring-and-upstream.md) | 1–5 |

## Decisions

1. **The moon step is 1/28 of a turn a day**, not the exact value (3781/105840). For Phugpa,
   Janson §7 finds it in the Men-Tsee-Khang almanac, and the FPMT calendar fits it better. For
   Mongolian, Janson §A.3 gives the same step; no Mongolian date found tells the two apart. They
   differ by one day about once in 4,100 days (Phugpa).
2. **`year` is the Gregorian start year**, with `rabjung`, `yearInRabjung` and `royalYear` beside it.
3. **`repeatedDay` is `"first"`, `"second"` or `null`**, and build defaults to `"first"`.
4. **`constrain` moves a skipped day to the day before**, or to the month's first day when day 1 is
   skipped. `reject` returns `""`.
5. **Ranges start at 1447 and 1747.** What the early years rest on is in
   [slice 4](4-oracle.md#what-the-rows-cannot-show), and the JSDoc says it ([slice 2](2-convert-and-build.md#jsdoc)).
6. **`regulateDay` is a required member of the shared contract** (slice 1).
7. **The canary watches `mongol`** for Mongolian. It is a guess at the id, labelled as one.

**Awaiting the owner's approval:** the exact text of the two upstream drafts in
[slice 6](6-wiring-and-upstream.md#upstream-what-exists). Nothing is filed before that.

This story adds no runtime workaround
([runtime-workarounds.md](../../../coding-standards/runtime-workarounds.md)).
