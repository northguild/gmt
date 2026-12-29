# Calendars with no Temporal id

Part of the [GMT Arithmetic skill](../SKILL.md). Each calendar below is carried as
plain ISO dates.

Every result that has a year has the fields a `Temporal.PlainDate` has: `year`,
`month`, `monthCode`, `day`, `dayOfYear`, `daysInMonth`, `daysInYear`,
`monthsInYear` and `inLeapYear`. Only Nepal Sambat gives `null` for some of them.

- Julian and Revised Julian have no Temporal id, so they live in
  `@northguild/gmt/calendrical/julian` and `…/calendrical/revised-julian`
  (`convertDateTo…`, `buildDateFrom…`, `addDateIn…`, `subtractDateIn…`,
  `diffDateAsDurationIn…`, `formatDateIn…`). Input and output are plain ISO
  dates: the ISO date carries the day. A `computedFixed` holiday rule gives
  Julian 25 December as an ISO date:

  ```typescript
  holidayDates(
    {
      name: "Christmas",
      kind: "computedFixed",
      convertDate: convertDateToJulianCalendar,
      buildDate: (year) => buildDateFromJulianCalendarYear(year, "M12", 25),
    },
    2024,
  ); // ["2024-01-07"]
  ```

- The Armenian calendar has no Temporal id either, so it lives in
  `@northguild/gmt/calendrical/armenian` (`convertDateTo…`, `buildDateFrom…`,
  `addDateIn…`, `subtractDateIn…`, `diffDateAsDurationIn…`; no format
  function). It has 12 months of 30 days and `M13` of 5 days, no leap year
  and no era: `convertDateToArmenianCalendar("2026-12-18")` is year 1476,
  `M06`, day 1.
- The Baháʼí (Badíʿ) calendar lives in `@northguild/gmt/calendrical/bahai`
  (`convertDateTo…`, `buildDateFrom…`, `addDateIn…`, `subtractDateIn…`,
  `diffDateAsDurationIn…`; no format function), for years 172 to 361 BE;
  outside that range every function returns its sentinel. It has 19
  months of 19 days plus Ayyám-i-Há (`M19`, 4 or 5 days) before the last
  month (`M20`). A Badíʿ day starts at sunset, so the ISO date is the one on
  which the day ends. `birthOfTheBab(year)` and `birthOfBahaullah(year)` give
  the Twin Holy Birthdays as ISO dates.
- The Vietnamese lunar calendar has no Temporal id, so it lives in
  `@northguild/gmt/calendrical/vietnamese` (the same five functions; no
  format function), for ISO `1900-01-31` to `2103-02-06`, lunar 1900 to
  2102; a date or year outside it gives `null` or `""`. From 1900 to 1967 its
  dates are those of the Chinese calendar. Do not use `chinese` for
  Tết: months start on the new moon at UTC+7, not UTC+8, so some dates differ. Tết 1985 was
  `1985-01-21`, 30 days before the Chinese New Year. A leap month repeats
  the number before it with `L`. Adding one year to `1985-03-21` (`M02L`
  day 1) gives `1986-03-10` (`M02` day 1), or `""` with
  `overflow: "reject"`, because 1986 has no `M02L`. Northern Vietnam has
  counted at UTC+7 since 1968 and all of Vietnam since 1976. Until then
  Southern Vietnam counted at UTC+8, so four of its months between 1968 and
  1975 start a day later, Tết of 1968 and 1969 among them. For those dates
  use the `chinese` calendar.
- The Japanese lunisolar calendar (kyūreki, 旧暦) lives in
  `@northguild/gmt/calendrical/japanese-lunisolar`, six functions for ISO
  `1888-02-12` to `2103-02-06`: `convertDateToJapaneseLunisolarCalendar`,
  `buildDateFromJapaneseLunisolarCalendarYear`,
  `addDateInJapaneseLunisolarCalendar`,
  `subtractDateInJapaneseLunisolarCalendar`,
  `diffDateAsDurationInJapaneseLunisolarCalendar` and `convertDateToRokuyo`.
  Every one needs `resolution`, one of `"leap-month-11"`, `"leap-month-7"`
  or `"leap-month-1"`, which says how to name the months of the 2033 to
  2034 winter. The caller chooses it; GMT has no default, and a missing one
  returns the sentinel for every date. Do not use `japanese` (the Gregorian
  calendar with eras) or `chinese` (UTC+8) for these dates.
  `convertDateToJapaneseLunisolarCalendar("2025-07-25", "leap-month-11")`
  is year 2025, `M06L`, day 1.
