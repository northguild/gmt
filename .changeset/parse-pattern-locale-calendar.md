---
"@northguild/gmt": minor
---

`parseDateWithPattern`, `parseDateTimeWithPattern`, `parseYearMonthWithPattern` and `parseMonthDayWithPattern` now read a date in the locale's calendar. They used to read every year, month and day as Gregorian, so a Thai date came back 543 years ahead. A `-u-ca-` keyword names the calendar (ECMA-402 ResolveLocale) and the result is still an ISO 8601 string.

**Breaking changes**

A locale whose own calendar is not the Gregorian one, such as `th-TH` or `fa-IR`, now returns `""` without a `-u-ca-` keyword, because the text could be in either calendar. Name the one your data is written in: `-u-ca-buddhist` or `-u-ca-persian` for that calendar, `-u-ca-gregory` for Gregorian text. A keyword naming a calendar is no longer overridden to Gregorian, and an unsupported id such as `islamic` returns `""`.

The engine decides which calendar is a locale's own. `ar-SA` is Islamic in Safari and Gregorian in Node, Chrome and Firefox, so without a keyword `parseDateWithPattern("15/03/2024", "dd/MM/yyyy", "ar-SA")` now returns `""` in Safari and `"2024-03-15"` elsewhere. With `ar-SA-u-ca-gregory` it returns `"2024-03-15"` in every engine.

A `-u-ca-` keyword in a language the runtime has no data for also returns `""`. The runtime ignores the calendar there and formats in English with Gregorian dates, so `parseDateWithPattern` no longer reads back what `formatDate` prints for such a tag. In Chrome, which has no data for Mongolian, `formatDate` with `mn-u-ca-roc` and `{ year: "numeric", month: "short", day: "numeric", era: "short" }` prints `Jul 10, 2024 AD`, and `parseDateWithPattern("Jul 10, 2024 AD", "MMM d, yyyy GG", "mn-u-ca-roc")` was `"2024-07-10"` and is now `""`. Name the calendar the text is in: `mn-u-ca-gregory` reads it.

`japanese` needs an era token, `GG` or `GGGG`, because the year its dates print counts from the start of an era. A pattern without one now returns `""`. For Gregorian years with Japanese month names, use `ja-JP` or `-u-ca-gregory`.

| Call | Before | Now |
| --- | --- | --- |
| `parseDateWithPattern("20/03/2567", "dd/MM/yyyy", "th-TH")` | `"2567-03-20"` | `""` |
| `parseDateWithPattern("20/03/2567", "dd/MM/yyyy", "th-TH-u-ca-buddhist")` | `"2567-03-20"` | `"2024-03-20"` |
| `parseDateWithPattern("۱۵ مارس ۲۰۲۴", "d MMMM yyyy", "fa-IR")` | `"2024-03-15"` | `""`; `"2024-03-15"` with `fa-IR-u-ca-gregory` |
| `parseDateWithPattern("March 15, 2024", "MMMM d, yyyy", "en-u-ca-hebrew")` | `"2024-03-15"` | `""` |
| `parseDateTimeWithPattern("20/03/2567 14:30", "dd/MM/yyyy HH:mm", "th-TH-u-ca-buddhist")` | `"2567-03-20T14:30:00"` | `"2024-03-20T14:30:00"` |
| `parseDateTimeWithPattern("20/03/2567 14:30", "dd/MM/yyyy HH:mm", "th-TH")` | `"2567-03-20T14:30:00"` | `""` |
| `parseYearMonthWithPattern("มีนาคม 2567", "MMMM yyyy", "th-TH-u-ca-buddhist")` | `"2567-03"` | `"2024-03"` |
| `parseYearMonthWithPattern("03/2567", "MM/yyyy", "th-TH")` | `"2567-03"` | `""` |
| `parseMonthDayWithPattern("15 มีนาคม", "d MMMM", "th-TH")` | `"--03-15"` | `""`; `"--03-15"` with `th-TH-u-ca-buddhist` |
| `parseDateWithPattern("2026-10-05", "yyyy-MM-dd", "en-u-ca-japanese")` | `"2026-10-05"` | `""` |
| `parseDateWithPattern("2026年10月5日", "yyyy年M月d日", "ja-JP-u-ca-japanese")` | `"2026-10-05"` | `""`; `"2026-10-05"` with `ja-JP` |
| `parseDateTimeWithPattern("2026-10-05 10:00", "yyyy-MM-dd HH:mm", "en-u-ca-japanese")` | `"2026-10-05T10:00:00"` | `""` |
| `parseYearMonthWithPattern("2026年10月", "yyyy年M月", "ja-JP-u-ca-japanese")` | `"2026-10"` | `""`; `"2026-10"` with `ja-JP` |
| `parseMonthDayWithPattern("September 1", "MMMM d", "en-u-ca-islamic")` | `"--09-01"` | `""` |

A year-month and a month-day can only be read in a calendar whose months are ISO months (`buddhist`, `roc`, `japanese`), so any other named calendar now returns `""` from those two functions. `formatYearMonth` and `formatMonthDay` write Gregorian months for every locale: read their output with `-u-ca-gregory` for a locale whose own calendar is another.

With a `G` token, a Gregorian year 0 (`0000 BC`, `0000 AD`) now returns `""`, since neither era has one. `0000 BC` used to read as year `0001`.

`parseTimeWithPattern` is unchanged, and so is a call with no `locale`, which reads as `"en"`.
