---
"@northguild/gmt": minor
---

Add Hindu and Nepali calendar dates in `@northguild/gmt/calendrical/hindu-lunisolar`, `hindu-solar`, `bikram-sambat` and `nepal-sambat`. Each has five functions that convert, build, add, subtract and diff ISO dates, such as `convertDateToBikramSambatCalendar` and `addDateInHinduSolarCalendar`. Every result has `year`, `month`, `monthCode`, `day`, `dayOfYear`, `daysInMonth`, `daysInYear`, `monthsInYear` and `inLeapYear`, the fields a `Temporal.PlainDate` has. Invalid input returns `null` or `""`.

The Hindu lunisolar calendar needs a reckoning (`"shaka-amanta"`, `"vikram-purnimanta"` or `"vikram-kartikadi"`) and the solar calendars need a rule (`"bengali"`, `"malayalam"`, `"odia"` or `"tamil"`); there is no default. Adding, subtracting and diffing count the months of the reckoning: new moon to new moon, or full moon to full moon in `"vikram-purnimanta"`, where one year or one month later can be another day. Both cover about 1983 to 2123. In the Hindu lunisolar and Nepal Sambat calendars a month code names a leap month by the month before it: `M02L` follows `M02`, and `M00L` is the leap month before `M01`. Authorities differ on when a year with a leap Chaitra starts; GMT starts it with the leap month. For the lunisolar dates GMT uses one published method: the Indian Calendar Reform Committee's, with sunrise at its Central Station (82°30′ E, 23°11′ N). Regional almanacs use other places and methods, so a printed date can differ by a day or a month.

Bikram Sambat covers `1943-04-14` to `2123-04-15`, and Nepal Sambat `2025-04-14` to `2028-10-18`. In both, every date after `2027-04-13` is a prediction. Nepal Sambat gives `null` for `daysInYear`, `monthsInYear` and `inLeapYear` from `2027-10-30`, because its range ends inside that year. Older Bikram Sambat months are less certain than recent ones.

`hi-IN` and `ne-NP` are now tested in every locale suite. A weekly canary checks whether a host starts to accept one of these calendars.

The docs site adds four tools: [One Day, Three Readings](https://northguild.dev/gmt/tools/one-day-three-month-names/), [Bikram Sambat Date Check](https://northguild.dev/gmt/tools/bikram-sambat-date-check/), [When Each Solar Month Begins](https://northguild.dev/gmt/tools/when-each-solar-month-begins/) and [India and Nepal, Day by Day](https://northguild.dev/gmt/tools/india-and-nepal-day-by-day/). The Calendrical Converter and the Calendrical Arithmetic Bench also take Bikram Sambat, and the Core tools menu is now split into six sections.