- The Burmese calendar (also called the Myanmar calendar) lives in `@northguild/gmt/calendrical/burmese`
  (the same five functions; no format function), for ISO `1855-04-15`
  (1217 ME) on; earlier dates return the sentinel. It has 12 lunar months
  (`M01` Tagu to `M12` Tabaung); a watat year adds `M03L` (the first
  Waso; `M04` is the second) and a big watat year gives Nayon 30 days. The result also has
  `solarYear` (the printed year, which changes on New Year's Day),
  `moonPhase` and `fortnightDay`: `convertDateToBurmeseCalendar("2026-04-17")`
  is year 1388, `M02`, day 2, waxing, fortnight day 2.
- The Maya calendar lives in `@northguild/gmt/calendrical/maya`: seven
  functions, and every one needs `correlation`, the Julian Day Number of
  Long Count `0.0.0.0.0`, which the caller names (584283 and 584285 are
  the most cited; GMT has no default). `convertDateToMayaLongCount`,
  `convertDateToMayaTzolkin` and `convertDateToMayaHaab` read an ISO
  date; `buildDateFromMayaLongCount` builds one. The Tzolkʼin and Haabʼ
  repeat, so `buildDateFromMayaTzolkin`, `buildDateFromMayaHaab` and
  `buildDateFromMayaCalendarRound` return the latest date on or before
  the `onOrBefore` date. Fields are numbers (Tzolkʼin name 20 is Ajaw,
  Haabʼ month 18 is Kumkʼu, month 19 is Wayebʼ), with no name tables.
  Long Count arithmetic is `addDate` and `diffDate` in days.
  `convertDateToMayaLongCount("2012-12-21", 584283)` is `"13.0.0.0.0"`;
  its Tzolkʼin is `{ number: 4, name: 20 }` and its Haabʼ is
  `{ month: 14, day: 3 }`.
- The Balinese Pawukon lives in
  `@northguild/gmt/calendrical/balinese-pawukon`: a 210-day cycle of 30 weeks
  (wuku) with ten week lengths running together and no year number.
  `convertDateToBalinesePawukon` reads an ISO date as `day` (1 to 210), `wuku`
  (1 to 30), `dayOfWeek` and the other nine weeks, all numbers with no name
  tables. `dayOfWeek` is ISO, Monday 1 to Sunday 7, and a wuku starts on
  Sunday, so `7` is its first day. `ekawara` is `null` on a date with no day in
  the 1-day week. `pancawara` is the five-day week Java calls `pasaran`, with
  the same numbers. `buildDateFromBalinesePawukonOnOrBefore` and
  `buildDateFromBalinesePawukonOnOrAfter` take `{ wuku, dayOfWeek }` and a date,
  which counts, and return `""` on invalid input. The Balinese day starts at
  sunrise: each ISO date means the day that begins at sunrise on it, so before
  sunrise pass the date before. Add or diff in days with `addDate` and
  `diffDate`. This is not the lunar Balinese Saka calendar, which GMT does not
  compute.
  `convertDateToBalinesePawukon("2026-06-17")?.wuku` is 11 (Galungan), and
  `buildDateFromBalinesePawukonOnOrAfter({ wuku: 11, dayOfWeek: 3 }, "2026-06-18")`
  is `"2027-01-13"`.
- The Javanese calendar lives in
  `@northguild/gmt/calendrical/javanese`: twelve months of 30 and 29 days in
  groups of eight years (windu). Every calendar call names the kurup, with no
  default: `"asapon"`, the Yogyakarta and Surakarta palaces' count (1936-03-24
  to 2052-08-25), or `"aboge"`, one day later (from 1819-10-20), which some
  communities keep. The Mangkunegaran palace of
  Surakarta can differ: its eve of 1 Sura was a day earlier in 2023, and on the
  same day in 2022, 2024 and 2025.
  `convertDateToJavaneseWeton` gives the weekday and pasaran
  (1 Legi to 5 Kliwon, the same week as Bali's `pancawara`) as `{ dayOfWeek, pasaran }`, and
  `buildDateFromJavaneseWetonOnOrBefore` and
  `buildDateFromJavaneseWetonOnOrAfter` take that pair and a date, which counts,
  and find the nearest match; none of the three takes a kurup. The dates follow
  the fixed rule; a palace can hold a feast on another day. A Javanese day
  starts at sunset, so for a time after sunset pass the next date.
  `convertDateToJavaneseCalendar("2026-06-17", "asapon")` is 1 Sura 1960, and
  `buildDateFromJavaneseWetonOnOrAfter({ dayOfWeek: 2, pasaran: 5 }, "2026-12-27")`
  is `"2026-12-29"`.
- The Thai, Lao and Khmer lunar calendars live in
  `@northguild/gmt/calendrical/thai-lunar`, `calendrical/lao-lunar` and
  `calendrical/khmer-lunar` (the same five functions each, named
  `convertDateToThaiLunarCalendar` and so on; no format function), from
  ISO `1991-12-07`, `1954-11-26` and `1912-12-10`; earlier dates return
  the sentinel. A leap-month year has 13 months: `M07L`, then `M08`. A
  leap-day year gives month 7 a 30th day, and its `inLeapYear` is
  `false`. `year` is the lunar year; `buddhistYear` is the printed one,
  which changes on 1 January (Thai), solar New Year's Day (Lao) or `M06`
  day 16 (Khmer). `convertDateToThaiLunarCalendar("2026-07-29")` is year
  2569, `M08`, day 15, `moonPhase` `"full"`. Each country announces its
  own holy days; these results are not an official calendar.
- The Tibetan (Phugpa) and Mongolian (New Genden) calendars live in
  `@northguild/gmt/calendrical/tibetan` and `…/calendrical/mongolian` (the
  same five functions; no format function), from ISO `1447-01-26`
  (Tibetan) and `1747-02-10` (Mongolian) on; earlier dates return the
  sentinel. Phugpa is the most widely used Tibetan reckoning, inside and
  outside Tibet; another version can give other dates. New Genden is the
  calendar used in Mongolia; Inner Mongolia reportedly uses another. A day number can be skipped or printed on two days, so `day`
  is not a count of days into the month: count with `dayOfYear` or date
  arithmetic. `repeatedDay` is `"first"`, `"second"` or `null`. Building a
  skipped number returns `""`; the second of two needs
  `{ repeatedDay: "second" }`. Arithmetic keeps the printed number: a
  number the target month skips becomes the day before it (or the month's
  first day), or `""` with `overflow: "reject"`. A leap month comes after
  the month of its number (`M05`, then `M05L`), and `M00L` opens a year.
  Do not use `chinese` for Losar or Tsagaan Sar.
  `convertDateToTibetanCalendar("2025-11-20")` is year 2025, `M09`, day
  30, `repeatedDay: "second"`;
  `buildDateFromTibetanCalendarYear(2025, "M09", 20)` is `""`.
- Bangladesh's Bangla calendar lives in `@northguild/gmt/calendrical/bangla`
  (the same five functions; no format function). Every one needs `rule`,
  `"1988"`, `"1994"` or `"2019"`, which the caller names; GMT has no
  default, and a missing one returns the sentinel. Pick by the document's
  date: before 14 April 1994 `"1988"`, before 14 April 2019 `"1994"`, after
  that `"2019"`. `convertDateToBanglaCalendar("2019-10-16", "2019")` is year
  1426, `M06`, day 31. West Bengal's Bengali calendar is astronomical, a
  different calculation, so its dates can differ. GMT computes it in the
  `hindu-solar` module, with the rule `"bengali"`: `2026-04-14` is 30 Chaitra
  1432 there.
- The Zoroastrian calendar lives in `@northguild/gmt/calendrical/zoroastrian`
  (the same five functions; no format function). Every one needs `variant`,
  `"fasli"`, `"kadmi"` or `"shahenshahi"`; GMT has no default, and a missing
  one returns the sentinel. Many Parsis keep Shahenshahi. Some Parsis have kept
  Kadmi since the 1740s, and some in Yazd keep it. Fasli is tied to the
  seasons; it was introduced in Bombay in 1906 and spread in Iran after 1930.
  Ask which calendar is meant; never guess. The five Gatha days that end the year are `M13`, and the Fasli leap
  day is its sixth day. The same date next year is `{ years: 1 }`, not twelve
  months. `"fasli"` is not the Indian revenue year of that name.
  `convertDateToZoroastrianCalendar("2026-08-15", "shahenshahi")` is year
  1396, `M01`, day 1.
- The Nanakshahi calendar of 2003, also called Mool Nanakshahi, lives in
  `@northguild/gmt/calendrical/nanakshahi` (the same five functions; no
  format function, and no argument to choose). Its months start on fixed
  Gregorian dates, the year on 14 March, and `M12` has a 31st day in a leap
  year. `convertDateToNanakshahiCalendar("2026-12-26")` is year 558, `M10`,
  day 13. Another calendar has been published under the same name since
  2010, and Sikh communities keep one or the other. GMT computes the 2003 one.
- Islamic months started by a crescent-visibility criterion live in
  `@northguild/gmt/calendrical/islamic-crescent`
  (`convertDateToIslamicCrescentCalendar`,
  `buildDateFromIslamicCrescentCalendarYear`,
  `addDateInIslamicCrescentCalendar`,
  `subtractDateInIslamicCrescentCalendar`,
  `diffDateAsDurationInIslamicCrescentCalendar`; no format function), for
  1438 to 1631 AH. Every one needs `criterion`, which the caller states;
  GMT has no default or preset. `kind: "place"` tests the Moon's lowest
  `minimumAltitude` and `minimumElongation` at sunset at listed `places`
  (with `timeZone`); `kind: "global"` tests them anywhere on Earth (with
  `extension`, or `null`). `options.monthStarts` takes announced first
  days. Dates are predictions, so do not present one as an authority's
  date. A missing or invalid argument, or values with no single answer,
  give `null` (convert) or `""`. For the `islamic-umalqura`,
  `islamic-civil` or `islamic-tbla` calendars use `convertDateToCalendar`.

  ```typescript
  const criterion: CrescentCriterion = {
    kind: "place",
    minimumAltitude: 3,
    minimumElongation: 6.4,
    altitudeFrame: "topocentric",
    elongationFrame: "topocentric",
    places: [{ latitude: 3.14, longitude: 101.69 }],
    timeZone: "Asia/Kuala_Lumpur",
  };
  convertDateToIslamicCrescentCalendar("2026-02-19", criterion)?.monthCode; // "M09", day 1 of 1447
  buildDateFromIslamicCrescentCalendarYear(1443, "M10", 1, criterion); // "2022-05-03"
  buildDateFromIslamicCrescentCalendarYear(1443, "M10", 1, criterion, {
    monthStarts: [{ year: 1443, monthCode: "M10", start: "2022-05-02" }],
  }); // "2022-05-02"
  addDateInIslamicCrescentCalendar("2026-02-19", { years: 1 }, criterion); // "2027-02-08"
  subtractDateInIslamicCrescentCalendar("2027-02-08", { years: 1 }, criterion); // "2026-02-19"
  diffDateAsDurationInIslamicCrescentCalendar("2026-02-19", "2027-02-08", "years", criterion); // "P1Y"
  ```
- The Hindu lunisolar calendars and the Indian solar calendars live in
  `@northguild/gmt/calendrical/hindu-lunisolar` and
  `@northguild/gmt/calendrical/hindu-solar`, five functions each and no format
  function. India's civil national calendar is neither: it is Temporal's
  `indian` (Saka). Name the variant; there is no default. Every lunisolar function
  takes `reckoning`: `"shaka-amanta"`, `"vikram-purnimanta"` or
  `"vikram-kartikadi"`. Adding, subtracting and diffing count its months, new
  moon to new moon, or full moon to full moon in `"vikram-purnimanta"`, so the
  same sum can give another date there. A date is a month code (`M02L` is an
  adhika month, after `M02`), a `fortnight`, a `day` of 1 to 15 and
  `repeatedDay`, and building a skipped day returns `""`. In
  `"vikram-purnimanta"`, `month` and `monthCode` do not sort in date order:
  `M02L` lies inside `M03`, and `M01` krishna ends the year. The solar calendars
  are regional civil calendars used by people of every faith. Every solar
  function takes `rule`: `"bengali"` (West Bengal, not Bangladesh), `"malayalam"`,
  `"odia"` or `"tamil"`. Both cover about 1983 to
  2123. For the lunisolar dates GMT uses one published method: the Indian
  Calendar Reform Committee's, with sunrise at its Central Station (82°30′ E,
  23°11′ N). Regional almanacs use other places and methods, so a printed date
  can differ by a day or a month.
