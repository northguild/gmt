---
"@northguild/gmt": minor
---

`parseDateWithPattern`, `parseDateTimeWithPattern`, `parseYearMonthWithPattern` and `parseMonthDayWithPattern` now read a date in the locale's calendar. They used to read every year, month and day as Gregorian, so a Thai date came back 543 years ahead. A `-u-ca-` keyword names the calendar (ECMA-402 ResolveLocale) and the result is still an ISO 8601 string.

**Breaking changes**

A locale whose own calendar is not the Gregorian one, such as `th-TH` or `fa-IR`, now returns `""` without a `-u-ca-` keyword, because the text could be in either calendar. Name the one your data is written in: `-u-ca-buddhist` or `-u-ca-persian` for that calendar, `-u-ca-gregory` for Gregorian text. A keyword naming a calendar is no longer overridden to Gregorian, and an unsupported id such as `islamic` returns `""`.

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
| `parseMonthDayWithPattern("September 1", "MMMM d", "en-u-ca-islamic")` | `"--09-01"` | `""` |

A year-month and a month-day can only be read in a calendar whose months are ISO months (`buddhist`, `roc`, `japanese`), so any other named calendar now returns `""` from those two functions. `formatYearMonth` and `formatMonthDay` write Gregorian months for every locale: read their output with `-u-ca-gregory` for a locale whose own calendar is another.

With a `G` token, a Gregorian year 0 (`0000 BC`, `0000 AD`) now returns `""`, since neither era has one. `0000 BC` used to read as year `0001`.

`parseTimeWithPattern` is unchanged, and so is a call with no `locale`, which reads as `"en"`.
