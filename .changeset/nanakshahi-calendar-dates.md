---
"@northguild/gmt": minor
---

Add Nanakshahi calendar dates in `@northguild/gmt/calendrical/nanakshahi`: `convertDateToNanakshahiCalendar`, `buildDateFromNanakshahiCalendarYear`, `addDateInNanakshahiCalendar`, `subtractDateInNanakshahiCalendar` and `diffDateAsDurationInNanakshahiCalendar`.

This is the Nanakshahi calendar of 2003, also called Mool Nanakshahi. Another calendar has been published under the same name since 2010, and Sikh communities keep one or the other. GMT computes the 2003 one. Its months start on fixed Gregorian dates: 1 Chet is always 14 March. For example, `convertDateToNanakshahiCalendar("2024-02-29")` returns 18 Phagun 555.

The results match 45 printed dates. Any date in the supported ISO range works, also before 1999, the first year the calendar was published for. Invalid input returns `null` or `""`.

There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one. Importing only the convert function adds 3.1 kB minified over the polyfill alone.

The locale tests and the script families on the docs site now include `pa-IN`.

The docs site has three new tools: Printed Nanakshahi Date Check, Nanakshahi Dates Across Years and Where 29 February Goes. The Calendrical Converter and the Calendrical Arithmetic Bench now show the calendar too.
