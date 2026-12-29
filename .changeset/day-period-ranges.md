---
"@northguild/gmt": patch
---

Fixes six faults in formatted dates and ranges.

A range over two days with only time options keeps both dates.

- Before, `bgc` with `hour: "numeric"` and `dayPeriod: "long"`: `६ तडके - ६ तडके`
- After: `२०२४-०७-१० ६ तडके - २०२४-०७-१२ ६ तडके`

In Firefox, `formatZonedRange` with a flexible `dayPeriod` and a zone name now gets the dates right where GMT repairs them, such as Buddhist and ROC dates before October 1582, Japanese dates before 1873 and far Hebrew dates.

In Greek, a same-day range with `hour` and a long or offset zone name no longer returns an empty string, either with a 24-hour clock or with `calendar: "buddhist"` or another non-Gregorian calendar.

In Galician (`gl`), Burmese (`my`), Telugu (`te`) and Scottish Gaelic (`gd`), a zone name with digits, such as `GMT+2` or `GMT-4:56:02`, no longer stops the year or the Hebrew date from being repaired.

- Before, `gl-u-ca-buddhist`, New York, 30 December 1800: `30 de decembro de 1801 BE`
- After: `30 de decembro de 2343 BE`
- Before, `gl-u-ca-hebrew` with `dateStyle: "full"` and `timeStyle: "full"` on such a date: an empty string
- After: the full date, time and zone name

A range no longer drops its end when the two dates differ only after a field the options leave out. This affects `formatDateRange`, `formatDateTimeRange` and `formatZonedRange`, in every locale.

- Before, `en`, 25 July 06:00 to 09:00 with `{ month: "long", hour: "numeric", dayPeriod: "long" }`: `July at 6 in the morning`
- After: `July, 6 - 9 in the morning`

A range with a zone name in `Africa/Casablanca`, `Africa/El_Aaiun` or `America/Scoresbysund`, whose offset changes through the year, no longer returns an empty string.

