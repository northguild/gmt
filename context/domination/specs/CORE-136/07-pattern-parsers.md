# Slice 7: pattern parsers read the calendar the caller names

Findings B-F5, B-F11. Paths are under `packages/gmt/src/`. **After** 6 (same files, shared readers). Test first.

## Defect

`parseDateWithPattern` reads a locale's own year as an ISO year. `formatDate("2024-03-20", "th-TH", …)` writes 2567; parsing it back gives `2567-03-20`, with
or without `-u-ca-buddhist`. The documented `fa-IR` examples have the same fault.

## Rule

| Locale argument | Reading | Source |
| --- | --- | --- |
| names a calendar (`-u-ca-`) | in that calendar | [ECMA-402 ResolveLocale](https://tc39.es/ecma402/#sec-resolvelocale): the `ca` keyword in the tag decides |
| names none; its default is Gregorian | as today | |
| names none; its default is another calendar | `""` | Owner's decision. The text could be in either, and the default is host data ([proposal §2.1 note](https://tc39.es/proposal-intl-era-monthcode/#sec-internal-slots): `fa-IR` is "usually" `persian`) |
| omitted or `[]` | `"en"`, Gregorian, as today | [string-grammars.md](../../../coding-standards/string-grammars.md) |
| names one that is unsupported | `""` | Same as an unknown calendar id everywhere in GMT |

The default is read, never listed: `resolvedOptions().calendar` of a cached default formatter. `gregory` and `iso8601` pass. On today's hosts `fa`, `fa-IR`, `ps-AF`, `ckb-IR`, `uz-AF`
give `persian` and `th`, `th-TH` give `buddhist`. RFC 9557 [§3.3](https://www.rfc-editor.org/rfc/rfc9557#section-3.3) concerns the `[u-ca=…]` suffix of a timestamp, not localized text. These parsers return a plain ISO
string with no suffix, so it changes nothing here.

**Parsers touched: four**, all through `parseValueWithPattern` in `internal/patternToken.ts`: `plain/parse/parse{Date,DateTime,YearMonth,MonthDay}WithPattern.ts`. Not touched:
`parseTimeWithPattern` (no date field; it must keep reading `th-TH` and `fa-IR` times) and the intermodal and finance parsers (no locale argument).
The check applies when the pattern's allowed fields hold a date field, not per token: `"dd/MM"` in `th-TH` is refused too, one rule for the function.

## Reading a named calendar

The Gregorian path stays untouched. A second path, in a new file `internal/patternCalendar.ts`, serves every other calendar:

1. **Tokens.** `yyyy` reads 1 to 4 digits, since hosts write era years unpadded (`令和6年`, `民國113年`); `d`, `dd` as today; `M`, `MM`, `L`, `LL` read 1 to 13. `MMM`, `MMMM`, `LLL`, `LLLL`, `GG`, `GGGG` capture
   up to 40 characters of any text, shortest first, and are checked after the match. Native digits as today. Weekday, time and meridiem as today.
2. **Era.** With `G`: the code from `eraNamesOf` (slice 6); when two eras share a name, the later one. Without `G`: `year` is Temporal's `year` field. A calendar whose `year` is not the year its hosts print needs the era: for
   `japanese`, no `G` is `""`. Detect it by comparing the printed year with the field for one date, no id list.
3. **Month.** By name: the code whose host name in **that year**, in any of the four contexts the Gregorian reader uses, equals the text, compared as names are today. By number `n`: `Mnn`. Refused
   (`""`) when the host does not write that calendar's months as digits: Hebrew always, and Chinese in `zh`. A number never names a leap month; hosts write those `2bis` or `윤2`, which do not match.
4. **Build** with `calendarDateFromMonthCode` or `calendarDateFromEra`, overflow `reject`. Give the ISO date.
5. **Weekday** token: matched against the locale's weekday names and not checked against the date, as today.

`yy` with `yearWindow` counts in the calendar being read, and `"rolling"` starts 50 years before today's year in it. (GMT rule: the window is a range of the years written in the text.) With a `G` token the year written is an era year, so a `"rolling"` window starts no lower than 1 and a `yy` year below 1 is refused. A year below 1 is read only in an era that counts that far (`buddhist` 0 BE; no Gregorian era has a year 0).

Where the year a host writes beside a numeric or short month is not Temporal's year (`fr` `chinese` writes its place in the 60-year cycle), a written year of 1 to 60 is refused. The test compares what the host prints; it names no calendar or locale.

`parseYearMonthWithPattern` gives an ISO year-month, so a named calendar is readable only when its month is an ISO month: `buddhist`, `roc`, `japanese`. `parseMonthDayWithPattern` the same. Decide by comparing, not by id: the month's
first day is ISO day 1 and it has the ISO month's length; for month-day, every month start of one leap and one common year agrees. Otherwise `""`. (GMT rule: a Persian month spans two ISO months, so no `yyyy-MM` is right.)

## Expected values

Dates checked with Temporal's own calendar arithmetic (Node 26). 1 Farvardin 1403 is `2024-03-20`; 2567 BE is 2024.

| Call | Result |
| --- | --- |
| `parseDateWithPattern("20/03/2567", "dd/MM/yyyy", "th-TH-u-ca-buddhist")` | `2024-03-20` |
| the same with `"th-TH"` | `""` |
| `("29/02/2567", …buddhist)`, `("29/02/2566", …)` | `2024-02-29`, `""` |
| `("۱۴۰۳/۰۱/۰۱", "yyyy/MM/dd", "fa-IR-u-ca-persian")` | `2024-03-20` |
| `("1403/02/31", …persian)`, `("1403/12/31", …)` | `2024-05-20`, `""` |
| `("۱ فروردین ۱۴۰۳", "d MMMM yyyy", "fa-IR-u-ca-persian")` | `2024-03-20` |
| `("۱۵ مارس ۲۰۲۴", "d MMMM yyyy", "fa-IR-u-ca-gregory")`, with `"fa-IR"` | `2024-03-15`, `""` |
| `("10 Adar II 5784", "d MMMM yyyy", "en-u-ca-hebrew")` | `2024-03-20` |
| `("10 Adar 5784", …)`, `("10 Adar I 5785", …)`, `("10/06/5784", "dd/MM/yyyy", …hebrew)` | `""` each: not that year's name; no such month; numbers not used |
| `("10 Adar 5785", …)` | `2025-03-10` |
| `("Reiwa 6 March 20", "GGGG yyyy MMMM d", "en-u-ca-japanese")` | `2024-03-20` |
| `("6-03-20", "yyyy-MM-dd", "en-u-ca-japanese")`, `("Keiō 3 March 20", …)` | `""` |
| `("民國113年3月20日", "GGGGyyyy年M月d日", "zh-TW-u-ca-roc")` | `2024-03-20` |
| `("03/13/1740", "dd/MM/yyyy", "en-u-ca-coptic")` | `2024-09-08` |
| `("1 Second Monthbis 2023", "d MMMM yyyy", "en-u-ca-chinese")` | `2023-03-22` |
| `("20/03/67", "dd/MM/yy", "th-TH-u-ca-buddhist", { yearWindow: 2500 })` | `2024-03-20` |
| `parseDateTimeWithPattern("20/03/2567 14:30", "dd/MM/yyyy HH:mm", "th-TH-u-ca-buddhist")` | `2024-03-20T14:30:00` |
| `parseYearMonthWithPattern("มีนาคม 2567", "MMMM yyyy", "th-TH-u-ca-buddhist")` | `2024-03` |
| the same with `fa-IR-u-ca-persian` and a Persian month | `""` |
| `parseMonthDayWithPattern("۱۵ مارس", "d MMMM", "fa-IR-u-ca-gregory")` | `--03-15` |
| `parseMonthDayWithPattern("September 1", "MMMM d", "en-u-ca-islamic")` | `""` (unsupported id; was a Gregorian reading) |
| `parseTimeWithPattern("14:30", "HH:mm", "fa-IR")` | unchanged |

Round trip, for every `CalendarSystem` in `test/calendarMatrix.ts` and three locales each: `formatDate(d, tag, { day, month: "long", year: "numeric", era? })` built into the pattern
of its own parts parses back to `d`, over a leap and a common year. Any calendar that cannot round-trip is a defect or a documented row above.

Also: `parseValueWithPattern` is bounded. At most three free-text captures of 40 characters; add a test that a 10,000-character value returns `""` within the existing time budget test style.

## Docs

- The four parsers' JSDoc: the locale-calendar rule in one bullet, the four corrected `fa-IR` examples, the `-u-ca-` bullets of year-month and month-day rewritten, the Hebrew and Japanese notes.
- One line in year-month and month-day: "`formatYearMonth` and `formatMonthDay` write Gregorian months for every locale, so read their output with `-u-ca-gregory` for a locale whose own calendar is another."
- `context/coding-standards/string-grammars.md` lines 5 to 17, rule 2: "a named calendar's fields go through that calendar's builder, which rejects too."
- `skills/gmt-basics/SKILL.md` 139 to 155; changesets `keep-joiners-read-native-digits.md`, `parse-pattern-text-forms.md`, and a new one.
- Tests to correct: the four functions' tests, `parseWithPatternNativeDigits.test.ts`, `parseWithPatternTextForms.test.ts`, `internal/patternToken.test.ts`. `fa-IR` and `th-TH` matrix rows get `-u-ca-gregory`, plus one row
  each without it that expects `""`.
