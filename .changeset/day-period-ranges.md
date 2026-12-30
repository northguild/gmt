---
"@northguild/gmt": patch
---

Fixes faults in formatted dates and ranges.

A range over two days with only time options keeps both dates.

- Before, `formatDateTimeRange`, `bgc`, 10 to 12 July at 06:00 with `{ hour: "numeric", dayPeriod: "long" }`: `६ तडके - ६ तडके`
- After: `२०२४-०७-१० ६ तडके - २०२४-०७-१२ ६ तडके`

A range with an hour or `timeStyle`, or with time fields alone, no longer drops its end when the two dates differ only in a field the options leave out. GMT adds the date fields that tell the two ends apart. This affects `formatDateTimeRange` and `formatZonedRange`.

With a minute, second or day period but no hour, beside a date field, GMT adds no field. It prints both ends with the fields you asked for, so the two can read the same.

- Before, `en`, 25 July 06:00 to 09:00 with `{ month: "long", hour: "numeric", dayPeriod: "long" }`: `July at 6 in the morning`
- After: `July, 6 - 9 in the morning`
- Before, `en`, 27 April 18:59 to 29 April 05:59 with `{ year: "numeric", dayPeriod: "short" }`: `2024, in the evening`
- After: `2024, in the evening - 2024, in the morning`
- Before, `en`, New York, 10 to 11 April at 06:05 with `{ month: "long", hour: "numeric", dayPeriod: "short", timeZoneName: "shortOffset" }`: `April at 6 in the morning GMT-4`
- After: `April 10 at 6 in the morning GMT-4 - April 11 at 6 in the morning GMT-4`

A range writes the day period in the width you ask for, as a single date does.

- Before, `ar` with `{ hour: "numeric", dayPeriod: "long" }`, 06:00 to 21:00: `6 ص - 9 مساءً`
- After: `6 صباحًا - 9 مساءً`

A range no longer names one part of the day for both ends when it is true of one end only.

- Before, `zh-TW`, 13:00 to 19:00 with `timeStyle: "short"`: `下午1:00-7:00`
- After: `下午1:00 - 晚上7:00`

A range adds the year when its dates need one. In the Coptic and Islamic calendars that added year is now right for dates before year 1.

- Before, `en-u-ca-coptic`, `0079-03-20` to `0179-03-21` with `{ month: "long", day: "numeric" }`: `Baramhat 26, 206 - Baramhat 26, 106`
- After: `Baramhat 26, -205 - Baramhat 26, -105 AM`
- `en-u-ca-islamic-civil`, `0500-03-20` to `0600-03-21` with the same options returned negative years marked `AH`. It now returns `""`, as a single date before the Hijra does when it shows a year. Safari has a name for that era and prints `Dhuʻl-Hijjah 1, 127 Before Hijra - Dhuʻl-Hijjah 26, 24 Before Hijra`.

A month and day over two years prints both years in locales that left them out.

- Before, `as`, `2023-03-05` to `2024-03-05` with `{ weekday: "short", month: "long", day: "numeric" }`: `দেও, ৫ মাৰ্চ - মঙ্গল, ৫ মাৰ্চ`
- After: `দেও, ৫ মাৰ্চ, ২০২৩ - মঙ্গল, ৫ মাৰ্চ, ২০২৪`
- `fa`, `2018-03-05` to `2020-03-05` with `{ month: "long", day: "numeric" }`, was `۱۴ اسفند تا ۱۵ اسفند` and is now `۱۴ اسفند ۱۳۹۶ تا ۱۵ اسفند ۱۳۹۸`. `formatDateRange`, `formatDateTimeRange` and `formatZonedRange` now give the same text.
- Two dates in different eras, such as 2018 and 2020 in the `japanese` calendar, still print the month and day only, as the runtime does. The Coptic calendar prints both years, because it has one era.
- Years before 1873 in the `japanese` calendar are counted in AD, and that decides which ranges name a year. With `en-u-ca-japanese` and `{ month: "long", day: "numeric" }`:
  - From an AD year before 1873 to another year, both years are printed. `1872-03-05` to `1873-03-05` was `March 5, 5 - March 5, 6 Meiji` and is now `March 5, 1872 AD - March 5, 6 Meiji`.
  - From BC to a later era, the month and day are printed alone, as for any two eras. `-000043-03-15` to `0044-03-15` was `March 17, -687 - March 17, -600 Taika (645-650)` and is now `March 15 - March 15`.
  - A month and year from BC to a later era names both eras, also in languages that print no era with a month and year. `gd-u-ca-japanese`, `-000043-03-05` to `0044-04-05` with `{ year: "numeric", month: "long" }`, was `Am Màrt 44 - An Giblean 44` and is now `Am Màrt 44 RC - An Giblean 44 AD`.
  - Inside one year in which the runtime starts an era of its own, such as 1868, the range prints as in any other single year. `1868-03-05` to `1868-12-05` with `{ day: "numeric" }` was `3/5/4 Keiō (1865-1868) - 12/5/1 Meiji` and is now `3/5 - 12/5`.

In Safari on macOS, three ranges are now right.

- A month and day over two years in the Buddhist calendar prints both years. `en-u-ca-buddhist`, 20 March 2024 to 21 March 2025, was `March 20 - March 21`.
- A range that runs back to a date before 15 October 1582 prints that date as a single date does, in the Gregorian, ISO, Buddhist, Japanese and ROC calendars. `en`, `1997-07-30` to `1581-09-10` with `{ dateStyle: "medium" }`, was `Jul 30, 1997 - Aug 31, 1581` and is now `Jul 30, 1997 - Sep 10, 1581`. Two dates in one month print that month once: `1582-10-20` to `1582-10-01` with `{ year: "numeric", month: "long" }` was `October - September 1582` and is now `October 1582`.
- A range before the Hijra names its era. `en-u-ca-islamic-civil`, `0600-03-20` to `0601-03-20` with `{ year: "numeric" }`, was `-23 - -21 AH` and is now `24 Before Hijra - 22 Before Hijra`. A month and day from before the Hijra to after it prints both years: `en-u-ca-islamic-civil`, `0600-07-18` to `0623-07-08` with `{ month: "long", day: "numeric" }`, is `Rabiʻ II 26, 23 Before Hijra - Muharram 1, 2 AH`. Other runtimes have no name for that era, and there the result is `""`.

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
