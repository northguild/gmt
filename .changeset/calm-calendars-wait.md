---
"@northguild/gmt": minor
---

Two calendars that Temporal has no id for now work in GMT: the Julian calendar and the Revised Julian calendar. Each has its own subpath, `@northguild/gmt/calendrical/julian` and `@northguild/gmt/calendrical/revised-julian`, and both are also exported from the package root.

A date in either calendar is carried as its ISO 8601 date, for example `"2024-01-07"`. The calendar fields are read from it. Neither calendar has an RFC 9557 `[u-ca=...]` form, because CLDR names neither.

Each subpath has the same seven functions. The Julian names are shown here; the Revised Julian ones use `RevisedJulianCalendar` in place of `JulianCalendar`.

- `convertDateToJulianCalendar(value)` reads the era, year, month code, day, day of year, month length, year length and leap-year flag of an ISO date. It returns `null` for an invalid date.
- `buildDateFromJulianCalendarYear(year, monthCode, day)` and `buildDateFromJulianCalendarEra(era, eraYear, monthCode, day)` build the ISO date back from calendar fields. Both return `""` for a day that does not exist. The era form takes `ce` or `bce`, and also `ad` or `bc`.
- `addDateInJulianCalendar(value, units, options)` and `subtractDateInJulianCalendar(value, units, options)` add or subtract years, months, weeks and days in that calendar. `overflow` is `"constrain"` (the default) or `"reject"`.
- `diffDateAsDurationInJulianCalendar(date1, date2, unit)` gives the largest whole units between two dates as an ISO duration.
- `formatDateInJulianCalendar(value, locale, options)` prints the date with the host's Gregorian month and era names.

Both calendars have years that start on 1 January, and both continue backwards and forwards without end. Year 0 is 1 BCE. The Revised Julian calendar keeps the Julian months and eras, and a year ending in 00 is a leap year only when the year divided by 900 leaves 200 or 600. It agrees with the Gregorian calendar from 1600-03-01 to 2800-02-28.

Holiday rules gain two kinds, `julianFixed` and `revisedJulianFixed`. Each takes a month code and a day in its calendar, so `{ name: "Christmas", kind: "julianFixed", monthCode: "M12", day: 25 }` gives `["2024-01-07"]` for 2024. Both accept `observed`. The year is an ISO year. A day the calendar lacks that year (29 February in a common year) is skipped, so a rule gives no date, one date, or for `revisedJulianFixed` sometimes two dates in one ISO year.

The documentation site adds four tools for these calendars: the Calendrical Converter, the Calendrical Arithmetic Bench, the Calendar Lag Ruler and the Fixed Feast Finder. Each also has a chat widget and a starter question.
