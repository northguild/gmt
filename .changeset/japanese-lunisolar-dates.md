---
"@northguild/gmt": minor
---

Add Japanese lunisolar (kyūreki) dates and rokuyō in `@northguild/gmt/calendrical/japanese-lunisolar`. `convertDateToJapaneseLunisolarCalendar`, `buildDateFromJapaneseLunisolarCalendarYear`, `addDateInJapaneseLunisolarCalendar`, `subtractDateInJapaneseLunisolarCalendar` and `diffDateAsDurationInJapaneseLunisolarCalendar` convert, build, add, subtract and diff ISO dates. `convertDateToRokuyo` returns the rokuyō of a date, such as `"taian"` or `"butsumetsu"`. For example, `convertDateToJapaneseLunisolarCalendar("2025-07-25", "leap-month-11")` returns year 2025, `M06L`, day 1: the first day of the leap month after month 6. Invalid input returns `null` or `""`, and no function throws.

Every function needs a `resolution`: `"leap-month-11"`, `"leap-month-7"` or `"leap-month-1"`. The calendar's rule cannot name the months from 25 August 2033 to 19 March 2034. Three ways to name them are published and no public body chooses one, so you choose. GMT has no default.

The range is ISO `1888-02-12` to `2103-02-06`, and a date outside it returns `null` or `""`. There is no format function, because the host has no text for this calendar. A weekly canary checks whether a host starts to accept an id for it.

The docs site gains three tools: Rokuyō Calendar, Winter 2033 Split and Rokuyō Day Finder.
