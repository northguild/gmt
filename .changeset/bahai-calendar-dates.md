---
"@northguild/gmt": minor
---

Add Baháʼí (Badíʿ) calendar dates in `@northguild/gmt/calendrical/bahai`. `convertDateToBahaiCalendar`, `buildDateFromBahaiCalendarYear`, `addDateInBahaiCalendar`, `subtractDateInBahaiCalendar` and `diffDateAsDurationInBahaiCalendar` convert, build, add, subtract and diff ISO dates. The calendar has 19 months of 19 days and, before the last one, Ayyám-i-Há with 4 or 5 days, so every year has 20 months, `M01` to `M20`. Ayyám-i-Há occurs every year, so it has a plain code, `M19`. The community counts ʿAláʾ as the 19th month; its code here is `M20`, because Ayyám-i-Há has a code of its own. A Badíʿ day runs from sunset to sunset, so the ISO date is the one on which the day ends. For example, `convertDateToBahaiCalendar("2026-03-21")` returns year 183, `M01`, day 1.

The years are 172 to 361 BE, which is ISO `2015-03-21` to `2205-03-20`. Outside that range every function returns `null` or `""`, and none throws. Before 172 BE the East and the West kept different dates, so one answer would be wrong for one of them. The Baháʼí World Centre has published the dates for 172 to 221 BE; later years are computed by the same rule.

GMT computes the year start itself: Naw-Rúz is the day on which the March equinox falls, judged at Tehran, as the Universal House of Justice set in its message of 10 July 2014. It matches the published dates for all 50 years. It uses no stored table of dates and no locale.

`birthOfTheBab(year)` and `birthOfBahaullah(year)` return the Twin Holy Birthdays for a Badíʿ year as ISO dates, for example `birthOfTheBab(183)` returns `2026-11-10`. The Báb's birthday is the first day after the eighth new moon after Naw-Rúz and Baháʼuʼlláh's is the second, counted at Tehran.

There is no format function, because the host has no Baháʼí month names and GMT keeps no name tables. Temporal and CLDR have no id for the calendar, and the weekly calendar-id canary now watches for one.

Importing only `convertDateToBahaiCalendar` adds about 9.7 kB minified over the polyfill alone, mostly the Earth position series. The full `@northguild/gmt` import grows by 11.9 kB minified.
