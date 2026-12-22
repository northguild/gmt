---
"@northguild/gmt": minor
---

Add the Maya calendar in `@northguild/gmt/calendrical/maya`: the Long Count, the Tzolkʼin and the Haabʼ, read from and built into ISO dates.

`convertDateToMayaLongCount` returns the Long Count as a string such as `"13.0.0.0.0"`, and `buildDateFromMayaLongCount` turns one back into an ISO date. `convertDateToMayaTzolkin` returns `{ number, name }` (number 1 to 13, name 1 to 20) and `convertDateToMayaHaab` returns `{ month, day }` (month 1 to 19, day 0 to 19, or 0 to 4 in month 19). The Tzolkʼin and Haabʼ repeat every 260 and 365 days, so `buildDateFromMayaTzolkin`, `buildDateFromMayaHaab` and `buildDateFromMayaCalendarRound` return the latest ISO date on or before a date you give. For example, `convertDateToMayaLongCount("2012-12-21", 584283)` returns `"13.0.0.0.0"`, which is Tzolkʼin `{ number: 4, name: 20 }` (4 Ajaw) and Haabʼ `{ month: 14, day: 3 }`.

Every function takes a `correlation`, the Julian Day Number of Long Count `0.0.0.0.0`. Scholars disagree on it (584283 and 584285 are the most cited), so you name it, and GMT has no default and exports no constant. The same date gives a Long Count two days apart under the two values.

Names are numbers: Tzolkʼin name 20 is Ajaw, Haabʼ month 18 is Kumkʼu and month 19 is Wayebʼ. Spellings differ between orthographies and GMT keeps no name tables. There are no add, subtract, diff or format functions. Every place in a Long Count is a fixed number of days, so use `addDate` and `diffDate` with `days`.

A call with a value that is not an ISO date, a `correlation` that is not an integer, or a Long Count or cycle position that does not exist returns `""` for a string result and `null` for an object result, and none throws. Every function runs in constant time. GMT uses no stored table and no locale.

The weekly calendar-id canary now watches for a Maya id in CLDR and ICU4X.
