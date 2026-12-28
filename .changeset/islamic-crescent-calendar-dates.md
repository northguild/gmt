---
"@northguild/gmt": minor
---

Add Islamic calendar dates computed from a crescent-visibility criterion, in `@northguild/gmt/calendrical/islamic-crescent`. Five functions convert, build, add, subtract and diff ISO dates: `convertDateToIslamicCrescentCalendar`, `buildDateFromIslamicCrescentCalendarYear`, `addDateInIslamicCrescentCalendar`, `subtractDateInIslamicCrescentCalendar` and `diffDateAsDurationInIslamicCrescentCalendar`. Every result has `year`, `month`, `monthCode`, `day`, `dayOfYear`, `daysInMonth`, `daysInYear`, `monthsInYear` and `inLeapYear`, the fields a `Temporal.PlainDate` has. `inLeapYear` is `true` when the year has more than 354 days.

You pass the criterion, and there is no default: the lowest altitude and elongation of the Moon at sunset, where each is measured from, and either the places to test or the whole Earth. Two calendars can use the same numbers and still start a month on different days. For a month that was announced for another day than the computed one, pass its first day in `options.monthStarts`.

Dates run from 1438 to 1631 AH. They are predictions: where a country decides by sighting, the announced date can differ. Invalid input returns `null` or `""`, and no function throws. A valid criterion can also have no answer, for example at a high latitude, and then returns the same. There is no format function, because GMT computes this calendar itself: Temporal has no id for it.

`ms-MY` and `id-ID` are now tested in every locale suite.

The docs site adds four tools: [Crescent Month Starts](https://northguild.dev/gmt/tools/crescent-month-starts/), [Announced Month Start](https://northguild.dev/gmt/tools/announced-month-start/), [Ramadan Across Years](https://northguild.dev/gmt/tools/ramadan-across-years/) and [Crescent Threshold Map](https://northguild.dev/gmt/tools/crescent-threshold-map/). The calendar systems guide has a new section, [Islamic dates by crescent visibility](https://northguild.dev/gmt/guides/core-date-operations/calendar-systems/#islamic-dates-by-crescent-visibility).
