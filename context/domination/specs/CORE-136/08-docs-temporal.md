# Slice 8: docs of the Temporal calendars

Findings B-F6, B-F9, B-F10, C-F15. Paths are under `packages/gmt/`. **After** 5 and 7 (same files). Text only: no result changes.
JSDoc follows [jsdoc-standards.md](../../../jsdoc-standards.md). Every `@example` must be run by the example tests or by hand.

## B-F6: `formatDate` and annotated strings

`formatDate` and `formatDateToParts` give `""` for `"2024-03-20[u-ca=hebrew]"`, the form `convertDateToCalendar` writes, and nothing says what to do instead.
The behaviour is right: the calendar a text is written in belongs to the locale tag, and one argument must not contradict the other (GMT rule).

`src/plain/format/{formatDate,formatDateToParts}.ts`, one bullet: "Takes a bare ISO date. To write it in another calendar, name the calendar in the locale; a
`[u-ca=…]` annotation on the value gives `""`." (`[]` for the parts function; check.) Examples:

- `formatDate("2024-03-20", "en-u-ca-hebrew", { dateStyle: "long" }) // "10 Adar II 5784"`
- `formatDate("2024-03-20[u-ca=hebrew]", "en", …) // ""`

To drop the annotation first: `convertDateToCalendar(value, "iso8601")`. Do not point to `formatCalendar`; it is another function. Add one test row for each of the two
functions if the annotated case has none.

## B-F9: complete lists

- `src/plain/convert/convertDateToCalendar.ts:31`: the id list gains `"chinese"` and `"dangi"`. Read the list against `src/types/calendar-system.ts` line by line; better, link the type
  (`{@link CalendarSystem}`) and drop the typed-out list.
- `src/types/holiday-rule.ts`, `calendarFixed` `monthCode`: `M01` to `M12`; `M13` (coptic, ethiopic, ethioaa); `M05L` (hebrew); `M01L` to `M12L` (chinese, dangi). Source:
  [Intl Era and Month Code, `IsValidMonthCodeForCalendar`](https://tc39.es/proposal-intl-era-monthcode/#IsValidMonthCodeForCalendar).
- Grep the same two lists elsewhere: `grep -rn "M05L" src skills README.md`. Fix each that claims to be complete.

## B-F10: ranges

The proposal ([Table 1](https://tc39.es/proposal-intl-era-monthcode/#sec-ecma402-calendar-types)) gives a span of reliable years for four calendars. GMT documents one.

| Calendar | Years |
| --- | --- |
| `chinese` | 1900 to 2100 |
| `dangi` | 1900 to 2050 |
| `islamic-umalqura` | 1300 to 1600 AH |
| `persian` | 1206 to 1498 AP |

Put one table in the `CalendarSystem` type doc (`src/types/calendar-system.ts`) with the sentence "Outside these years a date is computed by an approximation, and it can differ from an almanac
or between hosts." Verify the sentence per calendar before writing it: `chinese` and `dangi` come from GMT's own astronomy, so state what its engine does past the range (read `src/internal/lunisolar/`), and do not say "between hosts" of them.
One line each in `convertDateToCalendar` and `buildCalendarDate*` JSDoc links the type. Add the table to the Intent skill page that lists the calendars (`grep -rln "umalqura" skills`). Dox copies these numbers.

## C-F15: neutral example names

`src/calendar/rules/buildBusinessCalendar.ts:47` calls 1 May "Spring day" and 25 and 26 December "Winter day" and "Day after winter day". They are winter and spring only in the north. Use what the
rule says: "1 May", "25 December", "26 December"; "Good Friday"-type rows stay as "Two days before Easter". Test lines 136 and 137 follow. The
same example gains `computus: "gregory"` in slice 4; keep its result line equal to the run. `grep -rniE "(spring|winter|summer) day" src skills README.md` for others.

## package.json

`description`: "Date and time library for JavaScript and TypeScript, built on TC39 Temporal: time zones, DST, calendars, business days, ISO 8601 strings in and out. Never throws." (Dox
reads this for the site description.) Grep for the old sentence in the repo's own metadata, but leave `apps/dox` to the Dox spec.

## Done when

- `rg "Spring day|Winter day"` is empty; every changed example is run; no source line under `src/` changed apart from comments and the example names.
