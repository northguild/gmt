# CORE-136: calendar systems in other JavaScript libraries

Surveyed 2026-12-28 on Node 26.12.1 (ICU 78.3). Question: may the homepage say GMT supports
"more calendar systems than any other JavaScript library"?

**Answer: not in those words.** The npm package `calendariale` lists 41 calendars besides Gregorian and
ISO week; GMT lists 37. GMT does lead on date arithmetic, by a wide margin.

## How the evidence was gathered

| Evidence | Applies to |
| --- | --- |
| **Probed** (code run) | GMT from source, `calendariale`, the nine packages under "Probe results", Spacetime 7.20.0, native `Temporal`, `Intl` |
| **Source read, not run** | `calendrical`, The Library of Time, the Temporal polyfills |
| **README, file list or metadata only** | every other package below |

- Each probe used 8 dates. "Back" means date to fields to the same date. "Adds" means one month forward
  lands in the next month, and one month back returns.
- GMT was bundled from `packages/gmt/src` outside the repository. No build was run.
- Search covered about 116 npm queries, GitHub and JSR. It cannot prove that nothing was missed.

## Counting rules

Gregorian, ISO 8601 and ISO week are left out for everyone, as `calendar-coverage.ts` does.

1. **Listed**: each separate id, class or subpath counts once. This is GMT's present count.
2. **Every variant**: listed, plus variants chosen through an option. Location, crescent criterion,
   Maya correlation and the 2033 leap-month choice are settings, so they do not count.
3. **Families**: merge entries of the same named calendar that differ only in leap rule, epoch,
   observation method or component cycle. All Islamic forms are one, Ethiopic and Amete Alem one,
   Julian and Revised Julian one, the three Maya counts one. Calendars of different peoples or states
   stay apart (Chinese and Korean, Thai and Lao, Bangla and Bikram Sambat).

GMT by these rules:

- Listed: 14 Temporal ids + 23 `calendrical/` subpaths = **37**.
- Every variant: 37 + Bangla 2 + Hindu solar 3 + Hindu lunisolar 2 + Zoroastrian 2 + Maya 2 +
  Javanese 1 = **49**.
- Families: 37 - Islamic 3 - Ethiopic 1 - Revised Julian 1 = **32**. Folding Bangla and Bikram Sambat
  into Hindu solar gives 30.
- Arithmetic: **35** listed, **43** with variants (the lunisolar reckoning is not an option when adding),
  **30** families, or 28 with the stricter fold.

The 35 that add and subtract, each called:

- **Temporal ids (14)**: buddhist, chinese, coptic, dangi, ethioaa, ethiopic, hebrew, indian,
  islamic-civil, islamic-tbla, islamic-umalqura, japanese, persian, roc.
- **`calendrical/` (21)**: Armenian, Baháʼí, Bangla, Bikram Sambat, Burmese, Hindu lunisolar, Hindu solar,
  Islamic crescent, Japanese lunisolar, Javanese, Julian, Khmer, Lao, Mongolian, Nanakshahi, Nepal Sambat,
  Revised Julian, Thai lunar, Tibetan, Vietnamese, Zoroastrian.
- **Convert only (2)**: `maya` and `balinese-pawukon` have no add function. Both convert back.

Limits found by the probe:

- Some calendars cover few years. Nepal Sambat answers only from 2025 to 2028, Baháʼí from 2015 to 2204.
- Islamic crescent needs the caller to supply a visibility rule.
- Adding a month can shorten the day (Coptic and Ethiopic have a five-day month), so going back may land
  on an earlier day. That is Temporal's rule, not a fault.

## Counts compared

| Library | Listed | Every variant | Families | Converts both ways | Adds and subtracts |
| --- | --- | --- | --- | --- | --- |
| GMT | 37 | 49 | 32 | 37 | 35 |
| `calendariale` 0.7.0 | **41** | 41 | 26 | 34 | 0 |
| `@naklitechie/calendar-library` 1.0.0 | 26 | 26 | 20 | 23 | 0 |
| `icu` 2.4.0 (ICU4X) | 16 | 16 | 12 | 16 | 16 |
| Native Temporal, Node 26 | 14 | 14 | 11 | 14 | 14 |
| `world-calendars` 1.0.4 | 13 | 13 | 12 | 13 | 13 |
| `@kbwood/world-calendars` 0.10.0 | 12 | 12 | 11 | 12 | 12 |
| `@internationalized/date` 3.12.4 | 12 | 12 | 9 | 12 | 12 |

