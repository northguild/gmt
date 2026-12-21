---
"@northguild/gmt": minor
---

Add Vietnamese lunar calendar dates, the calendar behind Tết. `convertDateToVietnameseCalendar`, `buildDateFromVietnameseCalendarYear`, `addDateInVietnameseCalendar`, `subtractDateInVietnameseCalendar` and `diffDateAsDurationInVietnameseCalendar` convert, build, add, subtract and diff ISO dates. For example, `convertDateToVietnameseCalendar("2026-02-17")` returns year 2026, `M01`, day 1. A leap month repeats the number before it with an `L`, such as `M02L`. Months start on the day of the new moon at UTC+7, the rule in use since 1968. Dates before 1968 are those of the Chinese calendar. All five functions return `null` or `""` for invalid input and never throw.

GMT computes this calendar itself because Temporal and CLDR have no id for it, and `chinese` gives another date in some years: Tết 1985 was 21 January, and the Chinese New Year was 20 February. There is no format function, because the host has no text for this calendar. A weekly canary checks whether a host starts to accept an id for it.

Fix `formatCalendar` and its zoned, UTC and Unix versions dropping the time in languages that write the time before the date: Vietnamese, Odia, Kashmiri and Ewe. With `vi-VN`, tomorrow at 14:30 was `Ngày mai` and is now `lúc 14:30 Ngày mai`.

`vi-VN` is now tested in every locale suite, taking the locale matrix from 23 to 24 locales.
