---
"@northguild/gmt": minor
---

Add Armenian calendar dates, and the Calendrical Converter and Arithmetic Bench show it. `convertDateToArmenianCalendar`, `buildDateFromArmenianCalendarYear`, `addDateInArmenianCalendar`, `subtractDateInArmenianCalendar` and `diffDateAsDurationInArmenianCalendar` convert, build, add, subtract and diff ISO dates in the Armenian calendar: 12 months of 30 days (`M01` to `M12`) and a thirteenth month of 5 days (`M13`), with no leap year and no era. For example, `convertDateToArmenianCalendar("2026-12-18")` returns year 1476, `M06`, day 1. Year 0 and negative years run back from the epoch, which is 552-07-13 in ISO 8601. All five functions return `null` or `""` for invalid input and never throw. Every operation is a closed formula, so the cost does not depend on the date or the amount.

GMT computes this calendar itself because Temporal and CLDR have no id for it. There is no format function for the same reason: the host has no Armenian-calendar month names. A weekly canary checks whether a host starts to accept an id for it.

`hy-AM` is now tested in every locale suite, taking the locale matrix from 22 to 23 locales.