| Arithmetic only | Listed | Every variant | Families |
| --- | --- | --- | --- |
| GMT | **35** | **43** | **30** (28 strict) |
| `icu` | 16 | 16 | 12 |
| Native Temporal | 14 | 14 | 11 |
| `world-calendars` | 13 | 13 | 12 |

- GMT's Pawukon inverse finds the next or previous matching day, because the cycle has no year.
- `icu` omits `JapaneseExtended`, which it marks deprecated. With it the listed counts are 17.
- The two `world-calendars` rows omit Discworld, which is fiction.

## Candidates

Downloads are npm's figure for the last week and move a lot for small packages.

| Package | Published | Downloads | Licence |
| --- | --- | --- | --- |
| `calendariale` 0.7.0 | 2020-05-02 | 28 | BSD-2-Clause |
| `@naklitechie/calendar-library` 1.0.0 | 2026-04-19 | 19 | MIT |
| `icu` 2.4.0 | 2026-10-22 | 1,826 | Unicode-3.0 |
| `world-calendars` 1.0.4 | 2025-07-11 | 831,827 | MIT |
| `@kbwood/world-calendars` 0.10.0 | 2022-07-09 | 14 | MIT |
| `@anthonymercer/horologium` 0.3.0 | 2026-11-26 | 32 | PolyForm Noncommercial |
| `@calidy/dayjs-calendarsystems` 2.1.1 | 2026-01-25 | 774 | CC BY-NC 4.0 or commercial |
| `react-date-object` 2.1.9 | 2024-07-08 | 173,335 | MIT |
| `calendrical-javascript` 9.3.4 | 2026-12-15 | 160 | MIT |
| `@iterumarchive/neo-calendar-full` 0.1.1 | 2026-04-02 | 4 | MIT |

### calendariale (probed)

- Calendars: Akan day names, Armenian, Aztec Tonalpohualli and Xihuitl, Babylonian, Baháʼí (2),
  Balinese Pawukon, Chinese, Chinese day names, Coptic, Egyptian, Ethiopic, French (2), Hebrew (2),
  Hindu lunar (3), Hindu solar (3), Icelandic, Islamic (3), Julian, Korean, Maya (3), Olympiad,
  Persian (2), Roman, Samaritan, Symmetry010, Symmetry454, Tibetan, Yerm.
- Seven have no way back: Akan, Tonalpohualli, Xihuitl, Pawukon, Chinese day names, Haab, Tzolkin.
  Olympiad names a year, not a day.
- Most round trips were exact. Symmetry010, Symmetry454, Yerm and Babylonian threw on some of their own
  dates. The probe passed wrong arguments for Baháʼí, French Revolutionary and Olympiad, so
  their round trips are **not verified**.
- No calendar has add or subtract. Its GitHub source, 0.8.0, is unpublished and lists 43.

### Probe results for the nine packages

The other four, `world-calendars`, `@kbwood/world-calendars`, `icu` and `@naklitechie`, are in the
counts table. Every calendar counted there passed on all 8 dates.

| Package | Converts back | Adds and subtracts |
| --- | --- | --- |
| `horologium` | 9 of 15 | none |
| `neo-calendar-full` | 10 | about 7 |
| `react-date-object` | 4 | 4 |
| `pasoonate` | 3 | 3 |
| `@calidy/dayjs-calendarsystems` | 3 | 2 |

- **`@naklitechie`**: Haab and Tzolkin only repeat, and Kali Yuga gives only a year.
- **`horologium`**: Babylonian, Chinese, Attic, Olympiad, Tzolkin and Haab go one way.
- **`neo-calendar-full`**: its 10 include Unix time and Before Present. Julian, Coptic, Ethiopian,
  Islamic, Persian, French Republican and Holocene add correctly. Subtract was not called.
  Coptic converted back on 5 of 8 dates.
