# CORE-117 — Core: Chinese and Korean (dangi) calendar dates that match Temporal on every machine

**Scope:** GMT computes `chinese` and `dangi` dates itself, the way native Temporal does, so
they give the same answer on every machine, and both join `CalendarSystem`.

## Gap

temporal-polyfill reads `chinese` and `dangi` dates from the host's `Intl` on purpose
(fullcalendar/temporal-polyfill#128, closed as intended; our fix
fullcalendar/temporal-polyfill#132 will not be merged). On Node 26 (ICU 78.3), 3 of the 201
Chinese New Years from 1900 to 2100 are a day off from native Temporal, among them 1954 and
2030. GMT refuses both calendars today.

## Scope

- **Owner-approved exception** to the no-own-CLDR/ICU-tables rule and to the frozen runtime
  workarounds, for these two calendars only: port #132's computation, ICU4X's year tables for
  1900 to 2102 and its formula outside them. The polyfill still handles every other calendar.
- `chinese` and `dangi` join `CalendarSystem`. `convertDateToCalendar`, the calendar field
  functions, date arithmetic and formatting all give the same answer on every machine, and
  formatted text agrees with the fields.
- A weekly canary compares GMT's `chinese` and `dangi` dates with native Temporal; a
  difference opens the canary issue.

## What gmt provides (do not re-implement)

- The calendar field functions (`parse*FromCalendarDate`, `buildCalendarDateFrom*`)
- `convertDateToCalendar` and the `CalendarSystem` type

## Verification

- The Dox Lunar New Year Finder's whole-slider check shows GMT matching the browser's built-in Temporal for `chinese` and `dangi`, in both directions, on a browser that has one.
- The same tests pass on Node and in every browser engine.
- `pnpm run validate` stays green.
