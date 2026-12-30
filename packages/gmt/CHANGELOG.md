# @northguild/gmt

## 1.27.0

### Minor Changes

- c92ca19: Add Armenian calendar dates, and the Calendrical Converter and Arithmetic Bench show it. `convertDateToArmenianCalendar`, `buildDateFromArmenianCalendarYear`, `addDateInArmenianCalendar`, `subtractDateInArmenianCalendar` and `diffDateAsDurationInArmenianCalendar` convert, build, add, subtract and diff ISO dates in the Armenian calendar: 12 months of 30 days (`M01` to `M12`) and a thirteenth month of 5 days (`M13`), with no leap year and no era. For example, `convertDateToArmenianCalendar("2026-12-18")` returns year 1476, `M06`, day 1. Year 0 and negative years run back from the epoch, which is 552-07-13 in ISO 8601. All five functions return `null` or `""` for invalid input and never throw. Every operation is a closed formula, so the cost does not depend on the date or the amount.

  GMT computes this calendar itself because Temporal and CLDR have no id for it. There is no format function for the same reason: the host has no Armenian-calendar month names. A weekly canary checks whether a host starts to accept an id for it.

  `hy-AM` is now tested in every locale suite, taking the locale matrix from 22 to 23 locales.
- a846042: Add Baháʼí (Badíʿ) calendar dates in `@northguild/gmt/calendrical/bahai`. `convertDateToBahaiCalendar`, `buildDateFromBahaiCalendarYear`, `addDateInBahaiCalendar`, `subtractDateInBahaiCalendar` and `diffDateAsDurationInBahaiCalendar` convert, build, add, subtract and diff ISO dates. The calendar has 19 months of 19 days and, before the last one, Ayyám-i-Há with 4 or 5 days, so every year has 20 months, `M01` to `M20`. Ayyám-i-Há occurs every year, so it has a plain code, `M19`. The community counts ʿAláʾ as the 19th month; its code here is `M20`, because Ayyám-i-Há has a code of its own. A Badíʿ day runs from sunset to sunset, so the ISO date is the one on which the day ends. For example, `convertDateToBahaiCalendar("2026-03-21")` returns year 183, `M01`, day 1.

  The years are 172 to 361 BE, which is ISO `2015-03-21` to `2205-03-20`. Outside that range every function returns `null` or `""`, and none throws. Before 172 BE the East and the West kept different dates, so one answer would be wrong for one of them. The Baháʼí World Centre has published the dates for 172 to 221 BE; later years are computed by the same rule.

  GMT computes the year start itself: Naw-Rúz is the day on which the March equinox falls, judged at Tehran, as the Universal House of Justice set in its message of 10 July 2014. It matches the published dates for all 50 years. It uses no stored table of dates and no locale.

  `birthOfTheBab(year)` and `birthOfBahaullah(year)` return the Twin Holy Birthdays for a Badíʿ year as ISO dates, for example `birthOfTheBab(183)` returns `2026-11-10`. The Báb's birthday is the first day after the eighth new moon after Naw-Rúz and Baháʼuʼlláh's is the second, counted at Tehran.

  There is no format function, because the host has no Baháʼí month names and GMT keeps no name tables. Temporal and CLDR have no id for the calendar, and the weekly calendar-id canary now watches for one.

  Importing only `convertDateToBahaiCalendar` adds about 9.7 kB minified over the polyfill alone, mostly the Earth position series. The full `@northguild/gmt` import grows by 11.9 kB minified.
- 796231e: Add the Balinese Pawukon in `@northguild/gmt/calendrical/balinese-pawukon`: `convertDateToBalinesePawukon`, `buildDateFromBalinesePawukonOnOrBefore` and `buildDateFromBalinesePawukonOnOrAfter`.

  The Pawukon is a 210-day cycle used in Bali to set holy days. It has 30 weeks called wuku, ten week lengths of 1 to 10 days that run together, and no year number. `convertDateToBalinesePawukon("2026-06-17")` returns day 74, wuku 11 and `dayOfWeek` 3, which is Galungan. The two find functions take a wuku and a day of the week and return the nearest ISO date on or before, or on or after, the date you give.

  Results are numbers, not names, because spellings differ between sources. `dayOfWeek` is the ISO number, so 7 (Sunday) is the first day of a wuku. The Balinese day starts at sunrise, so each ISO date means the Balinese day that begins at sunrise on that date.

  Any date in the supported ISO range works. Invalid input returns `null` or `""`. There is no format, add or diff function: count days with `addDate` and `diffDate`. This is not the lunar Balinese Saka calendar, which GMT does not compute.

  The docs site has four new tools: Pawukon Cycle Map, Galungan Across the Years, Ten Weeks Side by Side and Balinese Birthday.
- 0168776: Add Bangladesh's Bangla calendar dates in `@northguild/gmt/calendrical/bangla`: `convertDateToBanglaCalendar`, `buildDateFromBanglaCalendarYear`, `addDateInBanglaCalendar`, `subtractDateInBanglaCalendar` and `diffDateAsDurationInBanglaCalendar`.

  The calendar has had three rules since 1988, and you name the one you want; there is no default. `"1988"` puts the leap day at the end of Choitro, `"1994"` starts every year on 14 April and puts the leap day in Falgun, and `"2019"` gives the first six months 31 days. For example, `convertDateToBanglaCalendar("2019-10-16", "2019")` returns 31 Ashwin 1426, and the same date with `"1994"` returns 1 Kartik 1426.

  The results match 109 dates printed in official notices and news reports from 1988 to 2024. Any date in the supported ISO range works with any rule, also outside the years in which that rule was used. An unknown rule returns `null` or `""`.

  There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one. Importing only the convert function adds 3.5 kB minified over the polyfill alone.

  The locale tests and the script families on the docs site now include `bn-BD`.
- 01e6873: Add Burmese calendar dates in `@northguild/gmt/calendrical/burmese`. `convertDateToBurmeseCalendar`, `buildDateFromBurmeseCalendarYear`, `addDateInBurmeseCalendar`, `subtractDateInBurmeseCalendar` and `diffDateAsDurationInBurmeseCalendar` convert, build, add, subtract and diff ISO dates. The calendar has 12 lunar months of 29 or 30 days (`M01`, Tagu, to `M12`, Tabaung). A leap (watat) year adds a second Waso month (`M03L`), and in a big watat year Nayon has 30 days, so a year has 354, 384 or 385 days. For example, `convertDateToBurmeseCalendar("2026-04-17")` returns year 1388, `M02`, day 2, with `moonPhase` `"waxing"` and `fortnightDay` 2, the way Myanmar writes the day.

  The result is a `BurmeseCalendarDate`. Besides the usual year, month, day and year-length fields it has `solarYear`, the year number as printed, which changes on New Year's Day (the day after Atat) and so differs from `year` in the days before it. It also has `moonPhase` and `fortnightDay`.

  The years run from 1217 ME, which is ISO `1855-04-15`, to the end of the supported ISO range. Outside that range every function returns `null` or `""`, and none throws. No published dates were found to check the eras before 1217 ME against, so GMT does not guess.

  GMT computes the calendar itself, with the published rule that reproduces the calendars the Myanmar Calendar Advisory Board prints (Yan Naing Aye, *Algorithm, Program and Calculation of Myanmar Calendar*). It uses no stored table of dates and no locale. Every function runs in constant time, however long the span.

  There is no format function, because CLDR has no id or month names for the Burmese calendar and GMT keeps no name tables of its own. The weekly calendar-id canary now watches for one.

  Importing only `convertDateToBurmeseCalendar` adds about 3.2 kB minified over the polyfill alone.
- 6c78e0c: `getLocaleMonthNames` and `getLocaleEraNames` now read the calendar the locale tag names with
  `-u-ca-`. Before, the subtag was ignored and the names were always Gregorian.

  - `getLocaleMonthNames("en-u-ca-hebrew")` returns `Tishri` to `Elul`. `coptic`, `ethiopic` and
    `ethioaa` have 13 names. A leap month's name is left out; format a date in that month to read it.
  - `getLocaleEraNames("en-u-ca-japanese")` returns the two eras before Meiji (`Before Christ`,
    `Anno Domini`), then `Meiji` to `Reiwa`. `chinese`, `dangi`
    and `iso8601` have no eras and return `[]`.
  - An Islamic calendar lists the era names `formatDate` prints. Some hosts have no name for the era
    before the Hijra, and then only `Anno Hegirae` is listed.
  - A tag that names `islamic`, `islamic-rgsa` or an unknown calendar now returns `[]`.
  - A tag with no `-u-ca-` subtag returns the Gregorian names, as before.
  - A tag in a language the runtime has no data for, such as `dz-u-ca-japanese` in Chrome, returns the
    default locale's Gregorian names, because that is what `formatDate` prints for it.

  ## Breaking changes

  A tag with `-u-ca-` now gives that calendar's names. For the Gregorian names, remove the subtag.

  | Call                                           | Before                           | After                                                                             |
  | ---------------------------------------------- | -------------------------------- | --------------------------------------------------------------------------------- |
  | `getLocaleMonthNames("en-u-ca-hebrew")`        | `January` to `December`          | `Tishri` to `Elul`                                                                |
  | `getLocaleMonthNames("hi-IN-u-ca-indian")`     | `जनवरी` to `दिसंबर`                  | `चैत्र` to `फाल्गुन`                                                                 |
  | `getLocaleMonthNames("en-u-ca-coptic")`        | `January` to `December`, 12      | `Tout` to `Nasie`, 13                                                             |
  | `getLocaleMonthNames("en-u-ca-islamic")`       | `January` to `December`          | `[]`                                                                              |
  | `getLocaleEraNames("th-TH-u-ca-buddhist")`     | `["ปีก่อนคริสตกาล", "คริสต์ศักราช"]` | `["พุทธศักราช"]`                                                                    |
  | `getLocaleEraNames("en-u-ca-japanese")`        | `["Before Christ", "Anno Domini"]` | `["Before Christ", "Anno Domini", "Meiji", "Taishō", "Shōwa", "Heisei", "Reiwa"]` |
  | `getLocaleEraNames("en-u-ca-islamic-umalqura")` | `["Before Christ", "Anno Domini"]` | `["Anno Hegirae"]`, or two names where the host has one before the Hijra |
  | `getLocaleEraNames("en-u-ca-chinese")`         | `["Before Christ", "Anno Domini"]` | `[]`                                                                              |
- 1469fac: Two calendars that Temporal has no id for now work in GMT: the Julian calendar and the Revised Julian calendar. Each has its own subpath, `@northguild/gmt/calendrical/julian` and `@northguild/gmt/calendrical/revised-julian`, and both are also exported from the package root.

  A date in either calendar is carried as its ISO 8601 date, for example `"2024-01-07"`. The calendar fields are read from it. Neither calendar has an RFC 9557 `[u-ca=...]` form, because CLDR names neither.

  Each subpath has the same seven functions. The Julian names are shown here; the Revised Julian ones use `RevisedJulianCalendar` in place of `JulianCalendar`.

  - `convertDateToJulianCalendar(value)` reads the era, era year, year, month, month code, day, day of year, month length, year length, number of months in the year and leap-year flag of an ISO date. It returns `null` for an invalid date.
  - `buildDateFromJulianCalendarYear(year, monthCode, day)` and `buildDateFromJulianCalendarEra(era, eraYear, monthCode, day)` build the ISO date back from calendar fields. Both return `""` for a day that does not exist. The era form takes `ce` or `bce`, and also `ad` or `bc`.
  - `addDateInJulianCalendar(value, units, options)` and `subtractDateInJulianCalendar(value, units, options)` add or subtract years, months, weeks and days in that calendar. `overflow` is `"constrain"` (the default) or `"reject"`.
  - `diffDateAsDurationInJulianCalendar(date1, date2, unit)` gives the largest whole units between two dates as an ISO duration.
  - `formatDateInJulianCalendar(value, locale, options)` prints the date with the host's Gregorian month and era names.

  Both calendars have years that start on 1 January, and both continue backwards and forwards without end. Year 0 is 1 BCE. The Revised Julian calendar keeps the Julian months and eras, and a year ending in 00 is a leap year only when the year divided by 900 leaves 200 or 600. It agrees with the Gregorian calendar from 1600-03-01 to 2800-02-28.

  The documentation site adds four tools for these calendars: the Calendrical Converter, the Calendrical Arithmetic Bench, the Calendar Lag Ruler and the Fixed Feast Finder. Each also has a chat widget and a starter question.
- 6c78e0c: Holiday rules can now follow any calendar in GMT, and any date that recurs on its own cycle. You give the rule the functions, so only the calendars you import are bundled.

  - `computedFixed` takes `convertDate`, which reads a date's calendar year, and `buildDate`, which gives the holiday's ISO date in a year, or `""` when that year has none.
  - `computedCycle` takes `nextDate`, which gives the first date on or after another.

  ```ts
  holidayDates(
    {
      name: "Christmas",
      kind: "computedFixed",
      convertDate: convertDateToJulianCalendar,
      buildDate: (year) => buildDateFromJulianCalendarYear(year, "M12", 25),
    },
    2024,
  ); // ["2024-01-07"]

  holidayDates(
    {
      name: "Galungan",
      kind: "computedCycle",
      nextDate: (from) =>
        buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, from),
    },
    2027,
  ); // ["2027-01-13", "2027-08-11"]
  ```

  Write a Julian or Revised Julian holiday as `computedFixed`, as above, with that calendar's functions. `buildDate` must give a date of the calendar year it is asked for. When a holiday could be there unseen, the result is `[]` from `holidayDates` and `null` from `buildBusinessCalendar`. Rules with functions cannot be stored as JSON. To store them, store the dates `holidayDates` returns and use the `dates` kind.
- 6c78e0c: **Breaking:** name the Easter reckoning. `easterSunday(year, computus)` now takes `"gregory"` or `"julian"` as a required second argument, and an `easterRelative` holiday rule needs `computus`. There is no default, because churches use both. Change `easterSunday(2024)` to `easterSunday(2024, "gregory")`, `easterSunday(2024, { computus: "julian" })` to `easterSunday(2024, "julian")`, and `"gregorian"` to `"gregory"`. A call or rule that names neither returns `""`, `[]`, `null` or `false`.

  The `day` of a `fixed` or `calendarFixed` holiday rule can now count from the end of the month: `-1` is the last day, as in RFC 5545. A `calendarFixed` rule for `chinese` month `M12` day `-1` is the day before Chinese New Year, which is `2025-01-28` in 2025. A year whose month is too short for the number has no date.

  **Breaking changes**

  | Call | Before | Now |
  | --- | --- | --- |
  | `easterSunday(2024)` | `"2024-03-31"` | `""` |
  | `easterSunday(2024, "gregory")` | `""` | `"2024-03-31"` |
  | `easterSunday(2024, { computus: "julian" })` | `"2024-05-05"` | `""` |
  | `easterSunday(2024, "julian")` | `""` | `"2024-05-05"` |
- 97cb926: Add Hindu and Nepali calendar dates in `@northguild/gmt/calendrical/hindu-lunisolar`, `hindu-solar`, `bikram-sambat` and `nepal-sambat`. Each has five functions that convert, build, add, subtract and diff ISO dates, such as `convertDateToBikramSambatCalendar` and `addDateInHinduSolarCalendar`. Every result has `year`, `month`, `monthCode`, `day`, `dayOfYear`, `daysInMonth`, `daysInYear`, `monthsInYear` and `inLeapYear`, the fields a `Temporal.PlainDate` has. Invalid input returns `null` or `""`.

  The Hindu lunisolar calendar needs a reckoning (`"shaka-amanta"`, `"vikram-purnimanta"` or `"vikram-kartikadi"`) and the solar calendars need a rule (`"bengali"`, `"malayalam"`, `"odia"` or `"tamil"`); there is no default. Where Kerala's official dates and the Indian national almanac differ, the `"malayalam"` rule follows Kerala. Adding, subtracting and diffing count the months of the reckoning: new moon to new moon, or full moon to full moon in `"vikram-purnimanta"`, where one year or one month later can be another day. Both cover about 1983 to 2123. In the Hindu lunisolar and Nepal Sambat calendars a month code names a leap month by the month before it: `M02L` follows `M02`, and `M00L` is the leap month before `M01`. Authorities differ on when a year with a leap Chaitra starts; GMT starts it with the leap month. For the lunisolar dates GMT uses one published method: the Indian Calendar Reform Committee's, with sunrise at its Central Station (82°30′ E, 23°11′ N). Regional almanacs use other places and methods, so a printed date can differ by a day or a month.

  Bikram Sambat covers `1943-04-14` to `2123-04-15`, and Nepal Sambat `2025-04-14` to `2028-10-18`. In both, every date after `2027-04-13` is a prediction. Nepal Sambat gives `null` for `daysInYear`, `monthsInYear` and `inLeapYear` from `2027-10-30`, because its range ends inside that year. Older Bikram Sambat months are less certain than recent ones.

  `hi-IN` and `ne-NP` are now tested in every locale suite. A weekly canary checks whether a host starts to accept one of these calendars.

  The docs site adds four tools: [One Day, Three Readings](https://northguild.dev/gmt/tools/one-day-three-month-names/), [Bikram Sambat Date Check](https://northguild.dev/gmt/tools/bikram-sambat-date-check/), [When Each Solar Month Begins](https://northguild.dev/gmt/tools/when-each-solar-month-begins/) and [India and Nepal, Day by Day](https://northguild.dev/gmt/tools/india-and-nepal-day-by-day/). The Calendrical Converter and the Calendrical Arithmetic Bench also take Bikram Sambat, and the Core tools menu is now split into six sections.
- 197a84e: Add Islamic calendar dates computed from a crescent-visibility criterion, in `@northguild/gmt/calendrical/islamic-crescent`. Five functions convert, build, add, subtract and diff ISO dates: `convertDateToIslamicCrescentCalendar`, `buildDateFromIslamicCrescentCalendarYear`, `addDateInIslamicCrescentCalendar`, `subtractDateInIslamicCrescentCalendar` and `diffDateAsDurationInIslamicCrescentCalendar`. Every result has `year`, `month`, `monthCode`, `day`, `dayOfYear`, `daysInMonth`, `daysInYear`, `monthsInYear` and `inLeapYear`, the fields a `Temporal.PlainDate` has. `inLeapYear` is `true` when the year has more than 354 days.

  You pass the criterion, and there is no default: the lowest altitude and elongation of the Moon at sunset, where each is measured from, and either the places to test or the whole Earth. Two calendars can use the same numbers and still start a month on different days. For a month that was announced for another day than the computed one, pass its first day in `options.monthStarts`.

  Dates run from 1438 to 1631 AH. They are predictions: where a country decides by sighting, the announced date can differ. Invalid input returns `null` or `""`, and no function throws. A valid criterion can also have no answer, for example at a high latitude, and then returns the same. There is no format function, because GMT computes this calendar itself: Temporal has no id for it.

  `ms-MY` and `id-ID` are now tested in every locale suite.

  The docs site adds four tools: [Crescent Month Starts](https://northguild.dev/gmt/tools/crescent-month-starts/), [Announced Month Start](https://northguild.dev/gmt/tools/announced-month-start/), [Ramadan Across Years](https://northguild.dev/gmt/tools/ramadan-across-years/) and [Crescent Threshold Map](https://northguild.dev/gmt/tools/crescent-threshold-map/). The calendar systems guide has a new section, [Islamic dates by crescent visibility](https://northguild.dev/gmt/guides/core-date-operations/calendar-systems/#islamic-dates-by-crescent-visibility).
- bd79ac8: Add Japanese lunisolar (kyūreki) dates and rokuyō in `@northguild/gmt/calendrical/japanese-lunisolar`. `convertDateToJapaneseLunisolarCalendar`, `buildDateFromJapaneseLunisolarCalendarYear`, `addDateInJapaneseLunisolarCalendar`, `subtractDateInJapaneseLunisolarCalendar` and `diffDateAsDurationInJapaneseLunisolarCalendar` convert, build, add, subtract and diff ISO dates. `convertDateToRokuyo` returns the rokuyō of a date, such as `"taian"` or `"butsumetsu"`. For example, `convertDateToJapaneseLunisolarCalendar("2025-07-25", "leap-month-11")` returns year 2025, `M06L`, day 1: the first day of the leap month after month 6. Invalid input returns `null` or `""`, and no function throws.

  Every function needs a `resolution`: `"leap-month-11"`, `"leap-month-7"` or `"leap-month-1"`. The calendar's rule cannot name the months from 25 August 2033 to 19 March 2034. Three ways to name them are published and no public body chooses one, so you choose. GMT has no default.

  The range is ISO `1888-02-12` to `2103-02-06`, and a date outside it returns `null` or `""`. There is no format function, because the host has no text for this calendar. A weekly canary checks whether a host starts to accept an id for it.

  The docs site gains three tools: Rokuyō Calendar, Winter 2033 Split and Rokuyō Day Finder.
- 2f59538: Add Javanese calendar dates in `@northguild/gmt/calendrical/javanese`: `convertDateToJavaneseCalendar`, `buildDateFromJavaneseCalendarYear`, `addDateInJavaneseCalendar`, `subtractDateInJavaneseCalendar`, `diffDateAsDurationInJavaneseCalendar`, `convertDateToJavaneseWeton`, `buildDateFromJavaneseWetonOnOrBefore` and `buildDateFromJavaneseWetonOnOrAfter`.

  You name the count you want; there is no default. `"asapon"` is the one the Yogyakarta and Surakarta palaces have used since 24 March 1936, and it ends on 25 August 2052. `"aboge"` is the older count, one day later, which some communities still keep. For example, `convertDateToJavaneseCalendar("2026-06-17", "asapon")` returns 1 Sura 1960, and with `"aboge"` it returns 30 Besar 1959.

  `convertDateToJavaneseWeton` returns a date's weekday and its day in the five-day market week, as numbers from 1 (Legi) to 5 (Kliwon). The two find functions take that pair and a date, and return the nearest matching ISO date on or before, or on or after, the date you give. For example, the first Tuesday Kliwon on or after `"2026-12-27"` is `"2026-12-29"`. All three work over the whole supported ISO range and need no count.

  The dates follow the calendar's fixed rule. A palace can hold a feast on another day. A Javanese day starts at sunset, so for a time after sunset pass the next date. Invalid input, an unknown count or a date outside the count returns `null` or `""`.

  There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one. The locale tests now include `jv-ID`.
- 2cca202: Add the Maya calendar in `@northguild/gmt/calendrical/maya`: the Long Count, the Tzolkʼin and the Haabʼ, read from and built into ISO dates.

  `convertDateToMayaLongCount` returns the Long Count as a string such as `"13.0.0.0.0"`, and `buildDateFromMayaLongCount` turns one back into an ISO date. `convertDateToMayaTzolkin` returns `{ number, name }` (number 1 to 13, name 1 to 20) and `convertDateToMayaHaab` returns `{ month, day }` (month 1 to 19, day 0 to 19, or 0 to 4 in month 19). The Tzolkʼin and Haabʼ repeat every 260 and 365 days, so `buildDateFromMayaTzolkin`, `buildDateFromMayaHaab` and `buildDateFromMayaCalendarRound` return the latest ISO date on or before a date you give. For example, `convertDateToMayaLongCount("2012-12-21", 584283)` returns `"13.0.0.0.0"`, which is Tzolkʼin `{ number: 4, name: 20 }` (4 Ajaw) and Haabʼ `{ month: 14, day: 3 }`.

  Every function takes a `correlation`, the Julian Day Number of Long Count `0.0.0.0.0`. Scholars disagree on it (584283 and 584285 are the most cited), so you name it, and GMT has no default and exports no constant. The same date gives a Long Count two days apart under the two values.

  Names are numbers: Tzolkʼin name 20 is Ajaw, Haabʼ month 18 is Kumkʼu and month 19 is Wayebʼ. Spellings differ between orthographies and GMT keeps no name tables. There are no add, subtract, diff or format functions. Every place in a Long Count is a fixed number of days, so use `addDate` and `diffDate` with `days`.

  A call with a value that is not an ISO date, a `correlation` that is not an integer, or a Long Count or cycle position that does not exist returns `""` for a string result and `null` for an object result, and none throws. Every function runs in constant time. GMT uses no stored table and no locale.

  The weekly calendar-id canary now watches for a Maya id in CLDR and ICU4X.
- 36008cf: Add Nanakshahi calendar dates in `@northguild/gmt/calendrical/nanakshahi`: `convertDateToNanakshahiCalendar`, `buildDateFromNanakshahiCalendarYear`, `addDateInNanakshahiCalendar`, `subtractDateInNanakshahiCalendar` and `diffDateAsDurationInNanakshahiCalendar`.

  This is the Nanakshahi calendar of 2003, also called Mool Nanakshahi. Another calendar has been published under the same name since 2010, and Sikh communities keep one or the other. GMT computes the 2003 one. Its months start on fixed Gregorian dates: 1 Chet is always 14 March. For example, `convertDateToNanakshahiCalendar("2024-02-29")` returns 18 Phagun 555.

  The results match 45 printed dates. Any date in the supported ISO range works, also before 1999, the first year the calendar was published for. Invalid input returns `null` or `""`.

  There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one. Importing only the convert function adds 3.1 kB minified over the polyfill alone.

  The locale tests and the script families on the docs site now include `pa-IN`.

  The docs site has three new tools: Printed Nanakshahi Date Check, Nanakshahi Dates Across Years and Where 29 February Goes. The Calendrical Converter and the Calendrical Arithmetic Bench now show the calendar too.
- 6c78e0c: `parseDateWithPattern`, `parseDateTimeWithPattern`, `parseYearMonthWithPattern` and `parseMonthDayWithPattern` now read a date in the locale's calendar. They used to read every year, month and day as Gregorian, so a Thai date came back 543 years ahead. A `-u-ca-` keyword names the calendar (ECMA-402 ResolveLocale) and the result is still an ISO 8601 string.

  **Breaking changes**

  A locale whose own calendar is not the Gregorian one, such as `th-TH` or `fa-IR`, now returns `""` without a `-u-ca-` keyword, because the text could be in either calendar. Name the one your data is written in: `-u-ca-buddhist` or `-u-ca-persian` for that calendar, `-u-ca-gregory` for Gregorian text. A keyword naming a calendar is no longer overridden to Gregorian, and an unsupported id such as `islamic` returns `""`.

  The engine decides which calendar is a locale's own. `ar-SA` is Islamic in Safari and Gregorian in Node, Chrome and Firefox, so without a keyword `parseDateWithPattern("15/03/2024", "dd/MM/yyyy", "ar-SA")` now returns `""` in Safari and `"2024-03-15"` elsewhere. With `ar-SA-u-ca-gregory` it returns `"2024-03-15"` in every engine.

  A `-u-ca-` keyword in a language the runtime has no data for also returns `""`. The runtime ignores the calendar there and formats in English with Gregorian dates, so `parseDateWithPattern` no longer reads back what `formatDate` prints for such a tag. In Chrome, which has no data for Mongolian, `formatDate` with `mn-u-ca-roc` and `{ year: "numeric", month: "short", day: "numeric", era: "short" }` prints `Jul 10, 2024 AD`, and `parseDateWithPattern("Jul 10, 2024 AD", "MMM d, yyyy GG", "mn-u-ca-roc")` was `"2024-07-10"` and is now `""`. Name the calendar the text is in: `mn-u-ca-gregory` reads it.

  `japanese` needs an era token, `GG` or `GGGG`, because the year its dates print counts from the start of an era. A pattern without one now returns `""`. For Gregorian years with Japanese month names, use `ja-JP` or `-u-ca-gregory`.

  | Call | Before | Now |
  | --- | --- | --- |
  | `parseDateWithPattern("20/03/2567", "dd/MM/yyyy", "th-TH")` | `"2567-03-20"` | `""` |
  | `parseDateWithPattern("20/03/2567", "dd/MM/yyyy", "th-TH-u-ca-buddhist")` | `"2567-03-20"` | `"2024-03-20"` |
  | `parseDateWithPattern("15 مارس 2024", "d MMMM yyyy", "fa-IR")` | `"2024-03-15"` | `""`; `"2024-03-15"` with `fa-IR-u-ca-gregory` |
  | `parseDateWithPattern("March 15, 2024", "MMMM d, yyyy", "en-u-ca-hebrew")` | `"2024-03-15"` | `""` |
  | `parseDateTimeWithPattern("20/03/2567 14:30", "dd/MM/yyyy HH:mm", "th-TH-u-ca-buddhist")` | `"2567-03-20T14:30:00"` | `"2024-03-20T14:30:00"` |
  | `parseDateTimeWithPattern("20/03/2567 14:30", "dd/MM/yyyy HH:mm", "th-TH")` | `"2567-03-20T14:30:00"` | `""` |
  | `parseYearMonthWithPattern("มีนาคม 2567", "MMMM yyyy", "th-TH-u-ca-buddhist")` | `"2567-03"` | `"2024-03"` |
  | `parseYearMonthWithPattern("03/2567", "MM/yyyy", "th-TH")` | `"2567-03"` | `""` |
  | `parseMonthDayWithPattern("15 มีนาคม", "d MMMM", "th-TH")` | `"--03-15"` | `""`; `"--03-15"` with `th-TH-u-ca-buddhist` |
  | `parseDateWithPattern("2026-10-05", "yyyy-MM-dd", "en-u-ca-japanese")` | `"2026-10-05"` | `""` |
  | `parseDateWithPattern("2026年10月5日", "yyyy年M月d日", "ja-JP-u-ca-japanese")` | `"2026-10-05"` | `""`; `"2026-10-05"` with `ja-JP` |
  | `parseDateTimeWithPattern("2026-10-05 10:00", "yyyy-MM-dd HH:mm", "en-u-ca-japanese")` | `"2026-10-05T10:00:00"` | `""` |
  | `parseYearMonthWithPattern("2026年10月", "yyyy年M月", "ja-JP-u-ca-japanese")` | `"2026-10"` | `""`; `"2026-10"` with `ja-JP` |
  | `parseMonthDayWithPattern("September 1", "MMMM d", "en-u-ca-islamic")` | `"--09-01"` | `""` |

  A year-month and a month-day can only be read in a calendar whose months are ISO months (`buddhist`, `roc`, `japanese`), so any other named calendar now returns `""` from those two functions. `formatYearMonth` and `formatMonthDay` write Gregorian months for every locale: read their output with `-u-ca-gregory` for a locale whose own calendar is another.

  With a `G` token, a Gregorian year 0 (`0000 BC`, `0000 AD`) now returns `""`, since neither era has one. `0000 BC` used to read as year `0001`.

  `parseTimeWithPattern` has no date to read, so the calendar does not affect it. A call with no `locale` still reads as `"en"`.
- 7ffab32: Add Thai, Lao and Khmer lunar calendar dates, each in its own subpath: `@northguild/gmt/calendrical/thai-lunar`, `@northguild/gmt/calendrical/lao-lunar` and `@northguild/gmt/calendrical/khmer-lunar`. Each has five functions that convert, build, add, subtract and diff ISO dates. For Thai dates they are `convertDateToThaiLunarCalendar`, `buildDateFromThaiLunarCalendarYear`, `addDateInThaiLunarCalendar`, `subtractDateInThaiLunarCalendar` and `diffDateAsDurationInThaiLunarCalendar`.

  Months have 29 and 30 days in turn. A leap-day year gives month 7 a 30th day, and a leap-month year has two months 8, `M07L` and then `M08`, so a year has 354, 355 or 384 days. For example, `convertDateToThaiLunarCalendar("2026-07-29")` returns year 2569, `M08`, day 15, with `moonPhase` `"full"`.

  `year` is the lunar year, and `buddhistYear` is the year number printed on the day. The printed number changes on 1 January in the Thai calendar, on solar New Year's Day in the Lao calendar, and on the day after the full moon of Pisakh (`M06` day 16) in the Khmer calendar.

  Thai dates run from ISO `1991-12-07`, Lao dates from `1954-11-26` and Khmer dates from `1912-12-10`, all to the end of the supported ISO range. Outside its range a function returns `null` or `""`, and none throws. The Thai range starts there because no official holiday list was found for the years before 1992, and the general rule does not give every date in the older records. In 1995, 1996 and 1997 the published Thai calendar starts the lunar year one day before the general rule, and GMT follows the published calendar.

  Each country announces its own holy days, and these results are not an official calendar. A date announced later that differs from the rule needs a new release.

  There is no format function, because CLDR has no id or month names for these calendars and GMT keeps no name tables of its own. The weekly calendar-id canary now watches for an id. Every function runs in constant time and uses no locale.

  Importing only one of the convert functions adds 3.2 to 3.5 kB minified over the polyfill alone.
- b75e7bf: Add Tibetan (Phugpa) and Mongolian (New Genden) calendar dates, the calendars behind Losar and Tsagaan Sar, in `@northguild/gmt/calendrical/tibetan` and `@northguild/gmt/calendrical/mongolian`. Each has five functions that convert, build, add, subtract and diff ISO dates, such as `convertDateToTibetanCalendar` and `addDateInMongolianCalendar`. For example, `convertDateToTibetanCalendar("2025-11-20")` returns year 2025, `M09`, day 30, with `repeatedDay: "second"`. Invalid input returns `null` or `""`, and no function throws.

  In these calendars a month can skip a day number or print one twice. `repeatedDay` says which of the two days a date is, and building a day the month skips returns `""`. A leap month comes after the month whose number it takes: `M05`, then `M05L`; `M00L` opens a year. Almanacs print `M05L` as their leap sixth month. When a year lacks the leap month, `constrain` moves to the common month after it.

  The Tibetan range starts at ISO `1447-01-26` and the Mongolian range at `1747-02-10`. Both end at `+275760-09-13`. A published almanac can differ by one day number when a lunar day ends close to dawn. There is no format function, because GMT computes these calendars itself: Temporal has no id for them. A weekly canary checks whether a host starts to accept one.

  `bo-CN` and `bo-IN` are now tested in the locale suites.

  The docs site adds four tools for both calendars: [Skipped and Repeated Days](https://northguild.dev/gmt/tools/skipped-and-repeated-days/) shows which day numbers a month leaves out or prints twice, [Losar and Tsagaan Sar](https://northguild.dev/gmt/tools/losar-and-tsagaan-sar/) compares the two New Years, [Same Lunar Day Every Month](https://northguild.dev/gmt/tools/same-lunar-day/) follows one day number from month to month, and [Almanac Year Grid](https://northguild.dev/gmt/tools/almanac-year-grid/) shows a whole lunar year. The Calendrical Converter, the Calendrical Arithmetic Bench and Lunar Birthday also take both calendars. Lunar Calendars Compared now marks where each calendar's year starts, below its months.
- 1e93a39: Add Vietnamese lunar calendar dates, the calendar behind Tết. `convertDateToVietnameseCalendar`, `buildDateFromVietnameseCalendarYear`, `addDateInVietnameseCalendar`, `subtractDateInVietnameseCalendar` and `diffDateAsDurationInVietnameseCalendar` convert, build, add, subtract and diff ISO dates. For example, `convertDateToVietnameseCalendar("2026-02-17")` returns year 2026, `M01`, day 1. A leap month repeats the number before it with an `L`, such as `M02L`. Months start at UTC+7. Northern Vietnam has counted this way since 1968 and all of Vietnam since 1976. Until then Southern Vietnam counted at UTC+8, so four of its months between 1968 and 1975 start a day later, Tết of 1968 and 1969 among them. For those dates use the `chinese` calendar. The range is ISO `1900-01-31` to `2103-02-06`, lunar 1900 to 2102, and a date or year outside it returns `null` or `""`. Dates from 1900 to 1967 are those of the Chinese calendar. All five functions return `null` or `""` for invalid input and never throw.

  GMT computes this calendar itself because Temporal and CLDR have no id for it, and `chinese` gives another date in some years: Tết 1985 was 21 January, and the Chinese New Year was 20 February. There is no format function, because the host has no text for this calendar. A weekly canary checks whether a host starts to accept an id for it.

  Fix `formatCalendar` and its zoned, UTC and Unix versions dropping the time in languages that write the time before the date: Vietnamese, Odia, Kashmiri and Ewe. With `vi-VN`, tomorrow at 14:30 was `Ngày mai` and is now `lúc 14:30 Ngày mai`.

  `vi-VN` is now tested in every locale suite, taking the locale matrix from 23 to 24 locales.
- b215cff: Add Zoroastrian calendar dates in `@northguild/gmt/calendrical/zoroastrian`: `convertDateToZoroastrianCalendar`, `buildDateFromZoroastrianCalendarYear`, `addDateInZoroastrianCalendar`, `subtractDateInZoroastrianCalendar` and `diffDateAsDurationInZoroastrianCalendar`.

  Communities use three calendars, and you name the one you want, `"fasli"`, `"kadmi"` or `"shahenshahi"`; there is no default. Many Parsis keep Shahenshahi. Some Parsis have kept Kadmi since the 1740s, and some in Yazd keep it. Fasli was introduced in Bombay in 1906 and spread in Iran after 1930. Each has 12 months of 30 days, then the Gatha days as month `M13`. Fasli keeps its new year on 21 March and adds a sixth Gatha day in a Gregorian leap year. For example, `convertDateToZoroastrianCalendar("2026-08-15", "shahenshahi")` returns 1 Farvardin 1396. An unknown calendar returns `null` or `""`.

  Dates before a calendar came into use are computed by the same rule: Shahenshahi before about 1129 and Fasli before 1906 are projected back. There is no format function, because CLDR has no id or month names for this calendar. The weekly calendar-id canary now watches for one.

  `gu-IN` is now tested in every locale suite. The docs site adds three tools: [One Festival, Three Dates](https://northguild.dev/gmt/tools/one-festival-three-dates/), [The Days Before New Year](https://northguild.dev/gmt/tools/days-before-new-year/) and [Birthday by Sunrise](https://northguild.dev/gmt/tools/birthday-by-sunrise/).

### Patch Changes

- 673add1: A search for a time zone's next or previous clock change now stops at the end of the span you ask about. Before, GMT let Temporal search on, up to three years past today or back to 1843, and then dropped what lay outside the span. In a zone with no change near the start, that took thousands of `Intl.DateTimeFormat` reads. Answers are the same as before.

  The gain is largest the first time a process asks about a zone. Over 418 zones and 263 years, the dearest first call of `getDstTransitions` now takes 195 formatter reads, where it took 4,334. The average first call takes 37, where it took 434.

  - Faster on repeated calls too: `getDstTransitions` in a zone without summer time (`America/Fortaleza`, 0.013 ms to 0.004 ms) and `bucketRange` anchored in 1900 (365-day buckets in `Europe/London`, 10 ms to 3 ms).
  - Slower on repeated calls in a zone with summer time, by hundredths of a millisecond: `getDstTransitions` for `Europe/London` goes from 0.010 ms to 0.014 ms, and `operatingTimeBetween` over ten years takes 1.2 to 1.3 times as long. `intervalCountZoned` and `intervalOverlappingDaysZoned` over one to ten years take 1.1 to 1.5 times as long.
  - A search over more than three years still goes to Temporal whole, so its cost does not change.

  The full `@northguild/gmt` import grows by 1.2 kB minified and 0.4 kB gzipped (629.6 kB to 630.8 kB, and 189.2 kB to 189.6 kB). An import that never searches for a clock change does not grow.
- 6c78e0c: Dates before 15 October 1582 now print with the right month, day and weekday in the `buddhist`, `roc` and `japanese` calendars. These calendars share their months and days with the ISO calendar, but the runtime printed them in the older Julian calendar, ten days apart in the 1500s. The repair covers single dates and ranges, and dates on or after 15 October 1582 print as before.

  | `formatDate("1549-12-29", "en", { calendar, dateStyle: "long" })` | Before                      | After                       |
  | ----------------------------------------------------------------- | --------------------------- | --------------------------- |
  | `buddhist`                                                        | `December 19, 2092 BE`      | `December 29, 2092 BE`      |
  | `roc`                                                             | `December 19, 363 B.R.O.C.` | `December 29, 363 B.R.O.C.` |

  A `japanese` range that shows no year or era of its own (a month and a day, a day alone, or a time) now names the Gregorian era when it adds a year before 1873, as a single date already did. A range before 1873 no longer names a later Japanese era or leaves the era out: `formatDateRange("1872-03-04", "1872-03-05", "en-AU-u-ca-japanese", {})` was `04/03/1872 - 05/03/1872` and is now `04/03/1872 - 05/03/1872 AD`. From 1872 into 1873, a month-and-day range prints the two dates with no year.

  For example, `formatDateRange("1700-12-31", "1701-01-01", "en", { calendar: "japanese", month: "short", day: "numeric" })` printed both years with Japanese era names. It now returns `"Dec 31, 1700 - Jan 1, 1701 AD"`.

  In the `japanese` calendar, a date before 1873 has no Japanese year, so it prints the Gregorian year and era. It now does so in the order the locale uses for Japanese dates, the same order as from 1873 on.

  | `formatDate(date, locale, { calendar: "japanese", ...options })`        | Before                       | After                  |
  | ----------------------------------------------------------------------- | ---------------------------- | ---------------------- |
  | `1872-03-04`, `es-PA`, `dateStyle: "medium"`                            | `03/04/1872 d.C.`            | `04/03/1872 d.C.`      |
  | `1872-03-04`, `en`, `dateStyle: "short"`                                | `3/4/72 AD`                  | `3/4/1872 AD`          |
  | `1850-03-04`, `fi`, numeric `year`, `month` and `day`                   | `3.4.1850 jKr.`              | `4.3.1850 jKr.`        |
  | `1850-03-04`, `th`, `dateStyle: "long"`                                 | `4 มีนาคม ค.ศ. ค.ศ. 1850`      | `4 มีนาคม ปีค.ศ. 1850`   |
  | `1850-03-04`, `yue-Hant`, `era: "short"`, numeric `year`, `month`, `day` | `西元4/3/1850`               | `西元 4/3/1850`        |

  A Finnish range of such dates now ends in `jKr.`, with its full stop.
- 6c78e0c: Fixes faults in formatted dates and ranges.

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
- 6c78e0c: Print the right day for Hebrew dates where the runtime counts them wrongly.

  Some runtimes count Hebrew dates wrongly before Hebrew year 1 (about 3761 BCE) and in the far future. ISO `-005000-06-15` printed as 14 Tamuz; it is 15 Tamuz. The format functions now print the true day, month and year on those runtimes, for single dates and ranges. Older runtimes (ICU 77, such as Node 22.22.0 and earlier) also miscounted some days in ordinary years: ISO `2045-12-04` printed as 24 Kislev; it is 25 Kislev. Those are fixed too. Runtimes without a fault are unchanged.
- 6c78e0c: Print month names for the ISO 8601 calendar on Node 22.

  Node 22.22.1 to 22.24.0 leave out every month name when the locale asks for the ISO 8601 calendar. `formatDate("2024-02-24", "en-u-ca-iso8601", { dateStyle: "long" })` printed `2024  24`; it now prints `2024 February 24`. This covers single dates, ranges, parts and parsing by pattern. A month that prints as a number is unchanged, as are other runtimes. On the affected runtimes, some date ranges are longer than on other runtimes: where the shortened form cannot be taken from the runtime, both dates are printed in full and joined, for example `2024 February 3 - 2024 March 4`.
- 79689a7: Formatted dates in Persian (`fa`), Malayalam, Telugu, Syriac, Meitei, Uzbek in Arabic script and Sinhala now spell weekday and month names the way CLDR writes them. GMT's formatters used to strip the zero-width non-joiner (U+200C) and the zero-width joiner (U+200D) from their output, so `سه‌شنبه` came out without its joiner. They now keep U+200C, U+200D, the Syriac abbreviation mark (U+070F), the soft hyphen (U+00AD) and the word joiner (U+2060), as Unicode 16.0 (section 23.2) requires. They still remove bidi control characters, the zero-width space (U+200B) and the byte order mark (U+FEFF).

  `parseDateWithPattern`, `parseDateTimeWithPattern`, `parseTimeWithPattern`, `parseYearMonthWithPattern` and `parseMonthDayWithPattern` now read digits written in the locale's own numbering system as well as ASCII `0` to `9`, so a Persian date such as `۱۴۰۳/۰۱/۰۱` parses in `fa-IR-u-ca-persian`. The locale's `-u-nu-` extension is honoured. A string uses one system only: a string that mixes ASCII and native digits returns `""` (`UTS #39`, section 5.3). A system whose digits take two UTF-16 units, such as `adlm`, reads ASCII digits only. The fixed-format parsers (`parseRfc3339`, `parseRfc2822`, `parseHttpDate` and the like) still read ASCII only.

  The locale test matrix grows from 17 to 22 locales: `fa-IR`, `th-TH`, `ar-EG`, `fi-FI` and `pt-BR` join it, so every locale-aware function is now tested in them as well. No function signature changes.
- bd50b6b: `intervalLengthDate`, `intervalLengthDateTime`, `formatRelativeDate` and `formatRelativeDateTime` now return a value at the first and last date of the range, `-271821-04-19` to `+275760-09-13`. Before, they returned `null` (the length functions) or `""` (the formatters) whenever the interval touched either end. For example, `intervalLengthDate("+275760-09-12", "+275760-09-13", "month")` now returns `0.03333333333333333`, one day of September's 30.

  Day, week and time units work at both ends in every calendar. Month and year units work at both ends in `iso8601`, `gregory`, `buddhist`, `roc` and `japanese`. In any other calendar (`hebrew`, `chinese`, `islamic` and the rest), a month or year length is still `null` when one more whole month or year counted from the start falls after `+275760-09-13` and the interval is not an exact number of those units, because GMT cannot build that boundary.

  `intervalLengthDate` in a non-ISO calendar now divides once instead of rounding twice, so a result can differ from before in its last digit. A few `chinese` and `dangi` year lengths are corrected to what the TC39 Temporal specification gives: from `2427-08-30` to `2428-08-25`, the year length was `1.01977` and is now `1.01972`.

  The zoned, UTC and Unix length functions and `totalDuration` are unchanged. They follow Temporal, which throws at the last valid date, so they keep returning `null` there.
- 6c78e0c: A list with a hole in it, such as `[6, , 7]`, is now read as the same list with `undefined` in that place, so it is invalid input. Before, the hole was skipped. This affects:

  - the `weekend` of a business calendar: `buildBusinessCalendar` returns `null` and `isValidBusinessCalendar` returns `false`, and so does every function that takes the calendar
  - the unit list of `diffDate`, `diffDateTime`, `diffTime`, `diffZoned`, `diffUtc`, `diffUnix` and the `getLargest*DurationUnit` functions
  - the point list of the `intervalSplitAt*` functions and the interval list of the `intervalXorAll*` functions

  A huge sparse `weekend` list, or cron field list, is now refused at once. Before, the first could hang and the second could end the process.
- 6c78e0c: Formatted text keeps a minus sign on the number it belongs to. A locale that writes negative numbers with U+2212 had the sign turned into a spaced dash, which read as a range.

  | Call                                                                                              | Before                | After              |
  | ------------------------------------------------------------------------------------------------- | --------------------- | ------------------ |
  | `formatDate("-271821-04-20", "fi", { calendar: "buddhist", dateStyle: "short" })`                  | `20.11. - 271273 BE`  | `20.4.-271278 BE`  |
  | `formatRelativeDate("2024-03-12", "sv-SE", { reference: "2024-03-15", style: "narrow" })`          | `- 3 d`               | `-3 d`             |

  Zone offsets are the same: a Swedish long time style now ends `GMT-5`, where it ended `GMT - 5`.

  A year before the first year of an era is counted back within the earlier era, so it has no minus sign. A few locales, such as `gd` and `ksh`, printed one where every other locale did not. In Firefox and Safari, `gl` and `te` did too in the `roc` calendar.

  | Call                                                                          | Before         | After         |
  | ----------------------------------------------------------------------------- | -------------- | ------------- |
  | `formatDate("-000600-12-05", "ksh-u-ca-roc", { year: "numeric", month: "numeric" })` | `- 2512-12`    | `2512-12`     |
  | `formatDate("-000600-12-05", "ksh", { year: "numeric", month: "numeric" })`   | `- 601-12`     | `601-12`      |
  | `formatDate("-000600-12-05", "gd", { year: "numeric", month: "short" })`      | `Dùbh -601`    | `Dùbh 601`    |
- 6c78e0c: The locale name lists now match the text the formatters print.

  - `getLocaleMeridiems` and `getLocaleEraNames` return a plain space where the host writes a narrow or no-break one, and leave out the zero-width space in the Khmer era name. `formatTime` and `formatDate` already did. The pattern parsers read both spellings.
  - `getLocaleMonthNames` uses the ISO 8601 calendar's own names when the tag asks for that calendar. For example, `getLocaleMonthNames("bg-u-ca-iso8601", "short")` returned `01` to `12` and now returns `яну` to `дек`, as a date prints them.
  - A two-digit year in the `chinese` and `dangi` calendars keeps its two digits in locales that write only the cycle year. For example, 2 February 1984 in `fr-CA` with a two-digit year, month and day printed `01/01/1` and now prints `01/01/01`.
- 0168776: A date or time range written in non-Latin digits is now joined the same way as one in Latin digits: a dash between two digits has no spaces around it. Before, only the digits 0 to 9 counted, and other digits got a space on each side of the dash.

  For example, `formatDateRange("2024-02-03", "2024-02-05", "ar-EG", { dateStyle: "long" })` returned `"٣ - ٥ فبراير ٢٠٢٤"` and now returns `"٣-٥ فبراير ٢٠٢٤"`.

  Urdu, Pashto and other locales that write `۰` to `۹` keep the spaces, because without them a right-to-left page would show the range backwards.

  Chinese numerals (`一` to `九`) also keep the spaces, because weekday and lunar day names use the same characters.

  Right-to-left locales that write the digits `0` to `9`, such as Hebrew, Yiddish, Pakistani Urdu and Arabic in the UAE and Morocco, now get a space on each side of the dash. Before, a right-to-left page showed the range backwards, with the end first. For example, `formatDateTimeRange("2024-02-03T14:30", "2024-02-03T16:46", "he-IL", { hour: "2-digit", minute: "2-digit" })` returned `"14:30-16:46"` and now returns `"14:30 - 16:46"`. Code that compares or splits this text exactly needs to allow for the spaces.
- 4aa11bd: `parseDateWithPattern`, `parseDateTimeWithPattern`, `parseTimeWithPattern`, `parseYearMonthWithPattern` and `parseMonthDayWithPattern` now read text whose accents or Korean letters are stored as separate characters. The same text in composed (NFC) and decomposed (NFD) form gives the same result, in `value` and in `pattern`. For example, `parseDateWithPattern("15 août 2024".normalize("NFD"), "d MMMM yyyy", "fr-FR")` returned `""` and now returns `"2024-08-15"`. A value or pattern with more than 30 combining marks in a row returns `""`.

  Month, weekday, AM/PM and era names written in capitals or lower case now parse by the locale's own casing rules, such as Turkish `EKİM`. Names also read as the locale's own capitals write them, which in Greek drop the tonos (`ΜΑΪΟΣ`). Firefox has no Greek capitals of its own, and GMT reads them there too.

  Month names as `Intl` writes them beside a year now parse too. For example, `parseYearMonthWithPattern` reads Greek `"Ιανουάριος 2024"` and Persian `"ژانویهٔ 2024"` (in `fa-IR-u-ca-gregory`) as `"2024-01"`, and `parseDateWithPattern` reads the Persian full date.

  Weekday names as `Intl` writes them beside a date now parse too. For example, `parseDateWithPattern("tiistaina 3.1.1905", "EEEE d.M.yyyy", "fi")` returned `""` and now returns `"1905-01-03"`. Yoruba, Khmer and Malayalam also have such forms.
- 6c78e0c: `formatRfc2822` returns `""` for a year before 1900. RFC 5322 section 3.3 allows only years from 1900 on, so the text it printed before was not a valid email date. `parseRfc2822` still reads the older four-digit years.
- 6c78e0c: `formatZonedRange` names both time zones when the clocks change inside a same-day range.

  A range from 1:30 AM summer time to 3:00 AM winter time in London used to print `1:30 - 3:00 AM GMT`, which gives the start a zone name it does not have. It now prints `1:30 AM GMT+1 - 3:00 AM GMT`. The two passes of a repeated hour, which used to print as one time, now print as `1:30 AM GMT+1 - 1:30 AM GMT`.

  Ranges whose two ends have the same zone name, and ranges without a `timeZoneName`, print as before.

## 1.26.0

### Minor Changes

- b4b330f: `engines` now names the first release of each Node line on which the whole test suite passes: Node 22.23.4 or a later 22.x, 24.22.1 or a later 24.x, or 26.11.0 or later (Node 27 and up included). CI now runs each of these exact releases as well as the newest of each line.

  Older releases ship older time zone and locale data. On Node 22.16.0 (tz 2025b, ICU 77.1), `getTimeZoneOffset("America/Vancouver", "2026-11-01T09:00:00Z")` answers `-08:00`. British Columbia kept summer time, so the answer is `-07:00`. GMT reads zone data from the runtime and cannot correct it.

  **Breaking changes**

  | Before                               | After                                                   |
  | ------------------------------------ | ------------------------------------------------------- |
  | Node 22.16.0 to 22.23.3              | outside `engines`; upgrade to 22.23.4 or a later 22.x   |
  | Node 24.0.0 to 24.22.0               | outside `engines`; upgrade to 24.22.1 or a later 24.x   |
  | Node 26.0.0 to 26.10.0               | outside `engines`; upgrade to 26.11.0 or later          |
  | Node 23 and 25                       | outside `engines`; upgrade to 24.22.1 or 26.11.0, or later |

## 1.25.0

### Minor Changes

- 9f8166f: Read and build a date by its calendar's own fields. Seven new functions work in every supported calendar.

  - `parseEraFromCalendarDate`, `parseEraYearFromCalendarDate`, `parseYearFromCalendarDate`, `parseMonthCodeFromCalendarDate` and `parseDayFromCalendarDate` each read one field of a calendar date and return it as text. `parseEraFromCalendarDate("2024-03-20[u-ca=japanese]")` is `"reiwa"` and `parseEraYearFromCalendarDate` of the same date is `"6"`. Invalid input gives `""`. The `iso8601` calendar has no era, so its era and era year read `""`.
  - `buildCalendarDateFromYear(year, monthCode, day, calendar)` and `buildCalendarDateFromEra(era, eraYear, monthCode, day, calendar)` return the date as an ISO string with a `[u-ca=...]` annotation. A date that does not exist, such as the Hebrew leap month `M05L` in a year without one, gives `""` and is never moved to another day.

  Fixed: on `temporal-polyfill` 1.0.9, an era written as `REIWA`, ` reiwa` or `AD` built a date, where the Temporal standard and native Temporal reject it. GMT now refuses these as native Temporal does. The polyfill issue is fullcalendar/temporal-polyfill#139.
- bee3647: The `chinese` and `dangi` calendars now work, and give the same dates on every machine. Before, GMT refused both, because they came from the host's own `Intl` data and some hosts were a day off native Temporal. On Node 26, for example, the Chinese New Year of 1954 and 2030 was one day out.

  - `chinese` and `dangi` are now values of `CalendarSystem`. `convertDateToCalendar("2024-02-10", "chinese")` and `convertZonedToCalendar` accept them, and so do the calendar field functions, date arithmetic, differences, intervals, holiday rules and `relativeTo` in durations.
  - GMT computes both calendars itself, from the ICU4X year tables for 1900 to 2102 and the same mean-motion rule that ICU4X uses outside those years. A weekly check compares GMT with native Temporal.
  - `chinese` and `dangi` dates have no era. The year is the related ISO year, and a leap month has the code of the month before it plus `L`, such as `M05L`.
  - The formatting functions print these dates instead of returning `""`. The year, month and day are GMT's. The month, year and weekday names are your runtime's own words for them.
  - The root bundle grows by about 17 KB minified (6 KB gzipped), because the year tables and the engine are part of core.

## 1.24.0

### Minor Changes

- 7889d50: New `isValidOperatingSchedule` tells a closed schedule from one the operating-hours functions refuse.

  - **`isValidOperatingSchedule(schedule)`** returns `true` exactly when `operatingIntervals`, `isOpenAt`, `nextOpenAt`, `nextCloseAt`, `operatingTimeBetween` and `addOperatingTime` accept the schedule. `operatingIntervals` returns `[]` and `isOpenAt` returns `false` both for a closed schedule and for one they refuse. It never throws, and it narrows the value to `OperatingSchedule`.

    ```typescript
    const week = { start: "2024-06-10T00:00:00Z", end: "2024-06-17T00:00:00Z" };
    const closed = { timeZone: "Europe/London", weekly: {} };
    const typo = { timeZone: "Europe/London", weekly: { 8: [{ from: "09:00", to: "17:00" }] } };

    operatingIntervals(closed, week); // []
    isValidOperatingSchedule(closed); // true — closed every day
    operatingIntervals(typo, week); // []
    isValidOperatingSchedule(typo); // false — 8 is not an ISO weekday
    ```

  - **Corrected advice in `isOpenAt`.** Its documentation said to call `operatingIntervals` to tell a closed schedule from an invalid one. That cannot work, because `operatingIntervals` returns `[]` for both. It now points to `isValidOperatingSchedule`.
- 4007e9f: GMT runs on `temporal-polyfill` in place of `@js-temporal/polyfill`. Every import is smaller, month arithmetic takes bounded time for any amount, and `Temporal`, `Intl` and `toTemporalInstant` are re-exported from `temporal-polyfill`. Two results and some type names change, and **Breaking changes** covers each.

  | Measured with esbuild, minified ES modules | `@js-temporal/polyfill` 0.5.1 | `temporal-polyfill` 1.0.9 |
  | --- | --- | --- |
  | The polyfill alone, the floor of every import | 152.5 kB minified, 44.2 kB gzipped | 65.4 kB minified, 23.3 kB gzipped |
  | The whole package (`import * from "@northguild/gmt"`) | 656.9 kB minified, 185.1 kB gzipped | 528.2 kB minified, 151.9 kB gzipped |

  ### Breaking changes

  **1. `compareDurations` returns `0` for two durations with the same fields, even when adding them to `relativeTo` would go past Temporal's date range.** Temporal's `Duration.compare` answers `0` for these before any arithmetic. 1.23 returned `null` when `relativeTo` was in a calendar other than ISO 8601. Equal durations that stay in range gave `0` before and still do:

  ```typescript
  import { compareDurations } from "@northguild/gmt";

  compareDurations("P4294967295M", "P4294967295M", { relativeTo: "2024-01-15[u-ca=hebrew]" }); // 1.23: null. Now: 0
  compareDurations("P1Y", "P1Y"); // 0 in both
  ```

  Code that treated `null` from such a call as "equal" now checks for `0`:

  ```typescript
  const same = compareDurations(a, b, { relativeTo }) === 0;
  ```

  **2. `smallestUnit` no longer accepts `"minute"` or `"minutes"` at the type level** in `parseDuration`, and neither does `toStringSmallestUnit` in `DurationStringOptions`. The Temporal specification's `Duration#toString` takes `"second"` and smaller only. What these do at run time is unchanged, so only the type check fails:

  ```typescript
  import { parseDuration } from "@northguild/gmt";

  parseDuration("PT1M30.5S", { smallestUnit: "minute" }); // now a type error
  parseDuration("PT1M30.5S", { smallestUnit: "second", roundingMode: "trunc" }); // "PT1M30S"
  ```

  **3. Some `Temporal.*` type names change.** `Temporal` is re-exported from `temporal-polyfill`, whose types follow `temporal-spec`. GMT's own types (`DateTimeDurationUnit`, `RoundingOptions`, `Overflow`, `Disambiguation`, `Offset`, `NowUnit`, `UtcNowUnit` and the rest) keep their names and accept the same values. Code that names a `Temporal.*` type through `@northguild/gmt` changes as follows:

  | 1.23 name | Now |
  | --- | --- |
  | `Temporal.DurationLike` (the fields object) | `Temporal.DurationLikeObject`. `Temporal.DurationLike` still exists but means `Duration \| DurationLikeObject \| string`, so `keyof Temporal.DurationLike` is no longer the unit names. |
  | `Temporal.PlainDateLike`, `Temporal.PlainDateTimeLike`, `Temporal.PlainTimeLike`, `Temporal.ZonedDateTimeLike` (the fields objects) | `Temporal.DateLikeObject`, `Temporal.DateTimeLikeObject`, `Temporal.TimeLikeObject`, `Temporal.ZonedDateTimeLikeObject`. The old names still exist but now also take a Temporal object or a string. |
  | `Temporal.SmallestUnit<U>`, `Temporal.LargestUnit<U>`, `Temporal.TotalUnit<U>` | `Temporal.PluralizeUnit<U>` (add `"auto"` for a largest unit) |
  | `Temporal.PluralUnit<U>` | `Exclude<Temporal.PluralizeUnit<U>, U>` |
  | `Temporal.DateTimeUnit` | `Temporal.DateUnit \| Temporal.TimeUnit` |
  | `Temporal.RoundingMode` | `NonNullable<Temporal.RoundingOptions<Temporal.DateUnit \| Temporal.TimeUnit>["roundingMode"]>` |
  | `Temporal.ArithmeticOptions`, `Temporal.ToInstantOptions`, `Temporal.ZonedDateTimeAssignmentOptions` | `Temporal.OverflowOptions`, `Temporal.DisambiguationOptions`, `Temporal.ZonedDateTimeFromOptions` |
  | `Temporal.DifferenceOptions<U>`, `Temporal.RoundTo<U>`, `Temporal.DurationRoundTo`, `Temporal.DurationTotalOf` | `Temporal.RoundingOptionsWithLargestUnit<U>`, `Temporal.RoundingOptions<U>`, `Temporal.DurationRoundingOptions`, `Temporal.DurationTotalOptions` |
  | `Temporal.ToStringPrecisionOptions` | `Temporal.DurationToStringOptions` (a duration) or `Temporal.ToStringRoundingOptionsWithFractionalSeconds<U>` |
  | `Temporal.ComparisonResult` | `-1 \| 0 \| 1` |

  The parameter types of these functions are printed with the new names. Each accepts the same values as before:

  - `durationFromUnits`, `ttlFromNow`, `totalUnitsFromNow`, `formatHttpDateFromNow`, and the `add*`, `subtract*`, `get*Ago` and `get*In` functions of `datetime/`, `unix/`, `utc/` and `zoned/`: `Record<keyof Temporal.DurationLikeObject, number>`.
  - `getDurationUnit`, `totalDuration`, `getLargestDateTimeDurationUnit`, `isValidDateTimeDurationUnit`, and the `diff*` and `diff*AsDuration` functions of `datetime/`, `unix/`, `utc/` and `zoned/`: `keyof Temporal.DurationLikeObject`.
  - `setDate`, `setDateTime`, `setTime`, `setUnix`, `setUtc` and `setZoned`: the fields they take, every one optional, era fields left out as before.
  - `parseDuration`: `roundingMode` lists the nine rounding modes.
  - `convertPlainDateTimeToZoned` and `getZonedNow`: `smallestUnit` is `"minute"` through `"nanosecond"`, singular or plural.

## 1.23.1

### Patch Changes

- fb81109: Three more locale and calendar pairs format right on Node and other V8 builds that lack the week-year fix.

  - **Coptic and Ethiopic dates in `ksh`, `my` and `te`.** `formatDate`, `formatDateToParts` and the other date formats returned `""` (`[]` for parts). They now print the date, with the Coptic or Ethiopic year.
  - **Weekday names that hold a digit on some days.** In `lg`, `luy` and `sg`, some weekday names contain a digit (`Lw2` in `lg`) and others do not. The parts functions returned `[]` for a date that fell on such a day. They now return the parts, with the weekday name in one piece.
  - **A zone name in `my` with the Buddhist calendar.** `formatZonedToParts` with `timeZoneName` crashed the process. It now returns the parts.

  A runtime that already formats these dates right keeps its own text.

## 1.23.0

### Minor Changes

- 2969eb5: Chinese and Dangi (Korean) dates, Coptic and Islamic edge dates now follow the standard on every runtime that can reach it.

  - **Chinese and Dangi (Korean) calendars.** Some runtimes print a date in these calendars differently from the Purple Mountain Observatory (Chinese) or KASI (Dangi) date. Node and Chrome, for example, put the Chinese New Year 2027 on 7 February, where the observatory has 6 February. GMT has no calendar data of its own. On a runtime that prints these dates differently, a Chinese or Dangi date format returns `""` (`[]` for parts). A runtime that prints the same date as the standard keeps its own text. A weekday on its own still formats, and so does a time on its own for a value that has a time.
  - **Coptic.** The first day of the year 1 AM prints the era `AM` for the whole day. Safari printed `Anno Martyrum` for the first hours, and for the start of the second day in a zone more than 16 hours ahead of UTC.
  - **Islamic, 2 Muharram 1 AH.** In a zone more than 16 hours ahead of UTC, the start of the second day of the Hijra prints year 1 `AH`. Safari printed year 0 `Before Hijra`.

  ### Breaking changes

  - **Formatting in the Chinese or Dangi calendar** returns the empty value on a runtime that prints the date differently from the standard. This affects `formatDate`, `formatDateTime`, `formatDateRange`, `formatDateTimeRange`, `formatDateToParts`, `formatDateTimeToParts`, `formatCalendar`, `formatUtc`, `formatCalendarUtc`, `formatUnix`, `formatCalendarUnix`, `formatZonedDateTime`, `formatCalendarZoned`, `formatZonedRange` and `formatZonedToParts`.

    ```typescript
    formatDate("2027-02-06", "zh-u-ca-chinese");
    // was "2026年腊月30" (ICU4C 78.3 on Node 26.12.1; the observatory has 2027 正月初一), now ""
    ```

## 1.22.0

### Minor Changes

- 6e36fdc: The `aviation` area now reads the time in a METAR report and the validity of a NOTAM. Both are in `@northguild/gmt/aviation`, in `@northguild/gmt/aviation/parse` and in `@northguild/gmt/aviation/validate`.

  A METAR report time, such as `302350Z`, gives a day, an hour and a minute. It has no month and no year, so reading it needs the time the report was received. A NOTAM states its start (item B) and its end (item C) as ten digits, `YYMMDDHHMM`. Item C can also say `PERM`, or end in `EST` for an estimate.

  - `parseMetarTime(value, referenceInstant)` reads a METAR, SPECI or TAF time group and returns a UTC instant.
  - `isValidMetarTime(value, referenceInstant)` is `true` exactly when `parseMetarTime` would return an instant.
  - `parseNotamValidity(value, options)` reads item B) or C) and returns a `NotamValidity`, or `null`.
  - `isValidNotamValidity(value, options)` is `true` exactly when `parseNotamValidity` would return a value.
  - `NotamValidity` is `{ kind: "instant"; instant: string; estimated: boolean }` or `{ kind: "permanent" }`.

  ```typescript
  import {
    isValidMetarTime,
    parseMetarTime,
    parseNotamValidity,
  } from "@northguild/gmt/aviation";

  parseMetarTime("302350Z", "2024-07-01T00:05:00Z"); // "2024-06-30T23:50:00Z"
  parseNotamValidity("1407031230EST", { yearWindow: 2000 });
  // { kind: "instant", instant: "2014-07-03T12:30:00Z", estimated: true }
  parseNotamValidity("PERM", { yearWindow: 2000 }); // { kind: "permanent" }
  isValidMetarTime("321200Z", "2024-07-01T00:05:00Z"); // false
  ```

  - **The reference instant is required.** `parseMetarTime` returns the matching time nearest to it, so a report made at 23:50 on 30 June and received on 1 July reads as 30 June, not 30 days ahead. If two are equally near, it returns the earlier. A month without the day, such as `31` in June, is skipped. The group is read in UTC.
  - **`PERM` is not a date.** `parseNotamValidity` returns `{ kind: "permanent" }` with no instant. A value ending in `EST` keeps its instant and sets `estimated` to `true`. A space before `EST` is not read.
  - **You state the century for a NOTAM.** `options.yearWindow` is required, as it is for the EDI and SSIM parsers. Without it, `parseNotamValidity` returns `null` and `isValidNotamValidity` returns `false`.
  - **Hour `24` is not read.** NOTAMs write the end of a day as `2359`.
  - **Items B) and C) share one reader.** `PERM` and `EST` belong to item C) only. When you read item B), treat a `"permanent"` result or `estimated: true` as malformed.
  - **A value that cannot be read returns the empty result.** `parseMetarTime` returns `""`, `parseNotamValidity` returns `null` and the validators return `false`. This includes a reference that is not an ISO 8601 instant with `Z` or an offset.
- f6a00ee: A new `aviation` area reads and writes the date in IATA SSIM airline schedule files. An SSIM date has seven characters, `DDMMMYY`, such as `01JAN26`. It is not ISO 8601, so `Temporal` cannot read it. The functions are in `@northguild/gmt/aviation`, and in `@northguild/gmt/aviation/parse`, `@northguild/gmt/aviation/format` and `@northguild/gmt/aviation/validate`.

  - `parseSsimDate(value, options)` reads an SSIM date and returns an ISO date.
  - `formatSsimDate(value, options)` writes an ISO date as an SSIM date.
  - `isValidSsimDate(value, options)` is `true` exactly when `parseSsimDate` would return a date.

  ```typescript
  import {
    formatSsimDate,
    isValidSsimDate,
    parseSsimDate,
  } from "@northguild/gmt/aviation";

  parseSsimDate("01JAN26", { yearWindow: 2000 }); // "2026-01-01"
  formatSsimDate("2026-10-25", { yearWindow: 2000 }); // "25OCT26"
  isValidSsimDate("31FEB26", { yearWindow: 2000 }); // false
  ```

  Three rules apply to all three functions:

  - **The month is a fixed English code.** It is one of `JAN` to `DEC`, in upper case, and it is never read through the platform's language. The result is the same on every machine. `01jan26`, `01ENE26` and `01JANV26` are not read.
  - **You state the century.** A two-digit year has no century of its own, so `options.yearWindow` is required: a first year such as `2000`, or `"rolling"`. There is no default. Without it, the parser and the formatter return `""` and the validator returns `false`.
  - **A date that does not exist is refused.** `29FEB25` and `31APR26` return `""`. `formatSsimDate` also returns `""` for a year outside the window, because written as two digits it would be read back as another century.
- 6e67c2b: Four new functions read and write the two CCSDS ASCII time codes of CCSDS 301.0-B-4. The parsers are in `@northguild/gmt/timescale/parse` and the formatters are in `@northguild/gmt/timescale/format`. All four are also in `@northguild/gmt/timescale` and the root.

  - `parseCcsdsAsciiA(value)` and `formatCcsdsAsciiA(isoString, fractionalSecondDigits?)` use Code A, which names the day by its calendar date: `1988-01-18T17:20:43.123456Z`.
  - `parseCcsdsAsciiB(value)` and `formatCcsdsAsciiB(isoString, fractionalSecondDigits?)` use Code B, which names the day by its number in the year: `1988-018T17:20:43.123456Z`. Day 366 exists only in a leap year.

  A parser takes the code and returns the instant as an ISO 8601 UTC string. The `Z` is optional on input, and a code without it still counts as UTC, never as local time. A formatter converts its input to UTC and always writes the `Z`. A parser needs the seconds: `2024-06-15` and `2024-06-15T10:30` name a span of time, not an instant, so they return `""`.

  A parser keeps the fraction digits exactly as sent, trailing zeros included, up to nine. Digits after the ninth are dropped, never rounded. In a formatter, `fractionalSecondDigits` is `"auto"` (the default, the shortest fraction that keeps every nanosecond), `0` (no fraction and no period) or `1` to `9` (exactly that many digits). Extra digits are cut, never rounded, so the result never moves into the next second, day or year.

  Second 60 is accepted, and written, only at the 27 inserted leap seconds in the built-in IERS table. `2016-12-31T23:59:60Z` is valid. `2017-12-31T23:59:60Z` is not.

  ```typescript
  import { formatCcsdsAsciiA, formatCcsdsAsciiB, parseCcsdsAsciiA, parseCcsdsAsciiB } from "@northguild/gmt";

  parseCcsdsAsciiA("1988-01-18T17:20:43.123456Z"); // "1988-01-18T17:20:43.123456Z"
  parseCcsdsAsciiA("2024-06-15T10:30:00"); // "2024-06-15T10:30:00Z"
  parseCcsdsAsciiB("1988-018T17:20:43.123456Z"); // "1988-01-18T17:20:43.123456Z"
  parseCcsdsAsciiB("2024-366T12:00:00Z"); // "2024-12-31T12:00:00Z"
  parseCcsdsAsciiA("2016-12-31T23:59:60Z"); // "2016-12-31T23:59:60Z"
  parseCcsdsAsciiA("2017-12-31T23:59:60Z"); // ""
  formatCcsdsAsciiA("2024-06-15T12:30:00.123456789+02:00", 6); // "2024-06-15T10:30:00.123456Z"
  formatCcsdsAsciiA("2024-06-15T12:30:00.123456789+02:00"); // "2024-06-15T10:30:00.123456789Z"
  formatCcsdsAsciiA("2024-06-15T12:30:00.123456789+02:00", 0); // "2024-06-15T10:30:00Z"
  formatCcsdsAsciiB("2024-01-01T01:00:00+02:00"); // "2023-365T23:00:00Z"
  formatCcsdsAsciiB("2016-12-31T23:59:60Z"); // "2016-366T23:59:60Z"
  ```

  Every parser returns `""` for text that is not a code of its kind, such as a lower-case `t` or `z`, a comma for the decimal sign, a missing leading zero, a year outside 0001 to 9999 or a day that does not exist. Every formatter returns `""` for a date-time with no offset, a `fractionalSecondDigits` outside `"auto"` and 0 to 9, or input it cannot read. None of them throws.
- 2774e57: Every function now accepts exactly one pattern for each kind of string, over the whole string. Before, plain, UTC and instant functions read any time zone annotation and ignored the rest, so `isValidDateTime("2024-02-29T12:34:56[Europe/Helsinkiddddd]")` returned `true`. Some calls that returned a value now return the function's empty result, and the `DurationRelativeTo` type is narrower, so **Breaking changes** lists each change with its migration.

  - Plain dates, times and date-times (`PlainDate`, `PlainTime`, `PlainDateTime`, `PlainYearMonth`, `PlainMonthDay`) take no annotation of any kind.
  - A UTC string is exactly `<date>T<time>Z`. `isValidUtc("2024-01-01T00:00:00Z[u-ca=hebrew]")` is now `false`.
  - An instant is `Z` or an offset (`±HH:MM[:SS[.fraction]]`) with nothing after it. A string with a zone bracket, a calendar annotation or any other annotation returns the function's usual empty result (`""`, `null`, `0n` or `false`). To read a zoned string, use a function that keeps the zone: `transitTime`, `nextDeparture`, `scheduleDelivery`, `toOffsetInstant`, and the `zoned/` functions. The `cutoff` argument of `isPastCutoff` and `timeToCutoff` is the zoned string `cutoffAt` returns (`<date>T<time>±HH:MM[Zone]`) and nothing else: a bare `Z` or offset cut-off returns `false` or `""`, and `now` stays an instant.
  - The calendar-aware functions (`isValidCalendarDate`, `isValidCalendarZonedDateTime`, `isValidCalendarZonedInterval`, `isValidDateInterval` and the functions built on them) take the body plus at most one `u-ca` annotation. An elective annotation such as `[foo=bar]` is rejected.
  - The `zoned/` functions take the zoned body and the zone bracket only. `[foo=bar]`, `[!foo=bar]` and `[u-ca=iso8601]` are rejected.
  - The `relativeTo` argument of the `duration/` functions is an ISO 8601 string only, in the plain or the zoned form exactly as above. A `Temporal` object or a property bag (`{ year: 2024, month: 2, day: 30 }`, which Temporal clamps to 29 February) returns the function's empty result, and the `DurationRelativeTo` type is now `string`.
  - `hasSecond60` is true only when the whole string is one of GMT's own kinds with a second of `60`: a plain time, a plain date-time, a UTC or offset instant, a zoned date-time or a calendar-aware date-time. A lower-case `t`, a space separator, basic format, a time with a leading `T` or an offset, `[foo=bar]` and trailing text are now `false`. The date, zone and calendar must also exist, so `2016-02-30T23:59:60` and `2016-12-31T23:59:60+00:00[Not/AZone]` are `false`; the leap-second list is not checked. The old uppercase-T pattern in its JSDoc is gone.
  - `formatEdifactOffsetDateTime` takes an instant string only (`Z` or an offset). A zone bracket returns `""`; it used to be read, and it set the clock the digits were written on.
  - `toOffsetInstant` and `dwellTime` read an instant string with one exact pattern and a zoned string with another, and nothing else.
  - A time zone annotation on a zoned string may be an offset (`[+02:00]`), so `isPastCutoff` and `timeToCutoff` accept the cut-off `cutoffAt` writes for an offset `timeZone`.
  - A `locale` argument that is not `undefined`, a string or an array of strings returns the function's empty result (`""` or `[]`). A number, `true`, an object or a `String` object used to reach `Intl`, which coerced some of them.
  - An unknown `style` for the month, era and weekday name functions returns `[]` instead of the long names.
  - A duration designator must be upper case: `P1d` and `Pt1H` return the function's empty result in every duration function, as ISO 8601-1 writes them. The decimal comma stays (`PT0,5H`).
  - A time zone annotation is an IANA zone name or an extended offset (`[+02:00]`, `[!Europe/London]`). `[ junk ]`, `[a[b]`, `[..]`, `[+0200]`, `[+02]` and `[+24:00]` return the function's empty result, and `isValidZonedDateTime` and `hasSecond60` return `false`. A bare `isValidTimeZone("+0200")` is unchanged.
  - An option the types declare as a string (`roundingMode`, `overflow`, `style`, `dateStyle`, `timeZone`, ...), a boolean (`allowEqual`, `round`, `inclusive`, `inclusiveStart`, `inclusiveEnd`, `includeTimeZoneName`, `zero`, `hour12`) or a number (`roundingIncrement`, `fractionalSecondDigits`) is read only as that type. `new String("floor")`, `"yes"`, `1` or `null` returns the function's empty result (`""`, `[]`, `null` or `false`) and no `toString` or `valueOf` runs, even when that option plays no part in the call. Before, they were converted.
  - Every entry of a `locale` array must be a string. `["en-GB", 5]` returns the empty result.
  - `punctualityRate` and `cutoffSchedule` take an instant string only; `nextDeparture` and `dwellTime` take an instant or a zoned string that carries its offset. A calendar annotation is rejected.
  - `parseHL7` and `isValidHL7` read an HL7 `TS` value exactly. The first component is the date-time and the second is empty or a degree-of-precision code; anything else inside either one, such as `2024&X`, is rejected. Components after the degree are ignored as HL7 v2 section 2.6.2 says, unless one holds a `|` or `~` or a control character.
  - Options that a caller supplies as getters are read once, as their declared type, and only those values reach Temporal and Intl. A getter that returns a `String` object, a number or a different value on the second read now returns the function's empty value instead of being converted.

  ### Breaking changes

  **1. Plain, UTC and instant functions refuse an annotated string.** This covers every function that takes a `PlainDate`, `PlainTime`, `PlainDateTime`, `PlainYearMonth`, `PlainMonthDay`, UTC or instant string, in every namespace. A bracket of any kind after the value (a zone, a calendar, `[foo=bar]`) now gives the function's empty result (`""`, `null`, `0n`, `false` or `[]`).

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `isValidDateTime("2024-02-29T12:34:56[Europe/Helsinki]")` | `true` | `false` |
  | `isValidInstant("2024-06-15T10:30:00+02:00[Europe/Paris]")` | `true` | `false` |
  | `toArrowTimestamp("2024-06-15T10:30:00+02:00[Europe/Paris]", "second")` | `1718440200n` | `0n` |
  | `diffDate("2024-03-10[Europe/London]", "2024-03-15", "days")` | `5` | `null` |
  | `hasSecond60("2016-12-31T23:59:60Z[u-ca=iso8601]")` | `true` | `false` |

  Migration: for a zoned string, call a function that keeps the zone (the `zoned/` functions, `transitTime`, `nextDeparture`, `scheduleDelivery`), or turn it into an instant first with `toOffsetInstant(value)?.instant`. For a plain value, drop the bracket.

  One instant reads differently. 1.21 read a minute-rounded offset against the zone in the bracket, so `1960-06-01T11:15:30-00:45[Africa/Monrovia]` was the moment `-00:44:30` names. Without the bracket, `-00:45` is read as written, 30 seconds later. `Temporal.Instant#toString({ timeZone })` and `ZonedDateTime#toString` write that rounded offset.

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `toArrowTimestamp("1960-06-01T11:15:30-00:45[Africa/Monrovia]", "second")` | `-302443200n` | `0n` |
  | `toArrowTimestamp("1960-06-01T11:15:30-00:45", "second")` | `-302443170n` | `-302443170n` |
  | `toArrowTimestamp("1960-06-01T11:15:30-00:44:30", "second")` | `-302443200n` | `-302443200n` |

  Migration: write the offset the zone has at that instant. `toOffsetInstant` returns it to the second, and `fromOffsetInstant` given that `instant` and `offset`, without `timeZone`, writes the local time with it:

  ```typescript
  import { fromOffsetInstant, toOffsetInstant } from "@northguild/gmt";

  const read = toOffsetInstant("1960-06-01T11:15:30-00:44:30[Africa/Monrovia]");
  if (read !== null) {
    fromOffsetInstant({ instant: read.instant, offset: read.offset }); // "1960-06-01T11:15:30-00:44:30"
  }
  ```

  **2. The list functions skip an annotated entry.** `minDate`, `maxDate`, `sortDates`, `closestDateTo`, `minDateTime`, `maxDateTime`, `sortDateTimes`, `minTime`, `maxTime`, `sortTimes`, `minUtc`, `maxUtc`, `sortUtc`, `minZoned`, `maxZoned`, `sortZoned` and `closestZonedTo` drop an entry their kind does not take, as they drop any other invalid entry. 1.21 stripped the annotation and kept it.

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `maxDate(["2024-03-10", "2024-03-15[u-ca=iso8601]"])` | `"2024-03-15"` | `"2024-03-10"` |
  | `sortDates(["2024-03-15[u-ca=iso8601]", "2024-03-10"])` | `["2024-03-10", "2024-03-15"]` | `["2024-03-10"]` |

  Migration: drop the bracket from each entry before the call, as for item 1.

  **3. A cut-off is the zoned string `cutoffAt` writes.** `isPastCutoff` and `timeToCutoff` read `cutoff` as a zoned string only.

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `isPastCutoff("2024-06-12T18:00:00Z", "2024-06-12T17:00:00Z")` | `true` | `false` |
  | `timeToCutoff("2024-06-12T16:00:00Z", "2024-06-12T17:00:00Z")` | `"PT1H"` | `""` |

  Migration: pass the value `cutoffAt` returns, or a cut-off with its zone: `isPastCutoff("2024-06-12T18:00:00Z", "2024-06-12T17:00:00+00:00[UTC]")` is `true`.

  **4. `relativeTo` is a string, and `DurationRelativeTo` is `string`.** A `Temporal` object or a property bag passed to a `duration/` function no longer compiles, and returns the empty result at run time.

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `totalDuration("P1M", "days", { relativeTo: Temporal.PlainDate.from("2024-02-01") })` | `29` | Does not compile. Returns `null` at run time |
  | `totalDuration("P1M", "days", { relativeTo: { year: 2024, month: 2, day: 30 } })` | `29` (Temporal clamps the 30th to the 29th) | Does not compile. Returns `null` at run time |

  Migration: pass the ISO 8601 string, `{ relativeTo: "2024-02-01" }`, or call `.toString()` on the `Temporal` object.

  **5. A duration designator is upper case.** Every `duration/` function, and every function that takes a duration string, refuses `P1d` or `pt36h`.

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `totalDuration("pt36h", "days")` | `1.5` | `null` |

  Migration: write the designators in upper case, `PT36H`.

  **6. An option is read only as its declared type.** A `String` object, a number for a string option, `"yes"` for a boolean and any other converted value give the empty result, as listed above, as does a `locale` that is not `undefined`, a string or an array of strings, and an unknown name-width `style`.

  Migration: pass a string, boolean or number literal of the declared type.

  **7. `parseHL7` and `isValidHL7` read a `TS` exactly.**

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `parseHL7("2024&X")` | `{ kind: "partial", local: "2024", offset: "", precision: "year" }` | `null` |
  | `parseHL7("20240615^D^X\|Y")` | `{ kind: "partial", local: "2024-06-15", offset: "", precision: "day" }` | `null` |

  Migration: pass one field, split from the message on its field, repetition and segment delimiters, with no subcomponent in the date-time or the degree.

  **8. `hasSecond60` checks the whole string.** A lower-case `t`, a space, basic format, trailing text and a date, zone or calendar that does not exist give `false`.

  | Call | 1.21 | 1.22 |
  | --- | --- | --- |
  | `hasSecond60("2016-12-31t23:59:60Z")` | `true` | `false` |
  | `hasSecond60("2016-02-30T23:59:60")` | `true` | `false` |

  Migration: write the value in one of GMT's own kinds, with an upper-case `T`.
- 0b68fbc: The `healthcare` namespace now reads, checks and writes the FHIR R4 `date`, `dateTime` and `instant`, such as `2024-06` or `2015-02-07T13:28:17-05:00`.

  - `parseFHIR(value)` returns the value as sent, its precision (`year`, `month`, `day`, `second` or `fraction`) and its offset.
  - `isValidFHIR(value, type)` checks a value against `"date"`, `"dateTime"` or `"instant"`. A `date` takes a day or coarser, an `instant` a second or finer, and a `dateTime` takes all five.
  - `formatFHIR(isoString, type, { precision })` writes an ISO 8601 value as a FHIR value, cut to the precision and never rounded.
  - `fhirDate`, `fhirDateTime` and `fhirInstant` in `@northguild/gmt/regex` are the three R4 regexes. They prove shape only, so use `isValidFHIR` to check a value: `fhirDateTime` accepts `2024-02-30`, `fhirDate` accepts `2023-02-29`, and `fhirInstant` accepts `2017-12-31T23:59:60Z` and a fraction of ten digits.

  Precision is kept, so `2024-06` stays a month and is never padded to 1 June. Unlike HL7 v2, a FHIR time with no zone is invalid, because FHIR does not leave it to the sender's local time. A second of `60` is valid only on an inserted leap second, so `2016-12-31T23:59:60Z` is valid and `2017-12-31T23:59:60Z` is not. `Z`, `+00:00` and `-00:00` all read as the offset `+00:00`.

  ```typescript
  import { formatFHIR, isValidFHIR, parseFHIR } from "@northguild/gmt/healthcare";

  parseFHIR("2024-06"); // { value: "2024-06", precision: "month", offset: "" }
  parseFHIR("2015-02-07T13:28:17-05:00");
  // { value: "2015-02-07T13:28:17-05:00", precision: "second", offset: "-05:00" }

  isValidFHIR("2024-06-15T10:30:00", "dateTime"); // false (a time needs a zone)
  formatFHIR("2024-06-15T23:30:00-05:00", "date"); // "2024-06-15"
  formatFHIR("2024-06-15T10:30:00Z", "dateTime", { precision: "month" }); // "2024-06"
  ```

  `parseFHIR` returns `null`, `formatFHIR` returns `""` and `isValidFHIR` returns `false` for a value that does not fit. None of them throws. The functions are also at `@northguild/gmt/healthcare/parse`, `@northguild/gmt/healthcare/format` and `@northguild/gmt/healthcare/validate`, with the types `FhirDateTime`, `FhirDateType`, `FhirPrecision` and `FhirFormatOptions`.
- f7af3d2: Add the `finance` namespace: read, write and check FIX `UTCTimestamp` values, the `YYYYMMDD-HH:MM:SS[.fraction]` time that orders, executions and market data carry in a FIX message. It is available from `@northguild/gmt` and from `@northguild/gmt/finance`, with `/parse`, `/format` and `/validate` subpaths.

  - `parseFixUtcTimestamp(value)` returns `{ instant, precision, leapSecond, picoseconds }`, or `null`. The precision comes from the number of fraction digits sent (none, 3, 6, 9 or 12) and is never widened, so a millisecond stamp stays a millisecond stamp. `instant` keeps the digits sent up to the ninth, and digits 10 to 12 of a picosecond stamp come back in `picoseconds`, so nothing is dropped without saying so.
  - `formatFixUtcTimestamp(instant, precision)` writes an instant in UTC at the precision a counterparty asks for. `precision` is `"second"`, `"millisecond"`, `"microsecond"`, `"nanosecond"` or `"picosecond"`. It cuts and never rounds, so a stamp cannot move into the next second or day, and `"picosecond"` pads `000` because an instant holds nothing finer.
  - `isValidFixUtcTimestamp(value)` is `true` exactly when the parser returns a value. It takes any value and narrows it to `string`.

  A seconds field of `60` is accepted only on the 27 days a leap second was inserted, and it is read back as `23:59:60`. Any other `60` is refused.

  ```typescript
  import { formatFixUtcTimestamp, parseFixUtcTimestamp } from "@northguild/gmt/finance";

  parseFixUtcTimestamp("20240615-14:30:00.123456789012");
  // { instant: "2024-06-15T14:30:00.123456789Z", precision: "picosecond", leapSecond: false, picoseconds: 12 }
  parseFixUtcTimestamp("20171231-23:59:60"); // null: no second was inserted that day
  formatFixUtcTimestamp("2024-06-15T16:30:00.123456789+02:00", "millisecond"); // "20240615-14:30:00.123"
  ```

  The parser returns `null` for a fraction of any other width, for a date that does not exist and for a value in ISO 8601 form. The formatter returns `""` for a date-time with no offset, which names no UTC second until `resolveLocal` gives one, for a year outside 0000 to 9999 and for an unknown precision.
- 51275d6: A new `healthcare` namespace reads and writes the HL7 v2 date-time, the `DTM` and the older `TS` that most clinical feeds still send, such as `20240615103000-0500`.

  - `parseHL7(value)` returns what the value states: an instant (it has an offset), a local time (it has none), a partial value (a year, month, day or hour), or the HL7 null value `""`.
  - `formatHL7(isoString, { precision })` writes an ISO 8601 value as a `DTM`, cut to the precision and never rounded. It never writes a `TS`, which HL7 withdrew in v2.6.
  - `isValidHL7(value)` is true exactly when `parseHL7` reads the value.

  An HL7 time with no offset is the sender's local time, and HL7 says so. It is not UTC. `parseHL7` returns it as `kind: "local"` with no `instant`, so you must supply the sender's zone to `resolveLocal` to get one. A value coarser than a minute, such as a birth year, returns `kind: "partial"` and also has no instant. A `TS` degree of precision can only lower the precision, so `199904011200^L` is April 1999, not 12:00.

  ```typescript
  import { formatHL7, parseHL7, resolveLocal } from "@northguild/gmt";

  parseHL7("20240615103000-0500");
  // { kind: "instant", instant: "2024-06-15T15:30:00Z", offset: "-05:00", local: "2024-06-15T10:30:00", precision: "second" }

  parseHL7("20240615103000"); // { kind: "local", local: "2024-06-15T10:30:00", precision: "second" }
  resolveLocal("2024-06-15T10:30:00", "Europe/Helsinki"); // "2024-06-15T07:30:00Z"

  formatHL7("2024-06-15T15:30:00Z"); // "20240615153000+0000"
  ```

  `parseHL7` returns `null`, `formatHL7` returns `""` and `isValidHL7` returns `false` for a value that does not fit, a day the month lacks, an hour of 24 or a second of 60. None of them throws. The functions are also at `@northguild/gmt/healthcare`, `@northguild/gmt/healthcare/parse`, `@northguild/gmt/healthcare/format` and `@northguild/gmt/healthcare/validate`, with the types `Hl7DateTime`, `Hl7Precision`, `Hl7PartialPrecision`, `Hl7MomentPrecision` and `Hl7FormatOptions`.
- 56ba23c: New `iot` area: convert a Precision Time Protocol (PTP) timestamp to UTC and back. The functions are in `@northguild/gmt/iot`, in `@northguild/gmt/iot/convert` and in `@northguild/gmt/iot/validate`.

  A PTP timestamp counts seconds and nanoseconds from 1970-01-01T00:00:00 TAI. It shares its epoch value with Unix time but counts a different time scale, so it is ahead of UTC by the offset the grandmaster announces: 37 seconds since 2017. A receiver that skips that step leaves sensor data 37 seconds ahead of every other clock, and nothing raises an error.

  - `ptpToUtc(timestamp, currentUtcOffset)` returns the UTC instant as a string ending in `Z`, or `""`.
  - `utcToPtp(value, currentUtcOffset)` is the inverse. It returns a `PtpTimestamp`, or `null`.
  - `isValidPtpTimestamp(value)` is `true` for a record whose members are in range, and narrows the type. The three functions share one reader, so they cannot disagree.
  - `PtpTimestamp` is `{ seconds: bigint; nanoseconds: number }`. `ptpToUtc` and `isValidPtpTimestamp` also accept `seconds` as a safe-integer `number`. `utcToPtp` always returns a `bigint`.

  ```typescript
  import { ptpToUtc, utcToPtp } from "@northguild/gmt/iot";

  ptpToUtc({ seconds: 1704067237n, nanoseconds: 0 }, 37); // "2024-01-01T00:00:00Z"
  ptpToUtc({ seconds: 1704067237n, nanoseconds: 0 }, 0); // "2024-01-01T00:00:37Z"
  utcToPtp("2024-01-01T02:00:00+02:00", 37); // { seconds: 1704067237n, nanoseconds: 0 }
  ptpToUtc({ seconds: 0n, nanoseconds: 0 }, 37); // ""
  ```

  - **The offset is required.** There is no default. `currentUtcOffset` is the TAI minus UTC value your grandmaster announces, an integer from -32768 to 32767. A fixed 37 would hide a grandmaster that announces something else. It means something only when the grandmaster marks it valid and is on the PTP time scale, so check `currentUtcOffsetValid` and `ptpTimescale` before you call.
  - **The functions use the offset you give them.** They do not read the leap-second table. To check a grandmaster, compare its offset with `taiMinusUtc` for the same date.
  - **Seconds run from 0 to 2^48 - 1.** The 80-bit PTP timestamp has 32 bits of nanoseconds, which leaves 48 bits of seconds. Nanoseconds run from 0 to 999999999.
  - **Nothing before 1970 is accepted.** `ptpToUtc` returns `""` when the result would fall before 1970-01-01T00:00:00Z, which in practice means a clock that has not been set. `utcToPtp` returns `null` for an instant before that date, so the two stay inverse.
  - **A leap second is not written.** A UTC second of `60` returns `null`. During an insertion the grandmaster announces the new offset, and you pass it.
  - **A result past year 9999** is written in the expanded form, such as `+010000-01-01T00:00:00Z`, up to Temporal's limit.
  - **A value that cannot be read returns the empty result.** `ptpToUtc` returns `""`, `utcToPtp` returns `null` and `isValidPtpTimestamp` returns `false`. This includes a missing member, a `number` `seconds` that is not a safe integer and an offset that is not an integer.
- 9db9722: Eight new functions turn an instant into a Julian Date, a Modified Julian Date or a count of seconds since J2000.0, and back. They are in `@northguild/gmt/timescale` and `@northguild/gmt/timescale/convert`.

  - `toJulianDateParts(isoString, scale?)` and `fromJulianDateParts({ jd1, jd2 }, scale?)` carry a Julian Date as two numbers: `jd1` is a whole number of days and `jd2` is the fraction of a day. This form keeps the nanosecond.
  - `toJulianDate(isoString, scale?)` and `fromJulianDate(jd, scale?)` use one number. One number cannot hold a modern Julian Date exactly, so the result is rounded to about 20 microseconds. Use the two-part form when the precision matters.
  - `toModifiedJulianDate(isoString, scale?)` and `fromModifiedJulianDate(mjd, scale?)` use the Modified Julian Date, which is the Julian Date minus 2400000.5. It starts at midnight and keeps more digits in one number than the Julian Date does.
  - `toJ2000Seconds(isoString, scale?)` and `fromJ2000Seconds(seconds, scale?)` count seconds from J2000.0.

  `scale` is `"UTC"`, `"TAI"`, `"TT"` or `"TCG"`; the new type `TimeScale` names them, and `JulianDateParts` is the two-part shape. The default is `"UTC"`, except for the J2000 pair, which default to `"TT"` because J2000.0 is defined as 2000-01-01 12:00 TT. A Julian Date day starts at noon. On UTC, every day counts as one day, including a day with a leap second, so every value converts back to the instant it came from.

  ```typescript
  import { fromJ2000Seconds, toJ2000Seconds, toJulianDate, toJulianDateParts, toModifiedJulianDate } from "@northguild/gmt";

  toJulianDateParts("2026-01-01T00:00:00.123456789Z"); // { jd1: 2461041, jd2: 0.5000014288980208 }
  toJulianDate("2026-01-01T12:00:00Z"); // 2461042
  toModifiedJulianDate("2000-01-01T00:00:00Z"); // 51544
  toJ2000Seconds("2000-01-01T11:58:55.816Z"); // 0
  fromJ2000Seconds(0); // "2000-01-01T11:58:55.816Z"
  ```

  Every `to*` function returns `null` and every `from*` function returns `""` for input that does not fit, an instant before 1972-01-01 or after year 9999, or a scale that is not one of the four. TDB is not offered. A single-number result is also `null` when the rounded number falls outside that range. None of them throws.
- 38c4b8c: New `rail` area: read, write and check the times in a GTFS transit feed. They are in `@northguild/gmt/rail`, in `@northguild/gmt/rail/parse`, in `@northguild/gmt/rail/format` and in `@northguild/gmt/rail/validate`.

  A GTFS time, such as the `arrival_time` of a stop, is not a clock reading. A trip that runs past midnight is written with an hour above 23: `25:35:00` is 1:35 on the day after the service day, and it still belongs to that service day. A parser that rejects it loses the stop. One that turns it into `01:35:00` puts every trip after midnight on the wrong date.

  - `parseGtfsTime(value)` reads a GTFS time and returns a `GtfsTime`, or `null`.
  - `formatGtfsTime(value)` writes a `GtfsTime` back as a GTFS time, or `""`.
  - `isValidGtfsTime(value)` is `true` exactly when `parseGtfsTime` would return a value.
  - `GtfsTime` is `{ seconds: number; dayOverflow: number }`: the written time less whole 24-hour blocks, in seconds, and the whole days past the service day.

  ```typescript
  import { formatGtfsTime, parseGtfsTime } from "@northguild/gmt/rail";

  parseGtfsTime("25:35:00"); // { seconds: 5700, dayOverflow: 1 }
  parseGtfsTime("8:05:00"); // { seconds: 29100, dayOverflow: 0 }
  parseGtfsTime("110:29:00"); // { seconds: 52140, dayOverflow: 4 }
  formatGtfsTime({ seconds: 5700, dayOverflow: 1 }); // "25:35:00"
  parseGtfsTime("25:60:00"); // null
  ```

  - **The days past the service day are kept.** `25:35:00` gives `dayOverflow: 1`, and writing it back gives `25:35:00`, never `01:35:00`.
  - **Hours run from 0 to 999.** GTFS sets no upper limit, so the limit is GMT's: MobilityData's gtfs-validator reads one to three hour digits, and real feeds go well past 48 hours. VIA Rail Canada writes `110:29:00` for a train from Vancouver to Toronto. You can write `H:MM:SS`, `HH:MM:SS` or `HHH:MM:SS`; `formatGtfsTime` writes at least two hour digits.
  - **A GTFS time is not an instant.** It counts from noon minus 12 hours of the service day, so it matches the wall clock only when no clock change falls between that point and the time. These functions name no date and read no time zone.
  - **Nothing is trimmed.** A space, a tab, a line break or a byte order mark returns the empty result. Remove them when you read the CSV file.
  - **A value that cannot be read returns the empty result.** `parseGtfsTime` returns `null`, `formatGtfsTime` returns `""` and `isValidGtfsTime` returns `false`. This includes minutes or seconds above 59, a fraction, a sign and a value that is not a string.
- 88bfffc: New `gtfsToInstant(serviceDate, gtfsTime, timeZone)` in `@northguild/gmt/rail/convert` and `@northguild/gmt/rail`: turn a GTFS stop time into the instant it happens, as a UTC string ending in `"Z"`.

  A GTFS time is counted from noon minus 12 hours of the service day, not from midnight. On most days that is midnight, but on a day when the clocks change it is not. `gtfsToInstant` finds noon on the service date in the agency's time zone, goes back 12 hours, and adds the GTFS time as exact seconds. The zone is the feed's `agency_timezone`, even for a stop that has its own `stop_timezone`.

  ```typescript
  import { gtfsToInstant } from "@northguild/gmt/rail/convert";

  gtfsToInstant("20240130", "25:35:00", "America/Los_Angeles"); // "2024-01-31T09:35:00Z"
  gtfsToInstant("2024-01-30", "25:35:00", "America/Los_Angeles"); // "2024-01-31T09:35:00Z"
  gtfsToInstant("20240331", "00:00:00", "Europe/Berlin"); // "2024-03-30T22:00:00Z" (23:00 local)
  ```

  - **The service date** is `YYYYMMDD` (the GTFS form) or `YYYY-MM-DD`. A date that does not exist, such as `20240230`, returns `""`.
  - **The GTFS time** is read as `parseGtfsTime` reads it, so `25:35:00` and `110:29:00` are fine and `25:60:00` returns `""`.
  - **A skipped or repeated noon returns `""`.** If the zone had no noon on that date, or had it twice, the anchor is unclear and the result is empty, not a guess.
  - **Invalid input returns `""`.** This includes a time zone that does not exist and a value that is not a string.
- 657bc3e: The `finance` area now reads and writes the value date in SWIFT MT messages. The value date in field 30 and field 32A has six digits, `YYMMDD`, such as `240615`. It is not ISO 8601, so `Temporal` cannot read it. The functions are in `@northguild/gmt/finance`, and in `@northguild/gmt/finance/parse`, `@northguild/gmt/finance/format` and `@northguild/gmt/finance/validate`.

  - `parseSwiftDate(value)` reads a value date and returns an ISO date.
  - `formatSwiftDate(value)` writes an ISO date as a value date.
  - `isValidSwiftDate(value)` is `true` exactly when `parseSwiftDate` would return a date.

  ```typescript
  import {
    formatSwiftDate,
    isValidSwiftDate,
    parseSwiftDate,
  } from "@northguild/gmt/finance";

  parseSwiftDate("240615"); // "2024-06-15"
  formatSwiftDate("2024-06-15"); // "240615"
  isValidSwiftDate("750101"); // false
  ```

  Three rules apply to all three functions:

  - **SWIFT chooses the century, so you do not.** SWIFT reads a `YY` from 01 to 60 as 20`YY`, 2001 to 2060, and refuses any other `YY`, `00` and `61` to `99` included. There are no options. `240615` is 2024-06-15, and `990615` and `750101` are refused.
  - **A date that does not exist is refused.** The day is checked in the year the rule gives, so `040229` is 2004-02-29 and `050229` returns `""`.
  - **Only the bare six digits are read.** A tag, a currency, an amount, a space or any other digit makes the parser return `""` and the validator return `false`. `formatSwiftDate` takes an ISO calendar date, and returns `""` for a date-time or for a year outside 2001 to 2060, because written as two digits it would be read back as another year.

  The rule covers the value dates SWIFT states it for: field 32A of MT 910, and fields 30 and 32A of category 1 and 2 messages other than the common group messages n92, n95 and n96. Other six-digit dates, such as field 31D of an MT 700, follow their own rules: read them with `parseDateWithPattern`.
- ef83c40: Two new functions read and write the TAI64N labels that daemontools' multilog and s6-log write at the start of each log line when timestamping is on, such as `@400000002a2b2c2d00000000`.

  - `toTai64n(isoString)` returns the label of an instant: `@` followed by 24 lowercase hex digits.
  - `fromTai64n(label)` returns the UTC instant of a TAI64 (16 hex digits), TAI64N (24) or TAI64NA (32) label, with or without the `@`, in either hex case. The attosecond digits of a TAI64NA label are checked and then dropped.

  A label counts seconds of TAI, not of UTC, so a decoder that reads one as Unix seconds is 37 seconds out today and was 26 seconds out for the example in Bernstein's TAI64 definition. Both functions use the leap-second table, so a label written during an inserted second reads back as `23:59:60`.

  ```typescript
  import { fromTai64n, toTai64n } from "@northguild/gmt";

  toTai64n("1992-06-02T08:06:43Z"); // "@400000002a2b2c2d00000000"
  fromTai64n("@400000002a2b2c2d00000000"); // "1992-06-02T08:06:43Z"
  ```

  Both return `""` for an instant before 1972, a result past year 9999, a label of any other length, a character that is not a hex digit, a nanosecond or attosecond counter above 999999999, or a label of 2^63 or more, which the TAI64 definition reserves. One thing to know about your own logs: daemontools on a host whose clock counts UTC adds only 10 seconds to the Unix time, not the full TAI − UTC offset, so from 2017 on its labels read 27 seconds early through `fromTai64n`. s6 on a UTC clock writes true TAI and reads correctly. `fromTai64n` does not correct the daemontools case, and the JSDoc of both functions says so.
- ec6be04: Five new functions convert between UTC and the two scales spacecraft navigation and Earth ephemerides use: Terrestrial Time (TT) and Geocentric Coordinate Time (TCG).

  - `toTT(isoString)` returns the TT label of a UTC instant, and `fromTT(ttString)` reads one back. TT is TAI plus exactly 32.184 seconds.
  - `toTCG(isoString)` returns the TCG label of a UTC instant, and `fromTCG(tcgString)` reads one back. TCG runs ahead of TT at a fixed rate that IAU Resolution B1.9 defines, and the two agree at the TT instant `1977-01-01T00:00:32.184`.
  - `tcgMinusTt(isoString)` returns the gap TCG − TT in seconds, or `null` when there is no answer. It is the same offset `toTCG` applies.

  ```typescript
  import { fromTCG, tcgMinusTt, toTCG, toTT } from "@northguild/gmt/timescale";

  toTT("2026-01-01T00:00:00Z"); // "2026-01-01T00:01:09.184 TT"
  toTCG("2026-01-01T00:00:00Z"); // "2026-01-01T00:01:10.261661917 TCG"
  fromTCG("2026-01-01T00:01:10.261661917 TCG"); // "2026-01-01T00:00:00Z"
  tcgMinusTt("2026-01-01T00:00:00Z"); // 1.077661917
  ```

  The strings follow the form of the TAI labels: a date-time, one space, then the scale name `TT` or `TCG`, with a four-digit year. The names `TDT` and `ET` are not read. The inputs are the ones `toTAI` reads, including the 27 inserted `23:59:60` seconds, and both labels have no second 60. Every function returns `""` (or `null` for `tcgMinusTt`) for an instant before 1972-01-01 UTC, a result past year 9999, or invalid input.

  Results are floored to the nanosecond, in both directions, so `fromTCG(toTCG(x))` gives back `x` for every nanosecond. About one TCG nanosecond in 1.4 billion is not the result of any UTC nanosecond, and `fromTCG` reads it as the UTC instant of the next one.

  `toTAI` and `fromTAI` are unchanged in behaviour. Their `@returns` lines now say what they return, and `fromTAI` lost a check for second 60 that could never be true, because the parser already refuses it for TAI.

### Patch Changes

- 6c99dde: Formatted dates are right in four more cases.

  - A Coptic date before year 1 AM prints its signed year and the era AM, as the Intl era and month code proposal numbers it: ISO `-0001-07-10` is `Epep 18, -285 AM`. Engines on ICU 78 printed `Epep 18, 286` with no era, which names a different year.
  - In WebKit (Safari), the first day of year 1 AH in `islamic-civil`, `islamic-tbla` and `islamic-umalqura` prints as year 1 AH. WebKit printed its first hours as year 0 `Before Hijra`.
  - In WebKit, formatting an Islamic-calendar range no longer stops responding. GMT's range check asked the polyfill for a date before 1 AH, which never returns in WebKit.
  - In WebKit, an English time range that starts at noon with a long day period keeps both periods: `12:00 noon - 12:25 in the afternoon`.

  On Node and Chromium only the Coptic change shows; Firefox 147 and later already printed all four right. Each repair stays off on an engine that prints the date right.
- ba5fe2b: Formatting no longer stops Node with a crash, and prints the right year, in languages whose date patterns print the year a week belongs to instead of the calendar year. `formatZonedRange`, `formatCalendar` and the `…ToParts` functions stopped Node 22, 24 and 26 with a crash for some languages and calendars, for example Burmese with the Buddhist calendar, and Galician with the Hebrew, Buddhist or ROC calendar and a full date style. Every format function also printed the wrong year near the start or end of a year, or all year in the Buddhist, Japanese and ROC calendars: Scottish Gaelic printed `Dùbh 2025` for 30 December 2024, and now prints `Dùbh 2024`.

  Some calendars and languages printed a year or a range that the specifications do not give, and now print the specifications' text:

  - The Japanese calendar before 1873, when Japan adopted it, printed an era year: `Dec 31, 5 Meiji` for 31 December 1872 is now `Dec 31, 1872 AD`.
  - An Islamic date before the Hijra printed a negative year such as `-23 AH`, and is now the empty value.
  - Japanese with the Japanese calendar and a two-digit year printed `令和6年`, and now prints `令和06年`. The first year of an era stays `元年`. With another numbering system the era year printed Latin digits, and now prints that system's digits: `ja-u-ca-japanese-nu-arab` printed `令和6年` and now prints `令和٦年`.
  - The Chinese and Dangi calendars with a two-digit year padded the related year, which has no two-digit form: `05(yi-chou)` for the year 5 is now `5(yi-chou)`.
  - A range whose language's interval pattern drops or repeats a field, such as the year of a Chinese-calendar range across two years, prints both dates in full, joined by the language's own range separator.
  - A language with the `islamic` calendar printed the astronomical Hijri date (`Muh. 5, 1446 AH` for 10 July 2024). It now prints the tabular `islamic-tbla` date (`Muh. 4, 1446 AH`), and `islamic-rgsa` prints the language's default calendar.
- ba5fe2b: GMT checks the installed `@js-temporal/polyfill` for one more bug in counting months or years between two dates in a non-ISO calendar. The polyfill's unreleased `main` loses a day when a Hebrew or Islamic count starts on the 30th and crosses a 29-day month (tc39/proposal-temporal#3327). GMT already uses its own count while the polyfill has the older bugs in it. With this check, a later release that fixes those but has this one still gets GMT's count, so results stay correct. On 0.5.1, the release GMT depends on today, no result changes.
- 2489bc4: Calls that check their input first are faster. Each input is now parsed once, where before a function checked it and then parsed it again, or called another public function that did the same. No function, signature or result changes.

  - Two edge cases change, and only for an object whose getters return different values on each read. Interval functions read an interval's `start` and `end` once per call. `demurrageClock` reads each event's `.at` once per call. Plain strings and ordinary objects behave as before.

## 1.21.0

### Minor Changes

- 03aa25f: The core string validators now accept a value of any type. A value typed `unknown`, such as a function argument or the output of a schema check, needed a cast before you could ask whether it is valid. The functions already returned `false` for a value that is not a string, so for 26 of the 27 only the types change. Two rare type-level uses stop compiling, and **Breaking changes** covers both.

  One result changes: `isValidTimeZone` returned `true` for a `Temporal.ZonedDateTime` whose `toString` gives a zone id. It now returns `false` for every value that is not a string.

  - A value typed `unknown` needs no cast, and a `true` result narrows it to `string`. The three duration-unit predicates narrow it to their unit union.
  - A `string` argument stays `string` when the result is `false`.
  - A typed union such as `string | null` or `string | undefined` gets a plain `boolean` and is not narrowed. A `false` result does not show which part of the union the value is.
  - `values.filter(isValidDate)` on an `unknown[]` gives `string[]`.

  ```typescript
  import { isValidDate } from "@northguild/gmt";

  declare const input: unknown;
  if (isValidDate(input)) {
    input; // string
  }
  ```

  Two functions whose typed calls cannot fail now return a plain value. `getUnixNow()` returns `number`, so `addUnix(getUnixNow(), { years: 1 })` compiles with no null check, and `x12TimeCodeZone` returns `X12NamedZone` for an `X12ZoneTimeCode`. A value outside the parameter type, such as a `string` variable, a value typed `unknown` or a misspelt unit, still compiles and returns `number | null` or `X12NamedZone | null`. These overloads change only the types.

  The validator change covers 27 functions: `isValidDate`, `isValidDateTime`, `isValidTime`, `isValidYearMonth`, `isValidMonthDay`, `isValidCalendarDate`, `isValidIsoDateLike`, `isValidSqlDateTime`, `isValidDateDurationUnit`, `isValidDateTimeDurationUnit`, `isValidTimeDurationUnit`, `isValidZonedDateTime`, `isValidTimeZone`, `isValidCalendarZonedDateTime`, `isValidRfc2822DateTime`, `isValidRfc3339DateTime`, `isValidInstant`, `isValidInt64NanosecondDateTime`, `isValidInt64NanosecondInstant`, `isValidNanoPattern`, `isValidUtc`, `isValidHttpDate`, `isValidUtcTimestamp`, `isValidDuration`, `isValidUtcOffset`, `isValidEpcisEventTime` and `isValidEpcisTimeZoneOffset`.

  The clock functions no longer return a moment one millisecond early. After a test faked a clock set before 1970, the polyfill's next reading of the real clock could land one millisecond before `Date.now()`, so a test that then faked a 2027 clock could see the last millisecond of 2026. Every function that reads the clock now checks its reading against `Date.now()` and corrects a one-millisecond shortfall. A native `Temporal` and a fixed polyfill are not affected. The defect is filed as [tc39/proposal-temporal#3335](https://github.com/tc39/proposal-temporal/issues/3335).

  ### Breaking changes

  **1. `Parameters<typeof fn>` reads `unknown`.** TypeScript takes `Parameters<>` from the last overload, which now takes `unknown`. This applies to the 27 validators above, `getUnixNow` and `x12TimeCodeZone`. Name the parameter type yourself:

  ```typescript
  // 1.20: v is string
  const f = (v: Parameters<typeof isValidDate>[0]) => v.length;

  // 1.21: v is unknown, so v.length fails with TS18046. Name the type:
  const f = (v: string) => v.length;

  // The same for the other two:
  type UnixNowOptions = { epochUnit?: UnixUnit }; // was Parameters<typeof getUnixNow>[0]
  type ZoneCode = X12ZoneTimeCode; // was Parameters<typeof x12TimeCodeZone>[0]
  ```

  **2. A value typed `any` narrows to `string`.** A `true` result from one of the 24 string validators now narrows an `any` argument to `string`, as it narrows `unknown`. Code that then assigns it to a branded string type fails with TS2322. The three duration-unit predicates already narrowed `any`, so they do not change. Only a variable or parameter typed `any` narrows. A property of an `any` value, such as `JSON.parse(text).date` or `body.date`, does not, so most untyped data is unaffected.

  ```typescript
  type IsoDate = string & { readonly __brand: "IsoDate" };

  // 1.20: a stays any after the check, so this compiled
  function read(a: any): IsoDate | null {
    return isValidDate(a) ? a : null;
  }

  // 1.21: a is string after the check, so state the brand
  function read(a: any): IsoDate | null {
    return isValidDate(a) ? (a as IsoDate) : null;
  }
  ```
- e271bb0: Add a holiday rule engine in the new `@northguild/gmt/calendar/rules` subpath (Story CORE-54). The root and `@northguild/gmt/calendar` export it too. Most holidays are rules, not lists, so you describe a holiday once and get its date for any year. GMT ships no holiday list: you supply the rules.

  Six functions and three types:

  - `nthWeekdayOfMonth(year, month, weekday, n)` finds the third Monday or the last Sunday of a month. `n` is `1` to `5`, `-1` to `-5` or `"last"`.
  - `easterSunday(year, options?)` gives Easter Sunday. The `computus` option is `"gregorian"` (default) or `"julian"`, and a Julian date comes back as an ISO date.
  - `observedDate(isoDate, policy, calendar?)` moves a date that falls on a day off. `ObservancePolicy` is keyed by ISO weekday, and each shift is `"nextWorkingDay"`, `{ next: weekday }` or `{ previous: weekday }`. There is no default policy.
  - `holidayDates(rule, year, options?)` returns the dates of one `HolidayRule`. A rule is `fixed`, `calendarFixed` (such as 1 Shawwal in an Islamic calendar), `nthWeekday`, `easterRelative` or `dates`.
  - `buildBusinessCalendar(spec)` expands rules over a year range into the `BusinessCalendar` that `isBusinessDay` and `addBusinessDays` already take.
  - `isValidHolidayRule(rule)` is a type guard. It tells a rule that is wrong from a year in which the rule has no date. A `calendarFixed` day must be one its month has in some year, so Hebrew `M01` day 31 is not a rule. GMT reads each month's longest length from the calendar and keeps no table.

  ```typescript
  import { buildBusinessCalendar, easterSunday, nthWeekdayOfMonth, observedDate } from "@northguild/gmt/calendar/rules";

  nthWeekdayOfMonth(2026, 3, 7, "last"); // "2026-03-29"
  easterSunday(2024, { computus: "julian" }); // "2024-05-05"
  observedDate("2027-12-25", { 6: { previous: 5 }, 7: { next: 1 } }); // "2027-12-24"

  buildBusinessCalendar({
    timeZone: "UTC",
    weekend: [6, 7],
    rules: [
      { name: "Christmas", kind: "fixed", month: 12, day: 25, observed: { 6: "nextWorkingDay", 7: "nextWorkingDay" } },
      { name: "Second day", kind: "fixed", month: 12, day: 26, observed: { 6: "nextWorkingDay", 7: "nextWorkingDay" } },
    ],
    years: { from: 2021, to: 2021 },
  }); // { weekend: [6, 7], holidays: ["2021-12-27", "2021-12-28"], timeZone: "UTC" }
  ```

  A `"nextWorkingDay"` shift walks past the weekend, every holiday that does not walk and the walks of the rules above it. The days that close do not depend on the rule order; the order decides only which holiday takes which day. A moved holiday closes only the date it moved to; list the rule twice, once without `observed`, to close both. A date a year lacks, such as 29 February, is skipped and never clamped. Bad input gives `""` (the date functions), `[]` (`holidayDates`) or `null` (`buildBusinessCalendar`).

  The docs add the Holiday Rule Builder, Observance Comparator and Moving Feasts tools, and a section in the business calendars guide.
- 584594f: Add `parseHumanDuration` and `formatHumanDuration`, which read and write the duration strings people type, such as `2h 30m` and `3 days` (Story CORE-85). `parseHumanDuration` is in `@northguild/gmt/duration/parse` and `formatHumanDuration` is in `@northguild/gmt/duration/format`. The root and `@northguild/gmt/duration` export both.

  Config files and command-line flags hold `30s`, `2h 30m` or `7d`, not `PT30S` or `P7D`, and `parseDuration` reads ISO 8601 only. Each caller wrote a parser, and each one decided alone what `1m` means. These two functions use one grammar that is written out in full on the function page.

  ```typescript
  import { parseHumanDuration } from "@northguild/gmt/duration/parse";
  import { formatHumanDuration } from "@northguild/gmt/duration/format";

  parseHumanDuration("2h 30m"); // "PT2H30M"
  parseHumanDuration("3 days"); // "P3D"
  parseHumanDuration("1.5h"); // "PT1H30M"
  parseHumanDuration("1s 500ms"); // "PT1.5S"
  parseHumanDuration("1m"); // "PT1M" (a minute)
  parseHumanDuration("1mo"); // "P1M" (a month)
  parseHumanDuration("1.5h 30m"); // "" (a fraction only on the last unit)
  parseHumanDuration("P1M"); // "" (ISO 8601, so use parseDuration)

  formatHumanDuration("PT2H30M"); // "2h 30m"
  formatHumanDuration("PT90M"); // "90m"
  formatHumanDuration("PT1.5S"); // "1.5s"
  formatHumanDuration("-PT2H30M"); // "-2h 30m"
  ```

  - `m` is always a minute and `mo` always a month. Unit names are not case-sensitive, so `1M` is also a minute.
  - Units are kept as you wrote them: `3 days` is `P3D`, not `PT72H`. A day is not always 24 hours, so the function does not guess.
  - Write a unit at most once, largest first. A typo such as `2h 3h` or `30m 2h` returns `""`, so it is never summed.
  - A fraction is allowed only on hours, minutes or seconds, and only on the last unit. Temporal spreads it into smaller units. `ms` joins the seconds and takes no fraction.
  - Separate units with spaces, a comma, `and`, or nothing at all: `2h30m`. Only the plain space counts. A leading or trailing space, a tab or a no-break space returns `""`, so trim the input first.
  - `parseHumanDuration` returns `""` for anything outside the grammar. `formatHumanDuration` returns `""` for anything that is not an ISO 8601 duration. For a duration in the words of a locale, use `formatDuration`.
  - `parseHumanDuration(formatHumanDuration(d))` gives the same duration as `parseDuration(d)`, for every valid ISO 8601 duration `d`.

  No string is valid in both grammars, so to accept either form write `parseDuration(text) || parseHumanDuration(text)`.

  The docs add the Duration Parser Bench tool at `/tools/duration-parser-bench/` and a section in the durations guide.
- e05f791: Add 19 functions for a length of time counted from now (Story CORE-104): one year, one month or 90 days, given back as seconds, an epoch, an HTTP date or a UTC timestamp, and the seconds left until a stored time. The seconds in "one year" depend on today's date: 31536000 from 2026-06-15, 31622400 from 2027-06-15, because the second year holds 29 February 2028. A hand-written `31_536_000` is a day short in that case.

  ```typescript
  import { ttlFromNow, getUtcIn, formatHttpDateFromNow, secondsUntilRetryAfter } from "@northguild/gmt";

  ttlFromNow({ days: 90 });
  // { seconds: 7776000, milliseconds: 7776000000, epochSeconds: 1820836800,
  //   httpDate: "Mon, 13 Sep 2027 12:00:00 GMT", iso: "2027-09-13T12:00:00Z" }  (from 2027-06-15T12:00:00Z)
  getUtcIn({ months: 1 }); // "2027-07-15T12:00:00Z"
  formatHttpDateFromNow({ years: 1 }); // "Thu, 15 Jun 2028 12:00:00 GMT"
  secondsUntilRetryAfter("120"); // 120
  ```

  - **A length from now, one form per function:** `getUnixIn`, `getUnixAgo`, `getUtcIn`, `getUtcAgo`, `getDateIn`, `getDateAgo`, `getDateTimeIn`, `getDateTimeAgo`, `getTimeIn`, `getTimeAgo`, `getZonedIn` (zone first), `getZonedAgo`, `formatHttpDateFromNow`, `totalUnitsFromNow` and `ttlFromNow`. They take a unit object such as `{ days: 90 }`. A duration string, an empty object or a negative amount returns the sentinel, so `null` still means bad input only. The name gives the direction: a past `Expires` is `formatHttpDate(getUtcAgo({ days: 1 }))`.
  - **Counted in UTC.** Unix, UTC, HTTP-date and `ttlFromNow` results do not change with the server's time zone. `totalUnitsFromNow` takes a `timeZone` option for a wall-clock count, and `getZonedIn` and `getZonedAgo` count on the zone's wall clock. The plain functions start from the system zone, so `getDateIn({ days: 0 })` equals `getToday()`.
  - **`ttlFromNow` reads the clock once**, so `seconds`, `milliseconds`, `epochSeconds`, `httpDate` and `iso` name the same instant. If any form cannot be written (a result past year 9999, for example) the whole result is `null`.
  - **The reverse job:** `secondsUntilUnix`, `secondsUntilHttpDate` and `secondsUntilRetryAfter` return the whole seconds left, rounded up, and a negative number once the time has passed. `secondsUntilRetryAfter` takes either form of a `Retry-After` header. `spanSeconds` returns the signed, fractional seconds between two instants, like `spanMs` in another unit.
  - **No cap on a length.** A draft revision of RFC 6265 has browsers limit `Max-Age` and `Expires` to 400 days; applying that limit is the caller's choice.

  **Behaviour change:** near a clock change, in either direction, some results were wrong and are now right: `totalDuration`, `normalizeDuration`, `diffZoned`, `diffZonedAsDuration`, `intervalLengthZoned`, and, with a `timeZone`, `diffUnix`, `diffUnixAsDuration` and `intervalLengthUnix`. `formatRelativeZoned`, `formatRelativeUnix` and `formatRelativeUtc` change too. Where the Temporal specification has no value for the case (tc39/proposal-temporal [#3336](https://github.com/tc39/proposal-temporal/issues/3336), [#3311](https://github.com/tc39/proposal-temporal/issues/3311) and [#3310](https://github.com/tc39/proposal-temporal/issues/3310)), these functions now return the sentinel (`null` or `""`) instead of a number. For example, `totalDuration("-PT23H20M", "days", { relativeTo: "2024-03-11T02:30:00-04:00[America/New_York]" })` returned about `-1.0145` and now returns `null`. A caller that read that number now gets `null`, so check for it.
- c7a63b2: Add month-day values (`--12-25`, a month and a day with no year) and year-month values (`2026-10`, a year and a month with no day): 23 functions and two regexes (Story CORE-102). A birthday, an anniversary or a fixed holiday has no year, and a card expiry or a billing month has no day. Until now the only way to store them was to invent the missing part, which turns 29 February into 1 March and puts a made-up `-01` on every month.

  All 23 functions are in `plain/` and in the root. They return `""`, `false` or `null` for bad input and never throw.

  ```typescript
  import {
    parseMonthDay,
    parseMonthDayWithPattern,
    monthDayToDate,
    formatMonthDay,
  } from "@northguild/gmt";
  import { isValidYearMonth, addYearMonth, endOfYearMonth } from "@northguild/gmt";

  parseMonthDay("12-25"); // "--12-25"
  parseMonthDayWithPattern("25 décembre", "d MMMM", "fr"); // "--12-25"
  formatMonthDay("--12-25", "en-US", { month: "long", day: "numeric" }); // "December 25"
  monthDayToDate("--02-29", 2023); // "2023-02-28" (a common year clamps, as Temporal does)
  monthDayToDate("--02-29", 2024); // "2024-02-29"

  isValidYearMonth("2026-10"); // true
  addYearMonth("2026-12", { months: 1 }); // "2027-01"
  endOfYearMonth("2024-02"); // "2024-02-29"
  ```

  - **Month-day:** `isValidMonthDay`, `parseMonthDay`, `parseMonthDayFromDate`, `parseMonthDayFromDateTime`, `parseMonthDayWithPattern`, `formatMonthDay`, `compareMonthDays`, `areMonthDaysEqual`, `monthDayToDate`. `parseMonthDay` accepts `--MM-DD` and `MM-DD` and always writes `--MM-DD`. `--02-29` is valid; `--02-30` is not.
  - **Year-month:** `isValidYearMonth`, `parseYearMonth`, `parseYearMonthFromDate`, `parseYearMonthFromDateTime`, `parseYearMonthWithPattern`, `formatYearMonth`, `compareYearMonths`, `areYearMonthsEqual`, `addYearMonth`, `subtractYearMonth`, `diffYearMonth`, `startOfYearMonth`, `endOfYearMonth`, `getDaysInYearMonth`. They accept `YYYY-MM` and `±YYYYYY-MM`. `addYearMonth` and `subtractYearMonth` take `years` and `months` only.
  - **Regexes:** `plainMonthDay` and `plainYearMonth` in `@northguild/gmt/regex`.
  - `isValidDate("2026-10")` and `parseDateWithPattern("10/2026", "MM/yyyy")` still return `false` and `""`. Use the year-month functions for those strings.
  - `formatMonthDay` and `formatYearMonth` drop a field the value does not have, as `formatDate` does with a time field, and return `""` for a `timeStyle` or a calendar other than `gregory` or `iso8601`. A `dateStyle` takes its widths from the locale's own date pattern, as ECMA-402 says, so the output is what native `toLocaleString` prints in Chromium and Safari, on the polyfill too: `formatMonthDay("--12-25", "de-DE", { dateStyle: "medium" })` is `"25.12."`.
  - `[u-ca=ISO8601]` in upper case now parses in both new readers on the polyfill, as it does on native Temporal.

  Fixed: `parseDateWithPattern` and `parseDateTimeWithPattern` now read a month name written in a sentence, so `parseDateWithPattern("15 марта 2024", "d MMMM yyyy", "ru")` returns `"2024-03-15"` instead of `""`. A pattern may use `L`–`LLLL` for the stand-alone name, and `M`–`MMMM` match either form when the name is unambiguous.
- 6ed1a08: Add recurrence rules and cron lines in a zone, in the new `@northguild/gmt/recurrence` subpath. The root exports it too. A schedule such as "every weekday at 02:30" is written in local time, so a daylight-saving change can leave an occurrence with a time that does not exist or that happens twice. GMT expands the schedule into instants and marks every occurrence a change touched.

  Four functions and the types they use (`RecurrenceRule`, `CronExpression`, `OccurrenceWindow`, `RecurrenceOccurrence`, `CronRun`):

  - `parseRecurrenceRule(value)` reads an RFC 5545 `RRULE` value, all 14 parts, with the rule's validity checks. It returns `null` for anything else, including `EXRULE`, `RSCALE` and `SKIP`.
  - `expandRecurrence(rule, start, timeZone, window, options?)` gives the occurrences as instants, with `RDATE` and `EXDATE` lists. `disambiguation` is `"compatible"` (default, the RFC's reading), `"earlier"`, `"later"` or `"reject"`. Each row carries its `classification` plus the `earlier` and `later` instants.
  - `parseCronExpression(value)` reads five crontab fields, with ranges, lists, `/step`, month and weekday names, `7` as Sunday and the nicknames `@hourly` to `@annually`. It returns `null` for a seconds field, `@reboot` and the `L`, `W`, `#` and `?` tokens.
  - `cronRuns(expression, timeZone, window, policy)` gives the runs. There is no default policy, because real cron daemons disagree. `"crontabMatch"` never runs a time that does not exist and runs a repeated time twice. `"daemonCatchUp"` runs a fixed-time job from a skipped interval once, at the change, when the gap is under 3 hours, and a job in a repeated interval only once when the overlap is 3 hours or less, as cronie's daemon does.

  The window is `{ start, end }` (half-open) or `{ after, count }` with a count of 1 to 10,000. Bad input gives `null` from the parsers and `[]` from the other two. A start, `RDATE` or `EXDATE` with a bracketed annotation such as `[Europe/Paris]` is bad input, because a call has one zone. `[]` also comes back for a cron line that never matches, a window of more than 10,000 rows, and `"reject"` when the start, a wall-time `RDATE` or `EXDATE`, or a returned row is not unique.

  ```typescript
  import { cronRuns, expandRecurrence, parseCronExpression, parseRecurrenceRule } from "@northguild/gmt/recurrence";

  expandRecurrence(parseRecurrenceRule("FREQ=DAILY;COUNT=3"), "2024-03-09T02:30:00", "America/New_York", {
    after: "2024-03-08T00:00:00Z",
    count: 3,
  }).map((row) => [row.instant, row.classification]);
  // [["2024-03-09T07:30:00Z", "unique"], ["2024-03-10T07:30:00Z", "nonexistent"], ["2024-03-11T06:30:00Z", "unique"]]

  cronRuns(
    parseCronExpression("30 2 * * *"),
    "America/New_York",
    { start: "2024-03-09T00:00:00Z", end: "2024-03-12T00:00:00Z" },
    "daemonCatchUp",
  ).map((run) => run.instant);
  // ["2024-03-09T07:30:00Z", "2024-03-10T07:00:00Z", "2024-03-11T06:30:00Z"]
  ```

  `DTSTART` is always the first occurrence. A `{ after, count }` window for a rule with fewer than `count` occurrences returns the ones it has. A rule that never matches again, such as February 30, gives DTSTART alone. A rare rule, such as a leap day or a Friday the 13th, still fills a count of 10,000. `UNTIL` must be a UTC date-time with a capital `T` and `Z`. When a cron line restricts both the day of month and the day of week, a day that matches either one runs. The root bundle grows by about 27 KB.

  The docs add the Cron in a Zone tool and a recurrence and cron guide.
- 9cf156d: Add `parseSqlOffsetDateTime` and `isValidSqlOffsetDateTime`, which read the timestamp-with-time-zone text a database prints, and the `sqlOffsetDateTime` regex they match. PostgreSQL `timestamptz` prints `2024-03-15 14:30:00+00`, and SQL Server `datetimeoffset` prints `2007-05-08 12:35:29.1234567 +12:15`. Neither is the RFC 3339 form the library's other readers take: PostgreSQL may print an hour-only offset (`+00`), and SQL Server puts a space before the offset. Until now no function in the library read them.

  `parseSqlOffsetDateTime` returns an ISO 8601 date-time that keeps the offset, or `""` when the text is not a SQL offset timestamp. `isValidSqlOffsetDateTime` returns `true` for the same text. It accepts a value of any type, and a `true` result narrows it to `string`. A date that does not exist, such as 30 February, is rejected by both.

  ```typescript
  import { parseSqlOffsetDateTime } from "@northguild/gmt/instant/parse";
  import { isValidSqlOffsetDateTime } from "@northguild/gmt/instant/validate";

  parseSqlOffsetDateTime("2024-03-15 14:30:00-08"); // "2024-03-15T14:30:00-08:00"
  parseSqlOffsetDateTime("2007-05-08 12:35:29.1234567 +12:15"); // "2007-05-08T12:35:29.1234567+12:15"
  parseSqlOffsetDateTime("2024-03-15 14:30:00"); // "" (no offset: use parseSqlDateTime)

  isValidSqlOffsetDateTime("2024-03-15 14:30:00+00"); // true
  isValidSqlOffsetDateTime("2024-02-30 00:00:00+00"); // false
  ```

  The result keeps the offset the database printed, so pass it to `toOffsetInstant` to get the instant. To write a value for a database, use `fromOffsetInstant` or `formatRfc3339`: every major database reads that ISO 8601 form.

  - The new subpath `@northguild/gmt/instant/parse` holds `parseSqlOffsetDateTime`. The root export has it too.
  - `convertUnixToPlainDate`, `convertUnixToPlainDateTime` and `convertUnixToPlainTime` now name their first parameter `value`, as `convertUnixToUtc` and `convertUnixToZoned` do. It was `unix`. No call changes, but your editor's hover text and the API reference show the new name.
- 5dac948: Read the time out of a UUID, ULID, MongoDB ObjectId, Snowflake or KSUID, and bridge Parquet `INT96`, Arrow and protobuf timestamps (Story CORE-56). Seven functions are in the new `@northguild/gmt/precision/identifiers` subpath, ten converters join the foreign-epoch bridges in `@northguild/gmt/precision/convert`, and two guards join `@northguild/gmt/precision/validate`. The root and `@northguild/gmt/precision` export them too.

  Many identifiers are timestamps. Each has its own epoch and width, so code that decodes them by hand often reads the wrong date. GMT decodes IDs and generates none.

  ```typescript
  import {
    fromUuidTimestamp,
    fromSnowflake,
    uuidV7TimestampPrefix,
  } from "@northguild/gmt/precision/identifiers";

  fromUuidTimestamp("017F22E2-79B0-7CC3-98C4-DC0C0C07398F"); // "2022-02-22T19:22:22Z"
  fromUuidTimestamp("f81d4fae-7dec-41d0-a765-00a0c91e6bf6"); // "" (version 4 carries no time)
  fromSnowflake("175928847299117063", { epochMs: 1420070400000, shift: 22 });
  // "2016-04-30T11:18:25.796Z"
  uuidV7TimestampPrefix("2024-01-01T00:00:00Z"); // "018cc251-f400"
  ```

  - `fromUuidTimestamp` reads versions 1, 6 and 7 and returns `""` for any other. Versions 1 and 6 keep their 100 ns ticks, and version 7 gives milliseconds. `uuidV7TimestampPrefix` and `ulidTimestampPrefix` give the start of an ID for a range scan.
  - `fromUlid`, `fromObjectId` and `fromKsuid` return `""` for text that is not an ID. They accept only the exact form, so a ULID with an `I`, `L`, `O` or `U` is rejected and a KSUID is case-sensitive.
  - `fromSnowflake` takes the layout as a required argument (`SnowflakeLayout`), because one ID read with another system's epoch gives a plausible wrong date. It takes a `bigint` or a string and never a `number`.
  - `toParquetInt96` / `fromParquetInt96`, `toArrowTimestamp` / `fromArrowTimestamp`, `toArrowLocalTimestamp` / `fromArrowLocalTimestamp`, `toProtoTimestamp` / `fromProtoTimestamp` and `toProtoDuration` / `fromProtoDuration` convert both ways. An Arrow column without a timezone holds wall-clock time, so `fromArrowLocalTimestamp` returns a plain date-time and not an instant.
  - An `int64` of nanoseconds holds only 1677 to 2262, so `toArrowTimestamp` gives `0n` past either end. `isValidInt64NanosecondInstant` and `isValidInt64NanosecondDateTime` tell that `0n` apart from the epoch. A protobuf `Timestamp` counts `nanos` forward from `seconds`, so `-0.5 s` before the epoch is `{ seconds: -1n, nanos: 500000000 }`.

  The docs add the ID Timestamp Decoder at `/tools/id-timestamp-decoder/`, the Column Timestamp Bridge at `/tools/column-timestamp-bridge/`, a time-ordered identifiers guide and three scenarios.

### Patch Changes

- 7ef1197: Fix `formatZonedRange` losing the zone name you asked for on Chrome, Node and Safari. With `timeZoneName: "long"` or `"longGeneric"` the range printed a short name (`EST`, `ET`), and with `"shortOffset"` or `"longOffset"` it printed no zone at all. A range now keeps the requested style, as Firefox does: `10:00 AM - 12:00 PM Eastern Standard Time`, `... GMT-5`, `... GMT-05:00`. The cause is an ICU bug (ICU-20548) that cuts the zone width from ranges; GMT checks for it once per style and only repairs on an engine that has it. Output with no `timeZoneName`, or with `short` or `shortGeneric`, is unchanged.

  Also fix `formatZonedRange` on Firefox when `dayPeriod` and `timeZoneName` are both set and `hourCycle` and `hour12` are not: the range printed `10 AM GMT-5 - 12 PM GMT-5` instead of the flexible day periods `10 in the morning GMT-5 - 12 noon GMT-5` that a single `formatZoned` call gives. GMT checks for it once and only repairs on an engine that has it.
- 36b0a31: Islamic calendar dates before the Hijra (622 CE) read and compute correctly in WebKit (Safari). WebKit prints such a date as a positive year in a second era and the polyfill takes the year as printed, so `calendarDate` fields were wrong and `diffDateAsDuration`, `addDate` and the other date arithmetic across that epoch in `islamic-civil`, `islamic-tbla` or `islamic-umalqura` never returned. GMT now reads the era, corrects the year and runs the specification's arithmetic itself for those years. Output is unchanged on every other engine (temporalCompat workaround D18).
- b1cf491: Each package's npm description and keywords now say what it does. `@northguild/gmt` names time zones, DST, business days and ISO 8601. Each lint package says it bans the `Date` object and points to the `@northguild/gmt` replacement.

  The `getTimezoneOffset()` lint message in all three lint packages now names `getTimeZoneOffset(timeZone, instant)` from `@northguild/gmt`, instead of "zoned methods".

  The `no-date-library-imports` message in all three lint packages now names the banned library and links its migration guide on northguild.dev, which maps that library's calls to their `@northguild/gmt` replacements. Moment.js, Day.js, Luxon and date-fns each get their own guide; `spacetime` links the list of guides.

  All three lint packages now also ban `@date-fns/tz`, the time zone package for date-fns v4. The Biome plugin now bans the same packages as the other two, and no longer flags names outside that list such as `moment-tz` or `luxon-timezone`.
- fa0fd00: Fix `diffZoned`, `diffZonedAsDuration` and `intervalLengthZoned` returning `null` for a calendar unit between two names of one time zone, such as `UTC` and `Etc/UTC` or `Asia/Kolkata` and `Asia/Calcutta`, when GMT runs on the polyfill in WebKit. The polyfill finds a zone name's primary form through `Intl.DateTimeFormat`, which JavaScriptCore returns as written, so it took the two names for two zones. GMT checks for this once. Where the check fails:

  - `Etc/UTC`, `Etc/GMT` and `GMT` count as `UTC`, as ECMA-402 requires. This works in every WebKit, Safari 27 included.
  - For any other pair, GMT asks the browser's own `Temporal`. This works in WebKit builds that ship `Temporal`, such as Playwright WebKit 26.6. Safari 27 has no `Temporal`, and no other browser API there names a zone's primary form, so in Safari 27 a pair such as `Asia/Kolkata` and `Asia/Calcutta` still counts as two zones.

  On Chrome, Firefox and Node nothing changes.
- b1cf491: `areZonedEqual` now compares the instant, the time zone and the calendar, as Temporal's `ZonedDateTime.prototype.equals` does, instead of the wall-clock fields and the zone name. Two readings of a repeated wall clock, such as `02:30+02:00` and `02:30+01:00` in Europe/Berlin on 2024-10-27, are an hour apart and no longer compare equal. Two names for one time zone, such as `UTC` and `Etc/UTC`, now compare equal on every host, and so do IANA link names such as `Europe/Kiev` and `Europe/Kyiv` wherever the host resolves them (Safari 27 without `Temporal` keeps two such names as written). `areZonedEqualBy`, `mapZonedDatesInRange` and `formatZonedRange` treat two names for one time zone as the same zone too, so a range or comparison that used to return the empty result or compare by clock label now works.

  `diffZoned` and `diffZonedAsDuration` do the same: between two names of one time zone they accept a calendar unit and round by months as they do within one name, so `2024-01-31T00:00:00+00:00[UTC]` to `2024-02-29T12:00:00+00:00[Etc/UTC]` rounds up to `P2M` and truncates to `P1M`. The same holds for `intervalLengthZoned`.

## 1.20.0

### Minor Changes

- 8871bc6: Add `classifyStoredZoned`, which says why a stored zoned time no longer resolves (Story CORE-83). It is in the new `@northguild/gmt/zoned/classify` subpath, and the root and `@northguild/gmt/zoned` export it too.
  
  Apps store a future event as an RFC 9557 string with both an offset and a zone, such as `2016-12-01T09:00:00+02:00[Europe/Istanbul]`. When the zone's rules change after the string is written, the offset and the zone can disagree, or the local time can land in a new gap or overlap. `toOffsetInstant` returns `null` for such a string and does not say why. `classifyStoredZoned` names the cause and returns every reading, so your code chooses one.
  
  ```typescript
  import { classifyStoredZoned } from "@northguild/gmt/zoned/classify";
  
  classifyStoredZoned("2016-12-01T09:00:00+02:00[Europe/Istanbul]");
  // { kind: "offsetMismatch", storedOffset: "+02:00", zoneOffset: "+03:00",
  //   atStoredOffset: "2016-12-01T07:00:00Z", atZoneOffset: "2016-12-01T06:00:00Z" }
  
  classifyStoredZoned("2026-03-29T01:30:00+00:00[Europe/London]");
  // { kind: "nonexistent", earlier: "2026-03-29T00:30:00Z",
  //   later: "2026-03-29T01:30:00Z", atStoredOffset: "2026-03-29T01:30:00Z" }
  
  classifyStoredZoned("2026-03-29T01:30:00[Europe/London]"); // null (no offset)
  ```
  
  The result has one of five kinds: `valid`, `validInOverlap`, `offsetMismatch`, `ambiguous` and `nonexistent`. Every kind carries `atStoredOffset`, the instant that Temporal's `offset: "use"` gives. From the returned fields you can reproduce each of Temporal's four `offset` options. The function returns `null` for a string that lacks an offset or a zone, names an unknown zone, or uses a calendar other than `iso8601`.
  
  The answer depends on the time zone rules of the host, so the same string can be `valid` on one runtime and `offsetMismatch` on another. On Node, `process.versions.tz` names the tzdb release. A string ending in `Z` before the zone is always `valid`, as the Temporal specification reads it.
  
  The `StoredZonedClassification` type is exported from `@northguild/gmt`. The docs add the Stored Time Audit tool at `/tools/stored-time-audit/` and a section in the offset-instants guide.
- f939505: Add the `timescale/` namespace for leap seconds and TAI, and the `gnss/` namespace for the time scales of six satellite navigation systems (Stories MAR-16 and SPA-48). `getFiscalPeriod` and `getQuarter` now take the 53rd-week placement and the fiscal year label from the caller. Three changes break existing code, and **Breaking changes** covers each: `isLeapSecond` in `plain/` is renamed `hasSecond60`, a fiscal calendar needs two new fields, and the hours-of-work functions move from `@northguild/gmt/duty` to `@northguild/gmt/workforce`.
  
  UTC has leap seconds. TAI and most satellite time scales do not. So the offset between UTC and a satellite clock is not a constant: it grew by one second with each of the 27 leap seconds inserted since 1972. A receiver's week number also wraps, so one week number names several dates decades apart. The new functions take every offset from the IERS leap-second table built into GMT, never from a literal.
  
  ```typescript
  import {
    fromTAI,
    gnssToUtc,
    gnssWeekToUtc,
    isLeapSecond,
    leapSecondsBetween,
    nextLeapSecond,
    rinexWeekToUtc,
    taiMinusUtc,
    toTAI,
    utcToGnss,
    utcToGnssWeek,
    utcToRinexWeek,
  } from "@northguild/gmt";
  
  // The leap-second table.
  taiMinusUtc("2024-01-01T00:00:00Z"); // 37
  taiMinusUtc("2016-01-01T00:00:00Z"); // 36
  taiMinusUtc("1971-01-01T00:00:00Z"); // null (before 1972)
  leapSecondsBetween("2000-01-01T00:00:00Z", "2024-01-01T00:00:00Z"); // 5
  nextLeapSecond("2016-01-01T00:00:00Z"); // "2016-12-31T23:59:60Z"
  nextLeapSecond("2024-01-01T00:00:00Z"); // "" (there are no more)
  isLeapSecond("2016-12-31T23:59:60Z"); // true
  isLeapSecond("2024-12-31T23:59:60Z"); // false (well-formed, but no leap second that day)
  
  // TAI.
  toTAI("2026-01-01T00:00:00Z"); // "2026-01-01T00:00:37 TAI"
  toTAI("2016-12-31T23:59:60.5Z"); // "2017-01-01T00:00:36.5 TAI"
  fromTAI("2017-01-01T00:00:36 TAI"); // "2016-12-31T23:59:60Z"
  
  // Six satellite time scales, one pair of functions for all of them.
  utcToGnss("GPS", "1980-01-06T00:00:00Z"); // "1980-01-06T00:00:00 GPS" (0 s at the GPS epoch)
  utcToGnss("GPS", "2024-01-01T00:00:00Z"); // "2024-01-01T00:00:18 GPS"
  utcToGnss("BDT", "2024-01-01T00:00:00Z"); // "2024-01-01T00:00:04 BDT"
  utcToGnss("GAL", "1999-08-22T00:00:00Z"); // "1999-08-22T00:00:13 GAL"
  utcToGnss("GLO", "2016-12-31T23:59:60Z"); // "2016-12-31T23:59:60 GLO" (UTC's own clock)
  gnssToUtc("GPS", "2017-01-01T00:00:17 GPS"); // "2016-12-31T23:59:60Z"
  
  // A broadcast week: name the counter and the era.
  gnssWeekToUtc("GPS-LNAV", 100, 0, 0); // "1981-12-05T23:59:59Z"
  gnssWeekToUtc("GPS-LNAV", 100, 0, 1); // "2001-07-21T23:59:47Z" (era 1: 1024 GPS weeks later)
  gnssWeekToUtc("GPS-LNAV", 1020, 0, { notBefore: "2019-04-07T00:00:00Z" }); // "2038-10-23T23:59:42Z"
  utcToGnssWeek("GPS-LNAV", "2019-04-07T00:00:00Z"); // { week: 0, timeOfWeekSeconds: 18, era: 2 }
  utcToGnssWeek("GAL", "2019-04-07T00:00:00Z"); // { week: 1024, timeOfWeekSeconds: 18, era: 0 }
  
  // A RINEX navigation-file week never wraps.
  rinexWeekToUtc("IRN", 2295, 86418); // "2024-01-01T00:00:00Z"
  utcToRinexWeek("BDT", "2021-07-05T21:59:56Z"); // { week: 809, timeOfWeekSeconds: 165600 }
  ```
  
  - **`timescale/` holds the IERS leap-second table as a closed record.** The table runs to the last insertion, 2016-12-31, and is current through IERS Bulletin C 72 (6 July 2026). The CGPM decided in 2026 that UTC becomes continuous on 20 May 2027, so TAI − UTC stays 37 s for every later date. No function takes a table argument. A weekly check in this repository compares the table with the IERS file.
  - **`taiMinusUtc`, `leapSecondsBetween` and `nextLeapSecond` read the table.** Before 1972-01-01, TAI − UTC was fractional, so each returns the sentinel there instead of a whole number. `leapSecondsBetween` is signed, and counts a leap second when its second starts, at `23:59:60.000`, inside `[start, end)`.
  - **`isLeapSecond` is a table lookup.** It is true for the 27 inserted seconds only, in any offset spelling. A smeared clock never reads `23:59:60`, so GMT cannot detect smearing. For the syntax test alone, use `hasSecond60`.
  - **The `timescale/` and `gnss/` functions accept a listed second 60.** `"2016-12-31T23:59:60Z"` is a real instant to them, and a second 60 on any other day returns the sentinel. Every other GMT function still rejects a second of 60.
  - **`toTAI` and `fromTAI` convert between UTC and a TAI string**, `YYYY-MM-DDTHH:MM:SS[.fraction] TAI`. The token is the FITS 4.0 time-scale name.
  - **`gnss/` treats six systems as peers:** GPS, Galileo, BeiDou, QZSS, GLONASS and NavIC, named by their RINEX 4.02 time-system tokens `GPS`, `GAL`, `BDT`, `QZS`, `GLO` and `IRN`. No system is a default, and none has functions of its own.
  - **`utcToGnss` and `gnssToUtc` convert between UTC and a system's time-scale string**, such as `"2024-01-01T00:00:18 GPS"`. GPS, Galileo, QZSS and NavIC time run 19 s behind TAI, and BeiDou time 33 s. `GLO` is GLONASS time as RINEX reports it: UTC's own hours, leap seconds included, not UTC + 3 h. Each system returns the sentinel before its own epoch. The offsets are nominal: the nanosecond corrections a satellite broadcasts are not applied.
  - **`gnssWeekToUtc` and `utcToGnssWeek` read a broadcast week by its counter.** Each `GnssWeekCounter` has one modulus. `"GPS-LNAV"`, `"QZS-LNAV"` and `"IRN-LNAV"` wrap every 1024 weeks, `"GAL"` every 4096, and `"GPS-CNAV"`, `"QZS-CNAV"`, `"BDT"` and `"IRN-L1NV"` every 8192. GLONASS has no week counter.
  - **`rolloverEra` is required**, because a week number alone cannot say which pass of the counter it belongs to. Pass an integer era for stored data. Pass `"rolling"` for live receiver output: it picks the era within half a counter period of today, so it reads the clock. Pass `{ notBefore }` to take the earliest match at or after an instant you state, such as a receiver's firmware build date. It gives the same answer in any year.
  - **`rinexWeekToUtc` and `utcToRinexWeek` read the week of a RINEX navigation record.** That week is a continuous count that never wraps, from 1980 for GPS, Galileo, QZSS and NavIC, and from 2006 for BeiDou, so it has no era. A RINEX NavIC week read as a broadcast NavIC week is 1024 weeks off, which is why the two kinds of week have separate functions.
  - Also exported: the `GnssSystem`, `GnssWeekCounter`, `RolloverEra`, `GnssWeek`, `RinexWeekSystem` and `RinexWeek` types, and the `@northguild/gmt/timescale`, `/timescale/calculate`, `/timescale/convert`, `/timescale/validate`, `@northguild/gmt/gnss` and `/gnss/convert` subpaths.
  
  **Fiscal calendars.** IFRS 18 ¶29 (formerly IAS 1 ¶37) does not preclude a reporting period of 52 weeks, and no international standard says where a 53rd week goes or which calendar year names the fiscal year. Published calendars disagree on both. The NRF 4-5-4 calendar (US) adds the week to the last period and names the year by the year it starts in. The ONS retail trading periods (UK) add it to the first period and name the year by the calendar year that holds most of it. IFRS 18 ¶27(c) (formerly IAS 1 ¶51(c)) lets a reporting period be identified by the date it ends. IFRS 18 replaces IAS 1 for reporting periods beginning on or after 2027-01-01. So the caller now states both choices, and there is no default.
  
  ```typescript
  import { getFiscalPeriod, getQuarter, isValidFiscalCalendar } from "@northguild/gmt";
  
  const ons = { pattern: "4-4-5", yearEndsOn: "2022-12-31", extraWeek: "firstPeriod", yearLabel: "majorityYear" } as const;
  getFiscalPeriod("2024-12-29", ons); // { year: 2025, period: 1, week: 1 } (ONS 2025 opens in December 2024)
  getFiscalPeriod("2025-02-01", ons); // { year: 2025, period: 1, week: 5 } (a five-week January)
  
  const nrf = { pattern: "4-5-4", yearEndsOn: "2026-01-31", extraWeek: "lastPeriod", yearLabel: "endYear" } as const;
  getFiscalPeriod("2024-01-28", nrf); // { year: 2024, period: 12, week: 53 } (week 53, named by the year it ends in)
  
  getQuarter("2023-10-15", { fiscalYearStartMonth: 7, yearLabel: "majorityYear" }); // { year: 2023, quarter: 2 }
  isValidFiscalCalendar({ pattern: "4-5-4", yearEndsOn: "2026-01-31" }); // false (no extraWeek or yearLabel)
  ```
  
  - **`extraWeek` is the period a 53rd week is added to:** `"firstPeriod"` or `"lastPeriod"`. It has no effect in a 52-week year.
  - **`yearLabel` names the fiscal year:** `"startYear"`, `"endYear"` or `"majorityYear"`, the calendar year holding the most of its days. It is a field of `FiscalCalendar` and an option of `getQuarter`. When two calendar years hold 182 days each, `"majorityYear"` gives the end year, because IFRS 18 ¶27(c) (formerly IAS 1 ¶51(c)) lets a period be identified by its end date. For `getQuarter`, start months 1 to 7 put the most days in the start year and 8 to 12 in the end year, so a month-based fiscal year never ties.
  - **`year` is still not a unique key for every year end.** A 364- or 371-day year drifts against the calendar, so each label rule has a few year ends where two fiscal years share a label. The JSDoc lists them. If your year end is one of them, key on the fiscal year's start date.
  - **New validators.** `isValidFiscalCalendar` checks a whole calendar, so you can tell a bad calendar from a date `getFiscalPeriod` cannot place. `isValidFiscalExtraWeek` and `isValidFiscalYearLabel` narrow a string read from configuration.
  - **Fix: `getFiscalPeriod` returns a value for every date Temporal accepts.** 1.19 returned `null` near Temporal's first and last dates when the fiscal year ran past that limit. `getFiscalPeriod("-271821-04-19", { pattern: "4-5-4", yearEndsOn: "2026-01-31", extraWeek: "lastPeriod", yearLabel: "startYear" })` now returns `{ year: -271821, period: 3, week: 12 }`.
  - **Fix: an array is not a fiscal calendar.** 1.19 read an array with `pattern` and `yearEndsOn` set as properties as a calendar. `getFiscalPeriod` now returns `null` for any array, and `isValidFiscalCalendar` returns `false`, as `isValidBusinessCalendar` does.
  - Also exported: the `FiscalExtraWeek` and `FiscalYearLabel` types.
  
  **Other changes.**
  
  - **The pattern parsers read names in `"en"` when no locale is given**, not `"en-US"`. This covers `parseDateWithPattern`, `parseDateTimeWithPattern` and `parseTimeWithPattern`. CLDR gives `"en"` the same month, weekday, era and AM/PM names as `"en-US"`, so every result is unchanged.
  - **The NRF 4-5-4 calendar is described as one published example (US), not the retail standard.** The JSDoc quotes NRF's current wording: a 53rd week is added when "there are four or more days left in January".
  - **`isBusinessDay`'s fixed Monday-to-Friday week is described correctly.** ISO 8601 defines no weekend. Saturday and Sunday off is CLDR's world default.
  - **The JSDoc examples use zones and locales from several countries**, such as London, Tokyo, Sydney, São Paulo, Johannesburg and Kolkata. Only the zone and its offset changed in each example, and every changed result was run again.
  - **Each industry layer has its own TanStack Intent skill:** `gmt-gnss`, `gmt-transport`, `gmt-intermodal` and `gmt-workforce`. Their functions have moved out of the topic skills, so `gmt-integration`, `gmt-timezone`, `gmt-arithmetic` and `gmt-basics` now cover Core alone. `timescale/` is Core, so its leap-second table stays in `gmt-integration`. If you installed a skill with `--map`, map the new industry skills you need.
  - **The notes for readers moving from date-fns are corrected.** date-fns numbers Sunday 0, so `nextDay(value, 0)` becomes `nextWeekday(value, 7)`, and `previousDay` maps the same way. date-fns starts a week on Sunday by default, so `isSameWeek(a, b)` becomes `areDatesEqualBy(a, b, "week", { weekStartsOn: "sunday" })`. Rules that cited another library now cite ECMA-402, UTS #35 or Temporal.
  
  ### Breaking changes
  
  **1. `isLeapSecond` in `plain/` is renamed `hasSecond60`.** The name `isLeapSecond` now belongs to the table lookup in `timescale/`. An import from `@northguild/gmt/plain` or `@northguild/gmt/plain/validate` fails to compile. An import from `@northguild/gmt` still compiles and now runs the lookup, so its result can change with no type error:
  
  | Call | 1.19 | 1.20 |
  | --- | --- | --- |
  | `isLeapSecond("2024-06-15T12:34:60Z")` | `true` | `false` (no leap second can occur at 12:34) |
  | `isLeapSecond("2024-12-31T23:59:60Z")` | `true` | `false` (no leap second that day) |
  | `isLeapSecond("23:59:60")` | `true` | `false` (not an instant) |
  | `isLeapSecond("2016-12-31T23:59:60Z")` | `true` | `true` |
  
  ```typescript
  // 1.19: the syntax test
  import { isLeapSecond } from "@northguild/gmt/plain/validate";
  isLeapSecond("2024-06-15T12:34:60Z"); // true
  
  // 1.20: the same test, renamed
  import { hasSecond60 } from "@northguild/gmt/plain/validate";
  hasSecond60("2024-06-15T12:34:60Z"); // true
  
  // 1.20: whether a leap second was inserted
  import { isLeapSecond } from "@northguild/gmt/timescale";
  isLeapSecond("2024-06-15T12:34:60Z"); // false
  isLeapSecond("2016-12-31T23:59:60Z"); // true
  ```
  
  Migration: to keep the 1.19 result, rename the call and its import to `hasSecond60`. Its arguments and results are the same. To ask whether a second 60 is a real leap second, use `isLeapSecond`.
  
  **2. A fiscal calendar needs `extraWeek` and `yearLabel`, and fiscal `getQuarter` options need `yearLabel`.**
  
  | Call that compiled in 1.19 | 1.20 | Migration |
  | --- | --- | --- |
  | `getFiscalPeriod(value, { pattern, yearEndsOn })` | a type error, and `null` at run time | add `extraWeek: "lastPeriod", yearLabel: "startYear"` |
  | `getQuarter(value, { fiscalYearStartMonth })` | a type error, and `null` at run time | add `yearLabel: "startYear"` |
  | `getQuarter(value, {})` | a type error, and `null` at run time | drop the options to get calendar quarters |
  
  ```typescript
  // 1.19
  getFiscalPeriod("2024-01-28", { pattern: "4-5-4", yearEndsOn: "2026-01-31" }); // { year: 2023, period: 12, week: 53 }
  // 1.20, the same result
  getFiscalPeriod("2024-01-28", { pattern: "4-5-4", yearEndsOn: "2026-01-31", extraWeek: "lastPeriod", yearLabel: "startYear" }); // { year: 2023, period: 12, week: 53 }
  
  // 1.19
  getQuarter("2024-03-31", { fiscalYearStartMonth: 4 }); // { year: 2023, quarter: 4 }
  // 1.20, the same result
  getQuarter("2024-03-31", { fiscalYearStartMonth: 4, yearLabel: "startYear" }); // { year: 2023, quarter: 4 }
  ```
  
  Migration: each migration in the table gives exactly the 1.19 result. `fiscalYearStartMonth` no longer defaults to `1`. If you added one to `year` to label a fiscal year by the year it ends in, pass `yearLabel: "endYear"` and remove the `+ 1`. `getQuarter` with no options still returns calendar quarters.
  
  **3. The hours-of-work functions move to `@northguild/gmt/workforce`.** Hours-of-work rules serve drivers, seafarers, rail crew, flight crew and resident doctors alike, so they sit in a workforce layer of their own. The `/duty` subpaths are removed, and no alias is kept.
  
  | 1.19 | 1.20 |
  | --- | --- |
  | `@northguild/gmt/duty` | `@northguild/gmt/workforce` |
  | `@northguild/gmt/duty/calculate` | `@northguild/gmt/workforce/calculate` |
  | `@northguild/gmt/duty/validate` | `@northguild/gmt/workforce/validate` |
  
  ```typescript
  // 1.19
  import { evaluateDutyLog } from "@northguild/gmt/duty";
  import { isValidDutyLog } from "@northguild/gmt/duty/validate";
  
  // 1.20
  import { evaluateDutyLog } from "@northguild/gmt/workforce";
  import { isValidDutyLog } from "@northguild/gmt/workforce/validate";
  ```
  
  Migration: change the import path. The function names, the types, the arguments and the results are the same, and an import from `@northguild/gmt` is unchanged.

### Patch Changes

- 57b0556: The documentation moves to https://northguild.dev/gmt/. The package `homepage`, the README and the
  agent skills link there; old `gmt-dox.northguild.workers.dev` links redirect.
- e043391: Long spans and long logs are much faster, and the business-day functions are smaller. No option or signature changes, and every function returns what it returned before, with one exception: a holiday array with its own `Symbol.iterator` is now read by index in `rollDate` and `isBusinessDay`, as `businessDaysBetween` already read it.
  
  **Speed** (Node 24, warm, before → after):
  
  | Function | Input | Before | After |
  | --- | --- | --- | --- |
  | `dutyViolations` | 365-day log | 336 ms | about 14 ms |
  | `dutyViolations` | split sleeper rule, 10 years | 10,460 ms | 194 ms |
  | `businessDaysBetween` | 480 holidays, 1 to 30 years | 3.74 ms | 0.048 ms |
  | `operatingTimeBetween` | 1 year | 62.6 ms | 0.40 ms |
  | `operatingTimeBetween` | 10 years | 444 ms | 0.67 ms (4.3 ms the first time) |
  | `addOperatingTime` | 400 hours | 12.2 ms | 0.79 ms |
  | `chargeableDays` and `freeTimeExpiry` | 10 years, `Europe/London` | 162.6 ms | 0.70 ms (4.7 ms the first time) |
  | `chargeableDays` and `freeTimeExpiry` | 10 years, working days | 218.4 ms | 0.79 ms |
  | `chargeableDays` and `freeTimeExpiry` | 10 years, `America/Port_of_Spain` | 177.7 ms | 0.59 ms |
  | `intervalCountZoned`, `intervalOverlappingDaysZoned`, `dwellTime` | 100 years, `Europe/London` | 42 to 48 ms | about 2 ms |
  | `intervalSplitAtZoned` | 1,000 points | 65.5 ms | 56.5 ms |
  | Offset-change search | 40-year span, `Asia/Kolkata` | 34.8 ms | 19.8 ms the first time, 0.06 ms after |
  | `formatDate` | `de-DE` | 0.073 ms | 0.0068 ms |
  | `getLocaleMonthNames` | one locale | 1.28 ms | 0.036 ms |
  | `cutoffSchedule` | 50 entries | 13.1 ms | 5.6 ms |
  
  The cost of the day-count and operating-hours functions no longer grows with the number of days. A 10-year span now costs a small multiple of a 1-year span.
  
  **Size** (minified / gzipped kB, one function imported):
  
  | Import | Before | After |
  | --- | --- | --- |
  | `businessDaysBetween` | 172.5 / 50.1 | 155.9 / 45.6 |
  | `addBusinessDays` | 173.6 / 50.6 | 157.0 / 46.0 |
  | `formatDate` | 155.4 / 45.2 | 156.8 / 45.7 |
  | `chargeableDays` | 197.3 / 57.8 | 196.4 / 58.5 |
  | `operatingTimeBetween` | 200.8 / 58.8 | 204.0 / 60.6 |
  | `dutyViolations` | 226.7 / 67.1 | 228.5 / 68.2 |
  | the whole package (root) | 487.1 / 127.9 | 500.9 / 133.6 |
  
  `@js-temporal/polyfill` alone is 152.5 / 44.2 kB, so it is most of every figure. The business-day functions are smaller because checking a time zone no longer loads the Temporal workarounds. `operatingTimeBetween`, `dutyViolations` and the root are a little larger, and `chargeableDays` a little larger gzipped: they hold the new methods and keep the day-by-day one for spans near the limits of Temporal's range. `formatDate` is 1.4 kB larger for its formatter cache.
- 0645a85: `formatCalendar` reads a `timeStyle` given as an object, such as `new String("long")`, as the plain string. Before, it printed the UTC zone name it uses internally, as in "tomorrow at 2:30:00 PM UTC".
- 0645a85: `roundZoned` and `roundUnix` now round to the day as Temporal specifies when a clock change makes a date start twice, such as America/Goose_Bay on 6 November 2010.
- 8871bc6: Fix a zoned value ending in `Z` and carrying a calendar annotation, such as `+275760-09-12T23:00:00Z[America/Sao_Paulo][u-ca=hebrew]`, being refused near the end of the supported range. `addZoned` returned `""` for it, as did the other functions that read the calendar first, because GMT read the time of day in the zone instead of taking the instant the `Z` names, which is how the Temporal specification reads it. They now return the result.

## 1.19.0

### Minor Changes

- a25e281: Add `bolTimestamp` and `multimodalETA` to the `intermodal/` namespace, and the `@northguild/gmt/intermodal/format` subpath (Story INT-14).
  
  A bill of lading carries dates, not timestamps: the date it was issued, the date the cargo was received, and the date it was loaded on board, each on the local calendar of the place it happened. A system that records the loading as an instant has to turn it back into that date, and the UTC date is wrong for part of every day. An end-to-end ETA has the opposite problem: it is one instant, but the time behind it is spent two ways, moving and waiting at handoffs, and the two are forecast differently.
  
  ```typescript
  import { bolTimestamp, multimodalETA } from "@northguild/gmt";
  
  // Loaded at 21:00 in New York, which is 01:00Z on the 16th. The B/L is dated the 15th.
  bolTimestamp("2024-06-16T01:00:00Z", "shippedOnBoard", { timeZone: "America/New_York" }); // "2024-06-15"
  
  // Loaded at 07:00 in Shanghai, which is 23:00Z on the 14th. The UTC date is a day early.
  bolTimestamp("2024-06-14T23:00:00Z", "shippedOnBoard", { timeZone: "Asia/Shanghai" }); // "2024-06-15"
  
  bolTimestamp("2024-06-16T01:00:00Z", "shippedOnBoard"); // "" (every B/L date is local: the zone is required)
  
  // Truck, ship and rail, Shanghai to Chicago.
  const legs = [
    { departure: "2024-06-10T08:00:00+08:00[Asia/Shanghai]", duration: "PT6H",
      timeZone: "Asia/Shanghai", dwellAfter: "P2D", mode: "truck" },
    { duration: "P14DT6H", timeZone: "America/Los_Angeles", dwellAfter: "PT36H", mode: "ship" },
    { duration: "PT52H", timeZone: "America/Chicago", mode: "rail" },
  ];
  multimodalETA(legs);
  // { eta: "2024-06-29T23:00:00-05:00[America/Chicago]", totalLegs: 3,
  //   totalTransit: "PT400H", totalDwell: "PT84H" } (484 hours door to door)
  
  // The ship sails at 10:00 Shanghai time on the 13th, 20 hours after the dwell ends. The wait is dwell too.
  multimodalETA([legs[0], { ...legs[1], departure: "2024-06-13T10:00:00+08:00[Asia/Shanghai]" }, legs[2]]);
  // { eta: "2024-06-30T19:00:00-05:00[America/Chicago]", totalLegs: 3,
  //   totalTransit: "PT400H", totalDwell: "PT104H" }
  ```
  
  - **A B/L date is a local date.** The DCSA Bill of Lading 3.0 standard types `issueDate`, `receivedForShipmentDate` and `shippedOnBoardDate` as dates with no time and no offset. `bolTimestamp` returns `YYYY-MM-DD`, the date on the local clock in `timeZone` at the instant given.
  - **The zone is required, and it is the place's.** There is no UTC default and no system zone. Date an `issue` in the place of issue's zone, and `received` and `shippedOnBoard` in the zone of the terminal at the port of loading, where DCSA dates receipt (the last container in the terminal, customs-cleared against the intended vessel) and shipment (the last container loaded).
  - **`event` names the date; it does not change it.** `issue`, `received` and `shippedOnBoard`, the three dated fields of a DCSA B/L, are all local dates, so they render the same way. Anything else returns `""`.
  - **Only the instant is read.** A bracketed zone in the value is not the zone the date is read in, and a zoneless wall time or a bare date returns `""`.
  - **`multimodalETA` schedules with `scheduleDelivery`.** The `Leg` type, the missed-connection rule, wall-time departures and `startTimeZone` are that function's, and `eta` is its `eta`.
  - **Transit and dwell are reported apart, and add up to the elapsed time.** `totalTransit` is every leg's `duration` added up, as exact time. `totalDwell` is the time actually spent at the handoffs, so a wait for a scheduled departure counts; when every leg chains from the one before, it is the sum of the `dwellAfter` values. The last leg's `dwellAfter` is not dwell, because no handoff follows it. Both totals have hours as the largest unit.
  - **Dwell is never estimated.** It is the caller's `dwellAfter` and schedule.
  - Also exported: the `BillOfLadingEvent`, `BolTimestampOptions` and `MultimodalJourney` types.
- ae8a528: Add 46 functions that read, write and check UN/EDIFACT `DTM`, X12 and GS1 EPCIS timestamps to the `intermodal/` namespace, and the `@northguild/gmt/intermodal/parse` and `@northguild/gmt/intermodal/validate` subpaths (Story INT-15). Add eight validators for the interchange formats the library already reads: RFC 3339, RFC 5322, HTTP-date, the SQL timestamp literal, an X12 date and time, the two EPCIS event fields and a UTC offset. Two changes break existing calls, and **Breaking changes** covers both: a `yy` token in `parseDateWithPattern` and `parseDateTimeWithPattern` now needs a century window from the caller, and `parseSql`, `formatSql`, `parseHttp` and `formatHttp` have new names.
  
  Freight mostly does not send ISO 8601. It sends UN/EDIFACT `DTM` segments, X12 date and time elements, and GS1 EPCIS events. Some of those formats carry a UTC offset and some do not, and the only signal is a format code or a time code. So the functions are split by the kind of value a code states: a date, a time, a local date-time, a date-time with an offset, or a period. Each function takes only the codes of its kind, and each parser returns one value the rest of the library takes. A value with no offset comes back as a local time, never as UTC.
  
  ```typescript
  import {
    classifyEdifactDtmFormat,
    classifyX12TimeCode,
    formatEdifactDatePeriod,
    formatEdifactOffsetDateTime,
    formatEpcisEvent,
    formatX12Date,
    formatX12Time,
    formatX12TimeElement,
    parseDateWithPattern,
    parseEdifactDate,
    parseEdifactDatePeriod,
    parseEdifactDateTime,
    parseEdifactOffsetDateTime,
    parseEpcisEvent,
    parseX12DateAndTime,
    parseX12DateRange,
    parseX12Time,
    resolveLocal,
    toOffsetInstant,
    x12TimeCodeOffset,
    x12TimeCodeZone,
  } from "@northguild/gmt";
  
  // UN/EDIFACT: a DTM value (data element 2380) and its format code (2379). One parser per kind of value.
  parseEdifactDate("20240615", "102"); // "2024-06-15"
  parseEdifactDateTime("202406151430", "203"); // "2024-06-15T14:30:00" (203 states no offset: a local time, not UTC)
  parseEdifactOffsetDateTime("202406151430+0200", "205"); // "2024-06-15T14:30:00+02:00"
  parseEdifactOffsetDateTime("202406151430+02", "303"); // "2024-06-15T14:30:00+02:00"
  parseEdifactOffsetDateTime("202406151430UTC", "303"); // "2024-06-15T14:30:00+00:00"
  parseEdifactOffsetDateTime("202406151430CET", "303"); // "" (an abbreviation names no offset)
  parseEdifactDatePeriod("2024061520240620", "718"); // { start: "2024-06-15", end: "2024-06-20" }
  toOffsetInstant("2024-06-15T14:30:00+02:00"); // { instant: "2024-06-15T12:30:00Z", offset: "+02:00" }
  
  // Each formatter takes the value its parser returns, and cuts it to the code's mask.
  formatEdifactOffsetDateTime("2024-06-15T14:30:00+02:00", "205"); // "202406151430+0200"
  formatEdifactOffsetDateTime("2024-06-15T14:30:45.9+02:00", "205"); // "202406151430+0200" (205 holds minutes)
  formatEdifactOffsetDateTime("2024-06-15T14:30:00Z", "303"); // "202406151430+00"
  formatEdifactDatePeriod("2024-06-15", "2024-06-20", "718"); // "2024061520240620"
  
  // X12 freight: the date (element 373), time (337) and time code (623) of an AT7, G62 or DTM segment, in three calls.
  const local = parseX12DateAndTime("20240615", "1430"); // "2024-06-15T14:30:00"
  const offset = x12TimeCodeOffset("20"); // "-05:00"
  resolveLocal(local, offset); // "2024-06-15T19:30:00Z"
  
  // A lettered time code names a zone and states no offset. The caller maps the name to an IANA zone.
  x12TimeCodeZone("ES"); // { zone: "Eastern", daylight: false }
  x12TimeCodeZone("ET"); // { zone: "Eastern", daylight: null }
  resolveLocal(local, "America/New_York"); // "2024-06-15T18:30:00Z"
  
  // X12 element 337 has four forms and no format qualifier. `parseX12Time` reads all four. `formatX12TimeElement` writes the one the caller names.
  parseX12Time("14300012"); // "14:30:00.12"
  formatX12TimeElement("14:30:00.12", "HHMMSSDD"); // "14300012"
  formatX12TimeElement("14:30:00.12", "HHMMSSD"); // "1430001" (cut, not rounded)
  formatX12TimeElement("14:30:00", "HHMMSSDD"); // "14300000" (the form fixes the width, not the value)
  formatX12TimeElement("14:30", "HHMM"); // "1430"
  
  // X12: a Date Time Period (element 1251) and its format qualifier (1250), as a DTP segment carries them.
  parseX12DateRange("20240615-20240620", "RD8"); // { start: "2024-06-15", end: "2024-06-20" }
  parseX12Time("143045", "TS"); // "14:30:45"
  formatX12Date("2024-06-15", "D8"); // "20240615"
  formatX12Time("14:30:45", "TS"); // "143045"
  formatX12Time("14:30:00.12", "TS"); // "143000" (TS is HHMMSS: no 1250 code holds a fraction)
  
  // A code that arrives as data is a plain string. Classify it, and testing `kind` narrows `format` with no cast.
  const code: string = "203";
  const classified = classifyEdifactDtmFormat(code); // { kind: "dateTime", format: "203" }
  if (classified?.kind === "dateTime") {
    parseEdifactDateTime("202406151430", classified.format); // "2024-06-15T14:30:00"
  }
  classifyX12TimeCode("20"); // { kind: "offset", timeCode: "20" }
  classifyX12TimeCode("ET"); // { kind: "zone", timeCode: "ET" }
  classifyEdifactDtmFormat("101"); // null (a two-digit-year code: no function reads it)
  
  // A two-digit year is read with the pattern parsers, in the hundred-year window the caller names.
  parseDateWithPattern("240615", "yyMMdd", undefined, { yearWindow: 2000 }); // "2024-06-15"
  
  // GS1 EPCIS 2.0: eventTime is the instant, eventTimeZoneOffset the offset where it happened.
  parseEpcisEvent({ eventTime: "2024-06-15T23:30:00Z", eventTimeZoneOffset: "+02:00" });
  // { instant: "2024-06-15T23:30:00Z", offset: "+02:00", local: "2024-06-16T01:30:00" }
  parseEpcisEvent({ eventTime: "2024-06-15T23:30:00Z" }); // null (no eventTimeZoneOffset)
  formatEpcisEvent({ instant: "2024-06-15T23:30:00Z", offset: "+02:00" });
  // { eventTime: "2024-06-15T23:30:00Z", eventTimeZoneOffset: "+02:00" }
  ```
  
  UN/EDIFACT: a `DTM` value (data element 2380) against its format code (data element 2379).
  
  | Kind of value | Parser, formatter, validator | Codes | Value |
  | --- | --- | --- | --- |
  | Date | `parseEdifactDate`, `formatEdifactDate`, `isValidEdifactDate` | `102` | `"2024-06-15"` |
  | Time | `parseEdifactTime`, `formatEdifactTime`, `isValidEdifactTime` | `401` `402` | `"14:30:00"` |
  | Local date-time | `parseEdifactDateTime`, `formatEdifactDateTime`, `isValidEdifactDateTime` | `203` `204` | `"2024-06-15T14:30:00"` |
  | Date-time with an offset | `parseEdifactOffsetDateTime`, `formatEdifactOffsetDateTime`, `isValidEdifactOffsetDateTime` | `205` `208` `303` `304` | `"2024-06-15T14:30:00+02:00"` |
  | Period of dates | `parseEdifactDatePeriod`, `formatEdifactDatePeriod`, `isValidEdifactDatePeriod` | `718` | `{ start: "2024-06-15", end: "2024-06-20" }` |
  | Period of local date-times | `parseEdifactDateTimePeriod`, `formatEdifactDateTimePeriod`, `isValidEdifactDateTimePeriod` | `719` | `{ start: "2024-06-15T08:00:00", end: "2024-06-20T17:00:00" }` |
  
  X12: an element 1251 value against its 1250 format qualifier, the pair a `DTP` segment and `DTM-05`/`06` carry, in freight and in healthcare.
  
  | Kind of value | Parser, formatter, validator | Codes | Value |
  | --- | --- | --- | --- |
  | Date | `parseX12Date`, `formatX12Date`, `isValidX12Date` | `D8` `DB` | `"2024-06-15"` |
  | Time | `parseX12Time`, `formatX12Time`, `formatX12TimeElement`, `isValidX12Time` | `TM` `TS`. With no format qualifier, the four forms of element 337: `HHMM` `HHMMSS` `HHMMSSD` `HHMMSSDD` | `"14:30:00"`, `"14:30:00.12"` |
  | Local date-time | `parseX12DateTime`, `formatX12DateTime`, `isValidX12DateTime` | `DT` `RTS` | `"2024-06-15T14:30:00"` |
  | Range of dates | `parseX12DateRange`, `formatX12DateRange`, `isValidX12DateRange` | `RD8` `RD` | `{ start: "2024-06-15", end: "2024-06-20" }` |
  | Range of local date-times | `parseX12DateTimeRange`, `formatX12DateTimeRange`, `isValidX12DateTimeRange` | `RDT` `DTS` | `{ start: "2024-06-15T08:00:00", end: "2024-06-20T17:00:00" }` |
  
  Element 337 is the time of a freight segment, among others, and no format qualifier travels with it. All four of its forms are read and written: `parseX12Time(value)` and `isValidX12Time(value)` read them, and `formatX12TimeElement(value, form)` writes them.
  
  The other functions:
  
  - **`parseX12DateAndTime(date, time)`** reads X12 elements 373 and 337, the date and time that `AT7`, `G62` and `DTM-02`/`03` carry side by side, as one local date-time. Both are required.
  - **`formatX12TimeElement(value, form)`** writes a time as an X12 element 337 value. `form` is one of the element's own four masks: `HHMM`, `HHMMSS`, `HHMMSSD` or `HHMMSSDD`, where `D` is tenths of a second and `DD` hundredths. The caller names the form, and the function never reads it off the value. So the width of the field does not depend on the data: `14:30:00` under `HHMMSSDD` is `14300000`. `parseX12Time` reads the result back when it is given no qualifier. A 1250 code is not a form: `TS` returns `""` here. `formatX12Time` writes a time that travels with a 1250 qualifier.
  - **`x12TimeCodeOffset(timeCode)`** reads the 31 element 623 time codes that state an offset: `01` to `29`, `UT` and `GM`. The codes `13` to `24` count down: `13` is `-12:00` and `24` is `-01:00`.
  - **`x12TimeCodeZone(timeCode)`** reads the 25 time codes that name a zone, and returns `{ zone, daylight }`. `daylight` is `true`, `false`, or `null` when the code says neither.
  - **`classifyEdifactDtmFormat`, `classifyX12DateTimePeriodFormat` and `classifyX12TimeCode`** take a code as a plain string and return it with its kind, `{ kind, format }` or `{ kind, timeCode }`, or `null` for a code no function reads. `isValidEdifactDtmFormat`, `isValidX12DateTimePeriodFormat` and `isValidX12TimeCode` check a code alone.
  - **`parseEpcisEvent(event)`** reads the two required time fields of a GS1 EPCIS 2.0 event, `eventTime` and `eventTimeZoneOffset`, and returns `{ instant, offset, local }`. `formatEpcisEvent` writes the pair back with `eventTime` in UTC, and `isValidEpcisEvent` checks one. The `epcisEventTime` and `epcisTimeZoneOffset` patterns are the two grammars GS1 publishes.
  - **Each value validator** takes its parser's arguments and is true exactly when the parser returns a value.
  
  What the types settle, and what they cannot:
  
  - **A function reads every code its `format` type accepts.** `parseEdifactDate(value, "203")` does not compile: `203` is a date-time code. No EDI function takes options.
  - **A parser returns one value, the same for every code of its kind.** A date is `YYYY-MM-DD`. A time and a local date-time always carry seconds. A date-time with an offset is the wall clock as written with its offset, the string `toOffsetInstant` reads. A period is `{ start, end }`. An invalid value returns `""`, or `null` for a period.
  - **What still returns the sentinel is a fact about the value.** A value that does not fit its code's mask, or names a day or an hour that does not exist. Under `303` and `304`, zone characters that are not a signed hour, `UTC` or `GMT`. A period or range whose end is before its start. In a formatter, a year outside 0000–9999, or an offset the code cannot hold.
  
  What the functions never guess:
  
  - **An offsetless value never becomes UTC.** UN/EDIFACT `203` and `204`, an X12 date and time, and every X12 1250 code state no offset. The result is a local date-time. Pass it and the place's IANA zone to `resolveLocal`. GMT maps no place to a zone.
  - **A named X12 time code is a zone name, not an offset.** `ES` returns the name `Eastern` and `daylight: false`. X12 states no offset for a named zone, so the caller maps the name to an IANA zone. `x12TimeCodeOffset` returns `""` for such a code, and `x12TimeCodeZone` returns `null` for an offset code.
  - **A UN/EDIFACT zone abbreviation is not an offset.** The three zone characters of `303` and `304` are read when they are a signed hour (`+02`), `UTC` or `GMT`. Letters such as `CET` return `""`: no UN/EDIFACT text defines them. Where a partner sends one, remove the letters, read the rest with `parseEdifactDateTime` under `203` or `204`, and resolve it in the zone you map the letters to.
  - **A formatter cuts a time to the mask and never rounds it.** Under a 2379 or 1250 code a fraction of a second is always dropped, and a minute-precision code drops the seconds too. Under an element 337 mask, `D` holds the whole tenths of the second and `DD` its whole hundredths: `14:30:45.999` is `1430459` under `HHMMSSD`. An offset is never cut: `+05:30` under `303` or `304` returns `""`, because the field holds whole hours. Write it under `205` or `208`.
  
  Codes that are not read:
  
  - **The two-digit-year codes**: UN/EDIFACT `101`, `201`, `202`, `206`, `207`, `301`, `302`, `713` and `717`, and X12 `D6`, `TT`, `TR`, `RD6` and `TU`. Neither standard says which century `YY` belongs to. Read one with `parseDateWithPattern` or `parseDateTimeWithPattern`, a `yy` pattern and `yearWindow`: `yyMMdd` for `101` and `D6`, `yyMMddHHmm` for `201`, `yyMMddHHmmss` for `202`, `MMddyy` for `TT`, `ddMMyyHHmm` for `TR`. Split a period (`713`, `717`, `RD6`) and read each half. No function writes a two-digit year.
  - **The codes that state no single date, time or date-time**: UN/EDIFACT `209` and `404` (a time with an offset and no date) and `406` (an offset alone), and X12 `TC` and `EH` (a day of the year with no whole year), `DDT` and `DTD` (a date on one side of a range and a date-time on the other), `RTM` (a range of times with no date) and `UN` (unstructured).
  - **Every other code of the two elements.** GMT reads 11 UN/EDIFACT format codes, 10 X12 format qualifiers and all 56 X12 time codes.
  
  Wire details:
  
  - **A UN/EDIFACT period has no hyphen, and an X12 range has one.** `2024061520240620` is a `718` period and `20240615-20240620` is an `RD8` range. Each parser reads only its own form.
  - **The UN/EDIFACT release character is the caller's.** An interchange transmits `+02` as `?+02`. The parsers take the unescaped value and the formatters return it.
  - **An X12 time with no format qualifier may carry tenths or hundredths of a second.** `parseX12Time` and `parseX12DateAndTime` read them, and `formatX12TimeElement` writes them under `HHMMSSD` and `HHMMSSDD`. No 1250 code holds them, so `formatX12Time` cuts them.
  - **EPCIS requires both fields, and they are independent.** A missing `eventTimeZoneOffset`, `Z` and `+0200` return `null`. An offset written inside `eventTime` need not match the offset field.
  - X12 is a United States standard. Its code lists were read through an X12-licensed dictionary.
  - Also exported: a type for each kind's codes (`EdifactDateFormat`, `EdifactTimeFormat`, `EdifactDateTimeFormat`, `EdifactOffsetDateTimeFormat`, `EdifactDatePeriodFormat`, `EdifactDateTimePeriodFormat`, `X12DateFormat`, `X12TimeFormat`, `X12DateTimeFormat`, `X12DateRangeFormat`, `X12DateTimeRangeFormat`, `X12OffsetTimeCode`, `X12ZoneTimeCode`), `X12TimeElementForm` for the four masks of element 337, the unions `EdifactDtmFormat`, `X12DateTimePeriodFormat` and `X12TimeCode`, and the `EdifactDtmFormatClass`, `X12DateTimePeriodFormatClass`, `X12TimeCodeClass`, `X12NamedZone`, `EdiDatePeriod`, `EdiDateTimePeriod`, `EpcisEventTime`, `EpcisInstant` and `TwoDigitYearOptions` types.
  
  Eight validators for interchange formats. A pattern from `regex` proves shape only, so it matches a day that does not exist. Each validator is true exactly when its parser returns a value. The two offset forms have no parser: their validator is true when the library accepts the string.
  
  | Validator | What it checks | A value its pattern matches and it rejects |
  | --- | --- | --- |
  | `isValidRfc3339DateTime(value)` | An RFC 3339 date-time, the value `parseRfc3339` reads | `"2023-02-29T10:00:00Z"` (`rfc3339DateTime`): 2023 has no 29 February |
  | `isValidRfc2822DateTime(value)` | The date of an email `Date:` header (RFC 5322), the value `parseRfc2822` reads | `"Sat, 15 Mar 2024 14:30:00 -0400"` (`rfc2822DateTime`): that day was a Friday |
  | `isValidHttpDate(value)` | An HTTP header date (RFC 9110 `HTTP-date`), the value `parseHttpDate` reads | `"Sat, 15 Mar 2024 14:30:00 GMT"` (`httpDate`): that day was a Friday |
  | `isValidSqlDateTime(value)` | A SQL timestamp literal, `YYYY-MM-DD HH:MM:SS[.fff]`, the value `parseSqlDateTime` reads | `"2024-02-30 14:30:00"` (`sqlDateTime`): February has no 30th |
  | `isValidX12DateAndTime(date, time)` | X12 elements 373 and 337 together, the pair `parseX12DateAndTime` reads | No public pattern |
  | `isValidEpcisEventTime(value)` | The `eventTime` field of a GS1 EPCIS 2.0 event | `"2024-02-30T14:30:00Z"` (`epcisEventTime`): February has no 30th |
  | `isValidEpcisTimeZoneOffset(value)` | The `eventTimeZoneOffset` field of an EPCIS event: `±HH:MM` from `-14:00` to `+14:00` | None: `epcisTimeZoneOffset` is the whole rule |
  | `isValidUtcOffset(value)` | A stored UTC offset, `±HH:MM` or `±HH:MM:SS`: the offset `toOffsetInstant` returns and `fromOffsetInstant` takes | None: `utcOffset` is the whole rule |
  
  ```typescript
  import {
    isValidEpcisEvent,
    isValidEpcisEventTime,
    isValidEpcisTimeZoneOffset,
    isValidHttpDate,
    isValidRfc2822DateTime,
    isValidRfc3339DateTime,
    isValidSqlDateTime,
    isValidUtcOffset,
    isValidX12DateAndTime,
    rfc3339DateTime,
  } from "@northguild/gmt";
  
  // The pattern proves the shape. The validator also checks that the day exists.
  rfc3339DateTime.test("2023-02-29T10:00:00Z"); // true
  isValidRfc3339DateTime("2023-02-29T10:00:00Z"); // false
  isValidRfc3339DateTime("2024-03-15T14:30:00-04:00"); // true
  
  isValidRfc2822DateTime("Sat, 15 Mar 2024 14:30:00 -0400"); // false (15 March 2024 was a Friday)
  isValidHttpDate("Fri, 15 Mar 2024 24:00:00 GMT"); // false (hour 24)
  isValidHttpDate("Sun Nov  6 08:49:37 1994"); // true (asctime-date, which the httpDate pattern does not match)
  isValidSqlDateTime("2024-02-30 14:30:00"); // false
  isValidSqlDateTime("2024-03-15 14:30"); // false (seconds are required)
  
  isValidX12DateAndTime("20240615", "1430"); // true
  isValidX12DateAndTime("20230229", "1430"); // false
  isValidX12DateAndTime("20240615", ""); // false (both elements are required)
  
  isValidEpcisEventTime("2024-02-30T14:30:00Z"); // false
  isValidEpcisTimeZoneOffset("+02:00"); // true
  isValidEpcisTimeZoneOffset("+0200"); // false (no colon)
  isValidEpcisEvent({ eventTime: "2024-02-30T14:30:00Z", eventTimeZoneOffset: "+02:00" }); // false
  
  isValidUtcOffset("-00:44:30"); // true (Africa/Monrovia before 1972)
  isValidUtcOffset("Z"); // false
  isValidUtcOffset("+0530"); // false (no colon)
  ```
  
  - **`isValidEpcisEvent` is the two field validators together.** It is true when `isValidEpcisEventTime` accepts `eventTime` and `isValidEpcisTimeZoneOffset` accepts `eventTimeZoneOffset`. Its results are unchanged. Use a field validator to say which field is wrong.
  - **`isValidRfc2822DateTime` and `isValidHttpDate` also accept values their patterns do not match.** The parsers read the obsolete forms a receiver must accept, such as a two-digit year in an email date and the `asctime-date` form of an HTTP date. The patterns match only what the formatters write.
  - **`isValidEpcisEventTime` rejects a fraction of more than nine digits**, which the `epcisEventTime` pattern matches. An instant holds nanoseconds.
  - **`isValidUtcOffset` is not the check for a `timeZone` argument.** `isValidTimeZone` accepts `+0530` and rejects an offset with seconds. `isValidUtcOffset` does the opposite.
  - **All eight return `false` for a value that is not a string.** The six that read a time of day return `false` for a leap second (`:60`).
  - `isValidUtcOffset` is also exported from the new `@northguild/gmt/instant/validate` subpath.
  
  ### Breaking changes
  
  **1. Four functions are renamed.** `parseSql` reads as "parse SQL", the language. Each of these functions handles one date format, so each name now states the format. No alias is kept.
  
  | 1.18 | 1.19 | Format |
  | --- | --- | --- |
  | `parseSql` | `parseSqlDateTime` | A SQL timestamp literal, `YYYY-MM-DD HH:MM:SS[.fff]` |
  | `formatSql` | `formatSqlDateTime` | The same |
  | `parseHttp` | `parseHttpDate` | An HTTP header date (RFC 9110 `HTTP-date`) |
  | `formatHttp` | `formatHttpDate` | The same |
  
  Migration: rename the call and its import. The arguments, the results and the subpaths are the same. `parseRfc3339`, `formatRfc3339`, `parseRfc2822` and `formatRfc2822` keep their names.
  
  **2. A `yy` token needs a window from the caller.**
  
  `parseDateWithPattern` and `parseDateTimeWithPattern` take a fourth parameter, `options?: TwoDigitYearOptions`. A pattern with a `yy` token now returns `""` unless `options.yearWindow` is given. 1.18 read `yy` in a window fixed in the library, 1969 to 2068.
  
  | Call | 1.18 | 1.19 |
  | --- | --- | --- |
  | `parseDateWithPattern("03/15/24", "MM/dd/yy")` | `"2024-03-15"` | `""` |
  | `parseDateWithPattern("03/15/69", "MM/dd/yy")` | `"1969-03-15"` | `""` |
  | `parseDateWithPattern("Mar 15, '24", "MMM d, ''yy")` | `"2024-03-15"` | `""` |
  | `parseDateTimeWithPattern("03/15/24 14:30", "MM/dd/yy HH:mm")` | `"2024-03-15T14:30:00"` | `""` |
  
  The same calls with a window:
  
  ```typescript
  import { parseDateTimeWithPattern, parseDateWithPattern } from "@northguild/gmt";
  
  // A year is the first year of a fixed hundred-year window. 1969 is the 1.18 window exactly.
  parseDateWithPattern("03/15/24", "MM/dd/yy", undefined, { yearWindow: 1969 }); // "2024-03-15"
  parseDateWithPattern("03/15/69", "MM/dd/yy", undefined, { yearWindow: 1969 }); // "1969-03-15"
  parseDateWithPattern("03/15/68", "MM/dd/yy", undefined, { yearWindow: 1969 }); // "2068-03-15"
  parseDateTimeWithPattern("03/15/24 14:30", "MM/dd/yy HH:mm", undefined, { yearWindow: 1969 }); // "2024-03-15T14:30:00"
  
  // "rolling" is the hundred years around today.
  parseDateWithPattern("03/15/24", "MM/dd/yy", undefined, { yearWindow: "rolling" }); // "2024-03-15" (while the current UTC year is 1975–2074)
  ```
  
  Why: no standard says which century a two-digit year belongs to. A cut-off built into the library is right today and wrong later, and the caller is the one who knows whether the data is live or stored. So the caller states the window.
  
  Unchanged: a pattern with no `yy` reads exactly as before, and never reads the option or the clock. `parseTimeWithPattern` has no year token and takes no options. `parseRfc2822` and `parseHttpDate` keep the two-digit-year rules that RFC 5322 and RFC 9110 give for their own formats.
  
  Migration:
  
  - **To keep the 1.18 result, pass `{ yearWindow: 1969 }`.** It reads `69`–`99` as 1969–1999 and `00`–`68` as 2000–2068, as 1.18 did. A fixed window gives the same answer in any year, so it is the form for stored data. Choose another start year when the data calls for one: `{ yearWindow: 2000 }` reads `00`–`99` as 2000–2099.
  - **For live data, pass `{ yearWindow: "rolling" }`.** It runs from 50 years before the current UTC year to 49 years after: 1976 to 2075 during 2026. It never needs maintenance. It reads the same stored value differently as years pass, so do not use it for stored data.
  - **`options` is the fourth parameter.** The third is `locale`; pass `undefined` there to keep the default, `"en-US"`.
  - **With a `yy` pattern, any other `yearWindow` returns `""`**: a value that is neither `"rolling"` nor an integer from 0 to 9900.
  - **Where the source can send a four-digit year, ask for it.** A `yyyy` pattern needs no window.
- 144227f: Add the `duty` namespace: hours-of-work rules evaluated over a duty log (Story CORE-76). A log is a list of `{ status, start, end }` entries in your own status words. A rule is one of 13 shapes, and every number in it is yours: GMT names no regulation and has no default limit. A regime is the array of rules you assemble and label.
  
  - `evaluateDutyLog(log, at, rules, options)` reports every rule at one instant, whether or not it binds: `used`, `limit`, `remaining`, the `window` measured, `dueBy` and `resetAt`. A failed rule is listed again under `violations`, or under `advisories` when its `severity` is `"advisory"`.
  - `dutyViolations(log, range, rules, options)` lists every violation in a range, for a monthly record. Each is listed once, by the window that failed worst, in the range it began in, so two adjacent months never list one twice.
  - `dutyDayFor(instant, day)` returns the operator-designated day an instant falls in: from `dayStartTime` in the reference zone, never local midnight.
  - `dutyTotals`, `longestRun`, `qualifyingRests` and `qualifyingRestPairs` measure a log directly. `isValidDutyLog` checks one.
  
  ```typescript
  import { evaluateDutyLog } from "@northguild/gmt";
  
  const log = [
    { status: "off", start: "2024-01-01T00:00:00Z", end: "2024-01-01T10:00:00Z" },
    { status: "driving", start: "2024-01-01T10:00:00Z", end: "2024-01-01T21:30:00Z" },
  ];
  
  const report = evaluateDutyLog(
    log,
    "2024-01-01T21:30:00Z",
    [
      {
        label: "11 driving",
        kind: "cumulativeCap",
        statuses: ["driving"],
        cap: "PT11H",
        since: { statuses: ["off"], consecutive: "PT10H" },
      },
      {
        label: "14 window",
        kind: "elapsedWindow",
        startStatuses: ["driving"],
        length: "PT14H",
        restrictedStatuses: ["driving"],
        since: { statuses: ["off"], consecutive: "PT10H" },
      },
    ],
    { timeZone: "UTC" },
  );
  
  report.violations.map((rule) => [rule.label, rule.used, rule.limit]);
  // [["11 driving", "PT11H30M", "PT11H"]]
  report.outcomes[1].dueBy; // "2024-01-02T00:00:00Z" (the 14-hour window closes then)
  ```
  
  The rule kinds are `cumulativeCap`, `elapsedWindow`, `requiredInterruption`, `rollingCap`, `fixedPeriodCap`, `restRequirement`, `freePeriod`, `restBeforeDuty`, `quota`, `dueBy`, `pattern`, `occurrenceCap` and `usageLookback`. Each type's documentation states exactly what it measures.
  
  - **A duration slides; a count of local periods does not.** `{ elapsed: "PT24H" }` is every 24-hour window ending at the instant evaluated. `{ operatorDays: 7 }`, `{ calendarDays: 28 }`, `{ isoWeeks: 1 }`, `{ calendarMonths: 1 }` and `{ calendarYears: 1 }` are whole periods in the reference zone. A calendar day across a one-hour clock change is 23 or 25 hours long, so 28 calendar days across a fall-back are 673 hours. Each outcome names its `periodBasis`.
  - **The log is read as it stands at `at`.** Later entries are ignored, and an entry that crosses `at` is cut there. Time no entry covers is neither work nor rest. To check a planned roster, append the plan and set `at` to its end.
  - **A shift that crosses a period boundary is split there**, and each part counts in its own day, week or month.
  - **A paired rest is three floors, not two numbers.** With 2 hours each, 7 for the longer and 10 together, 7.5 + 2.5 qualifies and 6 + 4 does not.
  - **A day start that a clock change repeats or skips** resolves as `resolveLocal` resolves it, `"compatible"` unless you pass `disambiguation`. `"reject"` returns the sentinel rather than guess.
  - Invalid input returns the sentinel: `null` for `evaluateDutyLog`, `dutyViolations`, `dutyDayFor` and `longestRun`, `""` for `dutyTotals`, `[]` for `qualifyingRests` and `qualifyingRestPairs`, and `false` for `isValidDutyLog`.
- ebc53cc: Add `totalUnits` and `durationFromUnits` to the `duration/` namespace. Both take an amount written as a unit object, such as `{ minutes: 15 }`: `totalUnits` returns it as one number in the unit you name, and `durationFromUnits` writes it as an ISO 8601 duration string. Three changes break existing code, and **Breaking changes** covers each: `durationAs` is renamed `totalDuration`, the `fields` type of five `set*` functions no longer has `era` and `eraYear`, and some calls to the `add*`, `subtract*` and `set*` functions that compile now return the sentinel.
  
  The library writes an amount of time in two shapes. Functions such as `addDate` and `addUtc` take a unit object, `{ minutes: 15 }`. The `duration/` functions take an ISO 8601 duration string, `"PT15M"`. Each function takes one shape. These two functions start from the object, so a caller who holds one does not have to write the string by hand.
  
  ```typescript
  import { durationFromUnits, totalDuration, totalUnits } from "@northguild/gmt";
  
  // A unit object as one number.
  totalUnits({ minutes: 15 }, "seconds"); // 900
  totalUnits({ days: 1, hours: 12 }, "seconds"); // 129600
  totalUnits({ hours: 36 }, "days"); // 1.5
  
  // A unit object as the duration string the duration functions take.
  durationFromUnits({ minutes: 15 }); // "PT15M"
  durationFromUnits({ days: 1, hours: 12 }); // "P1DT12H"
  durationFromUnits({ years: 1, months: 2 }); // "P1Y2M"
  
  // A duration string as one number.
  totalDuration("PT36H", "days"); // 1.5
  
  // A calendar amount: write the string, then total it from a date.
  totalDuration(durationFromUnits({ months: 1 }), "days", { relativeTo: "2024-02-01" }); // 29
  ```
  
  Which function to use:
  
  - **`totalUnits(units, unit)`** when you hold a unit object of exact units and want one number, such as a lifetime in seconds.
  - **`durationFromUnits(units)`** when you hold a unit object and the function you call takes a duration string.
  - **`totalDuration(value, unit, options?)`** when you hold a duration string, or when the amount has a year, a month or a week in it.
  
  What each one takes:
  
  - **`totalUnits` takes exact units only**: `days`, `hours`, `minutes`, `seconds`, `milliseconds`, `microseconds` and `nanoseconds`. A day is 24 hours, as `Temporal.Duration.prototype.total` reads a day when it has no `relativeTo`. The function takes no options.
  - **A year, a month or a week returns `null` from `totalUnits`**, as a key and as the unit asked for. TC39 Temporal gives them no length without a date to measure from. `totalUnits({ weeks: 1 }, "days")` is `null`: write `{ days: 7 }`.
  - **`durationFromUnits` takes all ten units**, from `years` down to `nanoseconds`. Writing a year, a month or a week needs no date.
  - **`durationFromUnits` writes years down to minutes as given.** It carries nothing into a larger unit: `{ minutes: 90 }` is `"PT90M"`. `normalizeDuration` with `largestUnit` carries it.
  - **Seconds and the three smaller units are written together as one decimal number of seconds**, as `Temporal.Duration.prototype.toString` writes them: `{ milliseconds: 1500 }` is `"PT1.5S"`, and `{ seconds: 59, milliseconds: 1500 }` is `"PT60.5S"`.
  - **Every key is a plural unit name and every amount is a whole number.** All nonzero amounts have the same sign, as Temporal requires of a duration. A zero amount is `"PT0S"` from `durationFromUnits` and `0` from `totalUnits`.
  - **A unit set to `undefined` is absent**, as Temporal reads it: `totalUnits({ minutes: 15, hours: undefined }, "seconds")` is `900`.
  - **`unit` in `totalUnits` takes the plural or the singular name**, `"seconds"` or `"second"`, as Temporal does.
  
  What returns the sentinel, `null` from `totalUnits` and `""` from `durationFromUnits`:
  
  - **An unknown key, even beside a valid one.** `{ minutes: 15, hour: 1 }` returns the sentinel. `Temporal.Duration.from` ignores a key it does not know, so on its own it would read that object as 15 minutes and lose the hour.
  - **A fraction** (`{ minutes: 1.5 }`), **mixed signs** (`{ hours: 1, minutes: -30 }`), an object with no unit in it (`{}`), and an amount outside Temporal's duration range.
  - **A value that is not a unit object.** A duration string is one: `totalUnits("PT15M", "seconds")` is `null`. Pass a string to `totalDuration`.
  
  Also exported: the `ExactDurationUnit` type, the seven unit names `totalUnits` takes.
  
  ### Breaking changes
  
  **1. `durationAs` is renamed `totalDuration`.** TC39 Temporal calls this operation `total` (`Temporal.Duration.prototype.total`), and the name now matches `totalUnits`, which does the same for a unit object. No alias is kept.
  
  | 1.18 | 1.19 |
  | --- | --- |
  | `durationAs(value, unit, options?)` | `totalDuration(value, unit, options?)` |
  
  Migration: rename the call and its import. The arguments, the results and the subpaths are the same: `@northguild/gmt`, `@northguild/gmt/duration` and `@northguild/gmt/duration/calculate`.
  
  ```typescript
  import { totalDuration } from "@northguild/gmt/duration";
  
  totalDuration("P1DT2H30M", "hours"); // 26.5
  totalDuration("P1M", "days", { relativeTo: "2024-02-01" }); // 29
  ```
  
  **2. `era` and `eraYear` are no longer in the `fields` type of five `set*` functions.** The functions are `setDate`, `setDateTime`, `setUtc`, `setUnix` and `setZoned`. `setTime` never had them. A typed object literal that passes either one no longer compiles.
  
  No call could ever set an era. These functions refuse a value in a calendar other than ISO 8601 before they read `fields`, and the ISO 8601 calendar has no era, so Temporal's `with` finds no field in `{ era, eraYear }`. The type offered two fields that returned the sentinel alone, and that Temporal ignored beside a field the function does take. At run time, an era beside such a field now returns the sentinel too, as every field a `set*` function does not take now does: see the entry on the `fields` of `set*`.
  
  | Call | 1.18 | 1.19 |
  | --- | --- | --- |
  | `setDate("2024-01-31", { era: "ce", eraYear: 2025 })` | Compiles. Returns `""` | Does not compile. Returns `""` at run time |
  | `setDate("2024-03-10", { year: 2025, era: "ce" })` | Compiles. Returns `"2025-03-10"` | Does not compile. Returns `""` at run time |
  
  Migration: delete `era` and `eraYear` from the object. To set a year, pass `year`: `setDate("2024-03-10", { year: 2025 })` is `"2025-03-10"`, the result the call with `era` beside it gave in 1.18. The documentation of the five functions no longer lists the two fields.
  
  **3. Some calls to the `add*`, `subtract*` and `set*` functions that compile now return the sentinel.** These functions now read their `units` or `fields` object in one pass and check every value they read: see the entries on the `units` of `add*` and the `fields` of `set*`. Each call below compiles in 1.18 and in 1.19, and each one returned a value in 1.18. They compile for one of four reasons:
  
  - **A fraction is a `number`**, so `{ hour: 9.5 }` fits the type.
  - **TypeScript checks for an extra property only in an object literal**, so a variable that holds a misspelt key or an `offset` beside a real field fits the type.
  - **An object whose units or fields are getters or inherited fits the type.** A Temporal object is one: a `Temporal.Duration`, or a `Temporal.PlainDate`. So is an instance of your own class with getters.
  - **A value typed `any` fits every type**, such as the result of `JSON.parse` or `Object.create`.
  
  The functions are the 12 `add*` and `subtract*` functions and the six `set*` functions. A unit the function does not take, read from a getter or inherited, changes only `addDate`, `subtractDate`, `addTime` and `subtractTime`: the other eight take all ten units. An inherited amount that is not a number changes all 12. The sentinel is `""`, and `null` for `addUnix`, `subtractUnix` and `setUnix`.
  
  | Call | 1.18 | 1.19 |
  | --- | --- | --- |
  | `setTime("12:00:00", { hour: 9.5 })` | `"09:00:00"` | `""` |
  | `setDate("2024-01-31", fields)`, where `const fields = { year: 2025, yaer: 1 }` | `"2025-01-31"` | `""` |
  | `setZoned("2024-06-15T08:00:00+10:00[Australia/Sydney]", fields)`, where `const fields = { hour: 9, offset: "+10:00" }` | `"2024-06-15T09:00:00+10:00[Australia/Sydney]"` | `""` |
  | `setDate("2024-03-10", Temporal.PlainDate.from("2025-06-01"))` | `"2024-03-10"` | `""` |
  | `addDate("2024-01-31", Temporal.Duration.from("PT36H"))` | `"2024-02-01"` | `""` |
  | `subtractDate("2024-01-31", Temporal.Duration.from("PT36H"))` | `"2024-01-30"` | `""` |
  | `addTime("14:30:00", Temporal.Duration.from("P1DT1H"))` | `"15:30:00"` | `""` |
  | `subtractTime("14:30:00", Temporal.Duration.from("P1DT1H"))` | `"13:30:00"` | `""` |
  | `addUtc("2024-03-10T12:00:00Z", Object.create({ days: "5" }))` | `"2024-03-15T12:00:00Z"` | `""` |
  
  Migration:
  
  - **A fraction:** truncate or round it before the call. Temporal truncated it, so `Math.trunc` gives the 1.18 result: `setTime("12:00:00", { hour: Math.trunc(9.5) })` is `"09:00:00"`.
  - **A property that is no field of the function**, such as a misspelt `yaer` beside a real field, or an inherited `calendar`: delete it. A misspelt key is usually a bug the old result hid. Spell it right.
  - **An `offset` in `fields`:** delete it. `options.offset` says how the value's own offset is treated, and `options.disambiguation` picks between the two instants of a repeated wall-clock time: `setZoned("2024-06-15T08:00:00+10:00[Australia/Sydney]", { hour: 9 })` is `"2024-06-15T09:00:00+10:00[Australia/Sydney]"`.
  - **A Temporal object as `fields`:** pass a plain object of the fields to set. `setDate("2024-03-10", { year: 2025, month: 6, day: 1 })` is `"2025-06-01"`. The 1.18 call set nothing.
  - **An amount or a field value that is not a number**, such as `"5"` or `null` read from JSON: convert it to an integer number first. `addUtc("2024-03-10T12:00:00Z", { days: 5 })` is `"2024-03-15T12:00:00Z"`.
  - **A `Temporal.Duration`, or any object whose units are getters or inherited, as `units`:** pass a plain object of the units the function takes. `addDate("2024-01-31", { days: 1 })` is `"2024-02-01"`, and `addTime("14:30:00", { hours: 1 })` is `"15:30:00"`. A duration whose nonzero units the function takes still works: `addDate("2024-01-31", Temporal.Duration.from("P1D"))` is `"2024-02-01"`.
- f15fb75: The 19 UTC and Unix clock readers that take no argument now always return a value. Their documentation no longer lists `""` as a result on failure, and they no longer contain a try/catch.
  
  Reading the UTC clock cannot fail on a conformant clock, so the documented `""` was a result no caller could receive. ECMA-262 defines `Date.now()` as a whole number of milliseconds within the range of a time value (±8.64e15 ms). TC39 Temporal builds `Temporal.Now.instant()` from that reading and keeps it inside the `Instant` range. None of these functions reads the time zone of the machine: `getUtcNow` formats the instant as it is, and the others convert it with an explicit `"UTC"`, which is always a valid time zone.
  
  The functions are:
  
  - **`utc`:** `getUtcNow`, `getUtcYear`, `getUtcMonth`, `getUtcDay`, `getUtcHour`, `getUtcMinute`, `getUtcSecond`, `getUtcMillisecond`, `getUtcMicrosecond` and `getUtcNanosecond`.
  - **`unix`:** `getUnixYear`, `getUnixMonth`, `getUnixDay`, `getUnixHour`, `getUnixMinute`, `getUnixSecond`, `getUnixMillisecond`, `getUnixMicrosecond` and `getUnixNanosecond`.
  
  ```typescript
  import { getUtcNow } from "@northguild/gmt";
  
  const now = getUtcNow(); // "2024-02-29T00:00:00Z"
  
  // Earlier releases documented "" on failure, so callers wrote a check like this one.
  // It can never be true. Delete it.
  if (!now) throw new Error("clock unavailable");
  ```
  
  ### What this means for callers
  
  - **The declared return type is still `string`.** No call site stops compiling.
  - **A check such as `if (!getUtcNow())` is now dead code.** You can delete it.
  - **On a conformant clock the output is unchanged.** You can see a difference only if you replace `Date.now` with a function that returns a non-integer, or mock `Temporal.Now.instant` to throw in a test. These functions then throw, where they returned `""` before.
  
  You do not need to change any code.
  
  Unchanged: the readers that take an argument (`getUtcNowUnit`, `getUnixNowUnit`, `getUnixNow` and the `getZoned*` readers) and the readers of the system time zone (`getNow`, `getToday` and the other `plain` readers, and `getSystemTimeZone`) keep their empty result (`""` or `null`).
- f4c90fa: Add `isValidUtcTimestamp`, a check that a string is a real UTC instant written `YYYY-MM-DDTHH:MM:SS[.f]Z` and nothing else (Story CORE-78). That is the plain RFC 3339 spelling, the one readers other than Temporal expect. Use it for a timestamp from a request, or for one headed for storage.
  
  `isValidUtc` answers a wider question: can Temporal read this string as a UTC instant? It is also true for four forms outside RFC 3339 §5.6: a time without seconds, a comma before the fraction, an expanded `±YYYYYY` year and an RFC 9557 annotation. `isValidUtcTimestamp` is false for all four. `isValidUtc` does not change.
  
  ```typescript
  import { isValidUtc, isValidUtcTimestamp } from "@northguild/gmt";
  
  isValidUtcTimestamp("2026-10-06T12:00:00Z"); // true
  isValidUtcTimestamp("2026-10-06T12:00:00.123456789Z"); // true (nine fraction digits)
  isValidUtcTimestamp("0000-01-01T00:00:00Z"); // true (year 0000)
  
  // The four forms `isValidUtc` accepts and this check does not.
  isValidUtc("2026-10-06T12:00:00Z[Europe/Paris]"); // true
  isValidUtcTimestamp("2026-10-06T12:00:00Z[Europe/Paris]"); // false (RFC 9557 annotation)
  isValidUtcTimestamp("2026-10-06T12:00:00,5Z"); // false (comma before the fraction)
  isValidUtcTimestamp("-005000-01-01T00:00:00Z"); // false (expanded year)
  isValidUtcTimestamp("2026-10-06T12:00Z"); // false (no seconds)
  
  // Other spellings RFC 3339 allows, and instants that do not exist.
  isValidUtcTimestamp("2026-10-06t12:00:00z"); // false (lower-case t and z)
  isValidUtcTimestamp("2026-10-06T12:00:00+00:00"); // false (a numeric offset, not Z)
  isValidUtcTimestamp("2026-02-30T00:00:00Z"); // false (February has no 30th)
  isValidUtcTimestamp("2016-12-31T23:59:60Z"); // false (leap second)
  ```
  
  - **The shape is one spelling of the RFC 3339 §5.6 `date-time`.** A four-digit year, `0000` to `9999`. An upper-case `T`. A time with seconds. An optional fraction of one to nine digits after a dot. An upper-case `Z`, with nothing after it. `Temporal.Instant.prototype.toString()`, called with no options, writes this shape for those years.
  - **The instant is checked as well as the shape.** A day that does not exist is false. The `rfc3339DateTime` pattern alone matches 30 February. Every string that is true here is also true for `isValidUtc`.
  - **It is not the whole RFC 3339 grammar.** A lower-case `t` or `z`, a space in place of the `T`, and a numeric offset are all false, `+00:00` included. `isValidRfc3339DateTime` checks the whole grammar, with the same two GMT limits.
  - **A leap second is false**, as everywhere in GMT. Temporal would read `:60` as `:59`.
  - **It does not pick one spelling of an instant.** `12:00:00Z` and `12:00:00.000Z` are the same instant, and both are true.
  - **A reader's range and precision are its own.** A reader may still refuse or round a string that is true here: PostgreSQL has no year `0000` and keeps microseconds. See `toPgMicroseconds` and the `precision/` functions.

### Patch Changes

- a25e281: Accept a function as an options bag or an object argument, as Temporal and `Intl` do.
  
  ECMA-262's GetOptionsObject accepts any Object, and a function is an Object: Temporal reads `Object.assign(() => 0, { largestUnit: "hours" })` as `{ largestUnit: "hours" }`. GMT checked `typeof options === "object"`, so every function that takes options returned its sentinel for one. The same narrow check refused a function as a property bag or record: the `units` of `addDate` and its siblings, a `relativeTo` property bag, an interval, a leg, a business calendar, an operating schedule, a punctuality pair.
  
  ```typescript
  import { addDate, convertUtcToPlainDate } from "@northguild/gmt";
  
  convertUtcToPlainDate("2024-02-29T00:00:00Z", Object.assign(() => 0, { timeZone: "America/New_York" }));
  // "2024-02-28", as with { timeZone: "America/New_York" }; it was ""
  
  addDate("2024-01-31", Object.assign(() => 0, { months: 1 })); // "2024-02-29"; it was ""
  ```
  
  - Every options bag, property bag and record argument is checked by one helper that accepts any Object, functions included. `null`, strings, numbers, booleans, symbols and bigints are still refused with the function's sentinel.
  - An operating schedule's `weekly` record reads each weekday `"1"`–`"7"` with an ordinary property get, as Temporal reads a field list, and refuses an unknown key only when it is an own enumerable one. So a function's built-in `length` and `name` are not read as unknown weekdays, and a non-enumerable weekday still applies. An inherited weekday now applies too; it used to be ignored.
  - A member is read with an ordinary property get, as Temporal's GetOption reads one. A `cutoffSchedule` entry written as a function is therefore labelled with the function's own `name` (`""` for an anonymous one), as `{ name: "", offset }` is.
- ae8a528: Fix three defects. A UTC offset with seconds, which the library itself returns, is now accepted where a time zone is read and the result has no zone in it. Every function that returns a year now writes it the way Temporal does, which changes the result for a year below 1000 or above 9999. The operating-hours functions now see a night window at the very start of the range of instants Temporal supports.
  
  ### A stored offset is accepted where a time zone is
  
  `getTimeZoneOffset`, `getZonedOffset` and `toOffsetInstant` return a zone's real offset, and that offset can carry seconds. `Africa/Monrovia` stood at `-00:44:30` until 1972, and most time zones report an offset with seconds for dates before they adopted a standard time. A caller who passed that offset back as a time zone got the empty result. So did a caller who wrote a whole-minute offset with seconds, such as `+05:30:00`.
  
  ```typescript
  import {
    classifyLocal,
    convertUtcToPlainDateTime,
    getTimeZoneOffset,
    resolveLocal,
    toOffsetInstant,
  } from "@northguild/gmt";
  
  getTimeZoneOffset("Africa/Monrovia", "1970-01-01T12:00:00Z"); // "-00:44:30"
  
  resolveLocal("1970-01-01T12:00:00", "-00:44:30"); // "1970-01-01T12:44:30Z" (was "")
  resolveLocal("1970-01-01T12:00:00", "Africa/Monrovia"); // "1970-01-01T12:44:30Z" (the same instant, as before)
  resolveLocal("1970-01-01T12:00:00", "+05:30:00"); // "1970-01-01T06:30:00Z" (was "")
  classifyLocal("1970-01-01T12:00:00", "-00:44:30"); // "unique" (was null)
  toOffsetInstant("1970-01-01T12:44:30Z", "-00:44:30"); // { instant: "1970-01-01T12:44:30Z", offset: "-00:44:30" } (was null)
  convertUtcToPlainDateTime("1970-01-01T12:44:30Z", { timeZone: "-00:44:30" }); // "1970-01-01T12:00:00" (was "")
  ```
  
  - **The 84 functions whose result has no zone in it** now accept, in the time zone position, anything `isValidTimeZone` or `isValidUtcOffset` accepts, and every input that worked before returns what it returned before. They are `resolveLocal`, `classifyLocal`, `toOffsetInstant`, `getTimeZoneOffset`, the `getZoned*` field readers, the `utc/` and `unix/` functions that convert to a plain value, parse a field or calculate, `floorToZone`, `bucketRange`, the operating-hours functions, `freeTimeExpiry`, `chargeableDays` and `bolTimestamp`.
  - **The 28 functions that need a time zone identifier** still return the empty result for an offset with seconds, and their documentation now says why: 23 write the zone into their result (`convertUtcToZoned` and the like, and the functions that take a business calendar), and 5 pass it to `Intl.DateTimeFormat` (`formatUtc`, `formatCalendarUtc`, `formatUnix`, `formatCalendarUnix` and `formatTimeZoneName`).
  - **An offset with seconds is still not a time zone.** `isValidTimeZone("-00:44:30")` is `false` and `isValidUtcOffset("-00:44:30")` is `true`. To check what a function with a zoneless result accepts, use `isValidTimeZone(x) || isValidUtcOffset(x)`.
  - **One limit.** With an offset with seconds, a function that does arithmetic returns the empty result within the offset's seconds (under a minute) of one end of the range of instants Temporal supports: the last instant for an offset east of UTC, the first for one west. A function that only reads a value has no limit, and neither have `resolveLocal`, `classifyLocal`, `toOffsetInstant`, `getTimeZoneOffset` and `isBetweenUnix`.
  
  ```typescript
  import { convertUtcToZoned, fromOffsetInstant } from "@northguild/gmt";
  
  convertUtcToZoned("1970-01-01T12:44:30Z", "-00:44:30"); // "" (a written zone cannot carry seconds)
  convertUtcToZoned("1970-01-01T12:44:30Z", "Africa/Monrovia"); // "1970-01-01T12:00:00-00:45[Africa/Monrovia]"
  fromOffsetInstant({ instant: "1970-01-01T12:44:30Z", offset: "-00:44:30" }); // "1970-01-01T12:00:00-00:44:30"
  ```
  
  ### A year is written the same way everywhere
  
  Temporal writes a year with four digits from 0000 to 9999, and with a sign and six digits outside that range. Some functions wrote the year as a bare number, and some wrote a malformed one. All of them now write Temporal's form.
  
  ```typescript
  import {
    convertUtcToPlainDate,
    convertUtcToPlainDateTime,
    parseUnitFromDate,
    parseYearFromDate,
    parseYearFromUtc,
  } from "@northguild/gmt";
  
  parseYearFromDate("0005-06-01"); // "0005" (was "5")
  parseYearFromDate("0999-06-01"); // "0999" (was "999")
  parseYearFromDate("+010000-01-01"); // "+010000" (was "10000")
  parseYearFromUtc("-000005-01-01T00:00:00Z"); // "-000005" (was "-5")
  parseUnitFromDate("0005-06-01", "year"); // "0005" (was "5")
  parseYearFromDate("2024-03-15"); // "2024" (unchanged)
  
  convertUtcToPlainDate("-000005-01-01T00:00:00Z"); // "-000005-01-01" (was "00-5-01-01")
  convertUtcToPlainDate("+010000-01-01T00:00:00Z"); // "+010000-01-01" (was "10000-01-01", which isValidDate rejects)
  convertUtcToPlainDateTime("+010000-01-01T00:00:00Z"); // "+010000-01-01T00:00:00" (was "10000-01-01T00:00:00")
  ```
  
  - **A year from 1000 to 9999 is unchanged**, in every function.
  - **A year from 0000 to 0999 now has four digits**, and a year outside 0000–9999 has a sign and six digits, in these 14 places:
    - `parseYearFromDate`, `parseYearFromDateTime`, `parseYearFromZoned`, `parseYearFromUtc` and `parseYearFromUnix`.
    - The `"year"` unit of `parseUnitFromDate`, `parseUnitFromDateTime`, `parseUnitFromZoned`, `parseUnitFromUtc` and `parseUnitFromUnix`.
    - The `"year"` unit of `getNowUnit`, `getUtcNowUnit`, `getUnixNowUnit` and `getZonedNowUnit`.
  - **Only a year outside 0000–9999 changes** in `convertUtcToPlainDate`, `convertUtcToPlainDateTime`, `getYear`, `getUtcYear`, `getUnixYear` and `getZonedYear`. They already wrote four digits inside that range.
  - **The other units are unchanged.** A month, a day, an hour and the rest are written as before.
  
  Check any code that reads a year below 1000 or above 9999 from one of these functions and compares it as text, or stores it. `Number(year)` gives the same number as before.
  
  ### Operating hours at the start of the range
  
  At the first instant Temporal supports, the seven operating-hours functions missed a window that opened on the previous local date and runs past midnight. They now see it, cut to the first instant.
  
  ```typescript
  import { isOpenAt, nextCloseAt, operatingIntervals } from "@northguild/gmt";
  
  const night = [{ from: "22:00", to: "06:00" }];
  const schedule = {
    timeZone: "UTC",
    weekly: { 1: night, 2: night, 3: night, 4: night, 5: night, 6: night, 7: night },
  };
  
  isOpenAt("-271821-04-20T01:00:00Z", schedule); // true (was false)
  nextCloseAt("-271821-04-20T01:00:00Z", schedule); // "-271821-04-20T06:00:00Z"
  operatingIntervals(schedule, { start: "-271821-04-20T00:00:00Z", end: "-271821-04-20T12:00:00Z" });
  // [{ start: "-271821-04-20T00:00:00Z", end: "-271821-04-20T06:00:00Z" }] (was [])
  ```
  
  Only a schedule read on the first local date of that range, in the year -271821, is affected.
- f15fb75: `getSystemTimeZone()` now returns `""` when the host reports a time zone that is not usable, as its documentation says. It used to pass ICU's placeholder `"Etc/Unknown"` through.
  
  Node reports `"Etc/Unknown"` when the `TZ` environment variable is set but empty, for example `TZ: ${TZ}` in a compose file where the variable is not defined. `"Etc/Unknown"` is not an IANA time zone, so Temporal and `Intl.DateTimeFormat` both throw a `RangeError` when it is passed to them.
  
  ```typescript
  import { getSystemTimeZone } from "@northguild/gmt";
  
  // On a host started with TZ=""
  getSystemTimeZone(); // "" (was "Etc/Unknown")
  ```
  
  `getSystemTimeZone()` now returns a zone only when `isValidTimeZone` accepts it. Every other function is unchanged: `getNow`, `getToday` and the other readers of the system time zone already returned `""` or `null` on such a host.
- ebc53cc: Check the `units` object of the 12 `add*` and `subtract*` functions, and the `fields` object of the six `set*` functions, before TC39 Temporal reads them. Each property is now read once, with an ordinary property get and in the order Temporal reads them, and every value read is checked. Three things change:
  
  - **An `add*` or `subtract*` function no longer applies a unit it does not take, or an amount that is not a number, when the object inherits it.**
  - **A `set*` function no longer returns its value unchanged** for an object that does set a field, or for an argument Temporal's `with` refuses.
  - **A `set*` function now refuses what Temporal would quietly accept**: a value Temporal would convert, such as `"2025"` or `null`; a key that is no field of the function, even beside one that is; and an `offset`. The `add*` functions already held their `units` to this rule. A plain object of own fields with the right types gives the same result as before.
  
  Some of these changes make a call that compiles return the sentinel where it returned a value. **Breaking changes** in the entry that adds `totalUnits` lists them, with a migration for each.
  
  Temporal reads a duration-like object by getting each of the ten unit names from it (ToTemporalPartialDurationRecord). Its `with` methods get each field name the same way. A property get finds an own property, an inherited one, a non-enumerable one and a getter alike. GMT checked the object's own enumerable keys only. In an `add*` function, a value that check never saw still reached Temporal, and Temporal applied it. In a `set*` function, an object with no own field was read as setting nothing, and the value came back unchanged.
  
  A Temporal object has no own keys, so it passed the check too. Temporal reads a `Temporal.Duration` from its internal slots, not from its getters (ToTemporalDuration), so all its units reached Temporal unchecked. Temporal's `with` refuses a `Temporal.PlainDate` (IsPartialTemporalObject), but GMT read it as setting nothing and returned the value unchanged.
  
  ### The `units` of `add*` and `subtract*`
  
  The functions are `addDate`, `subtractDate`, `addTime`, `subtractTime`, `addDateTime`, `subtractDateTime`, `addUtc`, `subtractUtc`, `addUnix`, `subtractUnix`, `addZoned` and `subtractZoned`. Each one now reads the ten unit names once, checks every value it read, and passes Temporal only those values.
  
  | Call | 1.18 | 1.19 |
  | --- | --- | --- |
  | `addDate("2024-01-31", Temporal.Duration.from("PT36H"))` | `"2024-02-01"` | `""` |
  | `subtractDate("2024-01-31", Temporal.Duration.from("PT36H"))` | `"2024-01-30"` | `""` |
  | `addTime("14:30:00", Temporal.Duration.from("P1DT1H"))` | `"15:30:00"` | `""` |
  | `subtractTime("14:30:00", Temporal.Duration.from("P1DT1H"))` | `"13:30:00"` | `""` |
  | `addDate("2024-01-31", Object.create({ hours: 36 }))` | `"2024-02-01"` | `""` |
  | `addUtc("2024-03-10T12:00:00Z", Object.create({ days: "5" }))` | `"2024-03-15T12:00:00Z"` | `""` |
  | `addUtc("2024-03-10T12:00:00Z", { days: 5, hours: undefined })` | `""` | `"2024-03-15T12:00:00Z"` |
  
  - **A unit outside the function's set is refused wherever it is read from.** `addDate` and `subtractDate` take years, months, weeks and days. `addTime` and `subtractTime` take hours down to nanoseconds. `addDate("2024-01-31", { hours: 36 })` has always returned `""`. The same 36 hours, inherited or carried by a `Temporal.Duration`, added one day. `addTime` and `subtractTime` dropped the day of a `Temporal.Duration` and applied the rest.
  - **An amount that is not a number is refused wherever it is read from.** `{ days: "5" }` has always returned the sentinel. An inherited `"5"` reached Temporal, which converts a string to a number, and five days were added. This applies to all 12 functions.
  - **A unit the function takes, set to `undefined`, is absent**, as Temporal reads it. This holds in all 12 functions: `addDate("2024-01-31", { days: 5, years: undefined })` is `"2024-02-05"`, and `{ days: 5, hours: undefined }` reads as `{ days: 5 }` in the eight functions that take all ten units. Both returned the sentinel. An own key outside the function's set still returns the sentinel, whatever its value.
  - **An object with no unit present still returns the sentinel**: `{}`, and `{ days: undefined }`.
  - **A `Temporal.Duration` still works when its nonzero fields are units the function takes.** `addDate("2024-01-31", Temporal.Duration.from("P1D"))` is `"2024-02-01"`. The eight functions that take all ten units accept any `Temporal.Duration`, as before.
  - **Unchanged:** every call with a plain object written out, such as `{ days: 5 }`. An own key that is misspelt, or that names a unit the function does not take, still returns the sentinel, whatever its value: `addDate("2024-01-31", { days: 1, hours: undefined })` is `""`.
  - The sentinel is `""`, and `null` for `addUnix` and `subtractUnix`.
  
  ### The `fields` of `set*`
  
  The functions are `setDate`, `setTime`, `setDateTime`, `setUtc`, `setUnix` and `setZoned`. Each one now reads every property Temporal's `with` reads, once, checks every value it read, and passes Temporal only the fields the function takes. An object that sets no field still returns the value unchanged, where Temporal's `with` throws.
  
  | Call | 1.18 | 1.19 |
  | --- | --- | --- |
  | `setDate("2024-03-10", Object.create({ year: 2025 }))` | `"2024-03-10"` | `"2025-03-10"` |
  | `setDate("2024-03-10", Temporal.PlainDate.from("2025-06-01"))` | `"2024-03-10"` | `""` |
  | `setDate("2024-03-10", Object.create({ calendar: "iso8601" }))` | `"2024-03-10"` | `""` |
  | `setDate("2024-03-10", 5)` | `"2024-03-10"` | `""` |
  | `setDate("2024-03-10", { year: undefined })` | `""` | `"2024-03-10"` |
  | `setDate("2024-01-31", { year: null })` | `"0000-01-31"` | `""` |
  | `setDate("2024-01-31", { year: "2025" })` | `"2025-01-31"` | `""` |
  | `setTime("12:00:00", { hour: 9.5 })` | `"09:00:00"` | `""` |
  | `setDate("2024-01-31", { year: 2025, yaer: 1 })` | `"2025-01-31"` | `""` |
  | `setDate("2024-03-10", { year: 2025, hour: 5 })` | `"2025-03-10"` | `""` |
  | `setZoned("2024-06-15T08:00:00+10:00[Australia/Sydney]", { hour: 9, offset: "+10:00" })` | `"2024-06-15T09:00:00+10:00[Australia/Sydney]"` | `""` |
  
  The other functions change in the same way.
  
  Fields GMT now reads as Temporal does:
  
  - **An inherited field, a non-enumerable field and a field that is a getter are set**, as Temporal's `with` sets them. The function used to ignore such a field and return the value unchanged, with no sign that nothing was set.
  - **That holds close to the last instant Temporal supports**, in `setZoned` and `setUnix` too: `setZoned("+275760-09-13T08:00:00+10:00[Australia/Sydney]", Object.create({ hour: 9 }))` is `"+275760-09-13T09:00:00+10:00[Australia/Sydney]"`.
  - **A field set to `undefined` is absent.** Temporal's PrepareCalendarFields counts a field only when its value is not `undefined`. So `{ year: undefined }` is a no-op, like `{}`. It returned the sentinel.
  - **A Temporal object returns the sentinel.** Temporal's `with` refuses one (IsPartialTemporalObject). That covers `Temporal.PlainDate`, `PlainTime`, `PlainDateTime`, `PlainYearMonth`, `PlainMonthDay` and `ZonedDateTime`. It used to be a no-op.
  - **An inherited `calendar` or `timeZone` property returns the sentinel**, as an own one always has. It used to be a no-op.
  - **A value that is not an object returns the sentinel.** A number, a boolean, a bigint, a symbol and an empty string used to be a no-op.
  
  What GMT now refuses where Temporal would accept it, the same rule the `units` of `add*` follow:
  
  - **A value is not converted.** `monthCode` must be a string, and every other field an integer number. `null`, a numeric string, a boolean and a fraction return the sentinel. Temporal would read `null` as 0, `"2025"` as 2025 and `true` as 1, and cut 2025.5 to 2025. A bigint, `NaN` and an infinity return the sentinel too, as they did in 1.18, because Temporal throws for them.
  - **An own key that is no field of the function returns the sentinel, even beside a field.** A misspelt key used to return the sentinel only when no field was beside it. Beside a real field, Temporal ignored it, so `{ year: 2025, yaer: 1 }` set the year and the typo went unnoticed.
  - **A field the function does not take returns the sentinel, alone or beside a field it does take, and wherever it is read from.** That is an `hour` in `setDate`, a `year` in `setTime`, and an `era` or `eraYear` in any of the six. Temporal ignores such a field beside one it reads, and an inherited one used to be a no-op.
  - **An `offset` in `fields` returns the sentinel in `setUtc`, `setUnix` and `setZoned`.** Their `fields` type has never had one. In `setZoned` and `setUnix`, `options.offset` says how the value's own offset is treated, and `options.disambiguation` picks between the two instants of a repeated wall-clock time. A UTC instant's offset is always `+00:00`. `setZoned` used to apply an `offset` passed in `fields`.
  
  Unchanged:
  
  - **Every plain object with own fields of the right type gives the result it gave in 1.18**: integer numbers, and a string `monthCode`.
  - **A number too large for its field still follows `overflow`.** `setDate("2024-01-31", { month: 13 })` is `"2024-12-31"`, and `""` with `{ overflow: "reject" }`. A month or a day below 1, and a date outside Temporal's range, return the sentinel under either setting, as before.
  - **`{}` is a no-op**, and so is an object whose only key is a symbol.
  - The sentinel is `""`, and `null` for `setUnix`.
  - `era` and `eraYear` also leave the `fields` type of five of these functions. No call could ever set them. See breaking change 2 in the entry that adds `totalUnits`.

## 1.18.0

### Minor Changes

- 5a79155: `isInDaylightSaving` and `hasDaylightSaving` now read daylight time from a zone's own clock changes, and `hasDaylightSaving` takes a reference instant in `options.at` (Story CORE-77). `getDstTransitions`, `startOfZoned` and `getHoursInZonedDay` now find two clock changes that fall less than 14 days apart.
  
  Before, both functions compared a zone's 15 January and 15 July offsets, and `hasDaylightSaving` did so for the year 2024 only. A zone that moved its standard time during a year then read as being in daylight time afterwards: `Europe/Istanbul` has stayed at `+03:00` since 2016, and December 2016 read as daylight time.
  
  ```typescript
  import { getDstTransitions, hasDaylightSaving, isInDaylightSaving } from "@northguild/gmt";
  
  isInDaylightSaving("2015-07-01T12:00:00+03:00[Europe/Istanbul]"); // true — the clocks went back on 2015-11-08
  isInDaylightSaving("2016-12-01T12:00:00+03:00[Europe/Istanbul]"); // false — was true
  isInDaylightSaving("2019-07-15T12:00:00+01:00[Europe/Dublin]"); // true
  isInDaylightSaving("2024-01-15T12:00:00+11:00[Australia/Sydney]"); // true — southern summer
  
  hasDaylightSaving("Australia/Sydney", { at: "2024-06-15T12:00:00Z" }); // true — winter; the next period begins in October
  hasDaylightSaving("Europe/Istanbul", { at: "2015-06-15T12:00:00Z" }); // true
  hasDaylightSaving("Europe/Istanbul", { at: "2016-06-15T12:00:00Z" }); // false
  hasDaylightSaving("America/Sao_Paulo", { at: "2018-06-15T12:00:00Z" }); // true
  hasDaylightSaving("America/Sao_Paulo", { at: "2019-06-15T12:00:00Z" }); // false — the last period ended 2019-02-17
  
  getDstTransitions("America/Boa_Vista", 2000).length; // 3 — was 1
  ```
  
  - **The rule is GMT's own definition, not the tz database's daylight flag.** No JavaScript API exposes that flag, and it cannot be worked out from offsets. GMT holds no zone data: it reads the zone's offset changes from the runtime.
  - **The rule.** Daylight time runs from a forward change of a zone's clocks to the backward change that undoes it. A backward change undoes the most recent forward change of the same size not yet undone, if it comes less than 365 days after it. An instant is in daylight time when it is at or after such a forward change and before its backward change.
  - **A forward change never undone, or undone 365 days or more later, is a change of standard time.** `Europe/Istanbul` is on standard time from its last advance in March 2016.
  - **The higher of two alternating offsets is the daylight one**, as in the tz database's rearguard form. `Europe/Dublin` is in daylight time in summer, and `Africa/Casablanca` in its months at `+01:00`. The database's main form names Dublin's winter and Casablanca's Ramadan weeks as daylight time.
  - **Read as standard time, because the offsets do not show otherwise:**
    - the last summer before a zone kept its daylight offset for good. The tz database dates Istanbul's switch 2016-09-07, with no clock change, so GMT reads March to September 2016 as standard time;
    - a daylight period held 365 days or longer (`America/Santiago`, 2014 to 2016);
    - a daylight period that began, ended or was interrupted by a move of standard time, so the clocks went back by another amount or not at all (`America/Kentucky/Monticello` 2000, `Asia/Tomsk` 2002, `Asia/Jerusalem` 1948);
    - a daylight period whose end is past the last instant Temporal can represent.
  - **Read as daylight time:** a move of standard time reversed by the same amount less than 365 days later (`America/Metlakatla`, 2018 to 2019).
  - **`hasDaylightSaving(timeZone, { at })` answers for a reference instant.** It is `true` when the zone is in daylight time at `at`, or a daylight period begins less than 365 days after it. So a zone in its winter is `true`, and a zone that has stopped changing its clocks is `false`. `at` is an ISO 8601 instant string: `Z`, an offset, or a zoned string. A bracketed zone on `at` does not choose the zone that is judged; `timeZone` does.
  - **Pass `at` for an answer that does not depend on the day the code runs.** Without it the reference is the current instant. An invalid `at`, such as the date `"2024-01-15"`, returns `false`.
  - **The answer can change when the runtime's time zone data does.** An answer for a past instant changes when that data learns that a zone stopped changing its clocks.
  - **Calls cost more.** On Node 24, `isInDaylightSaving` takes 0.2 to 0.6 ms a call where 1.17 took 0.05 ms, and `hasDaylightSaving` 0.4 to 1.1 ms where 1.17 took 0.03 ms. Each call searches the zone's clock changes, up to 365 days either side, and GMT keeps no cache. Cache the result yourself if you call either in a loop.
  - **A function that walks a zone's clock changes costs two to three times more per change crossed.** GMT's search reads the zone every 5 days where the polyfill read it every 14. On Node 24, `getDstTransitions("America/New_York", 2024)` takes 0.9 ms where 1.17 took 0.4 ms, and `intervalCountZoned` by day over 30 years of `America/New_York` takes 24 ms where 1.17 took 8 ms. A span that crosses no clock change, or one or two, costs what it did.
  - **Two clock changes less than 14 days apart are now found.** `America/Boa_Vista`, `America/Noronha` and `America/Recife` went forward on 8 October 2000 and back on 15 October. The Temporal polyfill GMT runs on steps through a zone 14 days at a time and missed both changes. `getDstTransitions` now lists them, and a day beside them has the right start and length.
  
  ### Breaking changes
  
  `isInDaylightSaving`:
  
  | Call | 1.17 | 1.18 |
  | --- | --- | --- |
  | `isInDaylightSaving("2016-12-01T12:00:00+03:00[Europe/Istanbul]")` | `true` | `false` |
  | `isInDaylightSaving("2016-07-01T12:00:00+03:00[Europe/Istanbul]")` | `true` | `false` |
  | `isInDaylightSaving("2011-07-01T12:00:00+04:00[Europe/Moscow]")` | `true` | `false` |
  | `isInDaylightSaving("2018-12-01T12:00:00+09:00[Asia/Pyongyang]")` | `true` | `false` |
  | `isInDaylightSaving("2016-07-01T12:00:00-04:00[America/Caracas]")` | `true` | `false` |
  | `isInDaylightSaving("1996-07-01T12:00:00+06:30[Asia/Colombo]")` | `true` | `false` |
  | `isInDaylightSaving("2019-12-01T12:00:00+01:00[Africa/Casablanca]")` | `false` | `true` |
  | `isInDaylightSaving("+275760-09-12T20:00:00-04:00[America/New_York]")` | `true` | `false` |
  
  `hasDaylightSaving`. 1.17 took no options and compared January with July 2024:
  
  | 1.17 call | 1.17 | 1.18 call | 1.18 |
  | --- | --- | --- | --- |
  | `hasDaylightSaving("Africa/Casablanca")` | `false` | `hasDaylightSaving("Africa/Casablanca", { at: "2024-06-15T12:00:00Z" })` | `true` |
  | `hasDaylightSaving("America/Sao_Paulo")` | `false` | `hasDaylightSaving("America/Sao_Paulo", { at: "2018-06-15T12:00:00Z" })` | `true` |
  | `hasDaylightSaving("America/Asuncion")` | `true` | `hasDaylightSaving("America/Asuncion", { at: "2026-06-15T12:00:00Z" })` | `false` |
  
  Two clock changes less than 14 days apart:
  
  | Call | 1.17 | 1.18 |
  | --- | --- | --- |
  | `getDstTransitions("America/Boa_Vista", 2000)` | one change, `2000-02-27T03:00:00Z` | three: that one, `2000-10-08T04:00:00Z` and `2000-10-15T03:00:00Z` |
  | `startOfZoned("2000-10-08T01:00:00-03:00[America/Boa_Vista]", "day")` | `"2000-10-07T23:00:00-04:00[America/Boa_Vista]"` | `"2000-10-08T01:00:00-03:00[America/Boa_Vista]"` |
  | `getHoursInZonedDay("2000-10-08T12:00:00-03:00[America/Boa_Vista]")` | `null` | `23` |
  | `getHoursInZonedDay("2000-10-08T12:00:00-01:00[America/Noronha]")` | `-8881` | `23` |
  
  Unchanged: a zone that changes its clocks twice a year reads as before, in both hemispheres. So does a zone that has never changed its clocks, a fixed offset and `UTC`.
  
  Migration:
  
  - **`hasDaylightSaving(timeZone)` now answers for the current instant, not for 2024.** Pass `{ at }` wherever the result is stored, compared or tested. To ask about 2024, pass an instant in 2024.
  - **A stored `isInDaylightSaving` result** for a zone that moved its standard time can be wrong under the new rule. Recompute it.
  - **For where a zone's offset changes, use `getDstTransitions(timeZone, year)`.** It lists every change and classifies none of them. For the offset itself, use `getZonedOffset`.
- 96d3372: Add `cutoffAt`, `cutoffSchedule`, `isPastCutoff` and `timeToCutoff` to the `transport/` namespace, and the `@northguild/gmt/transport/compare` subpath (Story TRAN-10).
  
  A logistics deadline is not a fixed timestamp. It counts back from an event — a vessel's departure, a container's loading, an arrival — in the local time of the place that enforces it, and it moves when that event moves. An ocean booking carries a stack of them: documentation, VGM, gate-in, customs.
  
  ```typescript
  import { cutoffAt, cutoffSchedule, isPastCutoff, timeToCutoff } from "@northguild/gmt";
  
  // A vessel sails Friday 14 June 2024 at 18:00 in Amsterdam. "Two days before, 17:00":
  cutoffAt("2024-06-14T16:00:00Z", "P2D", { timeZone: "Europe/Amsterdam", atLocalTime: "17:00" });
  // "2024-06-12T17:00:00+02:00[Europe/Amsterdam]" — not 48 hours, which keeps 18:00
  
  cutoffSchedule("2024-06-14T16:00:00Z", [
    { name: "gate-in", offset: "P1D" },
    { name: "document", offset: "P2D", atLocalTime: "17:00" },
    { name: "VGM", offset: "P1D", atLocalTime: "10:00" },
  ], { timeZone: "Europe/Amsterdam" });
  // [ { name: "document", at: "2024-06-12T17:00:00+02:00[Europe/Amsterdam]" },
  //   { name: "VGM", at: "2024-06-13T10:00:00+02:00[Europe/Amsterdam]" },
  //   { name: "gate-in", at: "2024-06-13T18:00:00+02:00[Europe/Amsterdam]" } ]
  
  // 96 hours before an arrival is exact elapsed time, across New York's fall-back.
  cutoffAt("2024-11-05T17:00:00Z", "PT96H", { timeZone: "America/New_York" });
  // "2024-11-01T13:00:00-04:00[America/New_York]"
  
  isPastCutoff("2024-06-12T16:00:00Z", "2024-06-12T17:00:00+02:00[Europe/Amsterdam]"); // true
  timeToCutoff("2024-06-12T16:00:00Z", "2024-06-12T17:00:00+02:00[Europe/Amsterdam]"); // "-PT1H"
  ```
  
  - **`atLocalTime` pins the time of day.** With it, the offset's exact part (hours and smaller) comes off the anchor's instant, its calendar part (years, months, weeks, days) off that local date, and the cut-off is `atLocalTime` on the day it lands on. The exact part comes off first, so it can change the day. Without it, the offset is taken off as Temporal's `ZonedDateTime#subtract` takes it: `P2D` keeps the anchor's wall clock and `PT96H` is 96 elapsed hours.
  - **The anchor is the caller's event.** Loading, departure and arrival are different instants, and `cutoffAt` never guesses which one a rule means. The anchor is exact — an instant or a zoned string, whose bracket never supplies the zone — and `timeZone`, an IANA identifier or a fixed offset, is the local frame. The functions are pure: a rescheduled departure is a new call.
  - **Closures roll the way the caller says.** With a `BusinessCalendar`, a cut-off on a weekend or holiday moves by `roll`, as `rollDate` moves it. Every industry answers this differently and no standard picks one, so there is no default: `calendar` without `roll`, or `roll` without `calendar`, returns `""`. The rolled day keeps the cut-off's local time of day, and `calendar.timeZone` is not read. `cutoffAt` does not check that the cut-off comes before the anchor.
  - **A skipped hour is refused.** Every local wall time a cut-off lands on takes the first pass of a repeated hour, as RFC 5545 §3.3.5 reads it, and returns `""` for an hour the clock skipped or a day the zone deleted, rather than shifting the deadline.
  - **`cutoffSchedule` is all or nothing.** It sorts the stack by instant, keeps the given order for ties, and returns `[]` if any entry fails.
  - **The window closes at the cut-off.** `isPastCutoff` is `true` from the cut-off instant on. `timeToCutoff` is exact hours, `PT0S` at the cut-off and negative after it. Both return their sentinel for `cutoffAt`'s `""`.
  - Also exported: the `CutoffOptions`, `Cutoff`, `CutoffTime` and `CutoffScheduleOptions` types.
- 5a79155: Add `scheduleDeviation`, `classifyPunctuality`, `punctualityRate`, `bestAvailable`, `estimateDrift` and `nextDeparture` to the `transport/` namespace (Story TRAN-57). Every function that reads a moment now reads a zoned string for a zone with a sub-minute offset as the instant Temporal wrote it for, and an offset written with seconds must match its zone exactly.
  
  Every mode publishes a plan and records what happened, and measures the gap the same way. Only the tolerance differs, and the tolerance is the caller's. The other shared problem is that one field often holds four kinds of time — planned, estimated, requested and actual — and an estimate shown as an actual is the standard tracking-dashboard error.
  
  ```typescript
  import { bestAvailable, classifyPunctuality, estimateDrift, nextDeparture, punctualityRate, scheduleDeviation } from "@northguild/gmt";
  
  scheduleDeviation("2024-06-15T10:00:00Z", "2024-06-15T10:14:00Z"); // "PT14M"
  scheduleDeviation("2024-06-15T10:00:00Z", "2024-06-15T09:55:00Z"); // "-PT5M" — five minutes early
  scheduleDeviation("2024-11-03T01:30:00-04:00[America/New_York]", "2024-11-03T01:30:00-05:00[America/New_York]");
  // "PT1H" — the same wall time, an hour later across the fall-back night
  
  classifyPunctuality("2024-06-15T10:00:00Z", "2024-06-15T10:14:59Z", { late: "PT15M" }); // "onTime"
  classifyPunctuality("2024-06-15T10:00:00Z", "2024-06-15T10:15:00Z", { late: "PT15M" }); // "late"
  classifyPunctuality("2024-06-15T10:00:00Z", "2024-06-15T09:49:00Z", { late: "PT15M", early: "PT10M" }); // "early"
  
  punctualityRate([
    { planned: "2024-06-15T10:00:00Z", actual: "2024-06-15T10:05:00Z" },
    { planned: "2024-06-15T10:00:00Z", actual: "2024-06-15T10:14:00Z" },
    { planned: "2024-06-15T10:00:00Z", actual: "2024-06-15T10:16:00Z" },
    { planned: "2024-06-15T10:00:00Z", actual: "2024-06-15T09:57:00Z" },
  ], { late: "PT15M" });
  // { onTime: 3, total: 4, rate: 0.75 }
  
  bestAvailable([
    { classifier: "ACT", at: "2024-06-15T12:52:00Z", recordedAt: "2024-06-15T12:53:00Z" },
    { classifier: "EST", at: "2024-06-15T13:05:00Z", recordedAt: "2024-06-15T14:00:00Z" },
  ]);
  // { at: "2024-06-15T12:52:00Z", classifier: "ACT" } — an estimate recorded later never replaces an actual
  
  estimateDrift([
    { classifier: "EST", at: "2024-06-20T08:00:00Z", recordedAt: "2024-06-01T00:00:00Z" },
    { classifier: "EST", at: "2024-06-20T12:00:00Z", recordedAt: "2024-06-05T00:00:00Z" },
    { classifier: "EST", at: "2024-06-20T17:00:00Z", recordedAt: "2024-06-10T00:00:00Z" },
  ], { tolerance: "PT8H" });
  // { first: "2024-06-20T08:00:00Z", last: "2024-06-20T17:00:00Z", drift: "PT9H", revisions: 3, exceedsTolerance: true }
  
  const timetable = ["2024-06-15T08:00:00Z", "2024-06-15T09:30:00Z", "2024-06-15T11:00:00Z"];
  nextDeparture("2024-06-15T09:00:00Z", timetable, { minimumConnection: "PT45M" }); // "2024-06-15T11:00:00Z"
  nextDeparture("2024-06-15T06:05:00+02:00", { headway: "PT20M", from: "2024-06-15T06:00:00+02:00", to: "2024-06-15T09:00:00+02:00" });
  // "2024-06-15T06:20:00+02:00"
  ```
  
  - **A deviation is exact elapsed time.** `scheduleDeviation` returns `actual` minus `planned` with hours as the largest unit: positive when late, negative when early, `PT48H` rather than `P2D`. A delay across a fall-back night is `PT1H`, never the `PT0S` or `PT2H` a wall-clock subtraction gives. Both times are an instant or a zoned string, and the zone they are written in does not matter.
  - **"On time" needs a stated tolerance.** GMT has no default. `PunctualityTolerance` is `{ late, early? }` as ISO 8601 durations of exact time: a day is 24 hours, and years, months, weeks or a negative value return `null`. A 15-minute tolerance, a 60/120-minute pair and a day-based one are all the same call with different numbers.
  - **Both edges belong to the outside.** Exactly `late` is late, and exactly `-early` is early. Without `early`, every early arrival is on time. `classifyPunctuality` returns `null` on invalid input, as `classifyLocal` does.
  - **A rate is a count under one tolerance.** `punctualityRate` reads the tolerance once and judges every pair under it. Only `"onTime"` counts, so with an `early` tolerance an early arrival is not on time. `rate` is not rounded. An empty list, or any invalid pair, returns `null` — never a rate over the rest.
  - **The class travels with the value.** `TimestampEvent` records a `classifier` (`PLN`, `EST`, `REQ` or `ACT`, DCSA's vocabulary), the moment `at` and when it was `recordedAt`. `bestAvailable` picks an `ACT` whenever one exists, else `PLN`, else `REQ`, else `EST`, and the newest-recorded within that class. The order is GMT's and is fixed: DCSA's Port Call standard defines the classes and an estimated, requested, planned, then actual pattern, not a rule for choosing among them. It returns the class with the value, and echoes `at` exactly as written.
  - **Drift needs two estimates.** `estimateDrift` reads only the `EST` records, in recording order, and reports the last minus the first. It returns `null` with fewer than two, since one estimate has no drift. With `tolerance`, `exceedsTolerance` is `true` when the drift in either direction is greater than it; exactly the tolerance is `false`.
  - **`nextDeparture` is timetable lookup, not routing.** It returns the first departure at or after `after` plus `minimumConnection` (default `"PT0S"`); one exactly at that threshold is made. A list entry is returned exactly as written, so it can go straight into `scheduleDelivery` as a leg's `departure`. Every moment must carry its offset: a wall time without one returns `""`, because in a repeated fall-back hour it names two departures.
  - **A headway window is half-open.** `{ headway, from, to }` has the shape of a GTFS [`frequencies.txt`](https://github.com/google/transit/blob/master/gtfs/spec/en/reference.md#frequenciestxt) row. Departures are `from` plus whole headways in exact time, up to but never at `to`, and are computed from `from` rather than stepped. The result is written the way `from` was written.
  - Also exported: the `TimestampClass`, `TimestampEvent`, `PunctualityTolerance`, `Punctuality`, `PlannedActual`, `OnTimeRate`, `ClassifiedTimestamp`, `EstimateDriftOptions`, `DriftReport`, `Headway` and `NextDepartureOptions` types.
  
  ### A zoned string names one instant in every reader
  
  `Temporal.ZonedDateTime.prototype.toString` writes a zone's offset rounded to the minute. `Africa/Monrovia` stood at −00:44:30 until 1972, so Temporal writes it `-00:45`. `Temporal.ZonedDateTime.from` reads that string back to the same instant (TC39 `ToTemporalZonedDateTime` matches a minute-precision offset by minutes), but `Temporal.Instant.from` takes `-00:45` literally and lands 30 seconds late. GMT writes zoned strings and reads them back as instants, so a deviation, a span or a cut-off measured from one of its own strings was up to 30 seconds off in such a zone. Every instant reader now follows the zoned reading.
  
  ```typescript
  import { etaAtZone, isValidZonedDateTime, scheduleDeviation, toNanoseconds } from "@northguild/gmt";
  
  const written = etaAtZone("1960-01-01T01:04:30Z", "Africa/Monrovia");
  // "1960-01-01T00:20:00-00:45[Africa/Monrovia]" — Temporal rounds -00:44:30 to the minute
  
  scheduleDeviation("1960-01-01T01:04:30Z", written); // "PT0S" — was "PT30S"
  toNanoseconds(written); // -315615330000000000n, which is 01:04:30Z
  toNanoseconds("1960-01-01T00:20:00-00:45"); // -315615300000000000n — no zone, so the offset is exact
  
  isValidZonedDateTime("1960-01-01T00:20:00-00:45[Africa/Monrovia]"); // true — the rounded offset
  isValidZonedDateTime("1960-01-01T00:20:00-00:44:30[Africa/Monrovia]"); // true — the exact offset
  isValidZonedDateTime("1960-01-01T00:20:00-00:45:00[Africa/Monrovia]"); // false — seconds must be exact
  ```
  
  - **The rule.** When a string has a bracketed zone and an offset written to the minute, and that offset is the zone's real offset at that wall time rounded to the minute, the instant is the one the zone gives. Every other string keeps its written offset: one without a bracket, a `Z` instant, an offset written with seconds, and a bracket whose zone does not exist or does not fit the offset.
  - **Only zones with a sub-minute offset are affected.** These are historical offsets: local mean time, and zones such as `Africa/Monrovia` before 1972. A string in a zone whose offset is a whole number of minutes reads exactly as before.
  - **An instant reader still does not validate the bracket.** `toNanoseconds("2024-06-15T10:00:00Z[Not/AZone]")` is still the instant the `Z` names. A bracket never supplies the zone a result is rendered in: `timeZone` and `targetZone` do.
  - **Every string Temporal writes for an instant in range is now valid.** At the first seconds of the range, the rounded offset alone can read as just outside it: `-271821-04-19T23:58:45-00:01[Europe/London]` is the first instant, at London's local mean time of −00:01:15.
  - **An offset written with seconds must be the zone's offset exactly**, as TC39 `ToTemporalZonedDateTime` requires. The Temporal polyfill GMT runs on matched it by minutes, so `-00:45:00[Africa/Monrovia]` was accepted as a zoned string. GMT now corrects that in every function that reads a zoned string.
  - **A wall time repeated inside a sub-minute offset change reads as its first pass**, as it does in `Temporal.ZonedDateTime.from`. `Pacific/Niue` moved from −11:19:40 to −11:20:00 at the end of 15 October 1952, so 23:59:40 to 23:59:59 happened twice, and both passes are written `-11:20`. Write the offset with seconds (`-11:20:00`) to name the second pass.
  - **A zoned read still refuses a local date of −271821-04-19**, as `Temporal.ZonedDateTime.from` does. A zone west of Greenwich shows that date for the first hours of the instant range. `isValidInstant` and the other instant readers accept such a string; `transitTime`, `toOffsetInstant`, `isValidZonedDateTime` and the `zoned/` functions return their sentinel. Pass that instant in `Z` form.
  
  ### Breaking changes
  
  `M` is `1960-01-01T00:20:00-00:45[Africa/Monrovia]`, a string Temporal writes for `1960-01-01T01:04:30Z`. `S` is the same wall time with the offset written `-00:45:00`.
  
  | Call | 1.17 | 1.18 |
  | --- | --- | --- |
  | `toNanoseconds(M)`, likewise `toFileTime`, `toDotNetTicks`, `toNtpTimestamp`, `toExcelSerial`, `toPgMicroseconds` | `-315615300000000000n` (`01:05:00Z`) | `-315615330000000000n` (`01:04:30Z`) |
  | `spanNs("1960-01-01T01:04:30Z", M)`, likewise `spanMs` | `30000000000n` | `0n` |
  | `isValidInterval({ start: "1960-01-01T01:04:45Z", end: M })`, likewise every `interval/` function: `mergeIntervals`, `intersectIntervals`, `subtractIntervals`, `splitIntervalAt`, `sumIntervals`, `intervalContains`, `intervalsOverlap` | `true` (`end` read as `01:05:00Z`) | `false` (`end` is `01:04:30Z`, before `start`) |
  | `etaAtZone(M, "UTC")`, likewise `dwellTime`, `floorToZone`, `bucketRange` and `getTimeZoneOffset`, which read the same instant | `"1960-01-01T01:05:00+00:00[UTC]"` | `"1960-01-01T01:04:30+00:00[UTC]"` |
  | `freeTimeExpiry("1960-01-01T23:15:15-00:45[Africa/Monrovia]", 1, { basis: "calendar", timeZone: "UTC", firstDay: "eventDay" })`, likewise `chargeableDays` and `demurrageClock`, which read their events the same way | `freeTimeStart: "1960-01-02"` | `freeTimeStart: "1960-01-01"` |
  | `isValidInstant("-271821-04-19T23:58:45-00:01[Europe/London]")`, likewise `isValidSpan` | `false` | `true` |
  | `isValidZonedDateTime(S)` | `true` | `false` |
  | `transitTime(S, "PT1H")`, likewise `toOffsetInstant`, `dwellTime` without `targetZone`, and every `zoned/` function | `"1960-01-01T01:20:00-00:45[Africa/Monrovia]"` | `""` (each function's own sentinel) |
  | `durationAs("P1D", "hours", { relativeTo: S })`, likewise `normalizeDuration` and `compareDurations` | `24` | `null` |
  | `convertZonedToUtc("1952-10-15T23:59:59-11:20:00[Pacific/Niue]")` | `"1952-10-16T11:19:39Z"` (the first pass) | `"1952-10-16T11:19:59Z"` (the second pass, which `-11:20:00` names) |
  
  Unchanged: a string without a bracket, a `Z` instant, and any string in a zone whose offset is a whole number of minutes. `toOffsetInstant(M)`, `transitTime(M, …)` and the `zoned/` functions already read `M` through its zone.
  
  Migration:
  
  - **A stored instant computed from a zoned string in a sub-minute-offset zone** moves by up to 30 seconds, to the instant Temporal wrote the string for. Recompute it. To keep the old reading, drop the bracket: `toNanoseconds("1960-01-01T00:20:00-00:45")` reads the offset as written.
  - **A zoned string whose offset has seconds that are not the zone's** is now invalid. Write the zone's exact offset (`-00:44:30[Africa/Monrovia]`) or the minute-rounded one Temporal writes (`-00:45[Africa/Monrovia]`).
- 9067590: Read two adjacent single quotes in a parse pattern as one literal quote, wherever they appear.
  
  `parseDateWithPattern`, `parseTimeWithPattern` and `parseDateTimeWithPattern` follow the Unicode UTS #35 date format pattern rules for literal text. UTS #35 gives `''` one meaning, a literal `'`, inside and outside quoted text. These functions applied it only inside quoted text such as `'o''clock'`, and read `''` anywhere else as nothing at all. A pattern such as `"MMM d, ''yy"` now reads `"Mar 15, '24"`.
  
  ### Breaking changes
  
  A pattern with `''` outside quoted text now needs a `'` in the value at that position.
  
  | Call | 1.17 | 1.18 |
  | --- | --- | --- |
  | `parseDateWithPattern("2024'01'15", "yyyy''MM''dd")` | `""` | `"2024-01-15"` |
  | `parseDateWithPattern("20240115", "yyyy''MM''dd")` | `"2024-01-15"` | `""` |
  | `parseTimeWithPattern("14'30", "HH''mm")` | `""` | `"14:30:00"` |
  | `parseTimeWithPattern("1430", "HH''mm")` | `"14:30:00"` | `""` |
  | `parseDateTimeWithPattern("2024-01-15'14:30:00", "yyyy-MM-dd''HH:mm:ss")` | `""` | `"2024-01-15T14:30:00"` |
  | `parseDateTimeWithPattern("2024-01-1514:30:00", "yyyy-MM-dd''HH:mm:ss")` | `"2024-01-15T14:30:00"` | `""` |
  | `parseDateWithPattern("''2024-01-15", "''''yyyy-MM-dd")` | `""` | `"2024-01-15"` |
  | `parseDateWithPattern("'2024-01-15", "''''yyyy-MM-dd")` | `"2024-01-15"` | `""` |
  
  Four quotes in a row are two literal quotes, not one. Quoted text is unchanged: `'at'` still reads `at`, `'o''clock'` still reads `o'clock`, and a quote that never closes still makes the pattern malformed.
  
  To keep fields adjacent with nothing between them, remove the `''` from the pattern: `"yyyyMMdd"` reads `"20240115"`.
- 9067590: Accept `timeZone: "local"` for the system time zone in the `utc` readers and converters, as the `utc` formatters and every `unix` function already do.
  
  Before, `"local"` returned the empty result (`""` or `null`) from these functions, while `formatUtc`, `formatCalendarUtc`, `formatRelativeUtc` and the matching `unix` functions read it as the system zone. Every `utc` function that takes a `timeZone` option now reads it the same way: omitted is UTC, `"local"` is the system time zone, and an IANA name or a UTC offset is that zone.
  
  This applies to `parseDateFromUtc`, `parseTimeFromUtc`, `parseYearFromUtc`, `parseMonthFromUtc`, `parseWeekFromUtc`, `parseDayFromUtc`, `parseDayOfWeekFromUtc`, `parseHourFromUtc`, `parseMinuteFromUtc`, `parseSecondFromUtc`, `parseMillisecondFromUtc`, `parseMicrosecondFromUtc`, `parseNanosecondFromUtc`, `parseUnitFromUtc`, `convertUtcToPlainDate`, `convertUtcToPlainTime` and `convertUtcToPlainDateTime`.
  
  ```typescript
  import { convertUtcToPlainDate, parseHourFromUtc } from "@northguild/gmt";
  
  // On a machine whose time zone is Asia/Tokyo (UTC+9)
  parseHourFromUtc("2024-01-30T20:30:45Z"); // "20", unchanged: an omitted zone is UTC
  parseHourFromUtc("2024-01-30T20:30:45Z", { timeZone: "Asia/Tokyo" }); // "05", unchanged
  parseHourFromUtc("2024-01-30T20:30:45Z", { timeZone: "local" }); // "05" — was ""
  convertUtcToPlainDate("2024-01-30T20:30:45Z", { timeZone: "local" }); // "2024-01-31" — was ""
  ```
  
  Unchanged: an omitted `timeZone` still reads UTC, never the system zone, and an unknown zone still returns the empty result. `convertUtcToZoned` takes its zone as a required argument and still accepts only an IANA name or a UTC offset, as `convertUnixToZoned` does.
- 2c069f5: Add operating hours to `calendar/`: `recurringWindows`, `operatingIntervals`, `isOpenAt`, `nextOpenAt`, `nextCloseAt`, `operatingTimeBetween` and `addOperatingTime` (Story CORE-55).
  
  A business day answers "is Thursday a working day". A terminal gate, a support desk, a customs office or a night curfew asks more: is it open now, how many open hours have passed, and when does an SLA measured in open hours fall due. One `OperatingSchedule` answers all of them: a zone, windows of local wall time for each ISO weekday, holiday dates, and dated overrides.
  
  ```typescript
  import { addOperatingTime, nextOpenAt, operatingIntervals, operatingTimeBetween, recurringWindows } from "@northguild/gmt";
  
  const nineToFive = [{ from: "09:00", to: "17:00" }];
  const desk = {
    timeZone: "America/New_York",
    weekly: { 1: nineToFive, 2: nineToFive, 3: nineToFive, 4: nineToFive, 5: nineToFive },
    holidays: ["2024-07-04"],
    overrides: [{ date: "2024-07-05", windows: [{ from: "10:00", to: "12:00" }] }],
  };
  
  operatingIntervals(desk, { start: "2024-07-04T04:00:00Z", end: "2024-07-06T04:00:00Z" });
  // [{ start: "2024-07-05T14:00:00Z", end: "2024-07-05T16:00:00Z" }] — holiday closed, Friday overridden
  nextOpenAt("2024-06-15T16:00:00Z", desk); // "2024-06-17T13:00:00Z" — Saturday noon to Monday 09:00 local
  operatingTimeBetween("2024-06-14T20:00:00Z", "2024-06-17T14:00:00Z", desk); // "PT2H"
  addOperatingTime("2024-06-14T20:00:00Z", "PT8H", desk); // "2024-06-17T20:00:00Z" — Monday 16:00 local
  addOperatingTime("2024-06-14T20:00:00Z", "PT8H", desk, { within: "P1D" }); // ""
  
  recurringWindows(
    { 6: [{ from: "23:00", to: "06:00" }] },
    { start: "2024-11-02T00:00:00Z", end: "2024-11-04T00:00:00Z" },
    "America/New_York",
  );
  // [{ start: "2024-11-03T03:00:00Z", end: "2024-11-03T11:00:00Z" }] — 8 hours across the fall-back night
  ```
  
  - **Windows are half-open local wall time.** A `to` at or before its `from` wraps past midnight (`23:00`–`06:00` is a night, `00:00`–`00:00` a whole day). A window belongs to the date it starts on, so a Friday holiday or override removes or replaces a Friday-night window and a Saturday one does not. Windows that overlap or touch are merged.
  - **Every window edge goes through `resolveLocal`.** `disambiguation` defaults to `"compatible"`: an edge in a repeated fall-back hour takes the earlier instant, and one in a skipped spring-forward hour moves forward by the gap. `"earlier"` and `"later"` pick the other instant. `"reject"` returns the sentinel when a window with an ambiguous or nonexistent edge could change the answer, and ignores one that cannot. Every function takes the option.
  - **Dates are the zone's real local dates.** Holidays and overrides are ISO dates in the schedule's zone. A `BusinessCalendar` can be passed as `holidays`; its `holidays` are read and its `weekend` is not. An override wins over a holiday, and `windows: []` closes a date. A date the zone deleted has no windows, and a date the clock re-enters after a fall-back is walked once.
  - **Open time is exact elapsed time.** `operatingTimeBetween` sums the open intervals inside `[start, end)` with hours as the largest unit, the same number `sumIntervals` gives for their intersections with the range. `addOperatingTime` is its inverse: the earliest instant at which that much open time has passed. Its duration is hours and smaller; a duration with days, weeks, months or years returns `""`, because `P1D` of open time could mean 24 open hours or one working day.
  - **Searches have a stated horizon.** `nextOpenAt`, `nextCloseAt` and `addOperatingTime` search up to `within` after the input (default `"P1Y"`, added in the schedule's zone). An answer exactly at the horizon counts; past it they return `""`. `nextOpenAt` returns the input when it is already open, and `nextCloseAt` returns the input when it is already closed.
  - **Walks are bounded.** A range spanning more than 10,000 local dates (about 27 years) from its start's date, or a search that would go that far past its input, returns the sentinel, never a truncated answer. A search answers as soon as its answer is certain, and a horizon past Temporal's last instant stops there.
  - Also exported: the `OperatingSchedule`, `LocalWindow`, `OperatingOverride` and `IsoWeekday` types under `/types`. The subpath `@northguild/gmt/calendar/hours` joins the package exports.
- 9067590: Read each option once per call, convert it once, and read inherited options in every formatter that passes its options to `Intl.DateTimeFormat`.
  
  **One read per option.** 56 functions read an option twice or more: once to check it or to choose its default, and again to use it. An options object whose property is a getter could answer a different value each time, so the value that was checked was not the value that was used. ECMA-402 and the Temporal specification read an option with one `Get` (`GetOption`), and every function that takes an `options` object now does the same.
  
  ```typescript
  import { getZonedNow } from "@northguild/gmt";
  
  let reads = 0;
  const options = {
    get smallestUnit() {
      reads += 1;
      return reads === 1 ? ("minute" as const) : undefined;
    },
  };
  
  // With the clock at 2024-02-29T00:00:00Z
  getZonedNow("UTC", options); // "2024-02-29T00:00+00:00[UTC]" — was "2024-02-29T00:00:00+00:00[UTC]"
  reads; // 1 — was 2
  ```
  
  **One conversion per option.** `GetOption` also converts the value it read once: to a string, or to a number for `fractionalSecondDigits`. Twelve functions asked an option given as an object for its value twice, once to check it and once to use it, so the object could answer `"long"` to the check and `"narrow"` to the formatter. They now ask once and use that answer throughout.
  
  **Inherited options.** ECMA-402 reads an option with `Get`, which follows the prototype chain, so an option an object inherits is an option. Five functions copied only the options an object holds itself and ignored the rest. They now read each option as `Intl.DateTimeFormat` does.
  
  A plain options object whose values are strings, numbers and booleans gives the same result as before.
  
  ### Breaking changes
  
  An inherited option is now read. Each call below passes `Object.create({ dateStyle: "full" })` as `options`.
  
  | Call | 1.17 | 1.18 |
  | --- | --- | --- |
  | `formatUtc("2024-03-15T20:00:00Z", "en-US", options)` | `"3/15/2024, 8:00:00 PM"` | `"Friday, March 15, 2024"` |
  | `formatUnix(1710532800000, "en-US", options)` | `"3/15/2024, 8:00:00 PM"` | `"Friday, March 15, 2024"` |
  | `formatZonedDateTime("2024-03-15T20:00:00+00:00[UTC]", "en-US", options)` | `"3/15/2024"` | `"Friday, March 15, 2024"` |
  | `formatZonedRange("2024-03-15T20:00:00+00:00[UTC]", "2024-03-17T20:00:00+00:00[UTC]", "en-US", options)` | `"3/15/2024 - 3/17/2024"` | `"Friday, March 15 - Sunday, March 17, 2024"` |
  | `formatZonedToParts("2024-03-15T20:00:00+00:00[UTC]", "en-US", options)` | The parts of `"3/15/2024"`: month, day and year | The parts of `"Friday, March 15, 2024"`: weekday, month, day and year |
  
  To keep the 1.17 result, pass an object that does not inherit the option, for example `{}` or `Object.create(null)`. The other seven formatters (`formatDate`, `formatDateRange`, `formatDateTime`, `formatDateTimeRange`, `formatDateToParts`, `formatDateTimeToParts`, `formatTime`) already read inherited options and are unchanged.
  
  An option given as an object is now converted once. In the calls below `month` is an object whose `toString` returns `"long"` the first time and `"narrow"` after that, and `later` is one that returns `"later"` and then `"earlier"`.
  
  | Call | 1.17 | 1.18 |
  | --- | --- | --- |
  | `formatDate("2024-03-15", "en-US", { month, day: "numeric" })`, likewise `formatDateTime`, `formatUtc` and `formatUnix` for the same day | `"M 15"` | `"March 15"` |
  | `formatDateRange("2024-03-15", "2024-03-17", "en-US", { month, day: "numeric" })`, likewise `formatDateTimeRange` | `"M 15 - 17"` | `"March 15 - 17"` |
  | `formatDateToParts("2024-03-15", "en-US", { month, day: "numeric" })`, likewise `formatDateTimeToParts` | A month part of `"M"` | A month part of `"March"` |
  | `formatTime("20:05:00", "en-US", { hour, minute: "2-digit" })`, where `hour` returns `"2-digit"` and then `"numeric"` | `"8:05 PM"` | `"08:05 PM"` |
  | `formatTime("20:05:00", "en-US", { timeStyle: new String("long") })` | `"8:05:00 PM UTC"` | `"8:05:00 PM"` |
  | `formatDateTime("2024-03-15T20:05:00", "en-US", { timeStyle: new String("full") })` | `"8:05:00 PM Coordinated Universal Time"` | `"8:05:00 PM"` |
  | `addZoned("2024-11-02T01:30:00-04:00[America/New_York]", { days: 1 }, { disambiguation: later })` | `"2024-11-03T01:30:00-04:00[America/New_York]"` | `"2024-11-03T01:30:00-05:00[America/New_York]"` |
  | `subtractZoned("2024-11-04T01:30:00-05:00[America/New_York]", { days: 1 }, { disambiguation: later })` | `"2024-11-03T01:30:00-04:00[America/New_York]"` | `"2024-11-03T01:30:00-05:00[America/New_York]"` |
  | `intervalFromDurationZoned("2024-11-02T01:30:00-04:00[America/New_York]", "P1D", "start", { disambiguation: later })` | An `end` of `"2024-11-03T01:30:00-04:00[America/New_York]"` | An `end` of `"2024-11-03T01:30:00-05:00[America/New_York]"` |
  
  TypeScript rejects an object where each of these options expects a string, so only untyped callers and casts are affected. Pass the string itself and the result is the same in both versions.
- 9067590: Return `""` from the `formatRelative*` functions for a `largestUnit` their type does not list.
  
  Each function lists the units its values have: `formatRelativeDate` the date units, `formatRelativeTime` the time units, and the other four all seven. The type already rejected any other unit, but at run time `formatRelativeDate` wrote a date distance in hours and `formatRelativeTime` accepted `"day"`. Temporal throws `RangeError` for a unit outside the units of the type: `Temporal.PlainDate.prototype.until` rejects `largestUnit: "hour"`, and `Temporal.PlainTime.prototype.until` rejects `"day"`. The functions now follow that rule and return `""`.
  
  One rule here is GMT's own and stricter than Temporal: a `largestUnit` that is not a string returns `""`. Temporal converts any value to a string first, so it accepts `["day"]` and an object whose `toString` returns `"day"`. GMT takes string inputs, and its other functions that check a unit (`roundDate`, `roundDateTime`, `roundUtc`, `roundZoned`, `startOfDate`, `durationAs`, `areDatesEqualBy`) already reject a value that is not a string, so the `formatRelative*` functions now do too.
  
  | Function | `largestUnit` accepts, singular or plural |
  | --- | --- |
  | `formatRelativeDate` | `"day"`, `"week"`, `"month"`, `"year"` |
  | `formatRelativeTime` | `"second"`, `"minute"`, `"hour"` |
  | `formatRelativeDateTime`, `formatRelativeUtc`, `formatRelativeUnix`, `formatRelativeZoned` | `"second"`, `"minute"`, `"hour"`, `"day"`, `"week"`, `"month"`, `"year"` |
  
  A listed unit, singular or plural, formats as before. An omitted `largestUnit`, or one passed as `undefined`, still picks the unit from the distance.
  
  ### Breaking changes
  
  | Call | 1.17 | 1.18 |
  | --- | --- | --- |
  | `formatRelativeDate("2024-01-03", "en-US", { reference: "2024-01-01", largestUnit: "hour" })`, likewise `"hours"` | `"in 48 hours"` | `""` |
  | The same call with `"minute"` or `"minutes"` | `"in 2,880 minutes"` | `""` |
  | The same call with `"second"` or `"seconds"` | `"in 172,800 seconds"` | `""` |
  | `formatRelativeTime("05:00", "en-US", { reference: "00:00", largestUnit: "day" })`, likewise `"days"` | `"today"` | `""` |
  | Any of the six functions with a `largestUnit` that is not a string, such as `["day"]` or an object whose `toString` returns `"day"` (GMT's rule; Temporal accepts these) | The value was converted to a string and formatted, for example `"in 2 days"` | `""` |
  
  TypeScript already rejected each of these calls, so only untyped callers and `as never` casts are affected.
  
  To write a date distance in a time unit, give both dates a time and call `formatRelativeDateTime`:
  
  ```typescript
  import { formatRelativeDateTime } from "@northguild/gmt";
  
  formatRelativeDateTime("2024-01-03T00:00:00", "en-US", {
    reference: "2024-01-01T00:00:00",
    largestUnit: "hour",
  }); // "in 48 hours"
  ```
- 511b394: Add `crossingTime` and `scheduleDelivery` to the `transport/` namespace (Story TRAN-9).
  
  A crossing — a canal transit, a strait passage, a border queue — is logged as two instants and read on the clock of whoever runs it. A multi-leg move — truck, ship, rail — is one departure, a duration per leg and a handling time at each handoff, and the handoffs are where a naive ETA loses an hour. Every leg boundary here is an exact instant; local time is rendered only at the edges.
  
  ```typescript
  import { crossingTime, scheduleDelivery } from "@northguild/gmt";
  
  crossingTime("2024-03-10T05:00:00Z", "2024-03-10T12:00:00Z", "America/New_York");
  // { duration: "PT7H", enter: "2024-03-10T00:00:00-05:00[America/New_York]",
  //   exit: "2024-03-10T08:00:00-04:00[America/New_York]" } — seven hours across the spring-forward
  
  const legs = [
    { departure: "2024-06-14T08:00:00", duration: "PT6H", timeZone: "Asia/Shanghai", dwellAfter: "PT12H", mode: "truck" },
    { departure: "2024-06-15T10:00:00+08:00[Asia/Shanghai]", duration: "PT336H", timeZone: "America/Los_Angeles", dwellAfter: "PT48H", mode: "ship" },
    { duration: "PT70H", timeZone: "America/Chicago", mode: "rail" },
  ];
  scheduleDelivery(legs, { startTimeZone: "Asia/Shanghai" });
  // { eta: "2024-07-03T19:00:00-05:00[America/Chicago]", legTimes: [
  //   { arrival: "2024-06-14T06:00:00Z", localArrival: "2024-06-14T14:00:00+08:00[Asia/Shanghai]", dwellAfter: "PT12H", mode: "truck" },
  //   { arrival: "2024-06-29T02:00:00Z", localArrival: "2024-06-28T19:00:00-07:00[America/Los_Angeles]", dwellAfter: "PT48H", mode: "ship" },
  //   { arrival: "2024-07-04T00:00:00Z", localArrival: "2024-07-03T19:00:00-05:00[America/Chicago]", dwellAfter: "PT0S", mode: "rail" } ] }
  
  scheduleDelivery([legs[0], { ...legs[1], departure: "2024-06-14T20:00:00+08:00[Asia/Shanghai]" }], { startTimeZone: "Asia/Shanghai" });
  // null — the sailing leaves inside the truck leg's 12-hour dwell: a missed connection
  ```
  
  - **`crossingTime` measures, it does not count days.** It returns the exact elapsed duration, hours as the largest unit, and the entry and exit rendered in `targetZone`, an IANA identifier or a fixed offset. `targetZone` is always the rendering zone; a bracketed zone on the input never is. A crossing that needs a day count is a dwell — use `dwellTime`. An exit before the entry returns `null`; a zero-length crossing is `PT0S`.
  - **`dwellAfter` is the minimum connect time.** A leg leaves at its own `departure`, or, when it has none, at the previous arrival plus the previous leg's `dwellAfter`. A scheduled departure earlier than that — inside the dwell or before the arrival — is a missed connection and returns `null`; equal passes, so a zero-slack connection is feasible. `dwellAfter` is echoed as written, `"PT0S"` when omitted. The last leg's dwell is validated and echoed but never added to an instant, so it cannot turn a representable ETA into `null`.
  - **Departures must be exact, with two wall-time exceptions.** An instant (`Z` or an offset) or a zoned string, whose bracketed zone must be real and agree with its offset. Schedules are published as local wall times, so a zoneless first departure is read in `startTimeZone`, and a zoneless later-leg departure is read in the _previous_ leg's own `timeZone` — leg N−1's destination is exactly leg N's departure zone. Zoneless without one of these returns `null`; the missed-connection check still applies after resolution.
  - **Wall times resolve as `"compatible"`.** An ambiguous wall time — a fall-back hour the clock ran through twice — resolves to the earlier instant; a skipped one resolves to the later instant. Write the offset to pick the other pass of a repeated hour. At a hub, a printed timetable never says which pass it means, so on any leg but the first a repeated hour takes the earliest pass at or after the previous arrival plus its dwell; when neither is that late, the connection is missed.
  - **Durations follow `transitTime`.** Time units are elapsed time, a day is 24 hours, and years, months and weeks return `null`. A negative leg returns `null`: a leg cannot arrive before it departs. A single-leg schedule is exactly `transitTime` composed with `etaAtZone`.
  - **Tags are opaque.** `mode`, `origin` and `destination` are echoed onto each `LegTime`, and absent when not supplied, so a caller can join results to its own records. GMT never resolves a code to a zone; `timeZone` is the caller's fact. An empty legs array returns `{ eta: "", legTimes: [] }`.
  - Also exported: the `Crossing`, `Leg`, `LegTime`, `ScheduleDeliveryOptions` and `DeliverySchedule` types.
- 9067590: Remove the `DurationUnit` type from the public exports.
  
  No public function takes or returns `DurationUnit`. It only typed two private lookup tables inside `formatDuration`, so it now lives there.
  
  ### Breaking changes
  
  | Import | 1.17 | 1.18 |
  | --- | --- | --- |
  | `import type { DurationUnit } from "@northguild/gmt"`, likewise from `@northguild/gmt/types` | The union `"years" \| "months" \| "weeks" \| "days" \| "hours" \| "minutes" \| "seconds"` | Not exported |
  
  For the unit keys a function accepts, import the type its signature names: `DateDurationUnit`, `TimeDurationUnit` or `DateTimeDurationUnit`. `DateTimeDurationUnit` is a wider union than `DurationUnit` was, so code that needs exactly the seven keys above declares that union itself.

### Patch Changes

- 9067590: Keep the millisecond default of `getZonedNow` when `smallestUnit` is passed as `undefined`, and read no option but `smallestUnit`.
  
  Before, `{ smallestUnit: undefined }` replaced the default, and the string was written with as many fractional digits as the clock reading needed: none on a whole second. An option whose value is `undefined` is now read as absent, as `GetOption` reads it in ECMA-402 and in the Temporal specification, so the documented default applies.
  
  ```typescript
  import { getZonedNow } from "@northguild/gmt";
  
  // With the clock at 2024-02-29T00:00:00Z
  getZonedNow("UTC"); // "2024-02-29T00:00:00.000+00:00[UTC]"
  getZonedNow("UTC", { smallestUnit: undefined }); // "2024-02-29T00:00:00.000+00:00[UTC]" — was "2024-02-29T00:00:00+00:00[UTC]"
  getZonedNow("UTC", { smallestUnit: "second" }); // "2024-02-29T00:00:00+00:00[UTC]", unchanged
  ```
  
  Before, the whole options object also went to Temporal's `toString`, so a key the function does not document changed the string. TypeScript rejects these keys; a JavaScript caller, or an object built elsewhere and passed through, could still carry them. Now only `smallestUnit` is read. The string always has the offset and the bracketed time zone, and units smaller than `smallestUnit` are always truncated, as the documentation says.
  
  ```typescript
  // With the clock at 2024-02-29T00:00:00.999Z
  const rounding = { smallestUnit: "second", roundingMode: "ceil" };
  getZonedNow("UTC", rounding as never); // "2024-02-29T00:00:00+00:00[UTC]" — was "2024-02-29T00:00:01+00:00[UTC]"
  getZonedNow("UTC", { timeZoneName: "never" } as never); // "2024-02-29T00:00:00.999+00:00[UTC]" — was "2024-02-29T00:00:00.999+00:00"
  getZonedNow("UTC", { offset: "never" } as never); // "2024-02-29T00:00:00.999+00:00[UTC]" — was "2024-02-29T00:00:00.999[UTC]"
  getZonedNow("UTC", { roundingMode: "bogus" } as never); // "2024-02-29T00:00:00.999+00:00[UTC]" — was ""
  ```
  
  Unchanged: a call with no options, with `{}`, or with any `smallestUnit` from `"minute"` to `"nanosecond"`. A `smallestUnit` outside that range still returns `""`.
- 9067590: Accept `timeStyle: "long"` in the type of `formatCalendarUtc`, `formatCalendarUnix` and `formatCalendarZoned`, not only at run time.
  
  `timeStyle` is the `timeStyle` of `Intl.DateTimeFormat`, which takes `"short"`, `"medium"`, `"long"` and `"full"`. The three functions formatted `"long"` when called from JavaScript but rejected it in TypeScript.
  
  ```typescript
  import { formatCalendarUtc } from "@northguild/gmt";
  
  formatCalendarUtc("2024-03-16T18:30:00Z", "en-US", {
    reference: "2024-03-15T13:00:00Z",
    timeStyle: "long",
  }); // "tomorrow at 6:30:00 PM UTC" — was a type error
  ```
  
  No output changes. `formatCalendar` is unchanged: a plain date-time has no time zone, so its type offers `"short"` and `"medium"` only.
- 9067590: Stop `splitIntervalByUnitUnix` returning empty or repeated pieces when the step is finer than the epoch unit, and always end the last piece of `splitIntervalByUnitZoned` at the `end` you passed.
  
  **A step finer than the epoch unit.** Boundaries are floored to whole seconds or milliseconds, so several finer steps used to floor to the same value and come back as empty pieces. Such a split now returns one piece per epoch unit, and `maxPieces` counts those pieces rather than the finer steps.
  
  ```typescript
  import { splitIntervalByUnitUnix } from "@northguild/gmt";
  
  splitIntervalByUnitUnix(0, 2, "millisecond", 500, { epochUnit: "seconds" });
  // was [{ start: 0, end: 0 }, { start: 0, end: 1 }, { start: 1, end: 1 }, { start: 1, end: 2 }]
  // now [{ start: 0, end: 1 }, { start: 1, end: 2 }]
  
  splitIntervalByUnitUnix(0, 1, "microsecond", 500);
  // was [{ start: 0, end: 0 }, { start: 0, end: 1 }]
  // now [{ start: 0, end: 1 }]
  
  splitIntervalByUnitUnix(0, 2000, "millisecond", 1, { epochUnit: "seconds" }).length;
  // was 0 (2,000,000 steps passed the default limit), now 2000
  ```
  
  A step of one epoch unit or more is unchanged.
  
  **`start` and `end` in different zones.** When the last step landed exactly on `end`, `splitIntervalByUnitZoned` wrote that last boundary in `start`'s zone. It now returns the `end` argument in its own zone, as it already did when the last step passed `end`.
  
  ```typescript
  import { splitIntervalByUnitZoned } from "@northguild/gmt";
  
  splitIntervalByUnitZoned(
    "2024-01-01T00:00:00-05:00[America/New_York]",
    "2024-01-01T11:00:00+00:00[Europe/London]",
    "hour",
    3,
  ).at(-1)?.end;
  // was "2024-01-01T06:00:00-05:00[America/New_York]" — the same instant
  // now "2024-01-01T11:00:00+00:00[Europe/London]"
  ```
  
  The same holds when `end` is another spelling of `start`'s zone, such as `[+00:00]` against `[UTC]`: the last `end` is the argument as you wrote it.
  
  ```typescript
  splitIntervalByUnitZoned(
    "2024-01-01T00:00:00+00:00[UTC]",
    "2024-01-01T06:00:00+00:00[+00:00]",
    "hour",
    3,
  ).at(-1)?.end;
  // was "2024-01-01T06:00:00+00:00[UTC]"
  // now "2024-01-01T06:00:00+00:00[+00:00]"
  ```
- 9067590: Accept plural unit names in the type of the `largestUnit` option of the `formatRelative*` functions, not only at run time.
  
  `formatRelativeUnix` already typed `largestUnit` as singular or plural. The other five functions accepted `"hours"` when called from JavaScript but rejected it in TypeScript. Their types now accept the plural of every unit they already listed:
  
  | Function | `largestUnit` now also accepts |
  | --- | --- |
  | `formatRelativeUtc`, `formatRelativeZoned`, `formatRelativeDateTime` | `"years"`, `"months"`, `"weeks"`, `"days"`, `"hours"`, `"minutes"`, `"seconds"` |
  | `formatRelativeDate` | `"years"`, `"months"`, `"weeks"`, `"days"` |
  | `formatRelativeTime` | `"hours"`, `"minutes"`, `"seconds"` |
  
  ```typescript
  import { formatRelativeUtc } from "@northguild/gmt";
  
  const reference = "2024-03-17T12:00:00Z";
  
  formatRelativeUtc("2024-03-17T10:00:00Z", "en-US", { reference, largestUnit: "hour" }); // "2 hours ago", unchanged
  formatRelativeUtc("2024-03-17T10:00:00Z", "en-US", { reference, largestUnit: "hours" }); // "2 hours ago" — was a type error
  ```
  
  No output changes: a plural names the same unit as its singular, as it does in `Intl.RelativeTimeFormat` and Temporal.
- 9067590: Return `""` from the `formatRelative*` functions for a `roundingMethod` that is not `"floor"`, `"ceil"` or `"round"`.
  
  Before, the value was used as the name of a `Math` function. Any name `Math` has was accepted, so `"abs"`, `"trunc"`, `"sign"`, `"random"` and inherited keys such as `"constructor"` produced a wrong phrase instead of the empty string that invalid input returns. The method is now matched against the three listed values only.
  
  This applies to `formatRelativeDate`, `formatRelativeTime`, `formatRelativeDateTime`, `formatRelativeZoned`, `formatRelativeUtc` and `formatRelativeUnix`.
  
  ```typescript
  import { formatRelativeUtc } from "@northguild/gmt";
  
  const options = {
    reference: "2024-03-17T12:00:00Z",
    largestUnit: "hour",
    numeric: "always",
  } as const;
  
  // 10:30 is 1.5 hours before the reference
  formatRelativeUtc("2024-03-17T10:30:00Z", "en-US", options); // "1 hour ago" (−1.5 rounds to −1), unchanged
  formatRelativeUtc("2024-03-17T10:30:00Z", "en-US", { ...options, roundingMethod: "floor" }); // "2 hours ago", unchanged
  formatRelativeUtc("2024-03-17T10:30:00Z", "en-US", { ...options, roundingMethod: "abs" as never }); // "" — was "in 1.5 hours"
  formatRelativeUtc("2024-03-17T10:30:00Z", "en-US", { ...options, roundingMethod: "trunc" as never }); // "" — was "1 hour ago"
  formatRelativeUtc("2024-03-17T10:30:00Z", "en-US", { ...options, roundingMethod: undefined }); // "1 hour ago", the default, unchanged
  ```
  
  Unchanged: `"floor"`, `"ceil"`, `"round"`, an omitted `roundingMethod`, and `roundingMethod: undefined`, which is read as omitted and takes the default `"round"`.

## 1.17.0

### Minor Changes

- 7d8a26d: Add the `intermodal/` namespace: `freeTimeExpiry`, `chargeableDays` and `demurrageClock` (Story INT-12).
  
  Free time is the money calculation in container logistics, and none of its terms is a fact about the port or fixed by a world standard. How many days are free, whether the day of discharge is free day one, how free days and charged days are counted, and which clock a charge runs on are set by the carrier's tariff and the service contract. DCSA defines what demurrage, detention and storage are, but not how their days are counted. So every term is a parameter, no counting term has a default, and what comes back is the free-time window and the specific dates charged.
  
  ```typescript
  import { chargeableDays, demurrageClock, freeTimeExpiry } from "@northguild/gmt";
  
  const tariff = { basis: "calendar", chargeBasis: "calendar", timeZone: "America/New_York", firstDay: "eventDay" };
  
  // A Friday afternoon discharge in New York with three free calendar days.
  freeTimeExpiry("2024-06-14T19:00:00Z", 3, tariff);
  // { freeTimeStart: "2024-06-14", lastFreeDay: "2024-06-16", expiresAt: "2024-06-17T04:00:00Z" }
  freeTimeExpiry("2024-06-14T19:00:00Z", 3, { ...tariff, firstDay: "nextDay" });
  // { freeTimeStart: "2024-06-15", lastFreeDay: "2024-06-17", expiresAt: "2024-06-18T04:00:00Z" }
  // — the same tariff read the other way: one more day
  
  // Out exactly as free time ends, and one second later.
  chargeableDays("2024-06-14T19:00:00Z", "2024-06-17T04:00:00Z", 3, tariff);
  // { freeDaysUsed: 3, chargeableDays: 0, expiresAt: "2024-06-17T04:00:00Z",
  //   chargedDates: [], byTier: [{ from: 1, to: null, days: 0 }] }
  chargeableDays("2024-06-14T19:00:00Z", "2024-06-17T04:00:01Z", 3, tariff);
  // { freeDaysUsed: 3, chargeableDays: 1, expiresAt: "2024-06-17T04:00:00Z",
  //   chargedDates: ["2024-06-17"], byTier: [{ from: 1, to: null, days: 1 }] }
  
  // Which two events a charge runs between, per leg.
  demurrageClock(
    [
      { type: "discharged", at: "2024-06-14T19:00:00Z" },
      { type: "gatedOut", at: "2024-06-20T14:30:00Z" },
      { type: "emptyReturned", at: "2024-06-27T09:00:00Z" },
    ],
    "detention",
    { direction: "import" },
  );
  // { start: "2024-06-20T14:30:00Z", end: "2024-06-27T09:00:00Z" } — gate-out to empty return
  ```
  
  - **Days are the terminal's local days.** `clockStart` and `clockEnd` are instants; their local dates in `options.timeZone` are what is counted, over the zone's real day boundaries, the same ones `dwellTime` and `floorToZone` find. A 23- or 25-hour day is one day, a date the zone deleted is never a free or charged day, and a date the clock falls back into counts once. On the calendar basis with `firstDay: "eventDay"`, `freeDaysUsed + chargeableDays` is exactly `dwellTime(...).calendarDays` for the same dwell, except that a fall-back re-entering the day before the event day (Goose Bay, 7 November 2010) is a date `dwellTime` counts and a tariff never does.
  - **`firstDay` has no default.** `"eventDay"` makes the event day free day one; `"nextDay"` starts free time the following counted day. The two differ by a full day of charges, so omitting it returns `null`.
  - **`basis` counts free days; `chargeBasis` counts charged days.** `"calendar"` counts every local day; `"working"` counts only the working days of `options.calendar`, a `BusinessCalendar`, and returns `null` without one. Many tariffs count both in calendar days; where a tariff grants free time in working days, the days after it are mostly charged as calendar days, and some tariffs charge working days only. Neither term has a default, because each is worth days of charges.
  - **Expiry is half-open.** `expiresAt` is the first instant of the local day after `lastFreeDay`, as a UTC instant. A gate-out at exactly `expiresAt` is not a chargeable day; one nanosecond later is.
  - **`chargedDates` makes the count auditable.** It is the list a carrier's day-numbered tariff grid is applied to, and the dates an itemised invoice can list.
  - **Tiers are day bands, not rates.** `tiers: [5, 10]` names days 1–5, 6–10 and 11 onward; `byTier` says how many charged days fell in each band, empty bands included, so a rate table applies by index. GMT computes days, never money.
  - **`freeDays: 0`** is a tariff with no free time: `chargeableDays` charges every counted day from day one, and `freeTimeExpiry` returns `null` because there is no last free day to name.
  - **`demurrageClock` selects the pair for a leg.** Import demurrage and storage run from `startEvent` (`"discharged"` by default, or `"available"`) to `gatedOut`, detention from `gatedOut` to `emptyReturned`, and the combined clock from `startEvent` to `emptyReturned`. Export demurrage and storage run from `gatedIn` to `loaded`, detention from `emptyReleased` to `gatedIn`, and the combined clock from `emptyReleased` to `loaded`. `direction` has no default. The event names follow DCSA's Track & Trace equipment events. A required event that is missing or present twice, or an end before its start, returns `null`; the result is an `Interval` in the caller's own strings.
  - Also exported: the `FreeTime`, `FreeTimeCharges`, `FreeTimeChargeOptions`, `TierBand`, `ClockEvent`, `ClockEventType`, `ClockScope`, `ClockDirection`, `ClockStartEvent` and `ClockOptions` result and argument types, and `FreeTimeOptions`, `FreeTimeBasis` and `FreeTimeFirstDay` under `/types`. Subpaths `@northguild/gmt/intermodal` and `…/intermodal/calculate` join the package exports.
- 19c8cb5: Add the `transport/` namespace: `transitTime`, `etaAtZone` and `dwellTime` (Story TRAN-8).
  
  Every transport mode shares three operations — add a leg's duration to a departure, show the arrival where it lands, and measure how long something sat somewhere — and every mode gets the same two things wrong: a leg across a DST transition is a fixed number of *elapsed* hours, and dwell is charged in *local calendar days*, not hours.
  
  ```typescript
  import { dwellTime, etaAtZone, transitTime } from "@northguild/gmt";
  
  transitTime("2024-03-09T23:00:00-05:00[America/New_York]", "PT4H");
  // "2024-03-10T04:00:00-04:00[America/New_York]" — four elapsed hours across the spring-forward
  
  etaAtZone("2024-06-15T12:30:00Z", "Asia/Tokyo");
  // "2024-06-15T21:30:00+09:00[Asia/Tokyo]"
  
  dwellTime("2024-06-15T22:30:00Z", "2024-06-16T01:00:00Z", "Europe/London");
  // { duration: "PT2H30M", enter: "2024-06-15T23:30:00+01:00[Europe/London]",
  //   exit: "2024-06-16T02:00:00+01:00[Europe/London]", calendarDays: 2 }
  dwellTime("2024-06-15T22:30:00Z", "2024-06-16T01:00:00Z", "Europe/Amsterdam");
  // { duration: "PT2H30M", enter: "2024-06-16T00:30:00+02:00[Europe/Amsterdam]",
  //   exit: "2024-06-16T03:00:00+02:00[Europe/Amsterdam]", calendarDays: 1 }
  // — the same two instants, one fewer day: the zone decides
  ```
  
  - **`transitTime` adds exact time.** Hours, minutes and seconds are elapsed time and a `D` component is 24 hours exactly; the wall clock at arrival reflects any DST shift in between. Years, months and weeks return `""` — no leg takes "a month" without a reference point. The departure's zone is preserved: a bracketed IANA zone stays that zone, `Z` stays `Z`, an offset stays an offset. A bracketed zone that does not exist or contradicts its offset is rejected, not silently reinterpreted.
  - **`etaAtZone` renders a moment in a zone**, so no disambiguation arises: on a fall-back night two arrivals an hour apart print the same wall time with different offsets, and the offset in the result tells them apart. The zone is the caller's fact — GMT does not resolve a port, airport or station code to a timezone.
  - **`dwellTime.calendarDays` is the library's one "local days crossed" count.** It is the number of distinct local dates the half-open interval `[entry, exit)` touches: same date is `1`, across one local midnight is `2`, an exit exactly at local midnight does not touch the new day. It is counted across the zone's real transitions, so a 23- or 25-hour local day is one day, a date the zone skipped is not counted, and a date it re-entered counts once. Free time and demurrage, laytime and hospital length of stay will all count from here rather than each deciding what a midnight is.
  - **A day count needs a place.** `dwellTime` takes the zone from `targetZone`, or from the entry's bracketed IANA zone. Bare instants (`Z` or an offset) with no `targetZone` return `null`: an offset is not a zone, and a day count in an unstated locality would be a guess.
  - **All three never throw.** A non-string, a throwing `toString`, a symbol or a hostile Proxy returns the sentinel (`""` or `null`), as every GMT function does.
  - Also exported: the `Dwell` result type. Subpaths `@northguild/gmt/transport`, `…/transport/calculate` and `…/transport/convert` join the package exports.
- 0a7e529: Add `billingTimeline` to the `intermodal/` namespace: the invoice, dispute and resolution deadlines around a demurrage or detention invoice, with every window a caller parameter (Story INT-58).
  
  A billing regime or service contract can set up to three windows around an invoice: one to issue it, counted from an anchor date; one to dispute it, counted from issuance; and one to resolve the dispute, counted from the request, unless the parties agree a date instead. The number of days in each is the caller's fact; GMT carries none of them. The arithmetic is the function's: each deadline is a date, counted in calendar days from a date, with the anchor as day zero and the deadline day itself inside the window.
  
  ```typescript
  import { billingTimeline } from "@northguild/gmt";
  
  const windows = { issueDays: 30, disputeDays: 30, resolutionDays: 30 };
  
  // Charges last accrued on 1 March. Day 30 is the last day by the deadline; day 31 is not.
  billingTimeline({ anchorOn: "2026-03-01", invoiceIssuedOn: "2026-03-31" }, windows);
  // { invoiceDeadline: "2026-03-31", issuedByDeadline: true, disputeDeadline: "2026-04-30",
  //   requestedByDeadline: null, resolutionDeadline: null }
  billingTimeline({ anchorOn: "2026-03-01", invoiceIssuedOn: "2026-04-01" }, windows);
  // { invoiceDeadline: "2026-03-31", issuedByDeadline: false, disputeDeadline: "2026-05-01",
  //   requestedByDeadline: null, resolutionDeadline: null }
  
  // A dispute received on the dispute deadline; the resolution deadline is counted from it.
  billingTimeline({ anchorOn: "2026-03-01", invoiceIssuedOn: "2026-03-20", requestReceivedOn: "2026-04-19" }, windows);
  // { invoiceDeadline: "2026-03-31", issuedByDeadline: true, disputeDeadline: "2026-04-19",
  //   requestedByDeadline: true, resolutionDeadline: "2026-05-19" }
  
  // A 14/14/45 service contract through the same chain: the numbers are the caller's.
  billingTimeline({ anchorOn: "2026-03-01", invoiceIssuedOn: "2026-03-05", requestReceivedOn: "2026-03-18" }, { issueDays: 14, disputeDays: 14, resolutionDays: 45 });
  // { invoiceDeadline: "2026-03-15", issuedByDeadline: true, disputeDeadline: "2026-03-19",
  //   requestedByDeadline: true, resolutionDeadline: "2026-05-02" }
  
  // Windows have no defaults.
  billingTimeline({ anchorOn: "2026-03-01", invoiceIssuedOn: "2026-03-31" }, { disputeDays: 30, resolutionDays: 30 }); // null
  ```
  
  - **Day zero is the anchor and the deadline is `anchor + days`** on the ISO calendar; a date is by the deadline when it is on or before it. Thirty days across a leap day, a month end, a year end or a DST change is thirty dates, never thirty times 24 hours. That is the function's stated contract, not a reading of any rule; a regime that counts differently passes a different number.
  - **Deadlines are dates, never instants.** Reduce an instant to the billing party's local date first with `convertUtcToPlainDate(instant, { timeZone })`; the function does not guess a zone.
  - **Windows have no defaults.** Each is a safe integer of at least `0`; a missing, negative or non-integer window returns `null`, the same rule as `firstDay`.
  - **The anchor is whatever date the caller counts from**: the last charged date (`chargeableDays(...).chargedDates.at(-1)`), or for a party re-billing a charge it was itself billed, the issuance date of the invoice it received. The chain is the same.
  - **The chain fills in as its dates exist.** With only `anchorOn` the result is a forecast: `invoiceDeadline` is set and every other field is `null`. An invoice date sets `issuedByDeadline` and `disputeDeadline`; a request date sets `requestedByDeadline` and `resolutionDeadline`. A request without an invoice, or dated before it, returns `null`.
  - **An agreed date replaces the computed resolution deadline.** `agreedResolutionOn` must be a valid date on or after `requestReceivedOn`, else `null`. Every emitted date is bare ISO.
  - **GMT computes dates, not liability.** `issuedByDeadline` and `requestedByDeadline` compare dates and say nothing else; whether a charge is payable is the consumer's question, the sibling of "GMT computes days, never money".
  - Also exported: the `BillingDates` and `BillingWindows` argument types and the `BillingDeadlines` result type, from the package root, `@northguild/gmt/intermodal` and `…/intermodal/calculate`.

## 1.16.0

### Minor Changes

- a845422: Add the `calendar/` namespace: ISO week and ordinal dates, quarter and fiscal periods, and zone-aware bucketing (Story CORE-5).
  
  Two absences with outsized consequences, and they turn out to be the same absence twice: a calendar boundary is not a fixed number of hours, and it is not in UTC.
  
  **Week and period identifiers.** Vessel schedules are published by week number and retail runs on 52/53-week fiscal calendars. GMT could express neither.
  
  ```typescript
  import {
    getFiscalPeriod,
    getIsoWeekDate,
    getOrdinalDate,
    getQuarter,
  } from "@northguild/gmt";
  
  getIsoWeekDate("2027-01-01"); // { year: 2026, week: 53, weekday: 5 } — week-year 2026, not 2027
  getOrdinalDate("2024-12-31"); // { year: 2024, dayOfYear: 366 }
  getQuarter("2024-03-31", { fiscalYearStartMonth: 4 }); // { year: 2023, quarter: 4 }
  
  // The NRF retail calendar, stated as its published rule: "the Saturday nearest to January 31".
  const nrf = { pattern: "4-5-4", yearEndsOn: "2026-01-31" } as const;
  
  getFiscalPeriod("2024-06-15", nrf); // { year: 2024, period: 5, week: 19 }
  getFiscalPeriod("2024-01-28", nrf); // { year: 2023, period: 12, week: 53 } — a 53-week year
  ```
  
  **Zone-aware bucketing.** "Group by day in `America/New_York`" over UTC timestamps is the most common observability bug there is, and the same operation decides how many chargeable days a container accrued, because free time is counted in terminal-local calendar days.
  
  ```typescript
  import { bucketRange, floorToZone } from "@northguild/gmt";
  
  floorToZone("2024-06-15T03:00:00Z", "day", "America/New_York"); // "2024-06-14T04:00:00Z"
  floorToZone("2024-06-15T03:00:00Z", "day", "UTC");              // "2024-06-15T00:00:00Z"
  
  bucketRange("2024-03-09T05:00:00Z", "2024-03-12T04:00:00Z", "day", "America/New_York");
  // ["2024-03-09T05:00:00Z", "2024-03-10T05:00:00Z", "2024-03-11T04:00:00Z"] — 24h, then 23h
  ```
  
  - **Identifiers take a zoneless date or datetime; a moment is refused.** An instant has no calendar date until a zone is named, and answering "which ISO week is this?" in whatever zone the string happened to be written in is the bug this story exists to prevent. Floor it with `floorToZone` first, or convert it in the zone you mean.
  - **`getFiscalPeriod`'s `yearEndsOn` states the year-end *rule*, by example — not one year's end.** Fiscal years end on that date's weekday, on the occurrence nearest that date's month and day. The NRF's published rule, "the Saturday nearest to January 31" ([NRF 4-5-4 calendar](https://nrf.com/resources/4-5-4-calendar)), is `"2026-01-31"` — a Saturday falling exactly on January 31 — and it regenerates every year boundary the NRF publishes for 2017 through 2028, all three 53-week years included. Whether a year has 52 or 53 weeks is derived from the gap between its own two ends, never read from a bundled table: there is no single correct retail calendar to bundle. A 53rd week is appended to period 12, which is where the NRF adds it.
  - **`year` is the calendar year a fiscal year *starts* in**, for both `getFiscalPeriod` and `getQuarter` — matching the NRF, where fiscal 2023 runs 2023-01-29 to 2024-02-03. Conventions that label by the end year (the US federal October-start FY2025 begins in October 2024) should add one. It is not a unique key for a rule anchored near 1 January: a 364/371-day year drifts against the calendar, so under "the Saturday nearest to 31 December" two consecutive fiscal years share a label and some calendar years label none. The JSDoc says so; GMT does not invent a label the inputs do not fix.
  - **Buckets are deliberately not uniform in length.** A local day that springs forward is 23 hours and one that falls back is 25; forcing 24 is what makes a daily aggregate drift an hour twice a year. The same honesty applies to boundaries that do not exist: the calendar day Samoa deleted crossing the date line is absent from `bucketRange`, a local day whose midnight is skipped starts at 01:00, and in a zone that falls back by half an hour (`Australia/Lord_Howe`) the local 01:00 hour bucket is genuinely 90 minutes long.
  - **Boundaries are measured in exact time, not by truncating a wall clock.** Truncating and
    re-resolving is what most implementations do, and it breaks in zones whose shift is not a
    whole hour: `Pacific/Chatham` springs forward 02:45 → 03:45, so a truncated local 03:00 does
    not exist and resolving it lands *after* the instant being floored. GMT measures how far into
    the unit the wall clock sits and subtracts that exactly, so a floor never moves forward, and a
    bucket shorter than its own unit — Chatham's 15-minute 03:00 hour, `America/Goose_Bay`'s
    60-second local midnight — is never skipped. Checked against 2,576 transition windows across
    all 418 IANA zones.
  - **`bucketRange` is half-open, `[start, end)`**, so an `end` landing exactly on a boundary does not open that bucket; a zero-length range mid-bucket still returns the one bucket holding it. It returns at most 10,000 boundaries and `[]` past that, since an unbounded hour walk over Temporal's ±273,790-year range would exhaust memory.
  - Weeks start on Monday (ISO 8601) in both `floorToZone` and `bucketRange`, matching `startOfZoned` and `intervalCountZoned`.
  - Also exported: the `FiscalCalendar`, `FiscalPattern` and `ZoneBucketUnit` types, and the type guards that narrow the two unions — `isValidFiscalPattern` and `isValidZoneBucketUnit`. Both `getFiscalPeriod` and `floorToZone`/`bucketRange` return their sentinel for an unrecognised pattern or unit, which is the same sentinel a date or instant they cannot use returns; a pattern or unit read from config, an env var or a form is a bare string until one of these narrows it.
- 3b39fdd: Add the business calendar engine: holiday calendars, calendar composition and roll conventions (Story CORE-7).
  
  `BusinessCalendar` is `{ weekend: number[], holidays: string[], timeZone: string }`. The weekend is explicit ISO weekday numbers because Saturday–Sunday is not universal — much of the Middle East is Friday–Saturday, and some markets keep a one-day weekend. Holidays are caller-supplied: GMT bundles no holiday table on the default import path, because holiday data is jurisdictional and changes annually, sometimes with days of notice.
  
  New in `calendar/business/`:
  
  ```ts
  businessDaysBetween("2024-07-01", "2024-07-05", usCalendar); // 3 — start exclusive, end inclusive
  nextBusinessDay("2024-07-03", usCalendar); // "2024-07-05" — strictly after, skipping 4 July
  previousBusinessDay("2024-07-05", usCalendar); // "2024-07-03"
  rollDate("2024-05-31", "modifiedFollowing", usCalendar); // "2024-05-30" — forward would leave May
  mergeCalendars([usCalendar, ukCalendar]); // working days both jurisdictions share
  ```
  
  `rollDate` implements the six conventions — `following`, `modifiedFollowing`, `preceding`, `modifiedPreceding`, `endOfMonth` and `none`. `mergeCalendars` unions weekend rules and holidays, so a date survives only if it is a working day in every input: the two-currency intersection FX settlement needs, and the two-port one an intermodal move needs.
  
  `isBusinessDay`, `addBusinessDays` and `subtractBusinessDays` take an optional `BusinessCalendar` as a new trailing argument. Omitting it keeps their existing Monday–Friday, no-holiday behaviour exactly, so no shipped call changes. All three are re-exported from `calendar/business` alongside the new functions.
  
  `isValidBusinessCalendar` and `isValidRollConvention` narrow a candidate, telling a misconfigured calendar or contract term apart from bad date input when a function returns its sentinel.
  
  Fixes a defect in `addBusinessDays` / `subtractBusinessDays` / `addZonedBusinessDays` / `subtractZonedBusinessDays`: the shared walker recursed once per calendar day, so an amount above roughly 6,000 business days overflowed the stack and returned the invalid-input sentinel for a valid request — `addBusinessDays("2024-01-01", 10000)` returned `""` instead of `"2062-05-01"`. The walk is now a bounded loop, capped at 200,000 calendar days (about 547 years), returning the sentinel only when that cap is reached.
- 8ecc54c: Add foreign epoch bridges to `precision/convert/`: NTP, Windows `FILETIME`, .NET ticks, Excel day serials, and PostgreSQL's internal microseconds (Story CORE-3).
  
  Nothing else counts from 1970. NTP counts from 1900 and rolls over in 2036; `FILETIME` counts 100-nanosecond intervals from 1601; .NET ticks count the same interval from year 1; Excel uses a day serial carrying a deliberate 1900 leap-year bug; PostgreSQL stores microseconds from 2000-01-01. None of it was in gmt, so every integration hardcoded the constants — usually wrongly.
  
  ```typescript
  import {
    toNtpTimestamp,
    fromNtpTimestamp,
    toFileTime,
    fromFileTime,
    toDotNetTicks,
    fromDotNetTicks,
    toExcelSerial,
    fromExcelSerial,
    toPgMicroseconds,
    fromPgMicroseconds,
  } from "@northguild/gmt";
  
  toFileTime("1970-01-01T00:00:00Z");
  // 116444736000000000n — 100 ns intervals since 1601-01-01
  
  toDotNetTicks("1970-01-01T00:00:00Z");
  // 621355968000000000n — same unit, counted from 0001-01-01
  
  toPgMicroseconds("2024-03-10T12:00:00Z");
  // 763387200000000n — microseconds since 2000-01-01
  
  toExcelSerial("2024-03-10T12:00:00Z");
  // 45361.5 — days, with the time of day as the fraction
  ```
  
  - **NTP timestamps are era-ambiguous by design.** The seconds field is unsigned 32-bit, so it wraps every ~136.19 years and the value carries no era. `toNtpTimestamp("2036-02-07T06:28:15Z")` is `18446744069414584320n`, the last second of era 0, and the next second is `0n` again — the wire format's own ambiguity, not a gmt limitation, so instants outside era 0 wrap rather than being rejected. `fromNtpTimestamp` takes the era as an explicit second argument, defaulting to 0.
  - **Excel's serial 60 is the phantom 29 February 1900** — a date that never existed, since 1900 was not a leap year. Lotus 1-2-3 got it wrong and Excel keeps the bug for compatibility, so `fromExcelSerial(60)` is `""`: 59 is 1900-02-28 and 61 is 1900-03-01, and mapping 60 onto either neighbour would put gmt one day out from Excel for every earlier date. `{ system: "1904" }` selects the legacy Mac system, whose serials are exactly 1462 lower and which has no phantom day.
  - **Each bridge accepts only what its target format can hold**, and returns the namespace's sentinel otherwise rather than an out-of-range number: `toFileTime` on a pre-1601 instant is `0n`, not a negative tick count, and `toExcelSerial` past 9999-12-31 is `null`. The ranges are the formats' own — unsigned 64-bit for `FILETIME`, `DateTime.MinValue`/`MaxValue` for .NET ticks, serials 1–2958465 (or 0–2957003 in the 1904 system) for Excel, and PostgreSQL's `MIN_TIMESTAMP` (4713 BC) for `timestamptz`, which is 40× later than the earliest instant Temporal can represent.
  - **Round trips are exact to the target format's unit.** Where that unit is coarser than a nanosecond, the conversion floors toward negative infinity so the grid stays uniform either side of the epoch: 100 ns for `FILETIME` and .NET ticks, 1 µs for PostgreSQL, 1 ms for Excel. NTP is the exception in the other direction — its 2^-32 s unit is finer than a nanosecond, so `fromNtpTimestamp` rounds to the nearest nanosecond, which is what makes the round trip exact rather than one nanosecond early.
  - Every bridge returns a sentinel (`""`, `0n`, `null`) on invalid input and never throws. For the `bigint`-returning ones `0n` is also their own epoch — 1900-01-01 for NTP, 1601-01-01 for `FILETIME`, 0001-01-01 for .NET ticks, 2000-01-01 for PostgreSQL — so validate the input first when the two must be told apart.
  - These are plain instant conversions; no leap seconds are involved in any of them.
  
  `toNanoseconds` now delegates to a shared internal instant parser, so all six functions in the namespace that take an instant string apply one leap-second and calendar-annotation gate. Its behaviour is unchanged.
- 727a3f4: Make a `diff*` units array return the whole difference, number Sunday-first weeks by UTS #35, and read microseconds and nanoseconds in every `parseUnitFrom*` function (Story CORE-8).
  
  **A units array accounts for the whole difference.** `diffDate`, `diffDateTime`, `diffTime`, `diffUtc`, `diffZoned` and `diffUnix` used the largest listed unit as Temporal's `largestUnit` and returned only the listed fields. The amount in any unit not listed was dropped: `["years", "days"]` across 1 year and 2 months returned `{ years: 1, days: 0 }`. Weeks were dropped too, because Temporal fills weeks only when they are the largest unit. Unlisted amounts now fold into the next smaller listed unit, measured from the start moved by the larger listed amounts, so the record adds back up to the difference. A contiguous list keeps Temporal's own fields and rounding.
  
  ```typescript
  import { diffDate, diffDateTime } from "@northguild/gmt/plain";
  import { diffZoned } from "@northguild/gmt/zoned";
  
  diffDate("2024-01-01", "2025-03-15", ["years", "days"]); // { years: 1, days: 73 }
  diffDate("2024-01-01", "2024-03-20", ["months", "weeks", "days"]); // { months: 2, weeks: 2, days: 5 }
  diffDateTime("2024-01-01T00:00", "2024-03-20T05:00", ["months", "weeks", "hours"]); // { months: 2, weeks: 2, hours: 125 }
  diffZoned("2024-02-10T00:00:00-05:00[America/New_York]", "2024-03-11T23:00:00-04:00[America/New_York]", ["months", "hours"]); // { months: 1, hours: 46 }
  ```
  
  **An empty units array is invalid.** All six functions return `null` for `[]`, since no unit was asked for.
  
  **`diffUnix` reads singular unit names in an array.** It returned `null` for `["month", "week"]`. It now returns plural keys like the other five, and its return type is `Record<DateTimeDurationUnit, number>`.
  
  ```typescript
  import { diffUnix } from "@northguild/gmt/unix";
  
  diffUnix(1704067200000, 1710892800000, ["month", "week"]); // { months: 2, weeks: 2 }
  ```
  
  **Sunday-first week numbers follow UTS #35.** `getWeekNumber(value, "sunday")` counted weeks within the calendar year, so the last days of December could be week 53 or 54. UTS #35 Part 4, with a minimum of one day in the first week, puts them in week 1 of the next year when that week holds 1 January. The same rule applies to `parseWeekFromDate`, `parseWeekFromDateTime`, `parseWeekFromUtc`, `parseWeekFromZoned`, `parseWeekFromUnix` and `parseUnitFrom*(…, "week")` with `weekStartsOn: "sunday"`. Week numbers are 1–53 in both modes. Monday-first weeks were already ISO 8601 and are unchanged.
  
  ```typescript
  import { getWeekNumber, parseWeekFromDate } from "@northguild/gmt/plain";
  
  getWeekNumber("2024-12-31", "sunday"); // 1
  getWeekNumber("2000-12-31", "sunday"); // 1
  getWeekNumber("2024-12-28", "sunday"); // 52
  parseWeekFromDate("2024-12-31", { weekStartsOn: "sunday" }); // 1
  ```
  
  **`parseUnitFromDateTime`, `parseUnitFromTime`, `parseUnitFromUtc` and `parseUnitFromZoned` read `"microsecond"` and `"nanosecond"`.** `parseUnitFromUnix` already did. Each field is three digits, as Temporal's `microsecond` and `nanosecond` fields are.
  
  ```typescript
  import { parseUnitFromTime } from "@northguild/gmt/plain";
  import { parseUnitFromUtc } from "@northguild/gmt/utc";
  
  parseUnitFromUtc("2023-11-14T22:13:20.123456789Z", "microseconds"); // "456"
  parseUnitFromTime("22:13:20.123456789", "nanosecond"); // "789"
  ```
  
  ### Breaking changes
  
  | Call | 1.15 | 1.16 |
  | --- | --- | --- |
  | `diffDate("2024-01-01", "2025-03-01", ["years", "days"])` | `{ years: 1, days: 0 }` | `{ years: 1, days: 59 }` |
  | `diffDate("2024-01-01", "2024-03-20", ["months", "weeks"])` | `{ months: 2, weeks: 0 }` | `{ months: 2, weeks: 2 }` |
  | `diffDate(a, b, [])`, likewise `diffDateTime`, `diffTime`, `diffUtc`, `diffZoned`, `diffUnix` | `{}` | `null` |
  | `getWeekNumber("2024-12-31", "sunday")` | `53` | `1` |
  | `getWeekNumber("2000-12-31", "sunday")` | `54` | `1` |
  
  Migration: to get only the listed fields of Temporal's own difference, list every unit between the largest and the smallest you need, and ignore the ones you do not. For a calendar-year count of Sunday weeks, count from the year's first Sunday yourself.
- 358e91e: Export the `nanosecondDecimal` pattern from `@northguild/gmt/regex` and the package root.
  
  `isValidNanoPattern` documented it as a `regex/` pattern, but the `regex` barrel never re-exported its file, so it could not be imported. It now can.
- 727a3f4: Make the positional interval functions in `plain/`, `utc/`, `zoned/` and `unix/` half-open `[start, end)`, the rule the `interval/` namespace already follows (Story CORE-8).
  
  Earlier releases read most of these functions' intervals as closed `[start, end]`, with both endpoints inside, and stepped one unit in from every cut to make that work: one nanosecond, one day, or one epoch unit. A result from `intervalsOverlapUtc` could then disagree with `intervalsOverlap` on the same instants. Every positional family now uses `start ≤ t < end`, as SQL:2011's closed-open `PERIOD`, RFC 5545's non-inclusive `DTEND` and EWD831 do, and the one-unit steps are gone.
  
  ```typescript
  import { intervalAbutsDate, intervalContainsDate, intervalDifferenceUtc, intervalsOverlapUtc } from "@northguild/gmt";
  
  intervalsOverlapUtc("2024-01-01T09:00:00Z", "2024-01-01T12:00:00Z", "2024-01-01T12:00:00Z", "2024-01-01T17:00:00Z"); // false
  intervalDifferenceUtc("2024-01-01T09:00:00Z", "2024-01-01T17:00:00Z", "2024-01-01T12:00:00Z", "2024-01-01T13:00:00Z");
  // [{ start: "2024-01-01T09:00:00Z", end: "2024-01-01T12:00:00Z" }, { start: "2024-01-01T13:00:00Z", end: "2024-01-01T17:00:00Z" }]
  intervalContainsDate("2024-01-01", "2024-02-01", "2024-01-31"); // true
  intervalAbutsDate("2024-01-01", "2024-07-01", "2024-07-01", "2024-12-31"); // true
  ```
  
  - **Which functions.** Every variant (`Date`, `DateTime`, `Time`, `Utc`, `Zoned`, `Unix`) of `intervalsOverlap*`, `intervalContains*`, `intervalEngulfs*`, `intervalIntersection*`, `intervalUnion*`, `mergeIntervals*`, `intervalDifference*`, `intervalXor*`, `intervalXorAll*`, `intervalAbuts*` and `intervalOverlappingDays*`. The `Utc` variants call `interval/`'s `intervalsOverlap`, `intervalContains`, `intersectIntervals`, `mergeIntervals` and `subtractIntervals`, so both namespaces give the same answer.
  - **Touching intervals** do not overlap and have no intersection. They abut: `intervalAbuts*` is Allen's "meets", one interval's `end` equal to the other's `start`. `intervalUnion*`, `mergeIntervals*` and `intervalXor*` join them into one run.
  - **Empty intervals.** `start === end` holds no instant. It abuts nothing, and it is contained or engulfed only strictly inside another interval. `intervalUnion*` ignores it, and returns `null` when both inputs are empty.
  - **The tiling functions keep their output.** `intervalSplitAt*`, `splitIntervalByUnit*` and `intervalDivideEqually*` still give each piece's `end` as the next piece's `start`. Under the half-open rule those pieces share no instant, so they partition the interval.
  - **Outputs are still re-serialised** in each type's canonical spelling, so a row whose value did not change returns the same string.
  
  **`intervalCount*` counts an empty interval as `0`.** A zero-length interval holds no instant, so it touches no unit. All six families counted `1` when the point fell inside a unit.
  
  **`intervalOverlappingDaysZoned` and `intervalOverlappingDaysUnix` return `0` for an empty intersection.** An empty interval strictly inside the other one counted as one day. `intervalOverlappingDaysUtc`, `…Date` and `…DateTime` return `0` too.
  
  ```typescript
  import { intervalCountUnix, intervalOverlappingDaysUnix } from "@northguild/gmt/unix";
  
  intervalCountUnix(1800000, 1800000, "hour"); // 0
  intervalOverlappingDaysUnix(0, 172800000, 129600000, 129600000); // 0
  ```
  
  **`splitIntervalByUnit*` rejects a unit its type does not have, even for an empty interval.** A zero-length interval returned a one-piece split for any unit. It now returns `[]`, as a non-empty interval does. `splitIntervalByUnitDate` accepts only date units, and `splitIntervalByUnitTime` only time units.
  
  ```typescript
  import { splitIntervalByUnitDate } from "@northguild/gmt/plain";
  
  splitIntervalByUnitDate("2024-01-01", "2024-01-01", "hour", 1); // []
  ```
  
  ### Breaking changes
  
  `A` is `2024-01-01T09:00:00Z`, `B` is `…T12:00:00Z`, `C` is `…T13:00:00Z` and `D` is `…T17:00:00Z`. Each row applies to every variant of its family.
  
  | Call | 1.15 (closed) | 1.16 (half-open) |
  | --- | --- | --- |
  | `intervalsOverlapUtc(A, B, B, D)` | `true` | `false` |
  | `intervalContainsUtc(A, B, B)`, a point at `end` | `true` | `false` |
  | `intervalIntersectionUtc(A, B, B, D)` | `{ start: B, end: B }` | `null` |
  | `intervalDifferenceUtc(A, D, B, C)` | `[{ A, …T11:59:59.999999999Z }, { …T13:00:00.000000001Z, D }]` | `[{ A, B }, { C, D }]` |
  | `intervalDifferenceDate("2024-01-01", "2024-12-31", "2024-06-01", "2024-07-01")` | `[{ 01-01, 05-31 }, { 07-02, 12-31 }]` | `[{ 01-01, 06-01 }, { 07-01, 12-31 }]` |
  | `intervalXorUtc(A, C, B, D)`, `intervalXorAllUtc([{ A, C }, { B, D }])` | `[{ A, …T11:59:59.999999999Z }, { …T13:00:00.000000001Z, D }]` | `[{ A, B }, { C, D }]` |
  | `intervalAbutsUtc(A, B, B, D)`, a shared endpoint | `false` | `true` |
  | `intervalAbutsUtc(A, B, "2024-01-01T12:00:00.000000001Z", D)` | `true` | `false` |
  | `intervalAbutsDate("2024-01-01", "2024-06-30", "2024-07-01", "2024-12-31")` | `true` | `false` |
  | `intervalOverlappingDaysUtc("2024-01-01T00:00:00Z", "2024-01-02T00:00:00Z", "2024-01-02T00:00:00Z", "2024-01-03T00:00:00Z")` | `1` | `0` |
  | `intervalCountUnix(1800000, 1800000, "hour")` | `1` | `0` |
  | `splitIntervalByUnitDate("2024-01-01", "2024-01-01", "hour", 1)` | one piece | `[]` |
  
  Unchanged: `intervalUnionUtc(A, B, B, D)` is `{ start: A, end: D }`, `intervalIntersectionUtc(A, C, B, D)` is `{ start: B, end: C }`, `intervalSplitAtUtc(A, D, [B])` is `[{ A, B }, { B, D }]`, and `intervalCountUtc(A, D, "hour")` is `8`.
  
  Migration:
  
  - **An interval whose `end` was the last day, or last unit, it covers** now stops before it. Pass the next day or unit as `end`: `intervalContainsDate("2024-01-01", addDate("2024-01-31", { days: 1 }), "2024-01-31")` is `true`.
  - **Code that undid the one-unit step**, for example by adding a nanosecond to a piece from `intervalDifference*`, must stop: pieces now end and start exactly at the cut.
  - **Code that tested `intervalAbuts*` for a one-unit gap** now tests for a shared endpoint.
  - **`mapDatesInRange` and `mapZonedDatesInRange` stay end-inclusive** and did not change. They enumerate the dates a range covers, so `end` is one of them; `interval*` bounds a span, so `end` is not in it. Mixing the two in one expression is where this bites:
  
    ```typescript
    mapDatesInRange("2024-01-01", "2024-01-05", 1);
    // ["2024-01-01", "2024-01-02", "2024-01-03", "2024-01-04", "2024-01-05"] — 5 dates
  
    intervalCountDate("2024-01-01", "2024-01-05", "day"); // 4
    intervalContainsDate("2024-01-01", "2024-01-05", "2024-01-05"); // false
    splitIntervalByUnitDate("2024-01-01", "2024-01-05", "day", 1).length; // 4
    ```
  
    The same `start`/`end` pair therefore yields `n + 1` from the `map*` functions and `n` from the `interval*` ones. To read one set of bounds both ways, pass `addDate(end, { days: 1 })` to the `interval*` call, or `subtractDate(end, { days: 1 })` to the `map*` call.
- 727a3f4: Read options, unit names and locales the way Temporal and ECMA-402 read them, and remove the options no function reads (Story CORE-8).
  
  **Singular and plural unit names are the same unit everywhere.** Temporal §13.17 `GetTemporalUnitValuedOption` accepts `"day"` and `"days"` alike. Many GMT functions accepted only one spelling. Every unit-taking function now accepts both: the `startOf*`, `endOf*` and `are*EqualBy` functions, `diffDate`, `diffDateTime`, `diffTime`, `diffUtc`, `diffZoned`, `diffUnix` and their `*AsDuration` forms, the `getLargest*DurationUnit` functions, the `parseUnitFrom*` functions, `durationAs`, `getDurationUnit`, `getZonedOffsetAs`, `spanWallClock`, `floorToZone`, `bucketRange`, `isValidZoneBucketUnit` and the `get*NowUnit` functions.
  
  ```typescript
  import { diffDate, startOfDate } from "@northguild/gmt/plain";
  import { diffZoned } from "@northguild/gmt/zoned";
  
  diffDate("2024-01-01", "2024-03-20", "day"); // 79
  diffZoned("2024-01-01T00:00:00+00:00[UTC]", "2024-03-20T00:00:00+00:00[UTC]", "day"); // 79
  startOfDate("2024-03-15", "months"); // "2024-03-01"
  ```
  
  **An options argument must be an object.** Temporal's `GetOptionsObject` throws a `TypeError` for `null`, a string, a number or a boolean. GMT read all of them as "no options". The functions that take their own options object now return their sentinel, and the six `isValid*Range` validators return `false` for such a `props.options`. The functions backed by `Intl.DateTimeFormat` (`formatDate`, `formatTime`, `formatDateTime`, `formatDateRange`, `formatDateTimeRange`, the `…ToParts` functions, `formatUtc`, `formatUnix`, `formatZonedDateTime`, `formatZonedRange` and `formatZonedToParts`) follow ECMA-402's `CoerceOptionsToObject` instead: `null` returns the sentinel, and a string or number means the defaults. The `plain/` formatters and `formatZonedDateTime` already returned `""` for `null`; `formatUtc`, `formatUnix`, `formatZonedRange` and `formatZonedToParts` read it as no options. `formatDuration` builds its own options, so it returns `""` for any non-object.
  
  ```typescript
  import { addDate } from "@northguild/gmt/plain";
  import { durationAs, formatDuration } from "@northguild/gmt/duration";
  import { formatUnix } from "@northguild/gmt/unix";
  
  addDate("2024-03-10", { days: 5 }, null); // ""
  durationAs("P1DT2H30M", "hours", null); // null
  formatUnix(0, "en-US", null); // ""
  formatDuration("PT1H", "en-US", null); // ""
  ```
  
  **An explicit `undefined` is the same as an omitted argument,** as Temporal's `GetOption` treats it. `mapDatesInRange`, `mapZonedDatesInRange`, `fromNanoseconds` and `fromNtpTimestamp` returned their sentinel for it.
  
  ```typescript
  import { mapDatesInRange } from "@northguild/gmt/plain";
  
  mapDatesInRange("2024-01-01", "2024-01-03", undefined); // ["2024-01-01", "2024-01-02", "2024-01-03"]
  ```
  
  **Locales follow ECMA-402's `CanonicalizeLocaleList`.** Every locale-taking function accepts a `string` or a `string[]`, and a list uses its first supported tag. `isThisUnit` and `isZonedThisUnit` validate the locale for every unit, not only `"week"`. `getLocaleEraNames`, `getLocaleMeridiems`, `getLocaleMonthNames` and `getLocaleWeekdayNames` used to return `[]` for any list, even `["en-US"]`; a list now works. The 17 functions whose locale is required still return their sentinel for an empty list, rather than reading the host's locale: `getLocaleStartOfWeek`, `getLocaleEndOfWeek`, `getLocaleDayOfWeek`, `getLocaleWeekYear`, `getWeeksInLocaleWeekYear`, `getWeekOfMonth`, `getWeeksInMonth`, `isWeekend`, `getLocaleEraNames`, `getLocaleMeridiems`, `getLocaleMonthNames`, `getLocaleWeekdayNames`, `getLocaleZonedDayOfWeek`, `getLocaleZonedStartOfWeek`, `getLocaleZonedEndOfWeek`, `isZonedWeekend` and `formatTimeZoneName`.
  
  ```typescript
  import { formatDate, getLocaleStartOfWeek, isThisUnit } from "@northguild/gmt/plain";
  
  formatDate("2024-02-29", ["fr-FR", "en-US"]); // "29/02/2024"
  getLocaleStartOfWeek("2024-02-29", ["en-US", "fr-FR"]); // "2024-02-25"
  getLocaleStartOfWeek("2024-02-29", []); // ""
  isThisUnit("2024-03-15", "day", "en_US"); // false
  ```
  
  **An invalid `weekStartsOn` is invalid input.** The `startOf*`, `endOf*`, `are*EqualBy`, `parseUnitFrom*` and `parseWeekFrom*` functions and `getWeekNumber` return their sentinel for anything but `"monday"` or `"sunday"`, such as `"Monday"` or `1`.
  
  ```typescript
  import { areDatesEqualBy, startOfDate } from "@northguild/gmt/plain";
  
  startOfDate("2024-03-15", "week", { weekStartsOn: "Monday" as never }); // ""
  areDatesEqualBy("2024-03-15", "2024-03-15", "week", { weekStartsOn: 1 as never }); // false
  ```
  
  **`setZoned`, `setUnix` and `cycleZoned` default `offset` to `"prefer"`,** as `Temporal.ZonedDateTime#with` does. The default was `"ignore"`, which re-resolved a time in a repeated hour to its first occurrence, so setting the minute of the second 1:30 a.m. moved the value an hour back.
  
  ```typescript
  import { cycleZoned, setZoned } from "@northguild/gmt/zoned";
  
  setZoned("2024-11-03T01:30:00-05:00[America/New_York]", { minute: 45 }); // "2024-11-03T01:45:00-05:00[America/New_York]"
  cycleZoned("2024-11-03T01:30:00-05:00[America/New_York]", "minute", 15); // "2024-11-03T01:45:00-05:00[America/New_York]"
  ```
  
  **`formatRelativeUtc`, `formatRelativeUnix`, `formatRelativeZoned` and `formatRelativeDateTime` pick units up to a year,** with the thresholds `formatRelativeDate` uses: a week from 7 days, a month from 28 and a year from 365. They stopped at days. `formatRelativeTime` is unchanged, since a time distance is under a day.
  
  ```typescript
  import { formatRelativeDateTime } from "@northguild/gmt/plain";
  import { formatRelativeUtc } from "@northguild/gmt/utc";
  import { formatRelativeZoned } from "@northguild/gmt/zoned";
  
  formatRelativeUtc("2026-01-15T14:30:45Z", "en-US", { reference: "2026-04-15T14:30:45Z" }); // "3 months ago"
  formatRelativeZoned("2021-01-01T00:00:00+00:00[UTC]", "en-US", { reference: "2024-01-01T00:00:00+00:00[UTC]" }); // "3 years ago"
  formatRelativeDateTime("2024-01-01T00:00:00", "en-US", { reference: "2024-01-11T00:00:00" }); // "last week"
  ```
  
  **`formatRelativeZoned` and `formatCalendarZoned` validate `reference`.** It must be omitted, a zoned or UTC string, or a finite epoch in milliseconds. `true`, `null` or an array was converted to a number and rendered.
  
  **`closestDateTo`, `closestZonedTo` and the `getLargest*DurationUnit` functions return `""` for invalid input.** `closestDateTo` and `closestZonedTo` returned `null`, unlike every other string-returning function. `getLargestDateDurationUnit`, `getLargestDateTimeDurationUnit` and `getLargestTimeDurationUnit` returned their default unit, so an invalid list looked like a real answer.
  
  ```typescript
  import { closestDateTo, getLargestDateDurationUnit } from "@northguild/gmt/plain";
  
  closestDateTo("nope", ["2024-01-01"]); // ""
  getLargestDateDurationUnit(["hours"] as never); // ""
  getLargestDateDurationUnit(["day", "month"]); // "months"
  ```
  
  **`parseDateFromUtc` and the other `parse*FromUtc` functions take a `timeZone`,** as `parseTimeFromUtc` already did. Omitted, they read UTC fields as before.
  
  ```typescript
  import { parseDateFromUtc, parseHourFromUtc } from "@northguild/gmt/utc";
  
  parseHourFromUtc("2024-03-15T14:30:00Z", { timeZone: "Asia/Tokyo" }); // "23"
  parseDateFromUtc("2024-03-15T20:30:00Z", { timeZone: "Asia/Tokyo" }); // "2024-03-16"
  ```
  
  **`startOfTime` floors below a second.** `startOfTime("12:34:56.999", "millisecond")` returned `"12:34:56.000"`. It now returns `"12:34:56.999"`.
  
  **Options that no function read are removed.** Each was accepted and had no effect on the output, so the only change is that a call passing one stops type-checking.
  
  - `offset` on `addZoned`, `subtractZoned`, `intervalFromDurationZoned` and `convertPlainDateTimeToZoned`. Construction from a date-time and exact-time arithmetic have no offset to reconcile.
  - `offset` and `disambiguation` on `setUtc`. UTC has no repeated or skipped wall-clock time.
  - `overflow` on `addTime`, `subtractTime`, `intervalFromDurationTime` and `cycleTime`. `Temporal.PlainTime#add` takes no options, since a time has no month to overflow. `addTime`, `subtractTime` and `intervalFromDurationTime` therefore take no options argument at all, and `cycleTime` keeps `{ round }`.
  
  ### Breaking changes
  
  | Function | 1.15 | 1.16 |
  | --- | --- | --- |
  | Functions with their own options object | `addDate(v, d, null)` meant no options | `""`, `null`, `false` or `[]`; omit the argument or pass `{}` |
  | `formatUtc`, `formatUnix`, `formatZonedRange`, `formatZonedToParts` | `options = null` meant no options | the sentinel; a string or number still means the defaults |
  | `formatDuration(v, locale, "x")` | the defaults | `""` |
  | `formatRelativeZoned`, `formatCalendarZoned` with `reference: true` | rendered against epoch 1 | `""` |
  | `isThisUnit`, `isZonedThisUnit` | locale read only for `"week"` | an invalid locale returns `false` for every unit |
  | `weekStartsOn` other than `"monday"` or `"sunday"` | not checked | the sentinel |
  | `setZoned`, `setUnix`, `cycleZoned`, `offset` omitted | `"ignore"`: `setZoned("2024-11-03T01:30:00-05:00[America/New_York]", { minute: 45 })` gave `"…01:45:00-04:00[…]"` | `"prefer"`: `"…01:45:00-05:00[…]"`; pass `{ offset: "ignore" }` for the old result |
  | `formatRelativeUtc`, `formatRelativeUnix`, `formatRelativeZoned`, `formatRelativeDateTime` | `"90 days ago"`, `"1,095 days ago"` | `"3 months ago"`, `"3 years ago"`; pass `largestUnit: "day"` for the old text |
  | `closestDateTo`, `closestZonedTo` on invalid input | `null` | `""` |
  | `getLargestDateDurationUnit` and siblings on invalid input | the default unit | `""` |
  | `startOfTime("12:34:56.999", "millisecond")` | `"12:34:56.000"` | `"12:34:56.999"` |
  | `addZoned(v, d, { disambiguation, offset })`, likewise `subtractZoned`, `intervalFromDurationZoned`, `convertPlainDateTimeToZoned` | `offset` accepted, no effect | `addZoned(v, d, { disambiguation })` |
  | `setUtc(v, fields, { overflow, disambiguation, offset })` | accepted, no effect | `setUtc(v, fields, { overflow })` |
  | `addTime(v, d, { overflow })`, `subtractTime(v, d, { overflow })` | accepted, no effect | `addTime(v, d)`, `subtractTime(v, d)` |
  | `intervalFromDurationTime(v, duration, anchor, { overflow })` | accepted, no effect | `intervalFromDurationTime(v, duration, anchor)` |
  | `cycleTime(v, field, amount, { round, overflow })` | `overflow` accepted, no effect | `cycleTime(v, field, amount, { round })` |
- 727a3f4: List every import path explicitly, mark the package side-effect free, and state the Node versions it supports (Story CORE-8).
  
  **The `exports` map names each subpath.** It used wildcard patterns, which also resolved folders nobody documented, such as `@northguild/gmt/plain/interval/validate`, and a `./regex/*` pattern that matched nothing. It now lists the root, the twelve namespace paths (`calendar`, `duration`, `instant`, `interval`, `plain`, `precision`, `regex`, `span`, `types`, `unix`, `utc`, `zoned`) and each namespace's category subpaths, such as `@northguild/gmt/plain/interval` or `@northguild/gmt/unix/convert`: 71 entries in all. Any other path fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`.
  
  **`typesVersions` mirrors the map,** so TypeScript with `moduleResolution: "node10"` resolves the same 71 paths as `node16`, `nodenext` and `bundler`.
  
  **`sideEffects: false`.** An audit of every source module found only pure constant construction at load time, so bundlers may drop the modules an application does not use. An import cycle through the internal barrel is also gone.
  
  **Every namespace subpath except `types` re-exports the polyfill.** `Temporal`, `Intl` and `toTemporalInstant` are available from each of them, not only from the root and some namespaces, and they are the same objects everywhere. `@northguild/gmt/types` is type-only — it has no runtime exports at all — so the polyfill is not among them; it exports the `UnixUnit` type.
  
  ```typescript
  import { Temporal } from "@northguild/gmt/span";
  import type { UnixUnit } from "@northguild/gmt/types";
  
  const unit: UnixUnit = "seconds";
  Temporal.Instant.from("2024-01-01T00:00:00Z").epochMilliseconds; // 1704067200000
  ```
  
  **`engines` is `node >=22.16.0`.** Node 22.16.0 ships ICU 77.1, the oldest ICU the test suite's locale and calendar expectations cover. CI runs the latest Node 22, 24 and 26.
  
  ### Breaking changes
  
  | 1.15 | 1.16 |
  | --- | --- |
  | `import { … } from "@northguild/gmt/plain/interval/validate"` and other nested folders | `ERR_PACKAGE_PATH_NOT_EXPORTED`; import from `@northguild/gmt/plain/interval` or `@northguild/gmt/plain` |
  | `import { chopUtc } from "@northguild/gmt/plain"` | not exported there; `import { chopUtc } from "@northguild/gmt/utc"` |
  | Node below 22.16.0 | outside `engines`; upgrade Node |
- 727a3f4: Add a `maxPieces` option to the functions that build one array element per piece, so a large range returns `[]` instead of exhausting the heap (Story CORE-8).
  
  **Which functions.** `splitIntervalByUnitDate`, `splitIntervalByUnitDateTime`, `splitIntervalByUnitTime`, `splitIntervalByUnitUtc`, `splitIntervalByUnitUnix`, `splitIntervalByUnitZoned`, the six matching `intervalDivideEqually*` functions, `mapDatesInRange` and `mapZonedDatesInRange`. Before, each built an array as long as the range asked for. Ten thousand years of days, or a divide into billions of pieces, ran out of memory or threw a `RangeError` from inside the engine.
  
  **The option.** `maxPieces` is a positive safe integer, and it defaults to `1_000_000`. A call that would return more pieces returns `[]`, the functions' existing invalid-input sentinel. A split stops as soon as piece `maxPieces + 1` is due, so the answer comes back in bounded time. A `maxPieces` that is not a positive safe integer also returns `[]`.
  
  ```typescript
  import { intervalDivideEquallyUnix, mapDatesInRange, splitIntervalByUnitDate } from "@northguild/gmt";
  
  splitIntervalByUnitDate("2024-01-01", "2024-01-10", "day", 2, { maxPieces: 4 }); // [] — 5 slices
  splitIntervalByUnitDate("2024-01-01", "2024-01-10", "day", 2, { maxPieces: 5 }).length; // 5
  intervalDivideEquallyUnix(0, 90000000, 3, { maxPieces: 2 }); // []
  mapDatesInRange("0001-01-01", "9999-12-31", 1); // [] — 3,652,059 dates is over the default
  mapDatesInRange("2024-01-01", "4000-01-01", 1, { maxPieces: 2000000 }).length; // 721720
  ```
  
  **`splitIntervalByUnitTime` no longer loops forever.** A step that carried past midnight wrapped back to the morning, so the split never reached its end. The last slice now ends at `end`.
  
  ```typescript
  splitIntervalByUnitTime("20:00:00", "23:00:00", "hour", 5); // [{ start: "20:00:00", end: "23:00:00" }]
  ```
  
  **`bucketRange` gives up quickly.** It already returned `[]` over 10,000 buckets, but it counted them one at a time, which took up to a minute in zones with many offset changes. It now works out from the span when the range is certainly over the limit, and returns in under a second.
  
  ### Breaking changes
  
  A call that used to return more than 1,000,000 pieces now returns `[]`. The input was valid before and still is — only the output changed — so nothing throws and nothing warns. Each row is the boundary: one piece under the default cap still returns the array, one piece over returns `[]`. Every function in the row's family behaves the same way.
  
  | Call | 1.15 | 1.16 (default `maxPieces: 1_000_000`) |
  | --- | --- | --- |
  | `mapDatesInRange("2024-01-01", "4761-11-27", 1)` | 1,000,000 dates | 1,000,000 dates |
  | `mapDatesInRange("2024-01-01", "4761-11-28", 1)` | 1,000,001 dates | `[]` |
  | `mapZonedDatesInRange(A, "4761-11-27T00:00:00-05:00[America/New_York]", 1)` | 1,000,000 dates | 1,000,000 dates |
  | `mapZonedDatesInRange(A, "4761-11-28T00:00:00-05:00[America/New_York]", 1)` | 1,000,001 dates | `[]` |
  | `splitIntervalByUnitDate("2024-01-01", "4761-11-28", "day", 1)` | 1,000,000 pieces | 1,000,000 pieces |
  | `splitIntervalByUnitDate("2024-01-01", "4761-11-29", "day", 1)` | 1,000,001 pieces | `[]` |
  | `splitIntervalByUnitUnix(0, 3_600_003_600_000, "hour", 1)` | 1,000,001 pieces | `[]` |
  | `intervalDivideEquallyUtc("2024-01-01T00:00:00Z", "2124-01-01T00:00:00Z", 1000000)` | 1,000,000 pieces | 1,000,000 pieces |
  | `intervalDivideEquallyUtc("2024-01-01T00:00:00Z", "2124-01-01T00:00:00Z", 1000001)` | 1,000,001 pieces | `[]` |
  | `intervalDivideEquallyTime("00:00:00", "23:59:59", 1000001)` | 1,000,001 pieces | `[]` |
  | `splitIntervalByUnitTime("20:00:00", "23:00:00", "hour", 5)` | never returned | `[{ start: "20:00:00", end: "23:00:00" }]` |
  
  `A` is `"2024-01-01T00:00:00-05:00[America/New_York]"`. The same boundary applies to `splitIntervalByUnitDateTime`, `splitIntervalByUnitTime`, `splitIntervalByUnitUtc`, `splitIntervalByUnitZoned` and to the other four `intervalDivideEqually*` functions.
  
  Migration:
  
  - **A call that legitimately needs more than a million pieces** passes its own cap: `mapDatesInRange("2024-01-01", "4761-11-28", 1, { maxPieces: 2_000_000 })` returns the 1,000,001 dates again. `maxPieces` must be a positive safe integer; anything else is invalid input and returns `[]`.
  - **Code that treated `[]` as “the range is empty”** must now also read it as “the range is too large”. These functions have one sentinel, so distinguish the two by checking the range yourself — `intervalCountDate(start, end, "day")` counts the pieces without building them.
  - **Nothing became slower.** A split stops as soon as piece `maxPieces + 1` is due, so an over-cap call returns in bounded time instead of exhausting the heap.
  - **The engine's own array limit, 2^32 − 1 elements, still applies** above any `maxPieces` you set.
- e8c148a: Add the `instant/` namespace: the instant-plus-offset pair, and explicit resolution of zoneless local wall times (Story CORE-4).
  
  GMT could represent an instant, and it could represent a zoned datetime. It had no primitive for the shape the world actually exchanges: an absolute instant **plus** the local UTC offset that was in force where the event happened. Neither field derives from the other — the instant orders events globally, the offset renders them as the human on the ground saw them — which is why GS1 EPCIS 2.0 requires both (`eventTime` and `eventTimeZoneOffset`), UN/EDIFACT DTM has qualifiers `303`/`304` for the pair, and DICOM appends `&ZZXX` to a `DT` value.
  
  ```typescript
  import {
    classifyLocal,
    fromOffsetInstant,
    resolveLocal,
    toOffsetInstant,
  } from "@northguild/gmt";
  
  toOffsetInstant("2024-07-15T12:00:00-04:00[America/New_York]");
  // { instant: "2024-07-15T16:00:00Z", offset: "-04:00", timeZone: "America/New_York" }
  
  toOffsetInstant("2024-07-15T12:00:00-04:00");
  // { instant: "2024-07-15T16:00:00Z", offset: "-04:00" } — most feeds send no zone
  
  toOffsetInstant("2024-07-15T16:00:00Z", "America/New_York");
  // { instant: "2024-07-15T16:00:00Z", offset: "-04:00", timeZone: "America/New_York" }
  
  fromOffsetInstant({ instant: "2024-07-15T16:00:00Z", offset: "-04:00" });
  // "2024-07-15T12:00:00-04:00"
  
  classifyLocal("2024-11-03T01:30:00", "America/New_York"); // "ambiguous"
  classifyLocal("2024-03-10T02:30:00", "America/New_York"); // "nonexistent"
  
  resolveLocal("2024-11-03T01:30:00", "America/New_York", { disambiguation: "later" });
  // "2024-11-03T06:30:00Z" — the same wall clock, an hour of real time later
  ```
  
  - **An offset is not a zone.** `-05:00` does not identify `America/New_York`; it is every zone sitting at `-05:00` that day, and it says nothing about what that zone does next spring. Keep the zone for anything still to be scheduled and the offset for anything that already happened. `timeZone` is optional because most feeds do not send one, and a string whose offset contradicts its own bracketed zone returns `null` rather than a guess about which half the sender meant.
  - **`classifyLocal` exists so realm code can refuse rather than guess.** Ambiguous and nonexistent wall times are the single most common datetime bug there is — 01:30 happens twice on a fall-back day and never on a spring-forward one — and a demurrage clock or a medication window should not silently accept whichever of two instants an hour apart a default handed it. It returns `"unique"`, `"ambiguous"` or `"nonexistent"` before any policy is applied, reading the zone's own transition table, so it is right for 30-minute shifts (`Australia/Lord_Howe`), quarter-hour offsets (`Pacific/Chatham`) and the calendar day Samoa deleted crossing the date line in 2011.
  - **`resolveLocal` returns an instant, exactly; `convertPlainDateTimeToZoned` returns a zoned string.** Same underlying resolution and the same four `disambiguation` values, but different output and different precision — `convertPlainDateTimeToZoned` truncates to milliseconds by default, so a nanosecond wall time survives one and not the other. `resolveLocal` has no `offset` parameter, since that option is inert on this construction path.
  - **`offset` is `±HH:MM`, except where the zone was not on a whole minute.** `Africa/Monrovia` ran at `-00:44:30` until 1972, and `toOffsetInstant` reports it as `±HH:MM:SS` rather than rounding the pair thirty seconds away from the event it describes. Sub-second offsets are rejected — ISO 8601 permits them and Temporal parses them, but no zone and no standard that stores this pair has used one.
  - **Annotations are read as RFC 9557 §3.3 and Temporal read them.** An elective `[key=value]` annotation, including `[u-ca=...]`, is ignored, and an unknown critical `[!key=value]` annotation returns `null`, exactly as `isValidInstant` decides. A string whose offset contradicts its bracketed zone still returns `null`.
  - Also exported: the `OffsetInstant` and `LocalTimeClassification` types, and the `utcOffset` regex pattern from `regex/`.
- 727a3f4: Write calendar strings in the standard RFC 9557 form, the ISO date followed by `[u-ca=<id>]`, and name calendars by their CLDR and Temporal ids (Story CORE-8).
  
  GMT's calendar strings carried the calendar's own year, month and day digits: the Hebrew New Year 5785 was `"5785-01-01[u-ca=hebrew]"`. No standard defines that form. Temporal's `PlainDate#toString()` always writes the ISO date, and RFC 9557 §3.3 says `u-ca` names the calendar a date is preferably shown in, not the calendar of its digits. Every standard parser, Temporal included, therefore read GMT's strings as a different date without an error. `;era=` was not RFC 9557 syntax, and the zoned form put `[u-ca=…]` before the time zone, the reverse of RFC 9557 §4.1.
  
  ```typescript
  import { addDate, convertDateToCalendar } from "@northguild/gmt/plain";
  import { convertZonedToCalendar } from "@northguild/gmt/zoned";
  
  convertDateToCalendar("2024-10-03", "hebrew"); // "2024-10-03[u-ca=hebrew]"
  convertDateToCalendar("2024-10-03", "islamicc"); // "2024-10-03[u-ca=islamic-civil]"
  convertZonedToCalendar("2024-10-03T14:30:45-04:00[America/New_York]", "hebrew"); // "2024-10-03T14:30:45-04:00[America/New_York][u-ca=hebrew]"
  addDate("2024-10-03[u-ca=hebrew]", { months: 1 }); // "2024-11-02[u-ca=hebrew]"
  ```
  
  - **Output is exactly Temporal's.** `convertDateToCalendar` and every function that returns a calendar string write `Temporal.PlainDate#toString()` or `Temporal.ZonedDateTime#toString()`. Only `iso8601` has no annotation; `gregory` is written `[u-ca=gregory]`. A zoned string ends `…[timeZone][u-ca=<id>]`.
  - **Calendar ids are the CLDR and Temporal ids,** in strings and as function arguments alike: `iso8601`, `gregory`, `hebrew`, `islamic-civil`, `islamic-tbla`, `islamic-umalqura`, `japanese`, `buddhist`, `roc`, `persian`, `indian`, `ethiopic`, `ethioaa` and `coptic`. Temporal's aliases and any letter case are accepted, and the canonical id is written (`islamicc` → `islamic-civil`, `ethiopic-amete-alem` → `ethioaa`, `HEBREW` → `hebrew`). `chinese`, `dangi`, `islamic` and `islamic-rgsa` are not supported in this release. A later release adds `chinese` and `dangi`, computed by GMT itself.
  - **Input is read as Temporal reads it.** A critical `[!u-ca=…]` is accepted, and the flag is not written back. Elective annotations such as `[foo=bar]` and a time zone annotation on a date are ignored. The first `u-ca` names the calendar. An unknown critical annotation, or a second `u-ca` when either is critical, is rejected. A calendar date-time such as `"2024-10-03T14:30[u-ca=hebrew]"` is read as its date. The part before the first `[` must still be GMT's written shape, so basic format (`20241003[u-ca=hebrew]`), a space or lower-case `t` separator, and an offset are rejected.
  - **Different calendars follow Temporal's `CalendarEquals` check.** `diffDate`, `diffDateAsDuration`, `diffZoned`, `diffZonedAsDuration`, the `intervalCount*`, `intervalLength*`, `splitIntervalByUnit*` and `intervalOverlappingDays*` functions, and the value-returning interval set operations in `plain/` and `zoned/`, return their sentinel for two different calendars. A bare ISO string is `iso8601`. Temporal's ordering has no calendar check, so `intervalsOverlap*`, `intervalContains*`, `intervalEngulfs*`, `intervalAbuts*`, `isValidDateInterval` and `isValidCalendarZonedInterval` still accept mixed calendars.
  - **`relativeTo`** in `durationAs`, `normalizeDuration` and `compareDurations` reads a calendar string as Temporal's `ParseTemporalRelativeToString` does: zoned when it has a time zone annotation, otherwise a date.
  
  ```typescript
  import { diffDate, intervalsOverlapDate, isValidCalendarDate } from "@northguild/gmt/plain";
  import { durationAs } from "@northguild/gmt/duration";
  
  isValidCalendarDate("2024-10-03T14:30[u-ca=hebrew]"); // true
  isValidCalendarDate("2024-10-03[foo=bar][u-ca=hebrew]"); // true
  isValidCalendarDate("20241003[u-ca=hebrew]"); // false
  diffDate("2024-10-03", "2024-11-03[u-ca=hebrew]", "days"); // null
  intervalsOverlapDate("2024-10-03[u-ca=hebrew]", "2024-10-10", "2024-10-05", "2024-10-20"); // true
  durationAs("P1M", "days", { relativeTo: "2024-02-10[!u-ca=hebrew]" }); // 30
  ```
  
  ### Breaking changes
  
  Every calendar string changes. There is no converter from the old strings: no standard defines them, and an old string cannot be told apart from a valid RFC 9557 one.
  
  | Call | 1.15 | 1.16 |
  | --- | --- | --- |
  | `convertDateToCalendar("2024-10-03", "hebrew")` | `"5785-01-01[u-ca=hebrew]"` | `"2024-10-03[u-ca=hebrew]"` |
  | `convertDateToCalendar("2024-10-03", "japanese")` | `"0006-10-03[u-ca=japanese;era=reiwa]"` | `"2024-10-03[u-ca=japanese]"` |
  | `convertDateToCalendar("2024-10-03", "ethiopic")` | `"2017-01-23[u-ca=ethiopic;era=ethiopic]"` | `"2024-10-03[u-ca=ethiopic]"` |
  | `convertDateToCalendar("1000-01-01", "taiwan")` | `"-911-01-01[u-ca=taiwan]"` | `""`; with `"roc"`: `"1000-01-01[u-ca=roc]"` |
  | `convertDateToCalendar("+275760-09-13", "hebrew")` | `"279517-10-11[u-ca=hebrew]"` | `"+275760-09-13[u-ca=hebrew]"` |
  | `convertDateToCalendar("5785-01-01[u-ca=hebrew]", "gregorian")` | `"2024-10-03"` | `""`; with `"iso8601"`: `"5785-01-01"` |
  | `convertZonedToCalendar("2024-10-03T14:30:45-04:00[America/New_York]", "hebrew")` | `"5785-01-01T14:30:45-04:00[u-ca=hebrew][America/New_York]"` | `"2024-10-03T14:30:45-04:00[America/New_York][u-ca=hebrew]"` |
  | `addDate("5784-06-15[u-ca=hebrew]", { months: 1 })` | `"5784-07-15[u-ca=hebrew]"` | `"5784-07-14[u-ca=hebrew]"`, reading ISO 5784-06-15 |
  | `diffDate("2024-10-03", "2024-11-03[u-ca=hebrew]", "days")` | `-1373406`, reading Hebrew year 2024 | `null` |
  
  Calendar ids renamed:
  
  | 1.15 | 1.16 |
  | --- | --- |
  | `gregorian` | `iso8601` (or `gregory`, which writes `[u-ca=gregory]`) |
  | `taiwan` | `roc` |
  | `islamic-tabular` | `islamic-tbla` |
  | `ethiopic-amete-alem` | `ethioaa` (the old id is still accepted as Temporal's alias) |
  
  Migration:
  
  - **Regenerate every stored calendar string from its ISO date** with `convertDateToCalendar` or `convertZonedToCalendar`. Do not parse the old strings. Most of them are also valid RFC 9557, so `"5785-01-01[u-ca=hebrew]"` is now read, silently, as ISO year 5785. Only four old shapes are rejected: `;era=`, an unsigned 5- or 6-digit year, a negative year without six digits (`-911`), and `[u-ca=…]` before the time zone.
  - **`;era=` is gone**, including the `;era=japanese` input alias. `convertDateToCalendar("1800-01-01[u-ca=japanese;era=ce]", "iso8601")` is `""`.
  - **Replace the renamed ids** in calls and stored annotations. `gregorian`, `taiwan` and `islamic-tabular` return the sentinel.
  - **Difference two dates in one calendar.** Convert one side first with `convertDateToCalendar`, then call `diffDate`.
- 358e91e: Add the `interval/` namespace: half-open `[start, end)` interval algebra over instants: overlap, containment, intersect, clamp, merge, subtract, split and sum (Story CORE-6).
  
  Four realms need the same operation and none of them could express it: sum the parts of an interval that fall inside a set of allowed windows. Laytime counts only the hours a charter clause allows, driver hours split a duty period around mandatory rest, demurrage free time counts only working days, and a trading window counts only continuous-session time. Without one shared primitive, each realm reimplements intersection and they disagree at every boundary.
  
  ```typescript
  import {
    intervalsOverlap,
    mergeIntervals,
    subtractIntervals,
    sumIntervals,
  } from "@northguild/gmt";
  
  const shift = { start: "2024-01-01T09:00:00Z", end: "2024-01-01T17:00:00Z" };
  
  intervalsOverlap(shift, { start: "2024-01-01T17:00:00Z", end: "2024-01-01T18:00:00Z" });
  // false — touching intervals share no instant
  
  subtractIntervals(shift, [{ start: "2024-01-01T12:00:00Z", end: "2024-01-01T13:00:00Z" }]);
  // [{ start: "2024-01-01T09:00:00Z", end: "2024-01-01T12:00:00Z" },
  //  { start: "2024-01-01T13:00:00Z", end: "2024-01-01T17:00:00Z" }]
  
  sumIntervals([
    { start: "2024-01-01T09:00:00Z", end: "2024-01-01T13:00:00Z" },
    { start: "2024-01-01T12:00:00Z", end: "2024-01-01T17:00:00Z" },
  ]); // "PT8H" — the overlap counts once
  ```
  
  - **Half-open `[start, end)`, everywhere in the namespace.** An instant `t` is inside when `start ≤ t < end`. That is SQL:2011's closed-open application-time `PERIOD`, RFC 5545's non-inclusive `DTEND` and Dijkstra's EWD831. Touching intervals do not overlap, `intersectIntervals` returns `null` for them, `mergeIntervals` joins them, and `splitIntervalAt` returns pieces that share no instant. A container gated out at exactly 17:00 has not used another day.
  - **Endpoints are instants.** Each needs an offset (`Z` or `±HH:MM`), may carry a `[Zone]` annotation, and may name a different zone from the other. They compare by epoch nanoseconds, as a TC39 `Temporal.Instant` does. A leap second and an unknown critical annotation are rejected. Elective annotations and a `[u-ca=…]` calendar annotation are ignored, as `Temporal.Instant.from` ignores them, and the caller's annotated string is echoed back. Where a realm needs local-calendar edges, build them with `floorToZone` or `bucketRange` first.
  - **Outputs are the caller's own strings, never re-serialised.** When two strings spell the same instant, the first argument's spelling wins (`from`'s in `subtractIntervals`, the first occurrence in `splitIntervalAt` and `mergeIntervals`). No spec covers this tie, so it is a GMT rule, chosen because a rule based on position is deterministic without inventing a canonical spelling.
  - **`start === end` is a valid empty interval.** It has a position but contains no instant:
    - `intervalContains` is always `false` for it.
    - It overlaps only an interval it lies strictly inside.
    - `mergeIntervals` absorbs it into a run it touches, and drops it otherwise.
    - Removing one changes nothing.
    - An inverted interval (`start` after `end`) is invalid input, not silently swapped.
  - **`sumIntervals` is covered time.** It measures the length of the union as an exact ISO 8601 duration with hours as the largest unit: exactly `Temporal.Instant.prototype.until(…, { largestUnit: "hour" })`, since an instant has no calendar to define a day (`PT49H30M`, not `P2DT1H30M`). It sums as `bigint` nanoseconds, so it stays exact past 2^53 ns and across the whole instant range. `sumIntervals([])` is `PT0S`. A New York day across spring-forward is `PT23H`.
  - **Also exported:** the `Interval` type (`{ start: string; end: string }`) and `isValidInterval`. `mergeIntervals`, `subtractIntervals` and `splitIntervalAt` return `[]` both as a legitimate result (a fully covered subtraction) and as the invalid-input sentinel, and `isValidInterval` tells the two apart.
  
  The older positional functions in `plain/`, `utc/`, `zoned/` and `unix/` `interval/` move to the same half-open rule in this release, and the `Utc` variants call these functions; that change and its migration are listed in their own entry.
- 5f32094: Add the `precision/` namespace: nanosecond instants as `bigint`, their JSON bridge, and explicit storage truncation (Story CORE-1).
  
  `convertZonedToUnix` and the rest of `unix/` return `number` milliseconds, which cannot carry nanosecond timestamps — a `number` holds integers exactly only to `2^53 − 1` ≈ 9.0 × 10^15, and nanoseconds since the epoch passed that in April 1970. The new namespace works in `bigint` throughout:
  
  ```typescript
  import {
    toNanoseconds,
    fromNanoseconds,
    formatNanoseconds,
    parseNanoseconds,
    truncateNanoseconds,
  } from "@northguild/gmt";
  
  toNanoseconds("2024-03-10T12:00:00.123456789Z");
  // 1710072000123456789n
  
  fromNanoseconds(1710072000123456789n, "America/New_York");
  // "2024-03-10T08:00:00.123456789-04:00[America/New_York]"
  
  JSON.stringify({ observedAt: formatNanoseconds(1710072000123456789n) });
  // '{"observedAt":"1710072000123456789"}' — JSON.stringify throws on a raw bigint
  
  parseNanoseconds("1710072000123456789");
  // 1710072000123456789n
  
  truncateNanoseconds(1710072000123456789n, "us");
  // 1710072000123456000n — what a PostgreSQL timestamptz column can actually hold
  ```
  
  - `toNanoseconds` accepts any extended-format ISO 8601 instant string (offset or bracketed IANA zone). It rejects leap seconds and unknown critical annotations, and ignores a `[u-ca=...]` calendar annotation, as `Temporal.Instant.from` does.
  - `fromNanoseconds` returns a UTC instant string, or a zoned string when given a time zone. Instant-to-local needs no disambiguation policy. Truncate first when writing to a store that holds less than nanoseconds, or the round-trip silently loses digits.
  - `truncateNanoseconds` floors toward negative infinity, so pre-1970 values truncate the same way post-1970 ones do: `truncateNanoseconds(-1500n, "us")` is `-2000n`, not `-1000n`.
  - Every function returns a sentinel (`""`, `0n`) on invalid input and never throws, and accepts only values inside the range `Temporal.Instant` can represent (±8_640_000_000_000_000_000_000n). `0n` is also the epoch itself, so validate first when the two must be told apart.
  - `formatNanoseconds` / `parseNanoseconds` are the JSON bridge: a `bigint` cannot go into a payload as-is, so the value crosses as a canonical decimal string. Embed it as a JSON *string* — unquoted it is a JSON number, and `JSON.parse` rounds it back through a double to `1710072000123456800`. `parseNanoseconds` takes that string value (`JSON.parse(payload).observedAt`), not JSON text.
  - Leap-second-aware time scales (TAI, GPS) are deliberately out of scope — these are plain instant conversions.
  
  Importable from the package root or from `@northguild/gmt/precision`, `@northguild/gmt/precision/convert`, `/precision/format`, `/precision/parse`, and `/precision/calculate`.
- f9fb4f5: Fix zone-aware boundaries, counts and splits that went wrong around DST transitions and month ends.
  
  Every fix follows TC39 Temporal. A boundary is a real instant in the zone, never a wall-clock time re-resolved after truncation. Repeated calendar steps are measured from the original anchor.
  
  - **Boundaries are always real.** `startOfZoned`, `endOfZoned`, `startOfUnix`, `endOfUnix`, `getLocaleZonedStartOfWeek`, `getLocaleZonedEndOfWeek`, `startOfQuarterForZoned`, `startOfQuarterForUnix`, `endOfQuarterForZoned`, `endOfQuarterForUnix` return the real start and end of the unit that contains the input: a start is never after the input and an end never before it. Before, `startOfZoned` could place Pacific/Chatham's hour 15 minutes _after_ its input, and `endOfZoned` could end New York's repeated 1 a.m. hour before the input.
  - **`disambiguation` and `offset` are removed from those functions, and `mapZonedHoursInDay` takes no options.** Boundary methods in TC39 Temporal take no resolution options — `startOfDay()` has none — and passing them here, even at their documented defaults, used to bring the wrong answer back. See **Breaking changes** below.
  - **A repeated local midnight is one day.** When a fall-back repeats midnight on the same date (America/Havana, 3 November 2024), that date is one 25-hour day, matching `getHoursInZonedDay`; its repeated first hour is still two hour buckets. A fall-back that re-enters the previous date (America/Goose_Bay, 7 November 2010) remains its own 59-minute bucket, because the date changed.
  - **`areZonedEqualBy` and `areUnixEqualBy`** compare those boundary instants, so the two passes of a repeated hour are no longer equal. Across two different zones, `areZonedEqualBy` still compares each value's local unit.
  - **`intervalCountZoned`, `intervalCountUnix`, `intervalCountUtc`** count the buckets `bucketRange` would return. A 20-minute Chatham range straddling 04:00 now counts 2 hours, not 1, and a span over Samoa's deleted 30 December 2011 counts 2 days, not 3. Counting stops at 10,000 zone transitions and returns `null`; `bucketRange` separately stops at 10,000 buckets, so the two agree only within that list's cap.
  - **`startOfQuarterForZoned`, `startOfQuarterForUnix`, `startOfQuarterForUtc`** reset milliseconds, microseconds and nanoseconds. `2024-05-15T12:34:56.789Z` now starts its quarter at `2024-04-01T00:00:00Z`, not `…00:00:00.789Z`.
  - **`getHoursInZonedDay`** returns Temporal's `hoursInDay`, so a day whose midnight is skipped (America/Santiago, 8 September 2024) is 23 hours, not 24. **`mapZonedHoursInDay`** stops at the next local day instead of spilling into it. Both follow TC39's date-labelled day (`startOfDay()`/`hoursInDay`), which differs from the boundary functions' bucket only where a fall-back re-enters the previous date (America/Goose_Bay, 2010).
  - **`splitIntervalByUnitDate`, `splitIntervalByUnitDateTime`, `splitIntervalByUnitZoned`, `splitIntervalByUnitUnix`, `splitIntervalByUnitUtc`** no longer drift at month ends: calendar units step from the anchor, so splitting from 31 January by month gives 29 February, 31 March, 30 April, and a yearly split from 29 February returns to 29 February in leap years. A step into a deleted local day is skipped rather than failing the whole split (Pacific/Apia by day now returns 29–31 December and 31 December–1 January). Hours and smaller step from the previous boundary, so very large amounts keep nanosecond precision.
  - **`getDstTransitions`** reports a transition that falls exactly at local midnight on 1 January (Asia/Singapore, 1982), returns a year with 20 transitions in full, and returns `[]` rather than a truncated list if its scan limit is ever exhausted.
  - **`floorToZone`** and **`bucketRange`** return `""` and `[]` rather than a plausible wrong boundary if the zone walker ever runs out of transitions.
  
  `getFiscalPeriod`, `roundZoned`, `roundUnix`, `parseRfc2822` and `parseHttp` behave as before. Their documentation now states how a 29 February fiscal anchor clamps, how `round` behaves in Chatham, and that impossible dates such as 31 February are rejected.
  
  ### Breaking changes
  
  `startOfZoned`, `endOfZoned`, `startOfQuarterForZoned`, `endOfQuarterForZoned`, `getLocaleZonedStartOfWeek`, `getLocaleZonedEndOfWeek`, `startOfUnix`, `endOfUnix`, `startOfQuarterForUnix` and `endOfQuarterForUnix` no longer declare `disambiguation` or `offset`, and `mapZonedHoursInDay` no longer declares an options argument. A call that passes one stops type-checking. The output is the real boundary either way; a caller that relied on `disambiguation: "reject"` returning `""` for an ambiguous boundary gets the boundary.
  
  | 1.15 | 1.16 |
  | --- | --- |
  | `startOfZoned(v, "hour", { disambiguation: "reject", offset: "prefer" })` | `startOfZoned(v, "hour")` |
  | `endOfZoned(v, "day", { weekStartsOn, fractionalSecondDigits, disambiguation, offset })` | `endOfZoned(v, "day", { weekStartsOn, fractionalSecondDigits })` |
  | `startOfQuarterForZoned(v, { disambiguation, offset, fractionalSecondDigits })`, likewise `endOfQuarterForZoned` | `startOfQuarterForZoned(v, { fractionalSecondDigits })` |
  | `getLocaleZonedStartOfWeek(v, locale, { fractionalSecondDigits, disambiguation, offset })`, likewise `…EndOfWeek` | `getLocaleZonedStartOfWeek(v, locale, { fractionalSecondDigits })` |
  | `startOfUnix(v, unit, { epochUnit, timeZone, weekStartsOn, disambiguation, offset })`, likewise `endOfUnix` | `startOfUnix(v, unit, { epochUnit, timeZone, weekStartsOn })` |
  | `startOfQuarterForUnix(v, { epochUnit, timeZone, disambiguation, offset })`, likewise `endOfQuarterForUnix` | `startOfQuarterForUnix(v, { epochUnit, timeZone })` |
  | `mapZonedHoursInDay(anchor, { disambiguation, offset })` | `mapZonedHoursInDay(anchor)` |
- 727a3f4: Read annotations, time zone ids, SQL literals and leap seconds by their standards, and accept only the written shape each validator documents (Story CORE-8).
  
  **Elective annotations are accepted everywhere a Temporal string is.** RFC 9557 §3.3 lets a receiver ignore an elective `[key=value]` annotation and requires it to reject an unknown critical `[!key=value]` one, and Temporal's ISO grammar does exactly that. GMT refused every annotation in some namespaces and read them loosely in others. Now:
  
  - `plain/` validators and functions read elective annotations and a time zone annotation as `Temporal.PlainDate.from` and its siblings do, and accept `[u-ca=iso8601]`. A non-ISO calendar is still refused outside the calendar functions.
  - `utc/`, `instant/`, `interval/`, `span/` and `precision/` read an instant as `Temporal.Instant.from` does, which ignores any calendar annotation, critical or not.
  - `zoned/` functions accept elective annotations and `[u-ca=iso8601]`, and refuse a non-ISO calendar outside the calendar functions.
  - Every namespace rejects an unknown critical annotation.
  
  `isValidZonedRange`, the `plain/` interval validators and `toOffsetInstant` follow the same rule. `getWeekNumber` accepts an ISO-annotated date.
  
  ```typescript
  import { isValidDateTime, getWeekNumber } from "@northguild/gmt/plain";
  import { isValidInterval } from "@northguild/gmt/interval";
  import { toOffsetInstant } from "@northguild/gmt/instant";
  import { isValidUtc } from "@northguild/gmt/utc";
  import { isValidZonedDateTime } from "@northguild/gmt/zoned";
  
  isValidDateTime("2024-01-01T10:00:00[foo=bar]"); // true
  isValidDateTime("2024-01-01T10:00:00[!foo=bar]"); // false
  isValidUtc("2024-01-01T00:00:00Z[u-ca=hebrew]"); // true
  isValidZonedDateTime("2024-01-01T00:00:00+01:00[Europe/Paris][u-ca=iso8601]"); // true
  isValidZonedDateTime("2024-01-01T00:00:00+01:00[Europe/Paris][u-ca=hebrew]"); // false
  isValidInterval({ start: "2024-01-01T09:00:00Z[u-ca=hebrew]", end: "2024-01-01T17:00:00Z" }); // true
  toOffsetInstant("2024-07-15T12:00:00-04:00[foo=bar]"); // { instant: "2024-07-15T16:00:00Z", offset: "-04:00" }
  getWeekNumber("2024-06-15[u-ca=iso8601]"); // 24
  ```
  
  **Each validator accepts only its documented written shape.** Temporal's parser also reads the basic format, a space or lower-case `t` separator, a lower-case `z`, an hour without minutes, and a date with only a zone annotation. `isValidZonedDateTime`, `isValidZonedRange`, `isValidInstant`, `isValidUtc`, `toNanoseconds`, `isValidSpan`, `toOffsetInstant`, `getTimeZoneOffset`, the `utcDateTime` and `calendarZonedDateTime` regexes and a zoned `relativeTo` accepted some of these although GMT never writes them. They now accept only the extended form with an upper-case `T` and `Z`, as the rest of GMT does.
  
  ```typescript
  import { durationAs } from "@northguild/gmt/duration";
  import { isValidInstant } from "@northguild/gmt/precision";
  import { isValidZonedDateTime } from "@northguild/gmt/zoned";
  
  isValidZonedDateTime("2024-01-01 00:00:00+01:00[Europe/Paris]"); // false
  isValidInstant("20240101T000000Z"); // false
  isValidInstant("2024-01-01T00:00:00z"); // false
  durationAs("P1D", "hours", { relativeTo: "2024-03-10[America/New_York]" }); // null
  durationAs("P1D", "hours", { relativeTo: "2024-03-10T00:00:00-05:00[America/New_York]" }); // 23
  ```
  
  **UTC offset ids are time zones.** Temporal's `TimeZoneIdentifier` is an IANA name or a UTC offset without seconds. `isValidTimeZone` and every zone argument rejected `"+05:00"`. They now accept it, and `toOffsetInstant` returns the pair without a `timeZone` for an offset zone, because an offset names no zone.
  
  ```typescript
  import { toOffsetInstant } from "@northguild/gmt/instant";
  import { convertUtcToZoned } from "@northguild/gmt/utc";
  import { isValidTimeZone } from "@northguild/gmt/zoned";
  
  isValidTimeZone("+05:00"); // true
  isValidTimeZone("+05:00:30"); // false
  convertUtcToZoned("2024-07-15T16:00:00Z", "+05:00"); // "2024-07-15T21:00:00+05:00[+05:00]"
  toOffsetInstant("2024-07-15T16:00:00Z", "+05:00"); // { instant: "2024-07-15T16:00:00Z", offset: "+05:00" }
  ```
  
  `toOffsetInstant` still writes a zero offset as `+00:00`, never `Z`, because EPCIS `eventTimeZoneOffset` requires `±HH:MM`. Its documentation now says so.
  
  **SQL date-times follow the SQL literal grammar.** SQL-92 §5.3 requires seconds in a timestamp literal, and a four-digit year from 0001 to 9999. The `sqlDateTime` regex and `parseSql` accepted a value without seconds and years outside that range, and `formatSql` wrote years outside it. They now take `YYYY-MM-DD HH:MM:SS`, with an optional `.` and up to nine fraction digits, and `formatSql` returns `""` for a year it cannot write.
  
  ```typescript
  import { formatSql, parseSql } from "@northguild/gmt/plain";
  import { sqlDateTime } from "@northguild/gmt/regex";
  
  sqlDateTime.test("2024-03-15 14:30"); // false
  parseSql("2024-03-15 14:30:00.123456789"); // "2024-03-15T14:30:00.123456789"
  parseSql("0000-03-15 14:30:00"); // ""
  formatSql("+010000-01-01T00:00:00"); // ""
  ```
  
  **`isLeapSecond` recognises a second-60 field in a bare date-time or time.** It stays a syntactic test, since GMT carries no IERS leap-second table, and matched only a second 60 followed by an offset, `Z` or an annotation. The `leapSecond` regex is widened with it. Every validator still rejects second 60.
  
  ```typescript
  import { isLeapSecond, isValidDateTime } from "@northguild/gmt/plain";
  
  isLeapSecond("2016-12-31T23:59:60"); // true
  isLeapSecond("23:59:60"); // true
  isValidDateTime("2016-12-31T23:59:60"); // false
  ```
  
  **Sub-millisecond time ranges are ordered correctly.** `isValidTimeRange` and `isValidTimeInterval` compared times to the millisecond, so an end one nanosecond before the start was accepted. They now compare with `Temporal.PlainTime.compare`.
  
  ```typescript
  import { isValidTimeInterval } from "@northguild/gmt/plain";
  
  isValidTimeInterval("10:00:00.000000002", "10:00:00.000000001"); // false
  ```
  
  ### Breaking changes
  
  | Input | 1.15 | 1.16 |
  | --- | --- | --- |
  | `"2024-01-01T10:00:00[foo=bar]"` to a `plain/` function | rejected | accepted, annotation ignored |
  | `"2024-01-01T00:00:00Z[u-ca=hebrew]"` to a `utc/` function | rejected | accepted, calendar ignored |
  | `[!u-ca=hebrew]` on an instant, for example to `isValidUtc` or `addUtc` | rejected | accepted, calendar ignored |
  | `"…[u-ca=iso8601]"` to `plain/` and `zoned/` functions | rejected | accepted |
  | `isValidZonedDateTime("2024-01-01 00:00:00+01:00[Europe/Paris]")`, and basic, lower-case `t` and hour-only spellings | `true` | `false` |
  | `isValidUtc("2024-01-01T00:00:00z")` | accepted | `false` |
  | `durationAs(…, { relativeTo: "2024-03-10[America/New_York]" })` | a value | `null`; pass a full zoned date-time |
  | `isValidTimeZone("+05:00")`, and `"+05:00"` as any zone argument | `false`, sentinel | `true`, accepted |
  | `sqlDateTime.test("2024-03-15 14:30")`, `parseSql` of the same | matched, parsed | `false`, `""` |
  | `formatSql` for a year past 9999 or before 0001 | a string outside the SQL grammar | `""` |
  | `isLeapSecond("2016-12-31T23:59:60")` | `false` | `true` |
  | `isValidTimeInterval("10:00:00.000000002", "10:00:00.000000001")` | `true` | `false` |
  
  Migration: write strings in GMT's extended form (`T`, `Z`, full `HH:MM:SS`). Pass SQL values with seconds. Check `isValidTimeZone(zone) && !zone.startsWith("+") && !zone.startsWith("-")` where only IANA zones are allowed.
- fb7a860: Add the `span/` namespace: exact elapsed and wall-clock durations between two timestamps, as raw numbers (Story CORE-2).
  
  `diffZoned` and `diffUnix` measure in calendar units and hand back a Temporal `Duration`. Profiling, tracing and telemetry want a number:
  
  ```typescript
  import { spanMs, spanNs, spanWallClock } from "@northguild/gmt";
  
  spanMs("2024-03-10T12:00:00Z", "2024-03-10T12:00:01Z");
  // 1000
  
  spanMs("2024-03-10T12:00:00Z", "2024-03-10T12:00:00.123456789Z");
  // 123.456789 — fractional, like performance.now()
  
  spanNs("2024-03-10T12:00:00.123456789Z", "2024-03-10T12:00:00.123456790Z");
  // 1n
  ```
  
  Both are signed, so `spanMs(b, a)` is exactly `-spanMs(a, b)`, and both measure exact elapsed time. That is a different question from calendar distance, and conflating the two is the most common span bug there is — a wall-clock day containing a DST transition is 23 or 25 real hours, or 24.5 in `Australia/Lord_Howe`:
  
  ```typescript
  const start = "2024-03-09T12:00:00-05:00[America/New_York]";
  const end = "2024-03-10T12:00:00-04:00[America/New_York]";
  
  spanMs(start, end);
  // 82800000 — 23 hours actually elapsed
  
  spanWallClock(start, end, "hours");
  // 24 — the clock face advanced a full day
  ```
  
  - `spanMs` / `spanNs` accept anything `toNanoseconds` does: the extended RFC 9557 instant form, an offset or a bracketed IANA zone, no leap seconds, a `[u-ca=...]` calendar annotation ignored. The endpoints need not share a zone.
  - `spanWallClock(start, end, "days" | "hours")` reads each endpoint's own local wall clock, so it requires a bracketed IANA zone on both — and the two may differ, which is how a flight from New York to Berlin is 12 wall-clock hours and 7 elapsed ones. It truncates toward zero, and it is not a count of midnights crossed. The wall clock is read directly rather than via an instant, so no disambiguation policy applies: an offset-less local time that never occurred (`"2024-03-10T02:30:00[America/New_York]"`) is measured as written rather than silently advanced past the DST gap.
  - **`0` and `0n` are valid spans**, so invalid input returns `null` from all three rather than the zero the rest of the library would use. `null` and not `NaN`, because it is the sentinel GMT already uses for every number-returning function and the only one `strictNullChecks` forces a caller to handle — a `NaN` types as plain `number` and propagates silently through arithmetic. This is also why `spanNs` is not `toNanoseconds(b) - toNanoseconds(a)`: those return `0n` for both the epoch and a rejected string.
  - **`spanMs` returns `null` past `Number.MAX_SAFE_INTEGER` milliseconds** (±285,000 years, which two instants at opposite ends of `Temporal.Instant`'s range exceed). Use `spanNs` there. A span is a duration, not an instant: it reaches twice the epoch-nanosecond range, so it is not a `fromNanoseconds` input.
  - **Leap seconds are not counted.** UTC repeats a second rather than numbering a 61st one, so a span across one is a second short of the physical elapsed time; against a smeared clock (Google, AWS, Meta) the error is up to a second spread over the smear window. Leap-second-exact spans need a TAI scale, which is not yet shipped.
  
  ### Validators for both namespaces
  
  `precision/` and `span/` were the only namespaces with no `validate/` module, and in `precision/` that was not cosmetic: `0n` is simultaneously the epoch and the invalid-input sentinel, and there was no public predicate to tell them apart. `toNanoseconds`' own JSDoc suggested `isValidUtc`, which gates on GMT's stricter `<date>T<time>Z` shape and returns `false` for the offset and bracketed-zone strings `toNanoseconds` accepts — so following that advice discarded valid input.
  
  ```typescript
  import {
    isValidInstant,
    isValidNanoseconds,
    isValidNanoPattern,
    isValidSpan,
  } from "@northguild/gmt";
  
  isValidInstant("1970-01-01T00:00:00Z"); // true  — toNanoseconds returns 0n, the epoch
  isValidInstant("garbage"); // false — toNanoseconds returns 0n, the sentinel
  isValidInstant("2024-03-10T12:00:00-04:00[America/New_York]"); // true  — isValidUtc says false
  
  isValidNanoPattern("0"); // true  — parseNanoseconds returns 0n, the epoch
  isValidNanoseconds(0n); // true; isValidNanoseconds(0) is false — a number cannot carry one
  
  isValidSpan("2024-03-10T12:00:00Z", "2024-03-10T12:00:01Z"); // true
  ```
  
  Each predicate accepts exactly what its partner parses, and `parseNanoseconds` now defers to `isValidNanoPattern` so the two cannot drift apart. `isValidSpan` is symmetric — a reversed pair is a negative span, not an invalid one — and is true for a pair whose span exceeds `spanMs`'s range, since that is a limit on the result rather than the inputs; `spanNs` still returns the exact `bigint`.
  
  `regex/` gains `instantLeapSecond` (the wider leap-second grammar the full instant parser needs, alongside the existing `leapSecond`) and `nanosecondDecimal`.
  
  Importable from the package root or from `@northguild/gmt/span`, `@northguild/gmt/span/calculate`, `@northguild/gmt/span/validate` and `@northguild/gmt/precision/validate`.
- 727a3f4: Export `parseMillisecondFromUnix` and `parseMinuteFromUnix` and three types their functions' signatures already named, and add a `minimalDays` option to `getLocaleWeekYear` and `getWeeksInLocaleWeekYear` (Story CORE-8).
  
  **Two functions that shipped unreachable.** Both were implemented, documented and tested, but `unix/parse` never re-exported them, and the package's `exports` map blocks deep imports, so no path could reach them. Their `utc/` and `zoned/` equivalents were always exported.
  
  ```typescript
  import { parseMillisecondFromUnix, parseMinuteFromUnix } from "@northguild/gmt/unix";
  
  parseMillisecondFromUnix(1700000000123); // "123"
  parseMinuteFromUnix(1700000000000); // "13"
  ```
  
  **Three types a signature named but nobody could import.** `startOfTime`, `endOfTime` and `isValidDateRange` declared their unit and argument types without exporting them. `StartOfTimeUnit`, `EndOfTimeUnit` and `IsValidDateRangeProps` are now exported from `@northguild/gmt/plain` and the package root.
  
  ```typescript
  import type { EndOfTimeUnit } from "@northguild/gmt/plain";
  
  const unit: EndOfTimeUnit = "minute";
  ```
  
  **A locale's week-numbering rule, stated by the caller.** Week 1 is the week, starting on the locale's first day of week, that holds at least `minimalDays` days of January ([UTS #35, Week Data](https://unicode.org/reports/tr35/tr35-dates.html#Week_Data)). ECMA-402 no longer exposes that value: `Intl.Locale.prototype.getWeekInfo` returns only `firstDay` and `weekend` ([tc39/proposal-intl-locale-info#86](https://github.com/tc39/proposal-intl-locale-info/issues/86)). So it is now an option, an integer from 1 to 7.
  
  ```typescript
  import { getLocaleWeekYear, getWeeksInLocaleWeekYear } from "@northguild/gmt";
  
  getLocaleWeekYear("2022-01-01", "en-US", { minimalDays: 1 }); // 2022 — January 1 is always in week 1
  getLocaleWeekYear("2022-01-01", "en-US"); // 2021 — the ISO 8601 default of 4
  getWeeksInLocaleWeekYear("2022-06-15", "en-US", { minimalDays: 1 }); // 53
  getLocaleWeekYear("2022-01-01", "en-US", { minimalDays: 0 }); // null
  ```
  
  In CLDR 48's `weekData` the world default is `1`, as in `US`, `CA`, `MX`, `JP` and `CN`. `4` is set for a list of mostly European regions such as `GB`, `DE` and `FR`, where it matches GMT's default.
- 727a3f4: Give every `unix/` function one epoch grammar, one `{ epochUnit }` option and a UTC default time zone (Story CORE-8).
  
  **UTC is the default time zone everywhere in `unix/`.** About twenty functions read an omitted `timeZone` as the host's zone, so the same call gave a different answer on another machine: `addUnix`, `subtractUnix`, `setUnix`, `roundUnix`, `diffUnix`, `diffUnixAsDuration`, `isBetweenUnix`, `startOfUnix`, `endOfUnix`, `startOfQuarterForUnix`, `endOfQuarterForUnix`, `areUnixEqualBy`, the `convertUnixToPlain*` functions, `parseDateFromUnix`, `parseTimeFromUnix`, `parseDayOfWeekFromUnix`, `parseUnitFromUnix` and `parseWeekFromUnix`. They now use UTC, as `formatUnix` and `formatRelativeUnix` already did. Pass `timeZone: "local"` to the formatters, or a zone id to any function, for another zone.
  
  **One epoch grammar.** An epoch is a safe integer, or a string of ASCII digits with an optional leading `-`. Anything else returns the sentinel: `"+1"`, `" 1"`, `"1e3"`, `"1.0"`, `1.5`, `NaN`, a `bigint`, and a value outside Temporal's instant range. Before, some functions took digit strings and others did not, and the validators disagreed with the functions they guard. `isValidUnixSeconds` and `isValidUnixMilliseconds` now accept exactly what the functions accept.
  
  ```typescript
  import { addUnix, convertUnixToPlainDate, isValidUnixSeconds, parseHourFromUnix, sortUnix } from "@northguild/gmt/unix";
  
  parseHourFromUnix(1700000000000); // "22"
  convertUnixToPlainDate(1710460800, { epochUnit: "seconds" }); // "2024-03-15"
  addUnix("1700000000000", { days: 1 }); // 1700086400000
  addUnix("+1700000000000", { days: 1 }); // null
  isValidUnixSeconds("1700000000"); // true
  sortUnix(["3", 1, "2"]); // [1, 2, 3]
  ```
  
  **The converters take `{ epochUnit }`.** `convertUnixToUtc`, `convertUnixToZoned`, `convertUtcToUnix`, `convertZonedToUnix` and `getUnixNow` took the unit as a positional argument, unlike every other `unix/` function. They now take an options object, and `getUnixNow` returns `number | null`. Singular unit names are accepted in `epochUnit` too, as Temporal §13.17 accepts them.
  
  ```typescript
  import { convertUnixToUtc } from "@northguild/gmt/unix";
  import { convertUtcToUnix } from "@northguild/gmt/utc";
  
  convertUnixToUtc(1709164800, { epochUnit: "seconds" }); // "2024-02-29T00:00:00Z"
  convertUnixToUtc("1709164800", { epochUnit: "second" }); // "2024-02-29T00:00:00Z"
  convertUtcToUnix("2024-02-29T00:00:00Z", { epochUnit: "seconds" }); // 1709164800
  ```
  
  `getUnixNowUnit` also accepts plural unit names.
  
  **`intervalLengthUnix`, `intervalCountUnix` and `splitIntervalByUnitUnix` take `epochUnit` and `timeZone`** like the other `unix/interval` functions. They read milliseconds and the host's zone only.
  
  ```typescript
  import { intervalCountUnix, intervalLengthUnix } from "@northguild/gmt/unix";
  
  intervalLengthUnix(0, 172800, "days", { epochUnit: "seconds" }); // 2
  intervalCountUnix(0, 86400000, "day", { timeZone: "America/New_York" }); // 2
  ```
  
  **An unknown time zone is invalid in the `unix/` and `utc/` formatters.** `formatUnix`, `formatCalendarUnix`, `formatRelativeUnix`, `formatUtc`, `formatCalendarUtc` and `formatRelativeUtc` rendered in UTC when the zone did not exist, as if it had been omitted. ECMA-402 throws a `RangeError` for it, so they now return `""`. An omitted zone is still UTC, and `"local"` is the system zone.
  
  ```typescript
  import { formatUnix } from "@northguild/gmt/unix";
  
  formatUnix(1700000000000, "en-US", { timeZone: "Not/AZone" }); // ""
  ```
  
  **Nanosecond fields are three digits.** `parseNanosecondFromUnix` and `parseUnitFromUnix(…, "nanosecond")` returned nine digits. Temporal's `nanosecond` field is 0–999, as every other GMT parser and getter writes it.
  
  ```typescript
  import { parseNanosecondFromUnix } from "@northguild/gmt/unix";
  
  parseNanosecondFromUnix(1700000000123); // "000"
  ```
  
  ### Breaking changes
  
  | Function | 1.15 | 1.16 |
  | --- | --- | --- |
  | `convertUnixToUtc`, `convertUnixToZoned` | `convertUnixToUtc(v, "seconds")`, `convertUnixToZoned(v, zone, "seconds")` | `convertUnixToUtc(v, { epochUnit: "seconds" })`, `convertUnixToZoned(v, zone, { epochUnit: "seconds" })` |
  | `convertUtcToUnix`, `convertZonedToUnix` | `convertUtcToUnix(v, "seconds")` | `convertUtcToUnix(v, { epochUnit: "seconds" })` |
  | `getUnixNow` | `getUnixNow("seconds")`, returns `number` | `getUnixNow({ epochUnit: "seconds" })`, returns `number \| null` |
  | `convertUnixToPlainDate`, `…DateTime`, `…Time` | `convertUnixToPlainDate(1710460800, "seconds")` silently read milliseconds: `"1970-01-20"` in UTC | `""`; pass `{ epochUnit: "seconds" }` |
  | The unix functions listed above, `timeZone` omitted | the host's zone | `"UTC"`; pass `timeZone` for another zone |
  | `intervalLengthUnix`, `intervalCountUnix`, `splitIntervalByUnitUnix` | host zone, milliseconds only | `{ epochUnit, timeZone }`, default milliseconds and `"UTC"` |
  | `formatUnix`, `formatCalendarUnix`, `formatRelativeUnix`, `formatUtc`, `formatCalendarUtc`, `formatRelativeUtc` with an unknown `timeZone` | rendered in UTC | `""` |
  | `parseNanosecondFromUnix(1700000000000)` | `"000000000"` | `"000"` |
  | Epoch strings such as `"+1"`, `"1e3"` or `" 1"` | accepted by some functions | the sentinel |
  
  A positional unit passed to the new signatures returns the sentinel rather than a wrong instant: `convertUnixToUtc(1709164800, "seconds" as never)` is `""`.
- 727a3f4: Validate `unix/` epoch arguments and read rounding and comparison options the way Temporal reads them (Story CORE-8).
  
  **`epochUnit` is validated.** Fourteen `unix/` functions read any `epochUnit` they did not recognise, including a misspelling, as milliseconds. They are `addUnix`, `subtractUnix`, `diffUnix`, `diffUnixAsDuration`, `isBetweenUnix`, `roundUnix`, `setUnix`, `areUnixEqual`, `isAfterUnix`, `isBeforeUnix`, `intervalFromDurationUnix`, `intervalOverlappingDaysUnix`, `formatCalendarUnix` and `formatRelativeUnix`. They now return their sentinel.
  
  **A blank epoch string is not 1970.** `parseYearFromUnix` and the other `parse*FromUnix` functions read `""` and whitespace as epoch 0. They now return `""`.
  
  **`sortUnix`, `minUnix` and `maxUnix` skip values that are not instants.** A fraction such as `1.5`, or a number past Temporal's range such as `1e20`, was sorted or returned as if it were an epoch.
  
  ```typescript
  import { addUnix, parseYearFromUnix, sortUnix } from "@northguild/gmt/unix";
  
  addUnix(1700000000000, { days: 1 }, { epochUnit: "minutes" }); // null
  parseYearFromUnix("   "); // ""
  sortUnix([3, 1.5, 1e20, 2]); // [2, 3]
  ```
  
  `FormatCalendarUnixOptions` no longer declares `style`, `numeric`, `largestUnit` or `roundingMethod`. `formatCalendarUnix` never read them, so its output is unchanged; see **Breaking changes** below.
  
  **Rounding options follow Temporal.**
  
  - `roundTime`, `roundDateTime`, `roundUtc`, `roundZoned` and `roundUnix` accept plural unit names in `smallestUnit`, as Temporal §13.17 does.
  - `roundDate` and `roundDateTime` returned the floor for a `roundingMode` outside Temporal's nine modes. They now return `""`. A fractional `roundingIncrement` is truncated to an integer, as Temporal truncates it, instead of rejected.
  - `startOfDate(value, "day")` returns the date, as `endOfDate(value, "day")` already did. It returned `""`.
  
  ```typescript
  import { roundDate, roundTime, startOfDate } from "@northguild/gmt/plain";
  
  roundTime("12:34:56", { smallestUnit: "hours" }); // "13:00:00"
  roundDate("2024-05-20", { smallestUnit: "month", roundingIncrement: 1.5 }); // "2024-06-01"
  roundDate("2024-05-20", { smallestUnit: "month", roundingMode: "bogus" as never }); // ""
  startOfDate("2024-02-29", "day"); // "2024-02-29"
  ```
  
  **`areUtcEqualBy` and `areDateTimesEqualBy` compare the buckets you name.** With `fractionalSecondDigits`, they compared the printed strings, so two different milliseconds printed with 0 digits looked equal. They now compare the start of each `unit` bucket, and the option is removed.
  
  ```typescript
  import { areUtcEqualBy } from "@northguild/gmt/utc";
  
  areUtcEqualBy("2024-05-15T10:20:30.123Z", "2024-05-15T10:20:30.999Z", "millisecond"); // false
  ```
  
  To compare at the precision the digits stood for, pass that coarser unit.
  
  ```typescript
  areUtcEqualBy("2024-05-15T10:20:30.123Z", "2024-05-15T10:20:30.999Z", "second"); // true
  ```
  
  **`getLocaleZonedEndOfWeek` prints the end to the nanosecond.** It kept the whole-second default that the other `endOf*` functions dropped in this release.
  
  ```typescript
  import { getLocaleZonedEndOfWeek } from "@northguild/gmt/zoned";
  
  getLocaleZonedEndOfWeek("2024-03-13T10:00:00-04:00[America/New_York]", "en-US"); // "2024-03-16T23:59:59.999999999-04:00[America/New_York]"
  ```
  
  Compatibility: pass `{ fractionalSecondDigits: 0 }` to keep the whole-second string.
  
  ```typescript
  getLocaleZonedEndOfWeek("2024-03-13T10:00:00-04:00[America/New_York]", "en-US", { fractionalSecondDigits: 0 }); // "2024-03-16T23:59:59-04:00[America/New_York]"
  ```
  
  ### Breaking changes
  
  | 1.15 | 1.16 |
  | --- | --- |
  | `formatCalendarUnix(v, locale, { reference, style, numeric, largestUnit, roundingMethod })` | `formatCalendarUnix(v, locale, { reference })`: the four members had no effect |
  | `areUtcEqualBy(a, b, "millisecond", { fractionalSecondDigits: 0 })` | `areUtcEqualBy(a, b, "second")` |
  | `areDateTimesEqualBy(a, b, "millisecond", { fractionalSecondDigits: 0 })` | `areDateTimesEqualBy(a, b, "second")` |

### Patch Changes

- 727a3f4: Fix three defaults that returned the wrong value (Story CORE-8). Each one has a documented option that restores the previous output.
  
  **`endOf*` printed a moment earlier than the end.** An end is the next start minus one nanosecond, but `endOfTime`, `endOfDateTime`, `endOfUtc`, `endOfZoned` and `endOfQuarterForZoned` printed only the digits the unit names, so `endOfTime("12:34:56", "hour")` returned `"12:59:59"`: 999,999,999 nanoseconds before the real end. They now default to nanosecond precision, which `endOfQuarterForUtc` already used.
  
  ```typescript
  endOfUtc("2024-03-15T14:30:45Z", "month"); // "2024-03-31T23:59:59.999999999Z"
  endOfUtc("2024-03-15T14:30:45Z", "month", { fractionalSecondDigits: 0 }); // "2024-03-31T23:59:59Z" — previous output
  ```
  
  To keep the previous string, pass the digits the unit names: `0` for `second` and coarser, `3` for `millisecond`, `6` for `microsecond`. For `endOfQuarterForZoned`, always pass `0`.
  
  **`formatDateTimeToParts` and `formatZonedToParts` dropped the time.** Called with no field options, they returned only the date parts. For a date-time value, ECMA-402's `GetDateTimeFormat`, as amended by Temporal, defaults year, month, day, hour, minute and second to `"numeric"`, and adds a short time zone name for a zoned value. They now do the same.
  
  ```typescript
  formatZonedToParts("2024-03-15T14:30:00.000-04:00[America/New_York]", "en-US");
  // month, day, year, hour, minute, second, dayPeriod, timeZoneName "EDT"
  formatZonedToParts("2024-03-15T14:30:00.000-04:00[America/New_York]", "en-US", { year: "numeric", month: "numeric", day: "numeric" });
  // month, day, year — previous output
  ```
  
  **`getLocaleWeekYear` and `getWeeksInLocaleWeekYear` answered differently by Node version.** They read a locale's `minimalDays` from the runtime. Node 22 still reported it, while Node 24 and later do not, so `getLocaleWeekYear("2022-01-01", "en-US")` returned `2022` on one runtime and `2021` on another. The default is now the ISO 8601 value `4` on every runtime. Pass `{ minimalDays: 1 }` to keep the Node 22 result for `en-US` and other locales whose rule is `1`.
- 358e91e: Fix non-ISO calendar arithmetic, differences and range limits that were wrong, empty or unparseable, so every supported calendar follows TC39 Temporal and the Intl Era and Month Code proposal across the whole representable range.
  
  Several of these fixes change outputs that shipped. Each earlier output was wrong under the specification, so each change is a bug fix, not a new behaviour. The examples use this release's RFC 9557 calendar strings, described in their own entry.
  
  - **Month and year differences at month ends are correct in every non-ISO calendar.** A month counts only once the end date reaches the same day of the next month, as Temporal's `NonISODateSurpasses` specifies. `diffDateAsDuration("2024-08-31[u-ca=buddhist]", "2024-09-30[u-ca=buddhist]", "months")` is `"P30D"`, not `"P1M"`. This changes results from `diffDate`, `diffDateAsDuration`, `intervalLengthDate`, `intervalCountDate`, `diffZoned`, `diffZonedAsDuration`, `intervalLengthZoned` and `intervalCountZoned` for calendar-annotated input. The rounding options of `diffDate` and `diffDateAsDuration` now round from that correct difference.
  - **Hebrew year differences across a leap month return a value.** A difference in years from an Adar I date in a leap year used to return `null` or `""`. `diffDateAsDuration("2024-02-24[u-ca=hebrew]", "2025-03-15[u-ca=hebrew]", "years")` is `"P1Y"`.
  - **Calendar dates at both range limits parse, and arithmetic works there.** `isValidCalendarDate("+275760-09-13[u-ca=hebrew]")` is `true`. `addDate`, `subtractDate`, `diffDate*` and the duration functions work near the first and last dates in buddhist, hebrew, the Islamic calendars, persian and indian.
  - **Buddhist is proleptic.** Its year is the ISO year plus 543 with the same month and day for every date, so month arithmetic before 1582-10-15 follows the proleptic Gregorian calendar: `addDate("1000-01-31[u-ca=buddhist]", { months: 1 })` is `"1000-02-28[u-ca=buddhist]"`.
  - **Hebrew years ≤ 0 and Indian dates before ISO year 1 are correct.** Their fields were a day off, threw, or returned the sentinel, which put arithmetic on those dates a day off too.
  - **Zoned values at the minimum instant in zones behind UTC are accepted.** `convertZonedToCalendar("-271821-04-19T12:00:00[Etc/GMT+12]", "hebrew")` is `"-271821-04-19T12:00:00-12:00[Etc/GMT+12][u-ca=hebrew]"`. With an explicit `-12:00` offset, Temporal checks that local date against the day range and rejects it, so that form still returns `""`.
  - **A calendar-annotated `relativeTo` works near the range limits** in `durationAs`, `normalizeDuration` and `compareDurations`.
  
  Each correction checks the installed Temporal polyfill and ICU once and stays inactive where they are already right, so no output changes when the upstream fixes ship.
- 727a3f4: The 1844 date-line crossings are found. `Asia/Manila`, `Pacific/Guam`, `Pacific/Saipan`, `Pacific/Kosrae` and `Pacific/Palau` moved to the Asian side of the date line by skipping 1844-12-31, but the Temporal polyfill only searches for time zone transitions from 1847-01-01 on, so GMT missed that change. Every fix returns what native Temporal (Chrome 153) returns.
  
  - **`getDstTransitions(zone, 1845)` lists the crossing.** It used to return `[]`. `getDstTransitions("Asia/Manila", 1845)` is `[{ instant: "1844-12-31T15:56:08Z", offsetBefore: "-15:56:08", offsetAfter: "+08:03:52" }]`. 1844 stays `[]`: the crossing is local 1845-01-01 00:00, so it belongs to 1845.
  - **Weeks across the crossing start on Monday 1844-12-30.** `startOfZoned`, `endOfZoned`, `floorToZone` and `areZonedEqualBy` by week were a day off. `floorToZone("1845-01-02T03:56:08Z", "week", "Asia/Manila")` is `"1844-12-30T15:56:08Z"`, not `"1844-12-29T15:56:08Z"`, and 1844-12-30 and 1845-01-02 are now in the same week. `startOfUnix`, `areUnixEqualBy` and `getLocaleZonedStartOfWeek` are corrected with them.
  - **1844-12-30 is 24 hours long.** `getHoursInZonedDay("1844-12-30T12:00:00-15:56[Asia/Manila]")` is `24`, not `479340.06444444443`. `roundZoned` and `roundUnix` to a day now round its noon up to the crossing, `1845-01-01T00:00:00+08:04[Asia/Manila]`, instead of down to 1844-12-30.
  - **The skipped day is not counted.** `intervalCountZoned` from 1844-12-01 to 1845-02-01 by day is `61`, not `62` (`intervalCountUnix` over the same span agrees), and `intervalOverlappingDaysZoned` from 1844-12-29 noon to 1845-01-01 noon is `3`, not `4`.
  - **Business days skip it.** `addZonedBusinessDays("1844-12-27T12:00:00-15:56[Asia/Manila]", 2)` is `"1845-01-01T12:00:00+08:04[Asia/Manila]"`, not a date in 1899.
  
  The correction runs only for instants before 1847-01-01 (and local dates on or before it) in a named zone; every later value takes the same path as before. It is removed once a polyfill release containing js-temporal/temporal-polyfill#372 is the dependency floor.
- 727a3f4: Correct about 70 JSDoc `@example` results that disagreed with what the function returns (Story CORE-8).
  
  Every public function's examples were executed against the build and compared with their documented result. They also feed the reference site and the playground's default inputs. The wrong ones fell into a few classes:
  
  - **Invalid locales.** Twelve locale-aware functions documented their sentinel for `"not-a-locale"`. That tag is well-formed BCP 47, so ECMA-402 falls back instead of throwing, and the functions return a real value. The examples now use a malformed tag.
  - **Microseconds and nanoseconds.** The `parseMicrosecondFrom*` and `parseNanosecondFrom*` examples documented `"123"` for `"…45.123"`. That fraction is 123 milliseconds, so both fields are `"000"`.
  - **Zone-dependent Unix parsers.** The `unix/parse` examples were written in a local zone. They now document the UTC fields.
  - **CLDR wording.** Range, date-time and parts examples now match CLDR 42 and later, including the narrow no-break space (U+202F) before `AM`/`PM`.
  - **Arithmetic and transcription errors.** Among others: `roundUtc`, `roundUnix`, `minZoned` across a DST change, `convertZonedToUnix`, `intervalIntersectionUnix`, and `areUnixEqual`, whose `epochUnit` applies to both values. The `formatCalendarUtc` and `formatCalendarZoned` examples referenced an undefined variable.
  
  The rest of the review corrected the prose around those examples too:
  
  - **Parity claims and option tables.** `formatCalendarUnix` claimed to mirror `formatCalendar` and listed four options it never read. `isZonedBusinessDay` and its add and subtract functions claimed parity with `isBusinessDay` that no longer held.
  - **Ranges and defaults.** `normalizeDuration`'s `roundingIncrement` and `largestUnit: "auto"` rules, and the `unixSeconds` and `unixMilliseconds` regex ranges.
  - **Sources.** Wrong section numbers for Temporal, ECMA-402 and the RFCs, and documented behaviour the docs had not stated: RFC 5905's all-zero NTP timestamp also means an unknown time, only .NET ticks of `Kind == Utc` name an instant, and a bracketed zone on an instant string is not checked.
  
  No function's behaviour changed in this entry.
- 358e91e: Fix results that were wrong, empty or thrown at the edges of the representable range: the last nanosecond of a day, the first and last instant, and zones ahead of or behind UTC there.
  
  Temporal represents instants from `-271821-04-20T00:00:00Z` to `+275760-09-13T00:00:00Z`. Every fix returns what the TC39 specification returns for the same input.
  
  - **`intervalAbuts*` and `intervalXorAll*` no longer step past an edge.** They used to add one unit to an interval's end, which wraps a `PlainTime` to midnight and throws at the last instant. The half-open rule in this release removes the step altogether, so `intervalAbutsTime`, `intervalAbutsDate`, `intervalAbutsDateTime`, `intervalAbutsUtc`, `intervalAbutsZoned`, and `intervalXorAll*` for all six families return the exact answer there. `intervalXorAllTime([{ start: "22:00:00", end: "23:59:59.999999999" }])` returns that interval, not `[]`.
  - **`intervalDifference*` keeps A whole when B lies entirely before it.** All six families used to start the remaining piece one unit after B's end, inside the gap. `intervalDifferenceDate("2024-01-10", "2024-01-20", "2024-01-01", "2024-01-05")` is `[{ start: "2024-01-10", end: "2024-01-20" }]`.
  - **Ends of units in the earliest month exist.** Several functions returned the sentinel because the unit's start lies before the range, although its end does not: `endOfDate`, `endOfDateTime`, `endOfUtc`, `endOfZoned` and `endOfUnix` for week, month, quarter and year, plus `roundDate`, `roundDateTime`, `intervalCountDate`, `intervalCountDateTime` and `getLocaleZonedEndOfWeek`. `endOfDate("-271821-04-19", "month")` is `"-271821-04-30"`.
  - **`endOfDate` and `endOfDateTime` end a Sunday-first week on Saturday.** For a Sunday input, the week used to end on the previous Saturday. `endOfDate("2024-03-10", "week", { weekStartsOn: "sunday" })` is `"2024-03-16"`.
  - **Zone boundaries at the last instant keep the right offset.** `startOfZoned`, `startOfQuarterForZoned`, `floorToZone`, `startOfUnix`, `intervalCountZoned`, `intervalCountUnix` and `getLocaleZonedStartOfWeek` dropped a transition there, so boundaries in daylight-saving zones came out an hour off.
  - **Zoned values near the last instant work in zones ahead of UTC.** `isValidZonedDateTime("+275760-09-13T10:00:00+10:00[Australia/Sydney]")` is now `true`, and one nanosecond later is still `false`. Every `zoned/` function that parses, adds, rounds or finds a start of day accepts these values, as do the differences and totals built on them: `diffZoned`, `diffUnix`, `diffUtc`, their `*AsDuration` forms, `intervalLengthZoned`, `intervalLengthUnix`, `intervalLengthUtc`, `durationAs`, `normalizeDuration`, `compareDurations` and `formatRelative{Zoned,Utc,Unix}`. For example, `durationAs("PT49H", "days", { relativeTo: "+275760-09-10T05:00:00+10:00[Australia/Sydney]" })` is now `2.0416666666666665`, not `null`. The same differences also work at the first instant in zones behind UTC.
  - **Daylight-saving transitions in the last weeks of the range are found.** `America/Santiago`'s day on `+275760-09-07` is 23 hours: `getHoursInZonedDay` returns `23`, not `null`. `getDstTransitions`, `mapZonedHoursInDay`, `roundZoned` and `roundUnix` to a day, and `intervalCountZoned` are corrected with it.
  - **`UTC` near the last instant behaves like `+00:00`.** A rounded difference or total whose window passes the limit now returns the sentinel, as the specification requires. `intervalLengthUtc("+275760-09-10T23:00:00Z", "+275760-09-13T00:00:00Z", "days")` is `null`.
  - **`unix/interval` functions accept only whole, safe epochs.** A fractional epoch, one past `Number.MAX_SAFE_INTEGER`, or `""` now returns the sentinel, as does any other value outside the `unix/` epoch grammar. `intervalXorUnix(0, 1, 0.5, 2)` used to return a negative piece, and `""` was read as epoch 0. `isValidUnixRange` and `isValidUnixInterval` reject the same values.
  - **The critical calendar flag is read like the plain one.** `[!u-ca=hebrew]` used to pass a gate that refused `[u-ca=hebrew]`, and the value was read in the wrong calendar. `spanNs`, `spanMs`, `toNanoseconds`, `isValidInstant` and `isValidInterval` now ignore both spellings, since an instant has no calendar, and the zoned validators refuse both.
  
  The zoned corrections run only when the installed Temporal polyfill throws near a limit, so no other input changes. They are removed once a polyfill release fixes those limits.
- 727a3f4: Return the sentinel for arguments that are hostile to inspection, not just hostile to `ToString` (Story CORE-8).
  
  **What was wrong.** 221 of the 551 exports threw when an argument resisted being looked at. A revoked `Proxy` throws on `get`, `ownKeys` and `Array.isArray`; an object with a throwing getter throws when a rest-spread enumerates it. Those operations sat in the guards *above* each function's `try`, so the guard meant to reject invalid input raised instead.
  
  ```typescript
  import { addDate, formatUnix } from "@northguild/gmt";
  
  const { proxy, revoke } = Proxy.revocable({}, {});
  revoke();
  
  addDate("2024-01-01", proxy);
  // ""  — was: TypeError: Cannot perform 'ownKeys' on a proxy that has been revoked
  
  formatUnix(0, "en-US", { get length() { throw new Error("boom"); } });
  // ""  — was: Error: boom
  ```
  
  Every affected export now evaluates its whole body inside the `try` whose `catch` already returned its sentinel, so a guard cannot raise. Valid input is unaffected: all 36,348 tests pass unchanged.
  
  **Why it was invisible.** The no-throw harness fed each export a list of eleven hostile values, and a list only finds what someone thought to put on it. It now also passes a proxy that throws on every trap, a revoked proxy, and an object with a throwing getter — values hostile to *any* access rather than to one named operation.
- 727a3f4: Make the RFC 5322, HTTP-date and RFC 3339 parsers and formatters follow their grammars exactly (Story CORE-8).
  
  **`parseRfc2822` accepts what a receiver must accept.** It took only the strict form GMT's own formatter writes. RFC 5322 §3.3 also allows folding whitespace, comments, any letter case and a 4-or-more-digit year. §4 says a receiver MUST accept the obsolete syntax too: two- and three-digit years, and the military and North American zone names. Unknown zone names read as `-0000`, meaning no offset information.
  
  ```typescript
  import { parseRfc2822 } from "@northguild/gmt/zoned";
  
  parseRfc2822("fri,15 Mar 24 14:30 -0400 (EDT)"); // "2024-03-15T14:30:00-04:00[-04:00]"
  parseRfc2822("Fri, 15 Mar 2024 14:30:00 CEST"); // "2024-03-15T14:30:00+00:00[+00:00]"
  ```
  
  Comments are read in one linear pass. A deeply nested comment used to take quadratic time: 4 seconds for 100 KB.
  
  **`parseHttp` accepts all three HTTP-date forms.** RFC 9110 §5.6.7 says a recipient MUST accept `rfc850-date` and `asctime-date` as well as `IMF-fixdate`. Only `IMF-fixdate` was accepted.
  
  ```typescript
  import { parseHttp } from "@northguild/gmt/utc";
  
  parseHttp("Sunday, 06-Nov-94 08:49:37 GMT"); // "1994-11-06T08:49:37Z"
  parseHttp("Sun Nov  6 08:49:37 1994"); // "1994-11-06T08:49:37Z"
  ```
  
  **A day name that contradicts the date is rejected.** RFC 5322 §3.3 requires the day of week to match the date. Both parsers ignored it, so `"Sat, 15 Mar 2024"` parsed as a Friday. They now return `""`.
  
  `parseHttp` applies the rule to **all three** HTTP-date forms, `asctime-date` included. That form writes the day name with no comma after it, so it is the one most likely to be read as decoration — it is not. 6 November 1994 was a Sunday, so all three of these return `""`, and only the Sunday spellings parse:
  
  ```typescript
  parseRfc2822("Sat, 15 Mar 2024 14:30:00 -0400"); // ""
  parseHttp("Sat, 15 Mar 2024 14:30:00 GMT"); // "" — IMF-fixdate
  parseHttp("Monday, 06-Nov-94 08:49:37 GMT"); // "" — rfc850-date
  parseHttp("Mon Nov  6 08:49:37 1994"); // "" — asctime-date
  parseHttp("Sun Nov  6 08:49:37 1994"); // "1994-11-06T08:49:37Z"
  ```
  
  Accepting a mismatch would mean choosing which of the two fields to believe, and RFC 9110 gives no rule for that. Rejecting is the only reading that never invents a date.
  
  Compatibility: remove the day name. The date alone then decides the result. For `parseHttp`, parse the string as RFC 5322 and convert it to UTC.
  
  ```typescript
  parseRfc2822("15 Mar 2024 14:30:00 -0400"); // "2024-03-15T14:30:00-04:00[-04:00]"
  convertZonedToUtc(parseRfc2822("15 Mar 2024 14:30:00 GMT")); // "2024-03-15T14:30:00Z"
  ```
  
  **Formatters stop writing strings outside their grammar.** `formatRfc2822` and `formatHttp` wrote years before 0000 as `"00-1"`, and `formatHttp` wrote years past 9999. `formatRfc2822` wrote an offset with seconds, such as Monrovia's −00:44:30 in 1969, as `"-0044.5"`. `formatRfc3339` rounded a sub-minute offset to the minute, which names a different instant, and wrote years past 9999 in expanded form. All three now return `""` for a year their grammar cannot express, and `formatRfc2822` does the same for an offset with seconds. `formatRfc3339` writes such a value as the same instant at `+00:00`.
  
  ```typescript
  formatRfc3339("1969-12-31T23:15:30-00:45[Africa/Monrovia]"); // "1970-01-01T00:00:00+00:00"
  formatRfc3339("+010000-01-01T00:00:00+00:00[UTC]"); // ""
  formatHttp("-000001-06-15T12:00:00Z"); // ""
  formatRfc2822("-000001-06-15T12:00:00+00:00[UTC]"); // ""
  ```
  
  Compatibility: for the value itself, use Temporal's own serialisation. `Temporal.ZonedDateTime#toString({ timeZoneName: "never" })` gives the earlier `formatRfc3339` string, and `Temporal.Instant#toString()` or `Temporal.ZonedDateTime#toString()` gives a string for any year.
  
  ```typescript
  Temporal.ZonedDateTime.from("1969-12-31T23:15:30-00:45[Africa/Monrovia]").toString({ timeZoneName: "never" }); // "1969-12-31T23:15:30-00:45"
  ```
  
  The `rfc2822DateTime` and `httpDate` regexes stay strict: they match only the form GMT writes. The `rfc3339DateTime` regex now rejects an offset outside `-23:59`…`+23:59`, as RFC 3339 §5.6 requires.
  
  ```typescript
  import { rfc3339DateTime } from "@northguild/gmt/regex";
  
  rfc3339DateTime.test("2024-03-15T14:30:00+24:00"); // false
  ```
- 727a3f4: Format dates and times the way ECMA-402, as amended by Temporal, formats Temporal values (Story CORE-8).
  
  The text formatters took their options through the polyfill's `toLocaleString`, which rebuilds them from `resolvedOptions()` and loses some on the way. They now apply Temporal's `GetDateTimeFormat` and `AdjustDateTimeStyleFormat` over the runtime's own `Intl.DateTimeFormat`, so each text result equals its `…ToParts` result joined. The affected functions are `formatDate`, `formatTime`, `formatDateTime`, `formatDateRange`, `formatDateTimeRange`, `formatUtc`, `formatUnix`, `formatZonedDateTime`, `formatZonedRange` and the three `…ToParts` functions. The implementation was checked against a native-Temporal browser in 55,080 comparisons.
  
  **Requested widths are kept.** Some locales and calendars lost a width, so `ja-JP` with the Japanese calendar and `month: "long"` gave `"R6/2"`, and `zh-CN` gave `"2024/2"`. A `long` or `full` `timeStyle` also replaced a shorter `dateStyle`.
  
  ```typescript
  import { formatDate, formatDateTime, formatTime } from "@northguild/gmt/plain";
  
  formatDate("2024-02-03", "ja-JP-u-ca-japanese", { year: "numeric", month: "long" }); // "令和6年2月"
  formatDate("2024-02-03", "ja-JP-u-ca-japanese", { year: "numeric", month: "numeric" }); // "R6/2"
  ```
  
  **`era` and `timeZoneName` count as the fields they are.** Temporal treats neither as a date or time field, so it adds the value's default fields. `era` alone dropped the time from a date-time. `timeZoneName` alone returned `""`, and a plain value has no zone to name, so it is now left out.
  
  ```typescript
  formatDateTime("2024-02-03T14:30:45", "en-US", { era: "long" }); // "2/3/2024 Anno Domini, 2:30:45 PM"
  formatDate("2024-02-03", "en-US", { timeZoneName: "long" }); // "2/3/2024"
  formatTime("14:30:45", "en-US", { era: "long" }); // "2:30:45 PM"
  ```
  
  **A style the type cannot show returns the sentinel.** A `timeStyle` beside `dateStyle` on a `PlainDate` was ignored, as was a `dateStyle` on a `PlainTime`. `formatDateToParts` with time options leaked a UTC midnight and a `"UTC"` zone name, and a `long`/`full` `timeStyle` added a `"UTC"` zone name to `formatDateTimeToParts` and `formatCalendar`. Plain values now show no zone, and a style for fields the type does not have returns `""` or `[]`.
  
  ```typescript
  formatDate("2024-02-03", "en-US", { dateStyle: "short", timeStyle: "short" }); // ""
  formatDate("2024-02-03", "en-US", { dateStyle: "short" }); // "2/3/24"
  formatTime("14:30:45", "en-US", { timeStyle: "short" }); // "2:30 PM"
  ```
  
  **A zoned value is formatted in its own zone.** `formatZonedToParts` honoured a `timeZone` option and rendered the instant in that zone, and `formatZonedRange` silently overrode it. Both now return their sentinel for a `timeZone` option, as `formatZonedDateTime` does.
  
  ```typescript
  import { formatUtc, formatZonedToParts } from "@northguild/gmt";
  
  formatZonedToParts("2024-03-15T14:30:00.000-04:00[America/New_York]", "en-US", { timeZone: "Asia/Tokyo" }); // []
  formatUtc("2024-02-03T19:30:45Z", "en-US", { timeZone: "Asia/Tokyo", includeTimeZoneName: true }); // "2/4/2024, 4:30:45 AM GMT+9"
  ```
  
  Compatibility: each function's JSDoc names the call that keeps its earlier text. Pass the fields the old text showed, such as the numeric fields for `"R6/2"` or `dateStyle` alone for the styled date. To render an instant in another zone, use `formatUtc` with its `timeZone` option. For the parts a plain date used to leak, call `formatZonedToParts` on the value at midnight UTC.
- 727a3f4: Stop 62 functions throwing on a missing or wrong-typed argument (Story CORE-8). Each now returns its documented invalid-input result.
  
  GMT's contract is that invalid input returns `""`, `null`, `false` or `[]` and never throws. These functions broke it with a `TypeError` or `RangeError` from inside the function:
  
  - `addDate`, `subtractDate` and the other `add*`/`subtract*` functions, given a `null` duration
  - `roundDate`, `roundTime` and the other `round*` functions, with no options
  - `min*`, `max*`, `sort*`, `closestDateTo` and `closestZonedTo`, given something that is not an array
  - `getLargestDateDurationUnit`, `getLargestDateTimeDurationUnit` and `getLargestTimeDurationUnit`, given `null` or a non-array, which now return `""`
  - the ten `formatRelative*` and `formatCalendar*` functions, given `options = null`
  - the six `isValid*Range` validators, given `null` or `undefined`
  
  ```typescript
  import { addDate, cycleDate, isValidDateRange, minDate, minUnix, roundTime } from "@northguild/gmt";
  
  addDate("2024-01-01", null); // ""
  roundTime("12:34:56"); // ""
  minDate("2024-01-01"); // null
  isValidDateRange(null); // false
  ```
  
  `options = null` in the relative and calendar formatters returns `""`, since Temporal's `GetOptionsObject` rejects it. This release applies the same rule to every function that takes an options object.
  
  **`cycle*` amounts.** `cycleDate`, `cycleDateTime`, `cycleTime` and `cycleZoned` read `null`, `""`, `[]` and `true` as an amount of `0` and returned the value unchanged. They now return `""`.
  
  ```typescript
  cycleDate("2024-12-15", "month", null); // ""
  ```
  
  **`minUnix` and `maxUnix` on long arrays.** They spread the array into one call, so around 200,000 values overflowed the stack. They now scan the array.
  
  ```typescript
  minUnix(Array.from({ length: 200000 }, (_, i) => i * 1000)); // 0
  ```
  
  A new test feeds invalid values to every exported function in every argument position and checks that it returns its declared sentinel. No valid input changes output in this entry.
- 727a3f4: Tighten input checks for leap seconds, time zone names, calendar annotations and date shapes, so every function accepts the same strings its validator accepts (Story CORE-8).
  
  **Leap seconds are rejected in every spelling.** GMT rejects `:60`, as Temporal does not represent it, but the check matched only an uppercase `T` with extended digits. A lowercase `t`, a space separator or the basic format (`20161231 235960Z`) got through, and every `zoned/` function silently read the second as `:59`. `getTimeZoneOffset` looked up the offset at the clamped instant, and a `relativeTo` string was never checked at all. All of them now return their sentinel, and `isLeapSecond` and the `leapSecond` regex recognise every spelling.
  
  ```typescript
  import { addZoned, getTimeZoneOffset, isValidZonedDateTime } from "@northguild/gmt/zoned";
  
  isValidZonedDateTime("2016-12-31t23:59:60+00:00[UTC]"); // false
  addZoned("2016-12-31 23:59:60+00:00[UTC]", { seconds: 1 }); // ""
  getTimeZoneOffset("UTC", "2016-12-31T23:59:60Z"); // ""
  ```
  
  Compatibility: to read a leap second as `:59` the way earlier releases did, let Temporal clamp it, or pass the `:59` instant yourself.
  
  ```typescript
  Temporal.ZonedDateTime.from("2016-12-31 23:59:60+00:00[UTC]").toString(); // "2016-12-31T23:59:59+00:00[UTC]"
  getTimeZoneOffset("UTC", "2016-12-31T23:59:60Z".replace(":60", ":59")); // "+00:00"
  ```
  
  The `instantLeapSecond` regex is now anchored. It used to match inside an annotation value, so `isValidInstant`, the `span*` functions and `toOffsetInstant` rejected a valid instant such as `"2024-01-01T00:00:00Z[x=T123460Z]"`.
  
  **Single-component IANA names are time zones.** `timeZoneLike`, and so `isValidTimeZone` and every zone argument, required a `/` in any name except `UTC` and `GMT`. It rejected 42 IANA names such as `Japan`, `Zulu` and `EST5EDT`, and `formatUtc` and `formatUnix` rendered those zones as UTC. The pattern now follows Temporal's `TimeZoneIdentifier` grammar and is case-insensitive: an IANA name, or a UTC offset such as `+05:00`, which this release also accepts as a zone. Any other name starting with `+` or `-` is rejected.
  
  ```typescript
  import { formatUtc, isValidTimeZone } from "@northguild/gmt";
  
  isValidTimeZone("Japan"); // true
  isValidTimeZone("utc"); // true
  formatUtc("2024-07-15T16:00:00Z", "en-US", { timeZone: "Japan", hour: "numeric", minute: "2-digit" }); // "1:00 AM"
  ```
  
  Compatibility: to keep the slash rule, also require `timeZone.includes("/")`, or `"UTC"`/`"GMT"`. `toOffsetInstant` now returns the zone in IANA casing on both paths. Earlier releases echoed the argument's casing, so pass an IANA-cased id to get the same string back.
  
  **`isValidZonedRange` checks calendar annotations as the rest of `zoned/` does.** It accepted any `[u-ca=…]` annotation, which the `zoned/` functions behind it then refused. It now accepts `[u-ca=iso8601]` and returns `false` for any other calendar. Calendar ids and calendar-annotated strings themselves are described in this release's RFC 9557 entry.
  
  ```typescript
  import { isValidZonedRange } from "@northguild/gmt/zoned";
  
  isValidZonedRange({ value1: "2024-01-01T00:00:00+00:00[UTC][u-ca=hebrew]", value2: "2024-02-01T00:00:00+00:00[UTC]" }); // false
  isValidZonedRange({ value1: "2024-01-01T00:00:00+00:00[UTC][u-ca=iso8601]", value2: "2024-02-01T00:00:00+00:00[UTC]" }); // true
  ```
  
  Compatibility: to check a range of calendar-annotated zoned strings, validate each value with `isValidCalendarZonedDateTime`.
  
  **`isLeapYear` and `getWeekNumber` validate before they parse.** They read date-times, zoned strings and other shapes loosely as a date. They now take a `PlainDate` only.
  
  ```typescript
  import { getWeekNumber, isLeapYear } from "@northguild/gmt/plain";
  
  isLeapYear("2024-03-15T10:00"); // false
  getWeekNumber("2024-03-15T10:00"); // null
  getWeekNumber("2024-03-15T10:00".slice(0, 10)); // 11
  ```
  
  Compatibility: pass the date part alone, or use `Temporal.PlainDate.from(value).inLeapYear` and `.weekOfYear`.
  
  **Regexes.** `year`, `plainDate`, `plainDateTime`, `sqlDateTime` and `utcDateTime` accepted the year `-000000`, which Temporal's grammar forbids. They now reject it.
  
  ```typescript
  import { year } from "@northguild/gmt/regex";
  
  year.test("-000000"); // false
  ```
- 358e91e: Fix locale week data on Node 26.
  
  Node 26 (V8 14) removed the `Intl.Locale#weekInfo` accessor in favour of the Intl Locale Info proposal's `getWeekInfo()` method. GMT read only the accessor, so on Node 26 every locale silently fell back to ISO defaults: weeks started on Monday, weekends were Saturday and Sunday, and week-year rules used ISO's minimal days.
  
  The functions affected on Node 26 were `getLocaleStartOfWeek`, `getLocaleEndOfWeek`, `getLocaleDayOfWeek`, `getLocaleWeekYear`, `getWeeksInLocaleWeekYear`, `getWeekOfMonth`, `getWeeksInMonth`, `getLocaleWeekdayNames`, `isWeekend`, `isThisUnit` and their zoned twins. For example, `en-US` weeks started on Monday instead of Sunday, and `ar-SA` weekends were Saturday and Sunday instead of Friday and Saturday.
  
  GMT now calls `getWeekInfo()` when the runtime has it and falls back to `weekInfo` otherwise, so results are the same on Node 22, 24 and 26.
- 727a3f4: Fix lengths, rounding and differences in months or years measured from the 29th, 30th or 31st (Story CORE-8).
  
  **Which functions.** `intervalLengthDate`, `intervalLengthDateTime`, `intervalLengthUtc`, `intervalLengthZoned`, `intervalLengthUnix`, `formatRelativeDate`, `formatRelativeDateTime`, `normalizeDuration`, and the `diff*` functions that carry a time component — `diffDateTime`, `diffUtc`, `diffUnix` and `diffZoned` — given a `smallestUnit` of months or years. `diffDate` is not affected: two dates have no time component, so the bracket always closes on a date it already reaches.
  
  **What was wrong.** A month has no fixed length, so measuring one means bracketing the span between two dates a month apart. Temporal checks that the answer actually falls inside that bracket and moves it along when it does not. `@js-temporal/polyfill` 0.5.1 skips that check, so any measurement from the 29th, 30th or 31st — the days where adding a month has to clamp — could be taken against the wrong pair of dates.
  
  ```typescript
  import { diffDateTime, intervalLengthDateTime, normalizeDuration } from "@northguild/gmt";
  
  diffDateTime("2024-01-31T00:00:00", "2024-02-29T12:00:00", ["months"], { smallestUnit: "months", roundingMode: "floor" });
  // { months: 1 } — was { months: 0 }, a whole month short
  
  normalizeDuration("P30DT12H", { smallestUnit: "month", roundingMode: "floor", relativeTo: "2024-01-30" });
  // "P1M" — was "PT0S"
  
  intervalLengthDateTime("2024-01-31T00:00:00", "2024-02-29T12:00:00", "month");
  // 1.0161290322580645 — was 1.0172413793103448
  ```
  
  Differences without a `smallestUnit` were always right, and so was every whole part: only a measurement that had to round, or report a fraction, was affected.
  
  **Rounding exactly on a boundary.** Separately, `ceil` treated a span that lands exactly on a whole month as needing another one — `P60D` from `2024-01-31` rounded to `P3M` instead of `P2M`. A span that is already a whole number of months now stays as it is, in every calendar.
  
  **How it is fixed.** GMT already owns the TC39 algorithm, for the non-ISO calendars the polyfill also gets wrong; these operations now take that path. Every one of 24,916 scanned cases matches the Temporal built into Chrome 153 exactly. The workaround is behind a probe (compat defect `D11`) and stops running by itself once a polyfill release carries the upstream fix — the answers do not change when it does.
- 727a3f4: Stop routing ISO `PlainDate` differences through the D11 nudge-window workaround (Story CORE-8).
  
  `diffDate` and `diffDateAsDuration` with a `smallestUnit` of months or years took GMT's own spec path when the start day was the 29th or later. That path exists for a polyfill defect the operation cannot reach: the nudge window only misses its target when the target sits strictly between the window bounds by a sub-day amount, and two `PlainDate`s have no time component, so the bound always lands on a date the window already reaches. Measured over about 1.96 million rows against the raw polyfill, in both directions and across every rounding mode and increment, the two paths never disagreed.
  
  Answers are unchanged. What goes away is exposure: that path carries GMT's own exact-boundary rounding behaviour, and routing ISO through it widened a defect's reach for no corrected result. The workaround stays where the defect is real — `Duration#total`, `Duration#round`, and `until`/`since` with a time component.
- 358e91e: Correct the positional interval documentation's cross-references and tiling notes.
  
  - `intervalSplitAtDate`, `intervalSplitAtDateTime` and `intervalSplitAtTime` named a `divideEqually` function that does not exist. They now name `intervalDivideEquallyDate`, `intervalDivideEquallyDateTime` and `intervalDivideEquallyTime`.
  - `intervalSplitAt*`, `splitIntervalByUnit*` and `intervalDivideEqually*` say that each piece's `end` is the next piece's `start`, so the pieces partition the interval under the half-open rule.
  
  The boundary behaviour of every positional interval function is described in the half-open intervals entry of this release.
- 727a3f4: Return exact answers at Temporal's range limits and for very large or very precise values (Story CORE-8).
  
  **Answers that exist at the edge of the range.** Temporal represents dates from `-271821-04-19` to `+275760-09-13`. Several functions built a boundary they did not need, such as the start of the next year or the 1st of a month before the first date, and returned their sentinel when that boundary fell outside the range. The affected functions were `roundDate`, `roundDateTime`, `bucketRange`, the `splitIntervalByUnit*` functions, `mapDatesInRange`, `mapZonedDatesInRange`, `getWeekOfMonth`, `getWeeksInMonth`, `getWeeksInYear`, `getLocaleWeekYear` and `getWeeksInLocaleWeekYear`. The `intervalCount*` functions also returned `null` at the minimum. Each now builds a boundary only when the answer needs it, and returns the answer.
  
  ```typescript
  import { bucketRange, getWeekOfMonth, intervalCountZoned, roundDate } from "@northguild/gmt";
  
  roundDate("+275760-06-15", { smallestUnit: "year", roundingMode: "floor" }); // "+275760-01-01"
  roundDate("+275760-06-15", { smallestUnit: "year", roundingMode: "ceil" }); // "" — +275761-01-01 is out of range
  getWeekOfMonth("-271821-04-30", "en-US"); // 5
  intervalCountZoned("-271821-04-20T00:00:00+00:00[UTC]", "-271821-04-20T01:00:00+00:00[UTC]", "week"); // 1
  bucketRange("+275760-09-12T23:00:00Z", "+275760-09-13T00:00:00Z", "day", "America/New_York"); // ["+275760-09-12T04:00:00Z"]
  ```
  
  **Equal pieces are equal.** The `intervalDivideEqually*` functions computed boundaries in floating point, so pieces differed by nanoseconds and the last one could end up to 66 microseconds past the range. Boundaries are now exact integer division of the span in nanoseconds, rounded half up.
  
  ```typescript
  import { intervalDivideEquallyUtc } from "@northguild/gmt/utc";
  
  intervalDivideEquallyUtc("2024-01-01T00:00:00Z", "2024-01-01T00:00:01Z", 3).map((piece) => piece.end);
  // ["2024-01-01T00:00:00.333333333Z", "2024-01-01T00:00:00.666666667Z", "2024-01-01T00:00:01Z"]
  ```
  
  **`formatDuration` shows sub-second parts exactly.** It rounded milliseconds, microseconds and nanoseconds to three digits of a second. A duration of one nanosecond printed as `"0 seconds"`, and seconds past 2^53 printed a larger number than the input.
  
  ```typescript
  import { formatDuration, parseDuration } from "@northguild/gmt/duration";
  
  formatDuration("PT0.000000001S", "en-US"); // "0.000000001 seconds"
  formatDuration("PT1.123456789S", "en-US"); // "1.123456789 seconds"
  ```
  
  Compatibility: round the duration to milliseconds first to keep three digits.
  
  ```typescript
  formatDuration(parseDuration("PT1.123456789S", { smallestUnit: "millisecond" }), "en-US"); // "1.123 seconds"
  ```
  
  **Large month spans in non-ISO calendars no longer crash the process.** The polyfill adds and counts non-ISO months one at a time and caches every step. A few million months, which is in range, ran the heap out of memory and aborted the process, and no `try` could catch it. GMT now computes spans of 1,200 months or more in whole years from Temporal's own calendar data. This work-around is inactive for smaller spans, and `pnpm compat` reports when a polyfill release makes it unnecessary.
  
  ```typescript
  import { addDate } from "@northguild/gmt/plain";
  
  addDate("2024-01-15[u-ca=persian]", { months: 3000000 }); // "+252023-12-27[u-ca=persian]"
  ```
  
  **Smaller corrections.**
  
  - `fromFileTime` and `toFileTime` treat a value at or above 2^63 as out of range, as Windows' `FileTimeToSystemTime` does. They used to decode it as a date as far out as the year 60056. Compatibility: `fromNanoseconds((value - 116444736000000000n) * 100n)` decodes the raw unsigned value.
  - `businessDaysBetween` returns `0`, not `-0`.
  - `intervalFromDurationTime` returns `null` for a duration of 24 hours or more, or a negative duration that wraps past midnight, as its docs said. It used to return a span of the wrong length, such as a zero-length span for `"PT24H"`.
  
  ```typescript
  import { fromFileTime, fromNanoseconds } from "@northguild/gmt/precision";
  import { intervalFromDurationTime } from "@northguild/gmt/plain";
  
  fromFileTime(9223372036854775808n); // ""
  fromNanoseconds((18446744073709551615n - 116444736000000000n) * 100n); // "+060056-05-28T05:36:10.9551615Z"
  intervalFromDurationTime("10:00:00", "PT24H", "start"); // null
  ```
- 358e91e: Document the `year`, `month` and `day` patterns, and correct a wrong `fractionalSecond` example.
  
  `year`, `month` and `day` had no JSDoc, so editors showed nothing on hover. They now carry a description and examples like every other pattern in the regex namespace. The `millisecond` alias gains examples too.
  
  The `fractionalSecond` JSDoc said `fractionalSecond.test("0")` returns `false`. It returns `true`, since `"0"` is one digit. The example now shows a 10-digit input, which the pattern does reject.
- fc97a9d: Name the standard behind each roll convention, and correct three wrong JSDoc examples.
  
  `RollConvention`, `rollDate` and `isValidRollConvention` said `modifiedFollowing` with the end-of-month rule was "the common convention for interest-rate instruments", sourced to a vendor daycount page. That sourced a market habit, not the definition. The docs now cite the text that actually governs the conventions: `following`, `modifiedFollowing` and `preceding` are [ISDA 2006 Definitions §4.12(a)(i)–(iii)](https://www.isda.org/book/2006-isda-definitions/), `modifiedPreceding` — which §4.12(a) does not define — is FpML's `BusinessDayConventionEnum` `MODPRECEDING`, and `none` is what [OpenGamma Strata](https://strata.opengamma.io/apidocs/com/opengamma/strata/basics/date/BusinessDayConventions.html) calls `NO_ADJUST`. No TC39, ECMA or RFC standard governs any of them, and the camelCase spelling is GMT's — the standard fixes the behaviour, not the identifier.
  
  `endOfMonth` is now labelled plainly as GMT's own, because it is neither an ISDA convention nor the industry "EOM rule" a reader is likely to assume it is. That rule is a *schedule* rule — hold every date in a schedule to its month's last day once the anchor is one — and `endOfMonth` is the per-date primitive you build it from, by testing the anchor for month-end yourself and applying it to the unadjusted target date.
  
  Three `@example` lines asserted results the functions do not return:
  
  ```ts
  // formatRelativeUtc: the old example had no `reference`, so its output moved with the clock
  formatRelativeUtc("2026-01-15T14:30:45Z", "en-US", { reference: "2026-04-15T14:30:45Z" }); // "3 months ago"
  
  // roundZoned: New York is -04:00 in June, not -05:00, and 12:34:56 rounds down to 12:30
  roundZoned("2024-06-15T12:34:56-04:00[America/New_York]", { smallestUnit: "minute", roundingIncrement: 15 }); // "2024-06-15T12:30:00-04:00[America/New_York]"
  ```
  
  The docs site runs every `@example` live, so a wrong one is visible on the reference page as well as on hover.
- 358e91e: Fix `halfEven` in `roundDate` and `roundDateTime`, which rounded ties the wrong way.
  
  Both functions aliased `halfEven` to `halfExpand` for date units, so an exact tie rounded away from the unit start instead of towards the even multiple of the increment. `roundDate("2024-06-16", { smallestUnit: "month", roundingMode: "halfEven" })` returned `"2024-07-01"`; June 16 is 15 days into a 30-day month, an exact tie, so half-even rounds to `"2024-06-01"`. The same applied to `roundDateTime` on `"year"`, `"month"` and `"week"`.
  
  The rounding grid is anchored at the unit containing the value: that unit's start is multiple 0 and the next start is multiple 1, so the even multiple at a tie is the current start. Values above and below the tie are unaffected, and every other rounding mode is unchanged. Both JSDoc blocks now state the anchor. Time units in `roundDateTime` were already correct — they round through Temporal.
- 727a3f4: Follow Temporal's zoned arithmetic and difference algorithms across DST changes (Story CORE-8).
  
  **`addZoned`, `subtractZoned` and `intervalFromDurationZoned` keep exact time exact.** TC39 Temporal §6.5.5 AddZonedDateTime adds a duration's date part on the wall clock and its time part in exact time. With a `disambiguation` other than `"compatible"`, these functions re-resolved the final wall-clock time. Adding 10 minutes in a repeated hour could then land 50 minutes earlier. `disambiguation` now applies only to the wall-clock time the date part lands on: when a fall-back repeats that time, and when a spring-forward skips it. A date step into a skipped hour used to move forward whatever `disambiguation` said. A time-only duration ignores it.
  
  ```typescript
  import { addZoned, setZoned } from "@northguild/gmt/zoned";
  
  addZoned("2024-11-03T01:30:00-05:00[America/New_York]", { minutes: 10 }, { disambiguation: "earlier" });
  // "2024-11-03T01:40:00-05:00[America/New_York]"
  addZoned("2024-03-09T02:30:00-05:00[America/New_York]", { days: 1 }, { disambiguation: "earlier" });
  // "2024-03-10T01:30:00-05:00[America/New_York]"
  addZoned("2024-03-09T02:30:00-05:00[America/New_York]", { days: 1 }, { disambiguation: "reject" }); // ""
  ```
  
  Compatibility: to get the earlier value, re-resolve the result's wall-clock time with `setZoned`.
  
  ```typescript
  setZoned(addZoned("2024-11-03T01:30:00-05:00[America/New_York]", { minutes: 10 }), { hour: 1, minute: 40, second: 0 }, { disambiguation: "earlier", offset: "ignore" });
  // "2024-11-03T01:40:00-04:00[America/New_York]"
  ```
  
  **`diffZoned`, `diffZonedAsDuration` and `intervalLengthZoned` count calendar units on the wall clock.** They converted both values to UTC first, so a 23-hour local day was 0 days. §6.5.6 DifferenceZonedDateTime measures days, weeks, months and years on the wall clock of the shared time zone. For values in two different zones, a calendar unit has no single wall clock to count on, and Temporal throws. These functions now return their sentinel instead. Hours and smaller units are exact time, as before, and work across zones.
  
  ```typescript
  import { diffZoned, diffZonedAsDuration } from "@northguild/gmt/zoned";
  
  diffZoned("2024-03-09T12:00:00-05:00[America/New_York]", "2024-03-10T12:00:00-04:00[America/New_York]", "days"); // 1
  diffZonedAsDuration("2024-03-09T12:00:00-05:00[America/New_York]", "2024-03-11T12:00:00-04:00[America/New_York]", "days"); // "P2D"
  diffZoned("2024-01-01T00:00:00-05:00[America/New_York]", "2024-01-03T00:00:00+01:00[Europe/Paris]", "days"); // null
  ```
  
  Compatibility: difference the UTC instants to get the UTC-clock value. For `intervalLengthZoned` across two zones, convert both ends to one zone first with `convertZonedToZoned`.
  
  ```typescript
  diffUtc(convertZonedToUtc("2024-03-09T12:00:00-05:00[America/New_York]"), convertZonedToUtc("2024-03-10T12:00:00-04:00[America/New_York]"), "days"); // 0
  diffUtcAsDuration(convertZonedToUtc("2024-03-09T12:00:00-05:00[America/New_York]"), convertZonedToUtc("2024-03-11T12:00:00-04:00[America/New_York]"), "days"); // "P1DT23H"
  ```
  
  **`intervalOverlappingDaysZoned` and `intervalOverlappingDaysUnix` count the local dates an overlap touches.** They took the calendar difference of the overlap's two endpoint dates and added one. A day a zone deleted was counted, like Samoa's 30 December 2011, and a fall-back that sent the clock back into the previous date could give 0. They now count the distinct local dates the overlap touches.
  
  ```typescript
  import { intervalOverlappingDaysUnix } from "@northguild/gmt/unix";
  
  intervalOverlappingDaysUnix(1289098830000, 1289100600000, 1289098830000, 1289100600000, { timeZone: "America/Goose_Bay" }); // 2
  ```
  
  Compatibility: for the earlier number, take the difference of the endpoint dates in the first interval's zone and add one.
  
  ```typescript
  diffDate(convertUnixToPlainDate(1289098830000, { timeZone: "America/Goose_Bay" }), convertUnixToPlainDate(1289100600000, { timeZone: "America/Goose_Bay" }), "days") + 1; // 0
  ```

## 1.15.0

### Minor Changes

- 5ee288b: Promote shared unit types to the public API: `RelativeUnit`, `DurationUnit`, `NowUnit`, `UnixNowUnit`, `UtcNowUnit`, `RelativeDateUnit`, `RelativeTimeUnit`, `RelativeDateTimeUnit`, `ZonedParseUnit`, `PlainNowUnit`, `ZonedOffsetUnit`, and `UnixUnit` are now importable from `@northguild/gmt/types` (and from their domain subpaths via the existing barrel re-exports). Add `@example` import lines and Members tables to all type JSDoc.

### Patch Changes

- d91f747: Add JSDoc to `formatUtc` and `formatUnix`, and to internal helpers `startOrEndOfUtc` and `startOrEndOfUnix`. Replace the six namespace `README.md` files with one-line stubs pointing at the docs site reference section.
- cc8cc47: Internal type consolidation: extract shared option properties into base types (`CalendarOptions`, `RelativeTimeFormatOptions`, `DateTimeFormatOptions`) to reduce duplication across plain/unix/utc/zoned formatters. Convert all remaining `//` comments in `packages/gmt/src/regex/` to JSDoc style with `@example` blocks, and add missing JSDoc to `time-zone-like.ts` and `unix.ts`.
- 5ee288b: Fix `@example` values and prose in `intervalDifferenceZoned` and `intervalXorZoned` JSDoc: the documented interior boundaries didn't match what the functions actually compute (they're re-derived at ±1 nanosecond from the overlap edges, never copied or rounded to the second). `intervalXorZoned`'s docs also incorrectly claimed full containment returns a single `{ start, end }` — it returns two. Added regression tests asserting the exact boundary strings so this can't drift silently again.
- 4c2ab6e: Slim the AI agent skill bundle: replace 13 verbose consumer skill files with 4 lightweight routing pointers (gmt-basics, gmt-arithmetic, gmt-timezone, gmt-integration) and relocate 5 contributor/maintainer skills under a `contributor/` subdirectory that is excluded from the published npm package. The `files` allowlist in package.json and `.npmignore` now prevent consumer installs from receiving contributor skills or `_artifacts/` build output. No TypeScript source or public API changed — the package dist output is identical.

## 1.14.2

### Patch Changes

- eea82a0: Publish packages under the `@northguild` npm org, replacing the retired `@burglekitt` scope.

## 1.14.1

### Patch Changes

- e2f28fb: Add deprecation notice: this package is moving to `@northguild/gmt` under the [northguild](https://github.com/northguild) GitHub organization. `@burglekitt/gmt` will receive no further updates after this release.

## 1.14.0

### Minor Changes

- abcfdd0: Add a GMT-native calendar-annotated `ZonedDateTime` string and make `zoned/` calendar-aware (Story E7), deliberately restoring — with a grammar, tests and docs — the capability E5's decision D2 removed.

  The new grammar adds a time, a UTC offset and an IANA zone to E1's plain calendar string:

  ```
  <calendar-native-date>T<time><offset>[u-ca=<id>[;era=<era>]][<timeZone>]

  5784-06-15T14:30:00-05:00[u-ca=hebrew][America/New_York]
  0031-04-30T12:00:00+09:00[u-ca=japanese;era=heisei][Asia/Tokyo]
  7517-12-30T00:30:00-04:00[u-ca=ethiopic-amete-alem][America/Santiago]
  ```

  `convertZonedToCalendar(value, calendar)` produces it across all 13 supported calendar systems, keeping the instant, wall time, offset and zone unchanged; `isValidCalendarZonedDateTime` and `isValidCalendarZonedInterval` validate it. `addZoned`, `subtractZoned`, `diffZoned`, `diffZonedAsDuration` and the 17 `zoned/interval/*` functions now accept it alongside bare ISO strings.

  This closes a gap that was categorically impossible to compose around: adding one Hebrew month to a date in `America/New_York` needs calendar-unit arithmetic and DST resolution in the _same_ operation. Doing the calendar step first applies DST to an already-resolved wall time; doing the zoned step first leaves no calendar to step in. `addZoned("5784-06-15T14:30:00-05:00[u-ca=hebrew][America/New_York]", { months: 1 })` now returns `"5784-07-15T14:30:00-04:00[u-ca=hebrew][America/New_York]"` — Adar I to Adar and EST to EDT together, one calendar day away from the ISO answer for the same input. The calendar tag, era, wall time and UTC offset are always re-derived from the arithmetic result, never copied: a Japanese Heisei value crossing 2019-05-01 comes back tagged Reiwa.

  **The `[u-ca=...]` segment precedes `[timeZone]` — the reverse of RFC 9557, deliberately.** GMT's digits are calendar-native (Hebrew year 5784, not ISO year 5784), so the string is never valid RFC 9557 to begin with, and the `;era=` suffix is not valid RFC 9557 at any ordering. The RFC-legal ordering is the dangerous one: `Temporal.ZonedDateTime.from("5784-01-01T14:30:00-05:00[America/New_York][u-ca=hebrew]")` _succeeds_ and silently reads 5784 as an ISO year — a ~3760-year misparse with no error anywhere. GMT's ordering makes that shape uniformly rejected instead.

  **Purely additive — no existing behavior changes.** `isValidZonedDateTime` and `isValidZonedInterval` are deliberately left untouched and still reject every `[u-ca=...]` annotation, so the ~72 `zoned/` functions outside this story's scope (`formatZonedDateTime`, `roundZoned`, `setZoned`, `startOfZoned`, `parseDateFromZoned`, `convertZonedToUtc`, and the rest) continue to return their sentinel for a calendar-annotated value. Loosening them would have made `isValidZonedDateTime(x) === true` while `getZonedYear(x) === null` — a validator certifying strings the library still refuses. `addZonedBusinessDays`/`subtractZonedBusinessDays` also stay out by design: day-of-week is ISO-fixed in every supported calendar, so a tag would change nothing while implying it might.

  Mixed-calendar endpoints follow the split E5 established for `plain/`: ordering functions accept them (ordering is calendar-independent — `Temporal.Instant` has no calendar field at all); the eight value-returning set operations require one shared calendar and return their sentinel on a mismatch; measurement functions (`diffZoned`, `diffZonedAsDuration`, `intervalCountZoned`, `intervalLengthZoned`, `splitIntervalByUnitZoned`) measure in the shared calendar when both tags match and fall back to Gregorian otherwise. That fallback is mandatory rather than merely convenient here: unlike `PlainDate`, `Temporal.ZonedDateTime.prototype.until` throws across mismatched calendars for _every_ unit, including pure time units like hours.

  **Two pre-existing latent bugs fixed along the way.** `addZoned` and `intervalFromDurationZoned` both rebuilt their non-`"compatible"` disambiguation path via `` `${x.toPlainDateTime().toString()}[${x.timeZoneId}]` ``. That was harmless while every input was plain ISO, but a calendared `toPlainDateTime().toString()` emits Temporal's own `[u-ca=...]` annotation, so appending the zone produced the forbidden segment ordering and silently degraded every non-default `disambiguation` to `""`/`null`. Both now round-trip the rebuild through bare ISO and re-attach the calendar to the result; `subtractZoned` had the same shape and was fixed alongside.

  Decisions of record, the reversed `(b→a→b)` audit verdicts, and the unanticipated findings are recorded permanently in `context/roadmap/issues/E.md`'s new "E7 outcome" section. Extending `duration/`'s `relativeTo` to accept the zoned grammar was explicitly left out of scope as a follow-up.

- 80ff404: Add calendar-system foundation: `CalendarSystem` type and `convertDateToCalendar` (Story E1), with Hebrew as the first supported non-Gregorian calendar.

  `convertDateToCalendar(value, calendar)` expresses a PlainDate in a different calendar system, built entirely on Temporal's native calendar support (`PlainDate.prototype.withCalendar`) — no ported leap-year tables or arithmetic, since the polyfill already implements the full Metonic 19-year Hebrew leap-year cycle (7 leap years per cycle, a 13th month inserted before Adar) correctly.

  The output string format deliberately diverges from Temporal's own `[u-ca=...]` annotation convention: Temporal's `toString()` always keeps the ISO/proleptic-Gregorian digits and only tags the calendar, hiding the calendar-native fields behind object accessors GMT's string-only contract has no equivalent for. GMT's annotated string instead carries the calendar's own year/month/day (e.g. `"5785-01-01[u-ca=hebrew]"` for Hebrew year 5785, not the ISO year), so the calendar-system concept is visible directly in the string. A plain, unannotated ISO string is always the `"gregorian"` calendar, so every existing GMT function keeps working unchanged, and `convertDateToCalendar(value, "gregorian")` always returns a bare ISO string.

  New `CalendarSystem` type at `packages/gmt/src/types/calendar-system.ts` (seeded with `"gregorian" | "hebrew"`, extended by E2–E4 as they land), new `plain/convert/` module, and a new `isValidCalendarDate` validator accepting both plain and calendar-annotated PlainDate strings.

- 82033aa: Extend `duration/` and interval functions to be calendar-system-aware (Story E5), completing the audit-and-fix pass over Story Groups A/B/G's functions promised by E1–E4's calendar-system foundation.

  `addDate`, `subtractDate`, `diffDate`, `diffDateAsDuration`, and the `Date`-suffixed `plain/interval/*` functions (`intervalContainsDate`, `intervalsOverlapDate`, `intervalUnionDate`, `intervalCountDate`, `splitIntervalByUnitDate`, and 13 others) now accept GMT calendar-annotated `PlainDate` strings (e.g. `"5784-06-15[u-ca=hebrew]"`, as produced by `convertDateToCalendar`) in addition to bare ISO strings. Calendar-unit arithmetic ("add 1 month") resolves in the value's own calendar — a Hebrew leap year now correctly reports 13 month boundaries and splits into 13 month-slices, not 12, and adding a month from Hebrew Adar I lands on Adar rather than being rejected as invalid input. Ordering functions (`intervalContains*`, `intervalsOverlap*`, `intervalAbuts*`, `intervalEngulfs*`, `isValidDateInterval`, `intervalOverlappingDaysDate`) accept endpoints in different calendars, since ordering and day-counting are calendar-independent; value-returning set operations (union, intersection, difference, xor, split, divide, merge) require all arguments to share one calendar and return the type's sentinel on a mismatch, since there is no principled way to pick an output calendar for a value the caller reads back as a date.

  **Two behavior changes, not purely additive:**

  - **`zoned/` now rejects any `[u-ca=...]` calendar annotation.** Before this change, `isValidZonedDateTime` and most `zoned/interval/*` functions had no gate against a calendar annotation, so a zoned string carrying one (e.g. `"2024-02-10T12:00:00-05:00[America/New_York][u-ca=hebrew]"`) was silently accepted and produced genuinely calendar-aware — but undocumented and untested — arithmetic. Calendar-system awareness is now confined to `plain/` `PlainDate` values only, for contract coherence with the string format `convertDateToCalendar` established in E1: GMT's own calendar-annotated string uses calendar-native digits, which is a different (and incompatible) convention from the ISO-digit `[u-ca=...]` shape Temporal itself accepts, so a single string could otherwise mean two different dates depending on which function received it. Any caller that was unknowingly relying on this accidental behavior will now get `""`/`false`/`null`/`[]` from the affected function instead. A follow-up story to deliberately support a GMT-shape calendar-annotated zoned string is proposed (not yet filed) in `context/roadmap/issues/E.md`'s E5 section.
  - **`duration/`'s `relativeTo` option now validates a GMT calendar-annotated `PlainDate` string instead of silently misreading it as Temporal's ISO-digit convention.** `durationAs`, `compareDurations`, and `normalizeDuration` previously passed `relativeTo` straight through to `Temporal.Duration`, so `relativeTo: "5784-06-15[u-ca=hebrew]"` (GMT's own documented calendar-annotated output shape) was silently interpreted as ISO year 5784 and produced a wrong-but-plausible number with no error. This is fixed as part of E5 (it predates this story but shares E5's parsing gate); the number these three functions return for a GMT-shape `relativeTo` argument changes for anyone who was passing one before this fix, from a silently wrong answer to the correct one.

  Full per-function audit findings — including the "no change needed, verified why" negatives the story's definition of done requires — are recorded permanently in `context/roadmap/issues/E.md`'s new "E5 outcome" section, alongside the decisions of record this story settled (D1–D10) and a follow-up story candidate (E7) for deliberately extending `zoned/`.

- 818de62: Add `cycleDate`, `cycleDateTime`, `cycleTime`, and `cycleZoned` (Story E6), matching
  `@internationalized/date`'s `cycle(field, amount, options)` — the datepicker-segment-editing
  primitive GMT had no equivalent for.

  `cycle*` is not `add*`: it adjusts a single field and **wraps** at that field's own min/max instead
  of carrying into the next larger field. Cycling December's `month` by `+1` stays in the same year
  (`cycleDate("2024-12-15", "month", 1)` → `"2024-01-15"`), where `addDate(value, { months: 1 })`
  correctly overflows into January of the _next_ year — the right answer for arithmetic, but not for
  "pressing Up on a month segment shouldn't silently change the year." No composition of `addDate`
  calls can express this; the wrap boundary is a property of the field itself, not of an amount to add.

  - `cycleDate`/`cycleTime`/`cycleDateTime` cycle a single field of a `PlainDate`/`PlainTime`/
    `PlainDateTime` string. `cycleZoned` does the same for a `ZonedDateTime` string, and additionally
    takes `disambiguation`/`offset` (default `offset: "ignore"`, the same C3 precedent as `setZoned`/
    `startOfZoned`) to resolve any DST gap or overlap the wrapped local time lands on.
  - All four build on Story J1's field setters (`setDate`/`setDateTime`/`setTime`/`setZoned`),
    computing the wrapped target value and delegating to the matching setter for the atomic
    overflow/disambiguation/offset resolution — so cycling `month` or `year` can still clamp (or, with
    `overflow: "reject"`, reject) `day` exactly the way `setDate`'s own `.with()` call does.
  - `options.round` does not round to the nearest increment — it steps to the _next_ multiple of
    `amount` in the direction of its sign (ceiling for positive, floor for negative), matching
    `@internationalized/date`'s `CycleOptions.round` exactly.
  - `cycleTime`'s `overflow` option is accepted for signature consistency but is inert: a cycled time
    field's wrapped value is always already in range, so there's nothing for `setTime`'s `.with()` to
    constrain or reject.
  - No `hourCycle: 12` option — GMT's `hour` field always cycles `0–23`; a 12-hour, AM/PM-preserving
    wrap is a display/formatting concern with no ISO representation to round-trip through GMT's string
    contract.

  Purely additive — no existing function's behavior changes.

- cfb9d45: Add era-based solar calendar family: `"japanese"`, `"buddhist"`, `"taiwan"`, `"persian"`, `"indian"` calendar systems (Story E3), extending `CalendarSystem` and `convertDateToCalendar` from E1/E2.

  All five are built entirely on Temporal's native calendar support — no ported leap-year tables or arithmetic. Buddhist and Taiwan are fixed year-offset calendars over the same Gregorian day/month structure; Persian and Indian are distinct solar calendars with their own leap-year rules (Persian: a 33-year cycle; Indian: aligned to the Gregorian leap-year rule rather than an independent cycle), verified against `@internationalized/date`'s corresponding sources rather than assumed to be offset-only.

  `"japanese"` gets a different annotated-string shape than every other calendar: Temporal's `.year` for it stays proleptic across imperial era changes (it does not reset to `1` the way the calendar's own numbering does), so `convertDateToCalendar` tags it with `.eraYear` and an era name instead (`"0006-10-03[u-ca=japanese;era=reiwa]"`, not a plain proleptic year). GMT also does not replicate `@internationalized/date`'s pre-Meiji (before 1868-10-23) restriction — since the conversion is built entirely on Temporal's own calendar support, and Temporal resolves those dates correctly under a synthetic `"japanese"` era, rejecting them would mean adding validation solely to reproduce another library's gap rather than an actual GMT limitation.

- 2e36385: Add Ethiopic calendar family: `"ethiopic"`, `"ethiopic-amete-alem"`, and `"coptic"` calendar systems (Story E4), extending `CalendarSystem` and `convertDateToCalendar` from E1–E3.

  All three share one 13-month structure (12 months of 30 days, plus a short 5/6-day Pagume/Nasie 13th month) but differ in epoch. `"ethiopic"` resets to the Amete Mihret era at its own epoch (~AD 8) and is tagged with `.eraYear`/`;era=<name>` like `"japanese"` (`"2017-01-23[u-ca=ethiopic;era=ethiopic]"`, not a 5-digit proleptic year). `"ethiopic-amete-alem"` is the same calendar counted continuously from a much older epoch (~5493 BCE) with no era reset. `"coptic"` has its own epoch (AD 284, the Diocletian/Martyrs era) and a plain native year.

  Unlike every other calendar `convertDateToCalendar` supports, this family is **not** resolved through Temporal's native `"ethiopic"`/`"coptic"` calendar ids: `@js-temporal/polyfill@0.5.1` resolves those two calendars' year/era via `Intl.DateTimeFormat`-derived era-name matching, and CLDR's era-name output for them changed between the ICU versions bundled with different Node releases — every read or write of Temporal's `"ethiopic"`/`"coptic"` calendar ids throws a `RangeError` under Node 24's ICU (confirmed directly, not a hypothetical; `"ethiopic-amete-alem"`/Temporal's `"ethioaa"` id is unaffected, since it has no era and is resolved with pure arithmetic). GMT routes around this bug rather than inheriting it: month/day are identical across the whole family (they share one annual cycle), so `convertDateToCalendar` reads/writes them through the safe `"ethioaa"` id and computes each calendar's own displayed year (+ era, for `"ethiopic"`) with GMT-owned arithmetic ported from the same epoch/anchor-year constants `@js-temporal/polyfill` itself uses internally (`internal/ethiopicFamilyCalendar.ts`).

- 2c59d51: Add Islamic calendar family: `"islamic-civil"`, `"islamic-tabular"`, and `"islamic-umalqura"` calendar systems (Story E2), extending `CalendarSystem` and `convertDateToCalendar` from E1.

  Like Hebrew, all three are built entirely on Temporal's native calendar support — no ported leap-year tables or arithmetic. This includes `"islamic-umalqura"`, the Saudi civil calendar: rather than porting `@internationalized/date`'s bundled Umm al-Qura lookup table into GMT, `convertDateToCalendar` resolves it through the polyfill's own built-in Umm al-Qura implementation, avoiding a second, divergence-prone copy of the same data. The three variants are not interchangeable — civil and tabular use different fixed leap-year cycles (Friday vs. Thursday epoch, one day apart), and Umm al-Qura's tabulated dates diverge from both by more than a fixed offset on some dates, so GMT does not approximate one variant with another's arithmetic.

  Fixed a latent bug this story surfaced: `convertDateToCalendar`'s output annotation used to read a Temporal `PlainDate`'s own `calendarId` directly, which happened to match GMT's calendar identifiers for `"gregorian"`/`"hebrew"` but diverges for `"islamic-tabular"` (Temporal's id is `"islamic-tbla"`). The annotation now always maps back through GMT's own `CalendarSystem` identifiers, so `convertDateToCalendar(value, "islamic-tabular")` reliably returns `[u-ca=islamic-tabular]`, not `[u-ca=islamic-tbla]`.

## 1.13.0

### Minor Changes

- b8e13a9: Add calendar quantity getters: `getDaysInMonth`, `getDaysInYear`, `getDayOfYear`, `getWeeksInYear`, `getWeeksInMonth`, `getWeekOfMonth` (Story J3).

  All six take a `PlainDate` ISO string and return `number | null`. `getDaysInMonth`, `getDaysInYear`, and `getDayOfYear` wrap Temporal's own `daysInMonth`/`daysInYear`/`dayOfYear`. `getWeeksInYear` reports the ISO week-numbering year's total week count (52 or 53), resolved from `value`'s own `yearOfWeek` rather than its calendar year, since late-December/early-January dates can belong to a different ISO week-year than their calendar year.

  `getWeeksInMonth` and `getWeekOfMonth` are locale-aware — they size and index a month's calendar-grid rows using `locale`'s first day of week, matching date-fns's `getWeekOfMonth` convention (the row containing the 1st of the month counts as row 1, even when partial). They live in `plain/calculate/`, not `plain/get/`, per the rule J0b established: `get/` namespaces are current-moment accessors only, and these take a date value.

- 5b9ed2b: Add duration introspection and comparison: `getDurationUnit`, `durationAs`, `negateDuration`, `absDuration`, `compareDurations`, `getDurationSign` (Story J8).

  `getDurationUnit` reads a single component as stored (`getDurationUnit("PT90M", "hours")` is `0` — the minutes field holds 90, not a converted total); `durationAs` totals the whole duration into one unit instead (`durationAs("PT90M", "hours")` is `1.5`). `negateDuration`/`absDuration` flip or drop the sign; `getDurationSign` reports `-1`/`0`/`1`. New `duration/compare/` module holds `compareDurations`, wrapping `Temporal.Duration.compare`.

  `durationAs` and `compareDurations` follow the `relativeTo` pattern already documented for `normalizeDuration` (A3): any calendar unit (years/months/weeks) on either side requires `relativeTo`, returning the sentinel (`null`) without it — this applies even when the _requested_ unit is the only calendar-shaped one, e.g. `durationAs("PT36H", "weeks")` is `null`. Worth noting the asymmetry with `addDuration`/`subtractDuration` (A2): `Temporal.Duration.compare` **does** accept `relativeTo`, so `compareDurations` can order calendar-unit durations in cases `addDuration` cannot combine. `negateDuration`, `absDuration`, and `getDurationSign` are pure sign operations and never need `relativeTo`, even on calendar-unit durations.

  Updated `packages/gmt/README.md`, `packages/gmt/src/duration/README.md`, and the `durations` skill (new Core Patterns plus two Common Mistakes entries extending the existing `relativeTo` guidance).

- 75ce713: Add field setters: `setDate`, `setDateTime`, `setTime`, `setZoned`, `setUnix`, `setUtc` (Story J1).

  Each takes a partial fields object and wraps `Temporal.*.prototype.with()`, resolving every supplied field in a single atomic overflow pass — the safe alternative to composing `add*` calls field-by-field, which resolves each field's overflow independently and can silently diverge on multi-field updates (e.g. setting month-then-day vs. day-then-month on the same target).

  All six take `overflow` ("constrain" (default) | "reject"). `setZoned`, `setUnix`, and `setUtc` additionally take `disambiguation` and `offset` (default `"ignore"`, same rule as the `startOfZoned` family — see `docs/dst-disambiguation.md`) for DST gap/overlap control; `setUtc`'s `disambiguation`/`offset` are accepted for signature consistency but are permanently inert, since `"UTC"` has no DST transitions.

  An empty fields object is a no-op on all six.

- f8af3ec: Add `formatCalendar`, `formatCalendarZoned`, `formatCalendarUnix`, `formatCalendarUtc` (Story J15) — Story Group J complete.

  Moment's `.calendar()`: a relative day label plus time-of-day, e.g. `"Tomorrow at 2:30 PM"`. This is distinct from the existing `formatRelative*` family, which renders an elapsed-time phrase ("in 1 day") and never includes a clock time — Group I's notes over-generalized Luxon's `toRelativeCalendar` parity claim to Moment's `.calendar()`, which this story corrects.

  Within `±6` days of `reference` (default "now"), renders `<day label> <connector> <time>` — "today"/"tomorrow"/"yesterday" near the boundary, "in N days"/"N days ago" further out, via `Intl.RelativeTimeFormat`. Beyond that, falls back to an absolute `dateStyle: "long"` + `timeStyle` string with no relative wording, matching Moment's `sameElse` behavior.

  The day label and time are joined using the **locale's own connector** — read from `Intl.DateTimeFormat`'s combined `dateStyle` + `timeStyle` part sequence for the same instant, never a hardcoded `"at"`. This is the go/no-go decision the story required before implementation: a verified `Intl`-only route with no hardcoded English, covering all 17 `MustTestLocales` including a locale (ru-RU) whose combined date+time pattern fuses a date-side suffix onto the connector literal, which the new `internal/joinDateTimeConnector.ts` helper detects and strips.

  `timeStyle: "full"` is available on the zoned/unix/utc variants (a real IANA zone) but not on plain `formatCalendar` — a plain value has no real timezone, so `"full"`'s `timeZoneName` would misrepresent the internal UTC anchor as a fact about the input.

  Updated `packages/gmt/README.md`, `plain/README.md`, `zoned/README.md`, `unix/README.md`, `utc/README.md`, and the `format-date-time` skill (new Core Pattern + a Common Mistakes entry distinguishing `formatCalendar` from `formatRelativeDateTime`).

- de8e944: Add `formatDateToParts`, `formatDateTimeToParts`, `formatZonedToParts` (Story J12).

  Each returns the locale-ordered `Array<{ type, value }>` parts behind `formatDate`/`formatDateTime`/`formatZonedDateTime`'s finished strings, mirroring those functions' `(value, locale?, options?)` signature exactly. `formatZonedToParts` also emits `timeZoneName` parts when `options.timeZoneName` is set. All three return `[]` on invalid input.

  This is GMT's sanctioned substitute for a token formatter (Luxon `toFormat`, date-fns `format`), which remains deliberately excluded (roadmap Decision 1): a token pattern like `"MM/dd/yyyy"` hard-codes US field order and ships it to every locale. `formatToParts` gives the caller full control over presentation while the locale keeps control of field order — iterate the returned array instead of reassembling parts in a fixed order.

- 4917f26: Add interval length and partitioning: `intervalLength*`, `intervalDivideEqually*`, `intervalSplitAt*`, `mergeIntervals*`, `intervalXorAll*` across `Date`/`DateTime`/`Time`/`Zoned`/`Unix`/`Utc` (Story J9).

  `intervalLength*` is `intervalCount*`'s exact-duration counterpart — it answers "how long is this interval" as a real, possibly fractional number via `Temporal.Duration.prototype.total`, rather than "how many `unit` boundaries does it touch". The same interval from `23:59` to `00:01` is `2` day boundaries via `intervalCountDateTime` but `~0.0014` days via `intervalLengthDateTime`. Zoned/Unix/Utc variants are DST-aware the same way `intervalCount*` is.

  `intervalDivideEqually*` splits an interval into `n` equal-length sub-intervals; `intervalSplitAt*` splits at arbitrary (unsorted, out-of-range-safe) points instead of by count. `PlainDate` rounds internal boundaries to the nearest whole day since it has no fractional-day representation; every other variant is exact, computed from total elapsed nanoseconds — `intervalDivideEquallyZoned` splits DST-crossing intervals by real elapsed time, not local clock time.

  `mergeIntervals*` and `intervalXorAll*` are the list-form generalizations of the existing pairwise `intervalUnion*` (B5) and `intervalXor*` (B7) — each takes a single array of `{ start, end }` records instead of two flat intervals. `intervalXorAll*` is implemented as a coverage sweep and reduces to the pairwise `intervalXor*` result for exactly two intervals.

  Updated `packages/gmt/README.md`, all four namespace READMEs (`plain`/`zoned`/`unix`/`utc`), and the `interval-ops` skill (new Core Patterns plus two Common Mistakes entries, including the required `intervalLength` vs `intervalCount` distinction).

- 1d4f7ab: Add named machine-format format/parse pairs: `formatRfc2822`/`parseRfc2822` (zoned), `formatHttp`/`parseHttp` (utc), `formatSql`/`parseSql` (plain), `formatRfc3339`/`parseRfc3339` (zoned) (Story J13).

  These are **fixed, non-locale-adaptive grammars** — RFC 5322 and RFC 7231 mandate English weekday/month abbreviations regardless of locale, by specification — so none of the eight take a `locale` argument, unlike GMT's `Intl`-backed formatters. `""` on invalid input for every function.

  - `formatRfc2822`/`parseRfc2822` — RFC 5322 (RFC 2822) email `Date:` header format, e.g. `"Fri, 15 Mar 2024 14:30:00 -0400"`. Parsing accepts a 1- or 2-digit day and RFC 5322's obsolete named zones (`GMT`, `UT`, and the eight North American zones); formatting always emits a zero-padded, numeric offset.
  - `formatHttp`/`parseHttp` — RFC 7231 IMF-fixdate, e.g. `"Fri, 15 Mar 2024 14:30:00 GMT"`, for `Last-Modified`/`Date`/`Expires` headers. Strict 2-digit fields and a literal `GMT` only; the obsolete RFC 850/asctime HTTP-date forms are a documented limitation, not accepted.
  - `formatSql`/`parseSql` — ANSI SQL / ODBC datetime literal, e.g. `"2024-03-15 14:30:00"`, for `DATETIME`/`TIMESTAMP` columns without a time zone. SQL's offset-carrying `TIMESTAMPTZ` literal is out of scope.
  - `formatRfc3339`/`parseRfc3339` — strict RFC 3339. This is _not_ a passthrough on GMT's existing ISO output: GMT's own zoned strings always carry a bracketed IANA zone annotation (`...+00:00[UTC]`) that RFC 3339 does not permit, so `formatRfc3339` strips it. A parallel `utc`/`unix` wrapper was deliberately not added — `Temporal.Instant.prototype.toString()` is already fully RFC 3339 compliant with no bracket to strip, so a wrapper there would be a pure passthrough.

- 1bb2556: Add now-relative predicates: `isRelativeDay`, `isThisUnit`, `isPast`, `isFuture`, and their zoned counterparts `isZonedRelativeDay`, `isZonedThisUnit`, `isZonedPast`, `isZonedFuture` (Story J6).

  `isRelativeDay(value, offsetDays)` subsumes `isToday`/`isYesterday`/`isTomorrow` (`offsetDays: 0`/`-1`/`1`, or any other integer offset); `isThisUnit(value, unit, locale?)` subsumes `isThisWeek`/`isThisMonth`/`isThisYear`. Per Decision 5 in `context/roadmap/issues/J.md`, GMT ships one parameterized function per axis rather than date-fns's eleven near-duplicate named functions. `isPast`/`isFuture` stay separate — genuinely distinct before/after-now predicates, not one more value on an enumerable axis.

  The plain functions compare against `getToday()` and so depend on the **system clock and system timeZone** — the same call can return a different answer on hosts in different timeZones at the same instant. The zoned variants resolve "today"/"now" in the value's own timeZone instead, making them deterministic regardless of the host machine's timeZone; `isZonedPast`/`isZonedFuture` additionally compare the exact instant rather than just the calendar day, since a `ZonedDateTime` carries a full time-of-day where a `PlainDate` does not.

- 1852f00: Add offset and DST-instant accessors: `getZonedOffset`, `getZonedOffsetAs`, `getTimeZoneOffset`, `formatTimeZoneName`, `isInDaylightSaving` (Story J10).

  GMT could construct and manipulate zoned values but couldn't report their UTC offset — `getZonedOffset(value)` returns it as a `±HH:MM` string; `getZonedOffsetAs(value, unit)` reads it as a number in `"minutes"` or `"nanoseconds"` (following J8's `getDurationUnit(value, unit)` precedent, replacing what would otherwise be a `getZonedOffsetMinutes`/`getZonedOffsetNanoseconds` pair). `getTimeZoneOffset(timeZone, instant)` looks up a zone's offset at an arbitrary instant without needing an existing zoned value in hand. `formatTimeZoneName(timeZone, locale, options?)` returns a zone's localized display name across all six `Intl.DateTimeFormatOptions` `timeZoneName` styles.

  `isInDaylightSaving(value)` is the third DST-related function in the roadmap and answers a distinct question from the other two: `hasDaylightSaving(timeZone)` asks whether a zone observes DST _at all_ (zone-level, no instant), `getDstTransitions(timeZone, year)` asks _where_ a zone's transitions fall (enumerates instants), and `isInDaylightSaving(value)` asks whether _this particular instant_ is currently in DST. `docs/dst-disambiguation.md` now documents all four (including `disambiguation`/`offset`, the orthogonal construction-time concern) as one table.

  Both `getZonedOffset`/`getZonedOffsetAs` live in `zoned/parse/`, not `zoned/get/` — per J0b's rule, they take a date _value_ rather than reporting on _now_ or a bare timezone. `getTimeZoneOffset` stays in `zoned/get/` alongside `getDstTransitions`, since neither argument is a value being described, both are coordinates for a zone-level lookup.

  Updated `packages/gmt/README.md`, `packages/gmt/src/zoned/README.md`, `docs/dst-disambiguation.md`, and the `zoned-date-ops` skill.

- 865a2ea: Add plain range formatting: `formatDateRange`, `formatDateTimeRange` (Story J14).

  Plain counterparts of the existing `zoned/format/formatZonedRange` — same `(start, end, locale?, options?)` parameter order and `Intl.DateTimeFormatOptions` shape, but wrapping `Temporal.PlainDate`/`Temporal.PlainDateTime` directly since there's no timezone to reconcile between endpoints. Both use `Intl.DateTimeFormat.prototype.formatRange` under the hood, so the locale elides shared fields between `start` and `end` (`"February 3 – 5, 2024"` for same-month, `"November 3, 2024 – February 10, 2025"` once the year differs) instead of the caller having to format both ends and join them by hand. Returns `""` when either endpoint is invalid; a reversed range (`end` before `start`) still formats rather than throwing or auto-correcting.

  Updated `packages/gmt/README.md`, `packages/gmt/src/plain/README.md`, and the `format-date-time` skill.

- c522327: Add same-unit comparison: `areDatesEqualBy`, `areDateTimesEqualBy`, `areZonedEqualBy`, `areUnixEqualBy`, `areUtcEqualBy` (Story J5).

  Each function answers "are these two values equal at a given calendar unit?" — `areDatesEqualBy(a, b, "month")` replaces the pattern of manually truncating both values before comparing. Per Decision 5 in `context/roadmap/issues/J.md`, GMT ships one parameterized function per namespace rather than date-fns's twelve `isSameX` functions; each function's JSDoc carries the full date-fns mapping table.

  **Semantics, decided explicitly:** equality is measured by comparing the start-of-unit boundary for each value, so a unit implicitly requires every coarser unit above it to match too — `areDatesEqualBy("2023-03-15", "2024-03-15", "month")` is `false`, not `true`, because "same month" means the same month _and_ year. This matches date-fns's `isSameMonth`/`isSameWeek`/etc. and Luxon's `dt.hasSame(other, unit)` (verified against date-fns's source), not a bare "same month-of-year across any year" comparison.

  `areZonedEqualBy` compares each value's own local calendar fields in its own time zone, not the underlying instant or time zone identifier — two zoned values representing the same instant can land on different local calendar days depending on their zone, and vice versa.

- 82dfe27: Add token-pattern-based parsing: `parseDateWithPattern`, `parseDateTimeWithPattern`, `parseTimeWithPattern` (Story J11).

  Each decodes a string against a caller-supplied token pattern (e.g. `"MM/dd/yyyy"`, `"dd-MMM-yyyy h:mm a"`) and returns the matching ISO `PlainDate`/`PlainDateTime`/`PlainTime` string, or `""` on no match, a malformed pattern, or a shape-valid-but-not-real date/time (`"02/31/2024"` against `"MM/dd/yyyy"` still fails — the regex only proves shape, `Temporal.*.from(..., { overflow: "reject" })` proves it's real).

  This is a decoding tool for a _known, fixed_ producer format — a CSV column, a legacy API field, a partially-typed form value — not a display formatter. GMT still has no token-pattern _formatter_: hard-coding a field order like `"MM/dd/yyyy"` for output would ship US field ordering to every locale (roadmap Decision 1). Use `formatDate`/`formatDateTime`/`formatDateToParts` for locale-correct display; use these new functions only to consume input whose shape you don't control.

  Supports numeric tokens (`yyyy`/`yy`/`MM`/`M`/`dd`/`d`/`HH`/`H`/`hh`/`h`/`mm`/`m`/`ss`/`s`/`SSS`), locale-aware name tokens (`MMMM`/`MMM`/`EEEE`/`EEE`/`a`/`GGGG`/`GG`, defaulting to `"en-US"` when `locale` is omitted), and literal text via automatic literal characters or `'single quotes'`. `parseDateWithPattern`/`parseTimeWithPattern` each reject the other's tokens (returning `""`); `parseDateTimeWithPattern` accepts the full combined set.

- 1d9b625: Add week-numbering year getters: `getWeekYear`, `getLocaleWeekYear`, `getWeeksInLocaleWeekYear` (Story J4).

  `getWeekYear` reports the ISO 8601 week-numbering year a date belongs to (via `Temporal.PlainDate.yearOfWeek`), which can differ from the calendar year — 2024-12-30 is a Monday in ISO week 1 of **2025**, not 2024. Pair it with the existing `weekOfYearForDate`/`getWeekNumber` whenever bucketing by week number, since a week number alone is ambiguous across a year boundary.

  `getLocaleWeekYear` and `getWeeksInLocaleWeekYear` are the locale-relative equivalents, resolved from `locale`'s first day of week and minimal-days-in-first-week (`Intl.Locale.prototype.weekInfo`) instead of the fixed ISO rule (Monday-start, 4 minimal days). The two can disagree on the same date near a year boundary — e.g. en-US always counts Jan 1 as week 1, while ISO-style locales do not.

  All three take a `PlainDate` ISO string and return `number | null`. They live in `plain/calculate/`, not `plain/get/`, per the rule J0b established.

- d6a5780: Add weekday navigation: `nextWeekday`, `previousWeekday` (Story J7).

  Each function finds the next/previous occurrence of a given ISO day of week (1 = Monday … 7 = Sunday, matching `getDayOfWeek`/`parseDayOfWeekFromDate`) on or after/before a date. Per Decision 5 in `context/roadmap/issues/J.md`, GMT ships two parameterized functions rather than date-fns's sixteen `nextMonday`…`previousSunday` functions; each function's JSDoc carries the full date-fns mapping table.

  **`options.inclusive`** (default `false`) controls what happens when the input already falls on the target day: `false` advances/retreats a full week, matching date-fns's behavior; `true` returns the input as-is. This default is easy to get surprised by — `nextWeekday("2024-03-15", 5)` on a date that _is_ already a Friday returns the following Friday, not the input — so it's called out explicitly in both functions' JSDoc and the `compare-dates` skill's Common Mistakes.

  date-fns's `lastDayOfMonth` is not a gap this pair fills — it's already covered by GMT's existing `endOfDate(value, "month")`.

- 5a33ffd: Move `getLocaleDayOfWeek`, `getLocaleZonedDayOfWeek`, and `getHoursInZonedDay` from the `get/` namespace to `calculate/` (Story J0b):

  - `plain/get/getLocaleDayOfWeek.ts` → `plain/calculate/getLocaleDayOfWeek.ts`
  - `zoned/get/getLocaleZonedDayOfWeek.ts` → `zoned/calculate/getLocaleZonedDayOfWeek.ts`
  - `zoned/get/getHoursInZonedDay.ts` → `zoned/calculate/getHoursInZonedDay.ts`

  `get/` namespaces are now current-moment accessors only (no argument, or timezone only, reporting a value for _now_); any function taking a date value belongs in `calculate/`. Function names, signatures, and behavior are unchanged.

  **Technically breaking for deep-subpath consumers.** Root imports (`from "@northguild/gmt"`) are unaffected. But anyone importing from `@northguild/gmt/plain/get` or `@northguild/gmt/zoned/get` loses these symbols — switch those imports to `@northguild/gmt/plain/calculate` and `@northguild/gmt/zoned/calculate` respectively.

## 1.12.0

### Minor Changes

- a3e7474: Add `intervalOverlappingDays*` — the number of distinct calendar days two intervals share (Story I1):

  - `intervalOverlappingDaysDate`, `intervalOverlappingDaysDateTime`, `intervalOverlappingDaysZoned`, `intervalOverlappingDaysUnix`, `intervalOverlappingDaysUtc`

  Returns `0` when the intervals are disjoint and `null` on invalid input. Counting is inclusive of both endpoints, matching GMT's closed-interval model: `["2024-01-01", "2024-01-01"]` overlapping itself is `1` day, not `0`. This differs from date-fns's `getOverlappingDaysInIntervals`, which rounds up elapsed 24-hour periods instead — compose `intervalCount*` over `intervalIntersection*`'s result for that behavior. There is no `Time` variant: `PlainTime` has no calendar.

- 95ae01f: Add `roundingMethod` option to the `formatRelative*` family (Story I2):

  - `formatRelativeDate`, `formatRelativeDateTime`, `formatRelativeTime`, `formatRelativeZoned`, `formatRelativeUnix`, `formatRelativeUtc`

  `roundingMethod?: "floor" | "ceil" | "round"` controls how the computed distance rounds to the display unit — applied to the signed fractional value, matching date-fns's `formatDistanceStrict`. Defaults to `"round"`, matching existing behavior; no call-signature changes.

- 2d589c8: Add `getDstTransitions` — enumerate daylight-saving-time transition points for an IANA timezone in a given year (Story I3):

  - `getDstTransitions`

  Returns an array of `{ instant, offsetBefore, offsetAfter }` objects representing each DST transition. Returns `[]` for zones with no transitions in the requested year or on invalid input.

- 3da0864: Add `getHoursInZonedDay` — the number of hours in a specific zoned calendar day (Story I4):

  - `getHoursInZonedDay(value: string): number | null`

  Returns `23` on spring-forward days, `25` on fall-back days, and `24` on normal days — or a fractional value for zones whose DST shift isn't a whole hour (e.g. `Australia/Lord_Howe`'s 30-minute shift returns `23.5`/`24.5`). Zoned-only — this is meaningless without a timezone. Returns `null` on invalid input per GMT's number-return sentinel convention.

## 1.11.0

### Minor Changes

- 5ab19f9: Add standalone, locale-aware calendar-name lookups (Story H1):

  - `getLocaleMonthNames(locale, style?)` — 12 Gregorian month names in calendar order
  - `getLocaleWeekdayNames(locale, style?)` — 7 weekday names in the locale's first-day order
  - `getLocaleMeridiems(locale)` — `[AM-label, PM-label]` day-period labels

  These are the GMT equivalents of Luxon's `Info.months` / `weekdays` / `meridiems`: they return locale-formatted calendar names without requiring a date value. All three delegate to the host runtime's `Intl` data and return `[]` for an invalid BCP 47 locale tag. `getLocaleWeekdayNames` uses locale-first-day ordering to stay consistent with `getLocaleDayOfWeek`.

- 68c7ce4: Add standalone, locale-aware Gregorian era-name lookup (Story H2):

  - `getLocaleEraNames(locale, style?)` — 2-element `[BCE-label, CE-label]` array

  This is the GMT equivalent of Luxon's `Info.eras`: it returns locale-formatted era names without requiring a date value, delegating to the host runtime's `Intl` data. Returns `[]` for an invalid BCP 47 locale tag. If a locale has no distinct BCE/CE era names, both array elements contain the same string — the sentinel is reserved for invalid input only.

- 3259ecc: Add `hasDaylightSaving` — reports whether an IANA timezone observes daylight saving time at all. Returns `false` on invalid or unresolvable timezone identifiers.

## 1.10.0

### Minor Changes

- 227e202: Add `intervalCount`: `intervalCountDate`, `intervalCountTime`, `intervalCountDateTime`, `intervalCountUtc`, `intervalCountUnix`, `intervalCountZoned` — count how many calendar-unit boundaries the half-open interval `[start, end)` crosses, distinct from `diff*`'s exact elapsed duration. An interval from 23:59 to 00:01 is two minutes long but crosses two day boundaries. DST-aware for zoned and unix values, and `null` on invalid input.
- 100fa2c: Add `intervalFromDuration`: `intervalFromDurationDate`, `intervalFromDurationDateTime`, `intervalFromDurationTime`, `intervalFromDurationUtc`, `intervalFromDurationUnix`, `intervalFromDurationZoned` — construct an interval from a single point plus an ISO 8601 duration, anchored at either `"start"` or `"end"` (Luxon's `Interval.after`/`Interval.before` as one function with an `anchor` param). Calendar units resolve against the point itself, no `relativeTo` needed — except `intervalFromDurationTime`, which returns `null` for a duration with a date-unit component, since `PlainTime` has no calendar to resolve it against. Returns `null` on invalid input, including a negative duration that inverts the computed span.

## 1.9.0

### Minor Changes

- b41168c: Add `intervalContainsDate`, `intervalContainsTime`, `intervalContainsDateTime`
  (plain), `intervalContainsUtc` (utc), `intervalContainsUnix` (unix), and
  `intervalContainsZoned` (zoned) — interval containment checks. Each supports
  two modes via an optional fourth argument:

  - 3-arg: `intervalContains(start, end, point)` — true when `start <= point <= end`
  - 4-arg: `intervalContains(start, end, innerStart, innerEnd)` — true when the
    inner interval is fully contained within the outer interval

- 17b6a6b: Add `intervalIntersectionDate`, `intervalIntersectionTime`, `intervalIntersectionDateTime`
  (plain), `intervalIntersectionUtc` (utc), `intervalIntersectionUnix` (unix), and
  `intervalIntersectionZoned` (zoned) — interval intersection. Each accepts two
  intervals and returns the overlapping span, or `null` when they do not overlap:

  - Adjacent intervals (e.g. `aEnd === bStart`) share one instant and DO overlap,
    returning a single-point span.
  - Returns `null` when intervals are disjoint with a gap, or when either interval
    is invalid (`start > end`).
  - Returns `null` on malformed input (never throws).
  - Return shape: `{ start: string; end: string } | null` (or `{ start: number;
end: number } | null` for Unix).

- d798fcb: Add `intervalsOverlapDate`, `intervalsOverlapTime`, `intervalsOverlapDateTime`
  (plain), `intervalsOverlapUtc` (utc), `intervalsOverlapUnix` (unix), and
  `intervalsOverlapZoned` (zoned) — interval overlap detection. Each accepts two
  intervals and returns `true` when they share at least one instant:

  - Adjacent intervals (e.g. `aEnd === bStart`) are treated as overlapping because
    they share the boundary instant.
  - Returns `false` when intervals are disjoint with a gap, or when either interval
    is invalid (`start > end`).
  - Returns `false` on malformed input (never throws).

- d859fd4: Adds `intervalUnionDate`, `intervalUnionTime`, `intervalUnionDateTime` (plain), `intervalUnionUtc` (utc), `intervalUnionUnix` (unix), and `intervalUnionZoned` (zoned) — merge two intervals into their combined span when they overlap or are directly adjacent.

  - Overlapping or adjacent intervals return `{ start, end }` with the merged span. Adjacent intervals (e.g. `aEnd === bStart`) share one instant and ARE merged.
  - Returns `null` when intervals are disjoint with a gap, when either interval is invalid (`start > end`), or on malformed input (never throws).
  - Return shape: `{ start: string; end: string } | null` for plain/utc/zoned; `{ start: number; end: number } | null` for Unix.

- e6439de: Add interval and range validators across plain, utc, unix, and zoned namespaces.

  - `isValidDateInterval`, `isValidTimeInterval`, `isValidDateTimeInterval` (plain) — positional `(start, end)` args returning `true` when both parse and `start <= end`.
  - `isValidUtcInterval`, `isValidUnixInterval`, `isValidZonedInterval` (utc, unix, zoned) — same pattern, comparing by instant for utc/zoned.
  - `isValidDateTimeRange`, `isValidTimeRange` (plain), `isValidUtcRange`, `isValidUnixRange`, `isValidZonedRange` (utc, unix, zoned) — object-param `{ value1, value2 }` shape matching the existing `isValidDateRange` convention.

  All functions return `false` on invalid input (never throw).

- ec0a337: Add `splitIntervalByUnit*` functions across plain, utc, unix, and zoned namespaces.

  - `splitIntervalByUnitDate`, `splitIntervalByUnitTime`, `splitIntervalByUnitDateTime` (plain) — split an interval into sub-intervals of `amount × unit`, returning an array of `{ start, end }` records.
  - `splitIntervalByUnitUtc`, `splitIntervalByUnitUnix`, `splitIntervalByUnitZoned` (utc, unix, zoned) — same pattern adapted to each Temporal environment.

  All functions return `[]` on invalid input (never throw). The final sub-interval is trimmed so its `end` never exceeds the original `end`.

- 87af6ea: Add interval set operations: `intervalDifference`, `intervalXor`, `intervalAbuts`, `intervalEngulfs` across plain, zoned, unix, and utc namespaces.

## 1.8.0

### Minor Changes

- 35b54e8: Add `addBusinessDays` and `subtractBusinessDays` for Mon–Fri business-day arithmetic that skips weekends. Also includes `addZonedBusinessDays` and `subtractZonedBusinessDays` for timezone-aware variants.
- 5d658d5: Add `clampDate`, `closestDateTo`, `clampZoned`, and `closestZonedTo` for range restriction and nearest-candidate selection in both plain and zoned date spaces.
- 9307bf6: Add `isBusinessDay` for fixed ISO Monday–Friday business-day checks (locale-agnostic, returns false on invalid input). Also includes `isZonedBusinessDay` for timezone-aware variants.
- 5d395d6: Add `roundTime`, `roundDateTime`, `roundDate`, `roundZoned`, `roundUnix`, and `roundUtc` for rounding time-of-day, datetime, date, zoned datetime, Unix timestamp, and UTC instant values to the nearest multiple of a unit.

### Patch Changes

- 5d395d6: Expand CI timezone matrix to 10 zones covering global offsets and edge cases, and drop Node 20 (EOL April 2026) from the test matrix.

## 1.7.0

### Minor Changes

- d0577c7: Adds `isWeekend` (plain) and `isZonedWeekend` (zoned) — locale-aware weekend checks, matching react-aria's `@internationalized/date` `isWeekend(date, locale)`.

  - `isWeekend(value, locale)` checks an ISO `PlainDate` string; `isZonedWeekend(value, locale)` checks an ISO `ZonedDateTime` string against its own local calendar day.
  - Uses `Intl.Locale.prototype.weekInfo` to resolve which days count as the weekend for a given locale — e.g. `en-US`/most locales use Saturday/Sunday, while `he-IL`/`ar-SA` use Friday/Saturday.
  - Falls back to Saturday/Sunday if the runtime can't resolve `weekInfo` data for the locale.
  - Both return `false` for invalid input (unparseable date/zoned value, or an invalid locale tag).

  This starts Story Group D (locale-aware calendar helpers) of the Luxon/react-aria parity roadmap.

- e98ad3b: Adds `getLocaleDayOfWeek` (plain) and `getLocaleZonedDayOfWeek` (zoned) — locale-aware day-of-week index extraction.

  - `getLocaleDayOfWeek(value, locale)` returns a 0-based index where `0` = the locale's first day of week (e.g. Sunday for en-US, Monday for fr-FR, Saturday for he-IL).
  - `getLocaleZonedDayOfWeek(value, locale)` does the same for zoned ISO datetimes, reading the local calendar day.
  - Both derive the locale's first day from `Intl.Locale.prototype.weekInfo` and fall back to Monday if unavailable.
  - Both return `null` for invalid input (unparseable date/zoned value, or an invalid locale tag).
  - The formula `(isoDay - firstDay + 7) % 7` is the same one used by `getLocaleStartOfWeek`/`getLocaleZonedStartOfWeek`.

  Completes Story Group D (locale-aware calendar helpers) of the Luxon/react-aria parity roadmap.

- d726a33: Adds `getLocaleStartOfWeek`/`getLocaleEndOfWeek` (plain) and `getLocaleZonedStartOfWeek`/`getLocaleZonedEndOfWeek` (zoned) — locale-aware week boundaries, matching react-aria's `@internationalized/date` `startOfWeek(date, locale)`/`endOfWeek(date, locale)`.

  - Derives the week's first day from the locale via `Intl.Locale.prototype.weekInfo` (e.g. `en-US` weeks start Sunday, `fr-FR` weeks start Monday), instead of the existing `startOfDate`/`endOfDate`/`startOfZoned`/`endOfZoned`'s explicit, ISO-biased `weekStartsOn` option.
  - Falls back to Monday if the runtime can't resolve `weekInfo` data for the locale.
  - The zoned variants accept the same `disambiguation`/`offset` options as `startOfZoned`/`endOfZoned`, controlling DST gap/overlap resolution when the week-boundary time-of-day reset lands on an ambiguous local time.
  - All four return `""` for invalid input (unparseable date/zoned value, or an invalid locale tag).

  Part of Story Group D (locale-aware calendar helpers) of the Luxon/react-aria parity roadmap.

## 1.6.0

### Minor Changes

- b7a9440: Adds `diffDateAsDuration`, `diffDateTimeAsDuration`, `diffZonedAsDuration`, `diffUnixAsDuration`, and `diffUtcAsDuration` — sibling functions to the existing `diffDate`/`diffDateTime`/`diffZoned`/`diffUnix`/`diffUtc`, bridging to the `duration` namespace by returning an ISO 8601 duration string (e.g. `"P1DT2H"`) instead of a single-unit number.

  - Each takes a single `unit` (not an array like its counterpart) to set the duration's `largestUnit` — an ISO duration string already expresses a full multi-unit breakdown via `largestUnit` alone.
  - Accepts the same `smallestUnit`/`roundingIncrement`/`roundingMode` rounding options as its counterpart (controlling the underlying difference), plus new `toStringSmallestUnit`/`fractionalSecondDigits`/`toStringRoundingMode` options controlling the precision of the rendered string itself (mirroring `parseDuration`'s options) — kept as separately-named keys since both option sets have colliding `smallestUnit`/`roundingMode` names with different Temporal types.
  - Returns `""` on invalid input, matching the `duration` namespace's string sentinel convention (rather than `null`, which its counterpart number-returning functions use).

  This completes Story Group A (Duration) of the Luxon/react-aria parity roadmap.

- ca0aca3: Adds `formatDuration` to the `duration` namespace, rendering an ISO 8601 duration string as a human-readable, locale-aware string (e.g. `"P1DT2H30M"` + `"en-US"` → `"1 day, 2 hours, and 30 minutes"`).

  - Built on `Intl.NumberFormat({ style: "unit" })` for per-locale unit labels and pluralization, joined via `Intl.ListFormat` — both universally available on Node 20/22/24 with no version variance, unlike `Intl.DurationFormat`, which is absent entirely on Node 20/22 (only ships natively on Node 24+). This keeps `formatDuration` free of any new runtime dependency, at the cost of not being a byte-for-byte match to native `Intl.DurationFormat` output (e.g. no `"digital"` style).
  - Accepts an optional `locale` (system default if omitted) and `{ style?: "long" | "short" | "narrow", zero?: boolean }` options.
  - Zero-valued components are omitted by default; pass `{ zero: true }` to include them. A zero-length duration (`"PT0S"`) always renders `"0 seconds"`.
  - Negative durations render each component with its own leading `"-"`.
  - Returns `""` on invalid input: non-string value or invalid duration string.

- 472df37: Adds `addDuration` and `subtractDuration` to the `duration` namespace, combining two ISO 8601 duration strings (e.g. `"P1D"` + `"PT2H"` → `"P1DT2H"`) via `Temporal.Duration.prototype.add`/`.subtract`.

  Both operate on day/time units only — combining a pair where either operand has a nonzero years/months/weeks component returns `""`, since `Temporal.Duration.prototype.add`/`.subtract` have no `relativeTo` option to resolve calendar-unit arithmetic.

- b5c57aa: Adds `normalizeDuration` to the `duration` namespace, rolling an ISO 8601 duration string's small units into larger ones via `Temporal.Duration.prototype.round` (e.g. `"PT90M"` + `{ largestUnit: "hour" }` → `"PT1H30M"`).

  - Defaults to `{ largestUnit: "auto" }` when no options are given, which reformats a day/time-only duration without promoting units — pass an explicit `largestUnit` to promote.
  - Accepts `largestUnit`, `smallestUnit`, `roundingIncrement`, `roundingMode`, and `relativeTo` options, mirroring `Temporal.Duration.prototype.round`'s options.
  - `relativeTo` is required whenever a calendar unit (year/month/week) is involved — either as the requested `largestUnit`, or because the input duration already has a nonzero year/month/week component (this applies even under the `"auto"` default). Without it in either case, returns `""`.
  - Returns `""` on invalid input: non-string value, invalid duration string, or invalid `relativeTo`.

  Also expands `addDuration`/`subtractDuration`'s test coverage with additional permutations (overflow-without-borrow, negative-operand cancellation, fractional-second combination, negative-result subtraction) per `context/testing-standards/index.md`'s exhaustive `it.each` coverage bar.

- a4b37f9: Adds a new `duration` namespace for parsing and validating ISO 8601 duration strings:

  - `isValidDuration` — validates an ISO 8601 duration string (e.g. `"P1DT2H30M"`) via `Temporal.Duration.from`.
  - `parseDuration` — parses and re-normalizes an ISO 8601 duration string, returning `""` on invalid input. Accepts `smallestUnit`, `fractionalSecondDigits`, and `roundingMode` options to control the precision/rounding of the output.

  Also extends the existing `add*`/`subtract*`/`diff*` functions across the `plain`, `zoned`, `unix`, and `utc` namespaces (`addDate`, `addDateTime`, `addTime`, `addUnix`, `addUtc`, `addZoned`, and their `subtract`/`diff` equivalents) with additional Temporal options that were previously unreachable:

  - `add*`/`subtract*` gain an `overflow` option (`"constrain"` (default, matches current behavior) | `"reject"`) controlling how an out-of-range arithmetic result (e.g. adding 1 month to Jan 31) is resolved — clamp to the nearest valid date, or reject and return the function's sentinel (`""`/`null`).
  - `diff*` gain `smallestUnit`, `roundingIncrement`, and `roundingMode` options to round the computed difference before it's returned, instead of always returning the exact unrounded value.

  All new options are optional and default to current behavior — no existing call signature changes.

## 1.5.0

### Minor Changes

- 39a7030: `startOfZoned`, `endOfZoned`, `startOfQuarterForZoned`, `endOfQuarterForZoned`, `mapZonedHoursInDay`, `startOfUnix`, `endOfUnix`, `startOfQuarterForUnix`, and `endOfQuarterForUnix` accept new `disambiguation` and `offset` options (`disambiguation`: `"compatible" | "earlier" | "later" | "reject"`, defaulting to `"compatible"`; `offset`: `"prefer" | "use" | "ignore" | "reject"`, defaulting to `"ignore"`) to control how DST gaps and overlaps are resolved when the function's boundary computation lands on an ambiguous or nonexistent local time. `"reject"` returns the function's sentinel (`""`/`null`/`[]`) instead of silently picking a resolution.

  `offset` must stay at its default (`"ignore"`) for `disambiguation` to take effect on these functions — setting it to `"prefer"` (or `"use"`) can make `disambiguation` inert, since these functions construct their boundary via `Temporal.ZonedDateTime.prototype.with()`, which otherwise prefers the source's existing UTC offset whenever it's still valid. See `docs/dst-disambiguation.md` for the full explanation.

  `convertPlainDateTimeToZoned`, `addZoned`, and `subtractZoned` also gain the same `offset` option for API consistency, but it is permanently inert on those three: their underlying construction path always parses a plain datetime string with no offset embedded, so there is never a stored offset for `offset` to act on.

- e2cd46e: `convertPlainDateTimeToZoned` accepts a new `disambiguation` option (`"compatible" | "earlier" | "later" | "reject"`, defaulting to `"compatible"`) to control how DST gaps (spring-forward) and overlaps (fall-back) are resolved when attaching a timezone to a plain datetime. `"reject"` returns `""` for any ambiguous or nonexistent local time instead of silently picking one.
- 2b9d434: `addZoned` and `subtractZoned` accept a new `disambiguation` option (`"compatible" | "earlier" | "later" | "reject"`, defaulting to `"compatible"`) to control how a fall-back (DST-end) overlap is resolved when the arithmetic result lands on an ambiguous local time. `"reject"` returns `""` for an ambiguous result instead of silently picking one.

  This option has no effect on a spring-forward (DST-start) gap: Temporal's arithmetic always resolves a gap landing unambiguously before disambiguation is evaluated, so all four values produce the same result in that case.

## 1.4.0

### Minor Changes

- 2ac5d90: Adds `getTimeZones` to the `zoned` namespace, returning the full list of IANA timezone identifiers supported by the runtime (via `Intl.supportedValuesOf("timeZone")`, `[]` on unsupported runtimes).

  `getSystemTimeZone` moves from the `plain` namespace to `zoned` alongside it. It remains available from the package root (`@northguild/gmt`) and from `@northguild/gmt/zoned`, but is no longer exported from `@northguild/gmt/plain` — update imports accordingly if you were importing it from the `plain` subpath.

## 1.3.0

### Minor Changes

- e692bd7: Adds relative time formatters across all value types, and fills in the missing base formatters for the unix and utc namespaces.

  New relative formatters — all accept `locale`, `style` (`"long" | "short" | "narrow"`), `numeric` (`"auto" | "always"`), `largestUnit`, and an optional `reference` anchor; auto-select the largest sensible unit when `largestUnit` is omitted; return `""` for invalid input:

  - `formatRelativeDate` — relative plain date (e.g. `"3 days ago"`, `"next year"`)
  - `formatRelativeTime` — relative plain time (e.g. `"30 minutes ago"`)
  - `formatRelativeDateTime` — relative plain datetime (e.g. `"in 2 hours"`)
  - `formatRelativeZoned` — relative zoned datetime, DST-safe; reference can be a `ZonedDateTime` string, UTC string, or Unix epoch (ms)
  - `formatRelativeUnix` — relative time from a Unix epoch (ms or seconds); reference can be a numeric epoch or UTC ISO string
  - `formatRelativeUtc` — relative time from a UTC ISO string

  New base formatters:

  - `formatUnix` — locale-aware formatting for Unix epochs (ms or seconds); accepts `timeZone` (including `"local"`) and `includeTimeZoneName`
  - `formatUtc` — locale-aware formatting for UTC ISO strings; accepts `timeZone` and `includeTimeZoneName`

## 1.2.1

### Patch Changes

- 3b79e5e: Add missing barrel exports for unix and utc comparators, and add a new public export for `plain/validate/isLeapYear`

## 1.2.0

### Minor Changes

- Adds parser methods for plain, unix, utc, zoned. Updates tanstack-intent skills.

## 1.1.0

### Minor Changes

- 0eb56bd: Adds more unix and utc methods. Adds min, max, sort methods.

## 1.0.0

### Major Changes

- 01fe827: Initial public release of the gmt suite.

  ## @northguild/gmt

  Temporal-first date and time library. String-in, string-out API wrapping
  `@js-temporal/polyfill`. Covers plain and zoned arithmetic, comparison,
  formatting, parsing, mapping, conversion, and validation. No `Date` object
  used anywhere.

  ## @northguild/gmt-eslint

  ESLint flat-config plugin that bans the `Date` API (`new Date`, `Date.now`,
  `Date.UTC`, `Date.parse`, and the global `Date` reference) and points
  consumers toward `@northguild/gmt` replacements.

  ## @northguild/gmt-oxlint

  Oxlint JS plugin with the same `Date`-ban policy as `gmt-eslint`. Rules
  cover `new Date`, `Date.now`, `Date.UTC`, `Date.parse`,
  `date.getTimezoneOffset`, and bare `Date` global references.

  ## @northguild/gmt-biome

  Biome GritQL plugin enforcing the same `Date`-ban rules for projects using
  Biome as their formatter/linter.
