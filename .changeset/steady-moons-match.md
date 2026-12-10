---
"@northguild/gmt": minor
---

The `chinese` and `dangi` calendars now work, and give the same dates on every machine. Before, GMT refused both, because they came from the host's own `Intl` data and some hosts were a day off native Temporal. On Node 26, for example, the Chinese New Year of 1954 and 2030 was one day out.

- `chinese` and `dangi` are now values of `CalendarSystem`. `convertDateToCalendar("2024-02-10", "chinese")` and `convertZonedToCalendar` accept them, and so do the calendar field functions, date arithmetic, differences, intervals, holiday rules and `relativeTo` in durations.
- GMT computes both calendars itself, from the ICU4X year tables for 1900 to 2102 and the same mean-motion rule that ICU4X uses outside those years. A weekly check compares GMT with native Temporal.
- `chinese` and `dangi` dates have no era. The year is the related ISO year, and a leap month has the code of the month before it plus `L`, such as `M05L`.
- The formatting functions print these dates instead of returning `""`. The year, month and day are GMT's. The month, year and weekday names are your runtime's own words for them.
- The root bundle grows by about 17 KB minified (6 KB gzipped), because the year tables and the engine are part of core.
