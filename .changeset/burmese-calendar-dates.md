---
"@northguild/gmt": minor
---

Add Burmese (Myanmar) calendar dates in `@northguild/gmt/calendrical/burmese`. `convertDateToBurmeseCalendar`, `buildDateFromBurmeseCalendarYear`, `addDateInBurmeseCalendar`, `subtractDateInBurmeseCalendar` and `diffDateAsDurationInBurmeseCalendar` convert, build, add, subtract and diff ISO dates. The calendar has 12 lunar months of 29 or 30 days (`M01`, Tagu, to `M12`, Tabaung). A leap (watat) year adds a second Waso month (`M03L`), and in a big watat year Nayon has 30 days, so a year has 354, 384 or 385 days. For example, `convertDateToBurmeseCalendar("2026-04-17")` returns year 1388, `M02`, day 2, with `moonPhase` `"waxing"` and `fortnightDay` 2, the way Myanmar writes the day.

The result is a `BurmeseCalendarDate`. Besides the usual year, month, day and year-length fields it has `solarYear`, the year number as printed, which changes on New Year's Day (the day after Atat) and so differs from `year` in the days before it. It also has `moonPhase` and `fortnightDay`.

The years run from 1217 ME, which is ISO `1855-04-15`, to the end of the supported ISO range. Outside that range every function returns `null` or `""`, and none throws. No published dates were found to check the eras before 1217 ME against, so GMT does not guess.

GMT computes the calendar itself, with the published rule that reproduces the calendars the Myanmar Calendar Advisory Board prints (Yan Naing Aye, *Algorithm, Program and Calculation of Myanmar Calendar*). It uses no stored table of dates and no locale. Every function runs in constant time, however long the span.

There is no format function, because CLDR has no Myanmar calendar id or month names and GMT keeps no name tables of its own. The weekly calendar-id canary now watches for one.

Importing only `convertDateToBurmeseCalendar` adds about 3.1 kB minified over the polyfill alone.
