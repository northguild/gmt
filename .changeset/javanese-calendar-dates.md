---
"@northguild/gmt": minor
---

Add Javanese calendar dates in `@northguild/gmt/calendrical/javanese`: `convertDateToJavaneseCalendar`, `buildDateFromJavaneseCalendarYear`, `addDateInJavaneseCalendar`, `subtractDateInJavaneseCalendar`, `diffDateAsDurationInJavaneseCalendar`, `convertDateToJavaneseWeton`, `buildDateFromJavaneseWetonOnOrBefore` and `buildDateFromJavaneseWetonOnOrAfter`.

You name the count you want; there is no default. `"asapon"` is the one the Yogyakarta and Surakarta palaces have used since 24 March 1936, and it ends on 25 August 2052. `"aboge"` is the older count, one day later, which some communities still keep. For example, `convertDateToJavaneseCalendar("2026-06-17", "asapon")` returns 1 Sura 1960, and with `"aboge"` it returns 30 Besar 1959.

`convertDateToJavaneseWeton` returns a date's weekday and its day in the five-day market week, as numbers from 1 (Legi) to 5 (Kliwon). The two find functions take that pair and a date, and return the nearest matching ISO date on or before, or on or after, the date you give. For example, the first Tuesday Kliwon on or after `"2026-12-27"` is `"2026-12-29"`. All three work over the whole supported ISO range and need no count.

The dates follow the calendar's fixed rule. A palace can hold a feast on another day. A Javanese day starts at sunset, so for a time after sunset pass the next date. Invalid input, an unknown count or a date outside the count returns `null` or `""`.

There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one. The locale tests now include `jv-ID`.