- Bikram Sambat, Nepal's civil calendar, lives in
  `@northguild/gmt/calendrical/bikram-sambat`, for ISO 1943-04-14 to
  2123-04-15: months 1 to 12 of 29 to 32 days. Every date after 2027-04-13 is a
  prediction.
- Nepal Sambat lives in `@northguild/gmt/calendrical/nepal-sambat`, for ISO
  2025-04-14 to 2028-10-18: month codes (`M07L` is Anala, the leap month),
  `fortnight` `"thva"` or `"ga"`. Every date after 2027-04-13 is a prediction.
  `daysInYear`, `monthsInYear` and `inLeapYear` are `null` from 2027-10-30 (NS
  1148), because the range ends inside that year; `month` and `daysInMonth` are
  never `null`.

  ```typescript
  buildDateFromHinduLunisolarCalendarYear(1948, "M01", "shukla", 2, "shaka-amanta"); // "2026-03-20"
  addDateInHinduLunisolarCalendar("1984-01-19", { years: 1 }, "vikram-purnimanta"); // "1985-01-08"
  addDateInHinduLunisolarCalendar("1984-01-19", { years: 1 }, "shaka-amanta"); // "1985-01-07"
  diffDateAsDurationInHinduLunisolarCalendar("2025-10-22", "2026-11-10", "years", "shaka-amanta"); // "P1Y"
  convertDateToHinduSolarCalendar("2026-12-24", "tamil")?.day; // 9
  buildDateFromBikramSambatCalendarYear(2083, "M03", 32); // "2026-07-16"
  convertDateToNepalSambatCalendar("2025-10-22")?.year; // 1146
  ```
