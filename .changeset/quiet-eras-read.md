---
"@northguild/gmt": minor
---

Read and build a date by its calendar's own fields. Seven new functions work in every supported calendar except `chinese` and `dangi`.

- `parseEraFromCalendarDate`, `parseEraYearFromCalendarDate`, `parseYearFromCalendarDate`, `parseMonthCodeFromCalendarDate` and `parseDayFromCalendarDate` each read one field of a calendar date and return it as text. `parseEraFromCalendarDate("2024-03-20[u-ca=japanese]")` is `"reiwa"` and `parseEraYearFromCalendarDate` of the same date is `"6"`. Invalid input gives `""`. The `iso8601` calendar has no era, so its era and era year read `""`.
- `buildCalendarDateFromYear(year, monthCode, day, calendar)` and `buildCalendarDateFromEra(era, eraYear, monthCode, day, calendar)` return the date as an ISO string with a `[u-ca=...]` annotation. A date that does not exist, such as the Hebrew leap month `M05L` in a year without one, gives `""` and is never moved to another day.

Fixed: on `temporal-polyfill` 1.0.9, an era written as `REIWA`, ` reiwa` or `AD` built a date, where the Temporal standard and native Temporal reject it. GMT now refuses these as native Temporal does. The polyfill issue is fullcalendar/temporal-polyfill#139.
