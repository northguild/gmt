---
"@northguild/gmt": minor
---

Add Zoroastrian calendar dates in `@northguild/gmt/calendrical/zoroastrian`: `convertDateToZoroastrianCalendar`, `buildDateFromZoroastrianCalendarYear`, `addDateInZoroastrianCalendar`, `subtractDateInZoroastrianCalendar` and `diffDateAsDurationInZoroastrianCalendar`.

Communities use three calendars, and you name the one you want, `"fasli"`, `"kadmi"` or `"shahenshahi"`; there is no default. Many Parsis keep Shahenshahi. Some Parsis have kept Kadmi since the 1740s, and some in Yazd keep it. Fasli was introduced in Bombay in 1906 and spread in Iran after 1930. Each has 12 months of 30 days, then the Gatha days as month `M13`. Fasli keeps its new year on 21 March and adds a sixth Gatha day in a Gregorian leap year. For example, `convertDateToZoroastrianCalendar("2026-08-15", "shahenshahi")` returns 1 Farvardin 1396. An unknown calendar returns `null` or `""`.

Dates before a calendar came into use are computed by the same rule: Shahenshahi before about 1129 and Fasli before 1906 are projected back. There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one.

`gu-IN` is now tested in every locale suite. The docs site adds three tools: [One Festival, Three Dates](https://northguild.dev/gmt/tools/one-festival-three-dates/), [The Days Before New Year](https://northguild.dev/gmt/tools/days-before-new-year/) and [Birthday by Sunrise](https://northguild.dev/gmt/tools/birthday-by-sunrise/).
