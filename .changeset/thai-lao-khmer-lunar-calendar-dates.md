---
"@northguild/gmt": minor
---

Add Thai, Lao and Khmer lunar calendar dates, each in its own subpath: `@northguild/gmt/calendrical/thai-lunar`, `@northguild/gmt/calendrical/lao-lunar` and `@northguild/gmt/calendrical/khmer-lunar`. Each has five functions that convert, build, add, subtract and diff ISO dates. For Thai dates they are `convertDateToThaiLunarCalendar`, `buildDateFromThaiLunarCalendarYear`, `addDateInThaiLunarCalendar`, `subtractDateInThaiLunarCalendar` and `diffDateAsDurationInThaiLunarCalendar`.

Months have 29 and 30 days in turn. A leap-day year gives month 7 a 30th day, and a leap-month year has two months 8, `M07L` and then `M08`, so a year has 354, 355 or 384 days. For example, `convertDateToThaiLunarCalendar("2026-07-29")` returns year 2569, `M08`, day 15, with `moonPhase` `"full"`.

`year` is the lunar year, and `buddhistYear` is the year number printed on the day. The printed number changes on 1 January in the Thai calendar, on solar New Year's Day in the Lao calendar, and on the day after the full moon of Pisakh (`M06` day 16) in the Khmer calendar.

Thai dates run from ISO `1991-12-07`, Lao dates from `1954-11-26` and Khmer dates from `1912-12-10`, all to the end of the supported ISO range. Outside its range a function returns `null` or `""`, and none throws. The Thai range starts there because no official holiday list was found for the years before 1992, and the general rule does not give every date in the older records. In 1995, 1996 and 1997 the published Thai calendar starts the lunar year one day before the general rule, and GMT follows the published calendar.

Each country announces its own holy days, and these results are not an official calendar. A date announced later that differs from the rule needs a new release.

There is no format function, because CLDR has no id or month names for these calendars and GMT keeps no name tables of its own. The weekly calendar-id canary now watches for an id. Every function runs in constant time and uses no locale.

Importing only one of the convert functions adds 3.2 to 3.5 kB minified over the polyfill alone.
