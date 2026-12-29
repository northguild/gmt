---
"@northguild/gmt": patch
---

Fixes faults in formatted dates and ranges.

A range over two days with only time options keeps both dates.

- Before, `formatDateTimeRange`, `bgc`, 10 to 12 July at 06:00 with `{ hour: "numeric", dayPeriod: "long" }`: `६ तडके - ६ तडके`
- After: `२०२४-०७-१० ६ तडके - २०२४-०७-१२ ६ तडके`

A range no longer drops its end when the two dates differ only after a field the options leave out. This affects `formatDateRange`, `formatDateTimeRange` and `formatZonedRange`, in every locale.

- Before, `en`, 25 July 06:00 to 09:00 with `{ month: "long", hour: "numeric", dayPeriod: "long" }`: `July at 6 in the morning`
- After: `July, 6 - 9 in the morning`
- Before, `en`, 27 April 18:59 to 29 April 05:59 with `{ year: "numeric", dayPeriod: "short" }`: `2024, in the evening`
- After: `2024, in the evening - 2024, in the morning`
- Before, `en`, New York, 10 to 11 April at 06:05 with `{ month: "long", hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset" }`: `April at 6 in the morning GMT-4`
- After: `April 10 at 6 in the morning GMT-4 - April 11 at 6 in the morning GMT-4`

A range writes the day period in the width you ask for, as a single date does.

- Before, `ar` with `{ hour: "numeric", dayPeriod: "long" }`, 06:00 to 21:00: `6 ص - 9 مساءً`
- After: `6 صباحًا - 9 مساءً`

In Firefox, a range with a flexible `dayPeriod` no longer prints AM or PM in its place, with or without a zone name.

`timeStyle: "full"` gives the full zone name in a range.

- Before, `en`, Tokyo, with `{ dateStyle: "long", timeStyle: "full" }`: `May 16, 2024, 6:05:59 AM GMT+9 - 9:50:59 AM GMT+9`
- After: `May 16, 2024, 6:05:59 AM Japan Standard Time - 9:50:59 AM Japan Standard Time`

Some ranges returned an empty string and now return text.

- A `ro-u-ca-hebrew` range with a zone name in `Africa/Casablanca`, where the two ends have different offsets.
- A Greek same-day range with a long zone name, with a 24-hour clock or a non-Gregorian calendar.
- Galician (`gl-u-ca-indian`), Algiers, 25 to 26 April 1971, with `dateStyle: "full"` and `timeStyle: "full"`.
- Two identical ends with `calendar: "iso8601"` and `{ hour: "2-digit", second: "2-digit", timeZoneName: "long" }`, which now print once.

In Galician, a zone name with digits, such as `GMT-04:56:02`, no longer stops the year from being repaired.

- Before, `formatZonedDateTime`, `gl-u-ca-buddhist`, New York, 30 December 1800, with `dateStyle: "full"` and `timeStyle: "full"`: `martes, 30 de decembro de 1801 BE, 12:00:00 GMT-04:56:02`
- After: `martes, 30 de decembro de 2343 BE, 12:00:00 GMT-04:56:02`

In Firefox, `formatZonedRange` with a flexible `dayPeriod` and a zone name now gets the dates right where GMT repairs them, such as Buddhist and ROC dates before October 1582, Japanese dates before 1873 and far Hebrew dates.
