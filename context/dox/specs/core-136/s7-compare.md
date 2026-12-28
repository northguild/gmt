# Slice 7: /compare, calendars

Owner's request 4: better information on the other libraries and our calendar support. Paths are under
`apps/dox/src/`. **Waits for** 1, 2, 6 and the last library change.
**Shares** `data/calendar-coverage.ts` and `lib/mdx-jsx.ts` with slice 6.

## 1. Measure again

- `data/library-measurements.json` holds `calendars` per library: `convertAndArithmetic`, `formatOnly`,
  `measuredOn`, `command`, `note`. Re-run each `command` once, with the current version of each library, using
  the existing script. No new script.
- Spacetime 7.20.0 was probed on 28 December 2026 and has no calendar conversion or arithmetic. Its calendar
  entry can name 7.20.0. Its test count was measured on 7.17.1, so do not mix the versions in one row
  unless the count is measured again too.
- Figures stay generated. GMT's own column is read from the code, never from the JSON.

## 2. New section "Calendars" (id `calendars`) on `content/docs/compare.mdx`

After "What each library covers". `lib/library-compare-tables.ts` gains the table id `calendars`; its text
twin comes from the same function, so the `.md` page and the chat get it.

**Lead:** "GMT works in {total} calendar systems besides the Gregorian and does date arithmetic in
{withArithmetic} of them. Of the {n} libraries on this page, the next is {bestOtherName} with {bestOther}."
Then `CalendarLimits`.

**Table A. Calendars that Temporal defines.** One row per Temporal calendar, alphabetical, one column per library.
Cells: "Works in it" (converts and adds), "Writes dates" (format only), or an empty cell read as "No" to a
screen reader. Words or marks with text, never colour alone. GMT's column green, the others slate grey.
At 390px the library names head a stacked list per calendar; the page does not scroll sideways.

**Figure B. Calendars none of the compared libraries has.** Grouped by `region` from `CALENDAR_FACTS`, with the
region names from `data/core-topics.ts`, regions alphabetical, calendars alphabetical inside each. Each
calendar shows its name (linked to its reference page), its range, and "converts only" where true.
Staggered columns of plain lists with a bottom border under each region name. Not a grid of equal cards. The
section head says "in alphabetical order".

This figure holds the range of **every** calendar GMT has, the Temporal ones included, because `CalendarLimits`
sends readers here for them. Give Table A a last column, "Dates GMT gives", for the Temporal rows.

## 3. The wider survey, in words

A short passage, "Beyond these libraries", with the survey's date and versions:

- "We looked at the npm packages we could find that work in several calendars, on 28 December 2026. ICU4X's
  `icu` 2.4.0 does date arithmetic in 16 calendar systems, `world-calendars` 1.0.4 in 13 and
  `@kbwood/world-calendars` 0.10.0 in 12."
- "`calendariale` 0.7.0 converts to more calendars than GMT, 41 by its own list, and has no date arithmetic.
  `@naklitechie/calendar-library` 1.0.0 converts to 26."
- "If you need only conversion, look at these too."

Put the counts in one data list, `data/calendar-survey.ts` (`name`, `version`, `listed`, `bothWays`,
`arithmetic`, `checkedOn`), so the hero claim in slice 8 can be tested against it. Say what one calendar
means in the count, from the survey file: variants of one calendar counted once or apart, the same way for
every row. This list is a dated survey, not one of the generated comparison figures; label it so.

Keep the tone even: name what another library does better. No filing and no contact with any of them.

## 4. The existing calendar row

`calendarCoversLine()` prints inside "covers". Shorten it to the counts and link `#calendars`. The "covers"
notes say which libraries were compared by capability; leave that as it is.

## Tests

- `library-compare-tables.test.ts`: Table A has one row per Temporal calendar and one column per library plus GMT;
  cells match the JSON; every GMT calendar appears once across Table A and Figure B; order is alphabetical.
- `calendar-survey` test: every row's `arithmetic` is below GMT's `withArithmetic`. The hero claim depends on
  this. If it fails, the claim is false, so change the claim and not the test.
- The `.md` twin of /compare holds both tables and the limits.
- `calendar-coverage-charts.test.ts` updated for the arithmetic count.

## Acceptance

- [ ] Every calendar count on the page has its limits in the same section.
- [ ] No claim says "any library" without "we found" or "on this page", and the date.
- [ ] The table is readable at 390px with no sideways page scroll (seen in slice 8).
- [ ] Duplication pass: `/ui-standards` clean; `dox-tester` greps for a second table renderer and for calendar
      names or ranges typed in `compare.mdx`.
