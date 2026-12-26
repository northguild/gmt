# Tier 2: Zoroastrian calendar tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical tools: [tier-2-calendrical.md](tier-2-calendrical.md).

Three tools for the Shahenshahi, Kadmi and Fasli calendars: The Days Before New Year (each calendar's new year and Gatha days in one ISO year), One Festival, Three Dates (where a month and day falls, over 1800 to 2200) and Birthday by Sunrise (the day a birth belongs to and eight of its birthdays). The calendar-systems guide links all three, and they link each other.

## Rules

- **No tool picks a calendar.** No calendar control, default, preset or argument. Every read asks all of `VARIANTS` and shows them in that order: Shahenshahi, Kadmi, Fasli. No text calls one right, official or recommended.
- **The library answers; the site draws.** No month length, leap test, year offset or count of Gatha days on the site: the Gatha days are the days the library reads in the calendar's last month code. The printed call is the call made (`test/rerun-call.ts` runs it again).
- **Three kinds of missing answer.** Typed text the library refuses is NO SIGNAL, in amber. A day a calendar does not have in that year reads "no date", muted, and is a correct answer. An empty field asks for the value in a sentence.
- **Dates before `FASLI_FROM` under Fasli are projected back**, and the page says so (`projectionLine`).
- **A day begins at sunrise by tradition.** Say "by tradition", never "always". No time of sunrise is worked out: the reader says which side of it a birth fell, and the tool subtracts one day with `subtractDate`.
- **Words.** "Fasli" is written only of this calendar. No page calls the library "GMT", and no page text names a body, a law or a person.
- **Names are Dox data** (`data/zoroastrian-calendar.ts`), the Parsi forms of one source, not mixed with other lists. `lib/zoroastrian-words.test.ts` reads the files.
- **Boxes hold still** while a slider moves: every value reserves its widest text.
- **Not in the registry, the Converter or the Bench.** Every call takes a required calendar, which the registry adapters have no place for.

## Shared blocks

| Block | Home | What it holds |
| --- | --- | --- |
| Loader | `lib/zoroastrian-lib.ts` | `loadZoroastrianLib` |
| Reader | `lib/zoroastrian-reader.ts` | `VARIANTS`, `readDay`, `buildDay`, `addYears`, `diffInYears`, `datesInIsoYear`, `zoroastrianDateText` |
| Variant reader | `lib/variant-reader.ts` | Asks every variant of a computed calendar and builds the printed call; `add` and `diff` are optional bindings that return the answer with its call. Bangla binds it too |
| Facts | `data/zoroastrian-calendar.ts` | Calendar names and marks, months, Gatha days, festivals, `FASLI_FROM`; no value import from the library |
| Plates | `widgets/families/zoroastrian/variant-plates.ts` | `zoroastrianPlates` and `isoPlates`: `variantPlates` bound to the three calendars |
| Date lines | `widgets/families/calendrical/date-lines.ts` | Where a date falls in each year, a line per source; geometry in `lib/date-lines-geometry.ts`. No calendar in it |
| Year and date lanes | `widgets/families/calendrical/year-date-lanes.ts` | A lane and a table per variant over a run of years. Bangla Anniversary Dates uses it |
| Overflow choices | `lib/overflow-choices.ts` | What a day missing in the target year gives, and its two choices |
| Line chart | `widgets/families/line-chart/` | End labels, year axis and key for every line chart: `date-lines` and the timescale `drift-lanes` |
| Keep apart | `lib/keep-apart.ts` | Moves end labels apart so none meet |

A timeline value or tick marked `fixed` is never thinned by the label fitter. Use it for a label the figure cannot do without, and only where the fixed labels cannot meet each other.

## The tools

**The Days Before New Year** starts from an ISO year and finds each calendar's new year by reading the days of the year.

**One Festival, Three Dates** starts from a month and day. Its chart draws one line per calendar; a line that passes the start of an ISO year is cut there, never drawn across, and the values are in the tables.

**Birthday by Sunrise** starts from an ISO date of birth and a side of sunrise. It alone calls `addDateInZoroastrianCalendar` and `diffDateAsDurationInZoroastrianCalendar`, each calendar from its own birth date. Its figure is a sketch with no clock times: only the mark and the run that holds it move with the choice.