- **`react-date-object`**: Arabic, Indian, Julian, Persian. **`pasoonate`**: Jalali, Islamic, Shia.
- **`@calidy`**: only Amazigh, Hebrew and Persian converted back on all 8 dates, and only through its class
  methods. Amazigh and Persian added correctly.

### Others

- **Single-calendar packages** exist for many systems, for example `date-chinese`,
  `date-bengali-revised`, `@hnw/date-tibetan`, `tibetan-calendar-temporal`, `myanmar-calendar`,
  `jalaali-js`, `@hebcal/core`. Someone who combines them can cover much of GMT's list.
- **The Library of Time** (`CodapopKSP/LibraryOfTime`): a website whose README counts 148 entries,
  including clocks and eras. Its source holds more calendars than GMT, `calendariale` or any package
  found. It is not on npm and no licence was found. This is why a claim must say "library" or "package".

### Native Temporal, Intl and polyfills

- **Native `Temporal`** (probed): 14 ids convert both ways and add a month. It rejects `islamic` and
  `islamic-rgsa`.
- **`Intl.DateTimeFormat`** (probed): 18 ids, 16 besides Gregorian and ISO. It only prints.
- **Polyfills** (source read): `temporal-polyfill` 1.0.9 and `@js-temporal/polyfill` 0.5.1 name the same 14
  plus older Islamic aliases. `temporal-polyfill-lite` 1.0.3 needs its full bundle.
  `@formatjs/temporal` 2.0.5 states 16, which is the 14 plus Gregorian and ISO.

## The six measured libraries

`library-measurements.json` (measured 2026-12-22) matches npm's current version for
`@internationalized/date` 3.12.4, Luxon 3.7.2, date-fns 4.4.0, Moment 2.31.0 and Day.js 1.11.23. Those five
were not re-run. Spacetime moved from 7.17.1 to 7.20.0 and was probed: it still has no calendar
conversion or arithmetic, only an era label. Its row can move to 7.20.0 for calendars; its test count
was not measured again.

## Calendars others have and GMT lacks

- **Historical**: French Republican (2 rules), Babylonian, Egyptian, Samaritan, Roman, Byzantine, Greek
  and Olympiad, Aztec (2), Icelandic, Old Hindu lunar and solar, Kali Yuga, observational Hebrew.
- **In use today**: Amazigh, Akan day names, Bhutanese, Balinese Saka, arithmetic Persian.
- **Proposed or invented**: Symmetry454, Symmetry010, International Fixed, Holocene, Milesian,
  Discordian, Goddess, Yerm, Darian (Mars), Discworld.

## Verdict

The sentence asked about: "The most tested date and time library for JavaScript, with date arithmetic in
more calendars than any other we found."

- **Second half: supported** under every count. Listed 35 against 16, variants 43 against 16, families 30
  (28 strict) against 12. ICU4X is next each time.
- **First half: not proven as worded.** GMT has 95,022 tests against 8,910 for the next measured library,
  Spacetime. Only six libraries were measured. The Temporal polyfills, ICU4X and `calendariale` were not,
  and "we found" does not reach back to "most tested".
- **Wording the evidence covers**: "More tests than any date library we measured, with date arithmetic
  in more calendars than any other we found."

**Also supported**: "Date arithmetic in 35 calendar systems, more than any other JavaScript library we
found", and "37 calendar systems besides Gregorian".

**Supported only with the rule stated beside it**

- "More calendar families than any other package we found": 32 against 26.
- "Converts both ways in more calendars": 37 against 34. One release could reverse it.

**Not supported**

- "More calendar systems than any other JavaScript library." `calendariale` lists 41.
- "The most calendars in JavaScript." The Library of Time has more.

A package this survey missed, or `calendariale` gaining arithmetic, would break the arithmetic claim. Keep
"we found" and a survey date with it, and search again when the wording changes.
