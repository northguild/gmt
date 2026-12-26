---
"@northguild/gmt": minor
---

Add the Balinese Pawukon in `@northguild/gmt/calendrical/balinese-pawukon`: `convertDateToBalinesePawukon`, `buildDateFromBalinesePawukonOnOrBefore` and `buildDateFromBalinesePawukonOnOrAfter`.

The Pawukon is a 210-day cycle used in Bali to set holy days. It has 30 weeks called wuku, ten week lengths of 1 to 10 days that run together, and no year number. `convertDateToBalinesePawukon("2026-06-17")` returns day 74, wuku 11 and `dayOfWeek` 3, which is Galungan. The two find functions take a wuku and a day of the week and return the nearest ISO date on or before, or on or after, the date you give.

Results are numbers, not names, because spellings differ between sources. `dayOfWeek` is the ISO number, so 7 (Sunday) is the first day of a wuku. The Balinese day starts at sunrise, so each ISO date means the Balinese day that begins at sunrise on that date.

Any date in the supported ISO range works. Invalid input returns `null` or `""`. There is no format, add or diff function: count days with `addDate` and `diffDate`. This is not the lunar Balinese Saka calendar, which GMT does not compute.

The docs site has four new tools: Pawukon Cycle Map, Galungan Across the Years, Ten Weeks Side by Side and Balinese Birthday.
