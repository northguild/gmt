# Tier 2: Balinese Pawukon tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical tools: [tier-2-calendrical.md](tier-2-calendrical.md).

Four tools for the Balinese Pawukon: Pawukon Cycle Map (the days of a 210-day cycle that two week days share, on a grid of weeks), Galungan Across the Years (the dates of one wuku and day over eight years), Ten Weeks Side by Side (a date's place in all ten week lengths, over two wuku) and Balinese Birthday (when a date of birth comes round again). The calendar-systems guide links all four, and they link each other.

## Rules

- **The library reads every date.** No modulo, epoch or cycle length is worked out on the site. A span of days is walked with `addDate` and `subtractDate`, and the printed call is the call made.
- **Names are Dox data** (`data/pawukon-names.ts`), with no value import from the library. The library returns numbers. `SPELLING_NOTE` says where the spellings come from.
- **The sunrise rule is stated once a page** (`SUNRISE_NOTE`, in the tool footer). Balinese Birthday also takes it as a switch, "Born before sunrise", and says which date it read. No source found ties the otonan to sunrise, so the page never says how families date a birth before sunrise.
- **Two kinds of missing answer.** Typed text the library refuses is NO SIGNAL, in amber. A date past the end of the library's range, or one a tool has no row for, says so in words and is a correct answer.
- **Typed values pass as typed.** Nothing is trimmed, padded or repaired.
- **A date of birth stays in the link and the browser.**

## Shared blocks

| Block | Home | What it holds |
| --- | --- | --- |
| Loader | `lib/pawukon-lib.ts` | `loadPawukonLib`: the three Pawukon calls and the date calls the tools use |
| Reader | `lib/pawukon-reader.ts` | `readPawukonDay`, `findOnOrAfter`, `findOnOrBefore` with the printed call, `dayText` |
| Facts | `data/pawukon-names.ts` | Wuku, weekday and week names, `weekNames`, `CYCLE_CELLS`, the two notes |
| Day plates | `widgets/families/pawukon/day-plates.ts` | Day of week, wuku and day of cycle, with the text for a missing value |
| Picked panel | `widgets/families/calendrical/picked-panel.ts` | A calendar beside a panel: a step each way, two lines on the picked date, and a body |

A further Pawukon tool starts from these.

## The tools

**Cycle Map** takes a date and up to two days of two weeks. Its grid is the 30 wuku of the date's cycle by the seven weekdays, with the matching days filled and the shown day ringed. Previous and next match move the date. Two days that never fall together say so.

**Galungan Across the Years** takes a wuku, a weekday and a first year. Its calendar is eight years by twelve months with a button for each date, beside a month page for the picked one. The plates give the next date from today and the years that hold two.

**Ten Weeks** takes a date. One grid holds the date's wuku and the one before, a row for each week length, with a cell spanning a run of one number; the column buttons pick a date. A panel beside it gives the ten values and the lines that say why a number is held.

**Birthday** takes a date of birth. It gives the birth day's plates and two lists: the next returns of the Pawukon day, and the calendar birthdays, where 29 February falls on 28 February in a common year. The birth itself is never a return.

Each tool has a holds test. None has lanes or tabs.
