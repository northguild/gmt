---
"@northguild/gmt": patch
---

Dates before 15 October 1582 now print with the right month, day and weekday in the `buddhist`, `roc` and `japanese` calendars. These calendars share their months and days with the ISO calendar, but the runtime printed them in the older Julian calendar, ten days apart in the 1500s. The repair covers single dates and ranges, and dates on or after 15 October 1582 print as before.

| `formatDate("1549-12-29", "en", { calendar, dateStyle: "long" })` | Before                      | After                       |
| ----------------------------------------------------------------- | --------------------------- | --------------------------- |
| `buddhist`                                                        | `December 19, 2092 BE`      | `December 29, 2092 BE`      |
| `roc`                                                             | `December 19, 363 B.R.O.C.` | `December 29, 363 B.R.O.C.` |

A `japanese` range that shows no year or era of its own (a month and a day, a day alone, or a time) now names the Gregorian era when it adds a year before 1873, as a single date already did. A range before 1873 no longer names a later Japanese era or leaves the era out: `formatDateRange("1872-03-04", "1872-03-05", "en-AU-u-ca-japanese", {})` was `04/03/1872 - 05/03/1872` and is now `04/03/1872 - 05/03/1872 AD`. From 1872 into 1873, a month-and-day range prints the two dates with no year.

For example, `formatDateRange("1700-12-31", "1701-01-01", "en", { calendar: "japanese", month: "short", day: "numeric" })` printed both years with Japanese era names. It now returns `"Dec 31, 1700 - Jan 1, 1701 AD"`.

In the `japanese` calendar, a date before 1873 has no Japanese year, so it prints the Gregorian year and era. It now does so in the order the locale uses for Japanese dates, the same order as from 1873 on.

| `formatDate(date, locale, { calendar: "japanese", ...options })`        | Before                       | After                  |
| ----------------------------------------------------------------------- | ---------------------------- | ---------------------- |
| `1872-03-04`, `es-PA`, `dateStyle: "medium"`                            | `03/04/1872 d.C.`            | `04/03/1872 d.C.`      |
| `1872-03-04`, `en`, `dateStyle: "short"`                                | `3/4/72 AD`                  | `3/4/1872 AD`          |
| `1850-03-04`, `fi`, numeric `year`, `month` and `day`                   | `3.4.1850 jKr.`              | `4.3.1850 jKr.`        |
| `1850-03-04`, `th`, `dateStyle: "long"`                                 | `4 มีนาคม ค.ศ. ค.ศ. 1850`      | `4 มีนาคม ปีค.ศ. 1850`   |
| `1850-03-04`, `yue-Hant`, `era: "short"`, numeric `year`, `month`, `day` | `西元4/3/1850`               | `西元 4/3/1850`        |

A Finnish range of such dates now ends in `jKr.`, with its full stop.
