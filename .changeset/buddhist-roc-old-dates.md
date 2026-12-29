---
"@northguild/gmt": patch
---

Dates before 15 October 1582 now print with the right month, day and weekday in the `buddhist`, `roc` and `japanese` calendars. These calendars share their months and days with the ISO calendar, but the runtime printed them in the older Julian calendar, ten days apart in the 1500s. The repair covers single dates and ranges, and dates on or after 15 October 1582 print as before.

| `formatDate("1549-12-29", "en", { calendar, dateStyle: "long" })` | Before                      | After                       |
| ----------------------------------------------------------------- | --------------------------- | --------------------------- |
| `buddhist`                                                        | `December 19, 2092 BE`      | `December 29, 2092 BE`      |
| `roc`                                                             | `December 19, 363 B.R.O.C.` | `December 29, 363 B.R.O.C.` |

A `japanese` range that shows no year or era of its own (a month and a day, a day alone, or a time) now names the Gregorian era when it adds a year before 1873, as a single date already did. From 1872 into 1873, a month-and-day range prints the two dates with no year.

For example, `formatDateRange("1700-12-31", "1701-01-01", "en", { calendar: "japanese", month: "short", day: "numeric" })` printed both years with Japanese era names. It now returns `"Dec 31, 1700 - Jan 1, 1701 AD"`.
