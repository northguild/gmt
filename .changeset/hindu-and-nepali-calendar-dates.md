---
"@northguild/gmt": minor
---

Add Hindu and Nepali calendar dates in `@northguild/gmt/calendrical/hindu-lunisolar`, `hindu-solar`, `bikram-sambat` and `nepal-sambat`. Each has five functions that convert, build, add, subtract and diff ISO dates, such as `convertDateToBikramSambatCalendar` and `addDateInHinduSolarCalendar`. Invalid input returns `null` or `""`.

The Hindu lunisolar calendar needs a reckoning (`"shaka-amanta"`, `"vikram-purnimanta"` or `"vikram-kartikadi"`) and the solar calendars need a rule (`"bengali"`, `"malayalam"`, `"odia"` or `"tamil"`); there is no default. Both cover about 1983 to 2123. Authorities differ on when a year with a leap Chaitra starts; GMT starts it with the leap month. A festival or a regional almanac can use another day.

Bikram Sambat covers `1943-04-14` to `2123-04-15`, and Nepal Sambat `2025-04-14` to `2028-10-18`. In both, every date after `2027-04-13` is a prediction. Older Bikram Sambat months are less certain than recent ones.

`hi-IN` and `ne-NP` are now tested in every locale suite. A weekly canary checks whether a host starts to accept one of these calendars.

The docs site adds four tools: [One Day, Three Month Names](https://northguild.dev/gmt/tools/one-day-three-month-names/), [Bikram Sambat Date Check](https://northguild.dev/gmt/tools/bikram-sambat-date-check/), [When Each Solar Month Begins](https://northguild.dev/gmt/tools/when-each-solar-month-begins/) and [India and Nepal, Day by Day](https://northguild.dev/gmt/tools/india-and-nepal-day-by-day/). The Calendrical Converter and the Calendrical Arithmetic Bench also take Bikram Sambat, and the Core tools menu is now split into six sections.
