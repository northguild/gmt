---
"@northguild/gmt": minor
---

Add Tibetan (Phugpa) and Mongolian (New Genden) calendar dates, the calendars behind Losar and Tsagaan Sar, in `@northguild/gmt/calendrical/tibetan` and `@northguild/gmt/calendrical/mongolian`. Each has five functions that convert, build, add, subtract and diff ISO dates, such as `convertDateToTibetanCalendar` and `addDateInMongolianCalendar`. For example, `convertDateToTibetanCalendar("2025-11-20")` returns year 2025, `M09`, day 30, with `repeatedDay: "second"`. Invalid input returns `null` or `""`, and no function throws.

In these calendars a month can skip a day number or print one twice. `repeatedDay` says which of the two days a date is, and building a day the month skips returns `""`. A leap month comes after the month whose number it takes: `M05`, then `M05L`; `M00L` opens a year. Almanacs print `M05L` as their leap sixth month. When a year lacks the leap month, `constrain` moves to the common month after it.

The Tibetan range starts at ISO `1447-01-26` and the Mongolian range at `1747-02-10`. Both end at `+275760-09-13`. A published almanac can differ by one day number when a lunar day ends close to dawn. There is no format function, because GMT computes these calendars itself: Temporal has no id for them. A weekly canary checks whether a host starts to accept one.

`bo-CN` and `bo-IN` are now tested in the locale suites.

The docs site adds four tools for both calendars: [Skipped and Repeated Days](https://northguild.dev/gmt/tools/skipped-and-repeated-days/) shows which day numbers a month leaves out or prints twice, [Losar and Tsagaan Sar](https://northguild.dev/gmt/tools/losar-and-tsagaan-sar/) compares the two New Years, [Same Lunar Day Every Month](https://northguild.dev/gmt/tools/same-lunar-day/) follows one day number from month to month, and [Almanac Year Grid](https://northguild.dev/gmt/tools/almanac-year-grid/) shows a whole lunar year. The Calendrical Converter, the Calendrical Arithmetic Bench and Lunar Birthday also take both calendars. Lunar Calendars Compared now marks where each calendar's year starts, below its months.
