---
"@northguild/gmt": minor
---

Add Bangladesh's Bangla calendar dates in `@northguild/gmt/calendrical/bangla`: `convertDateToBanglaCalendar`, `buildDateFromBanglaCalendarYear`, `addDateInBanglaCalendar`, `subtractDateInBanglaCalendar` and `diffDateAsDurationInBanglaCalendar`.

The calendar has had three rules since 1988, and you name the one you want; there is no default. `"1988"` puts the leap day at the end of Choitro, `"1994"` starts every year on 14 April and puts the leap day in Falgun, and `"2019"` gives the first six months 31 days. For example, `convertDateToBanglaCalendar("2019-10-16", "2019")` returns 31 Ashwin 1426, and the same date with `"1994"` returns 1 Kartik 1426.

The results match 109 dates printed in official notices and news reports from 1988 to 2024. Any date in the supported ISO range works with any rule, also outside the years in which that rule was used. An unknown rule returns `null` or `""`.

There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one. Importing only the convert function adds 3.2 kB minified over the polyfill alone.

The locale tests and the script families on the docs site now include `bn-BD`.
