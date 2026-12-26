# Tier 2: India and Nepal calendar tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical tools: [tier-2-calendrical.md](tier-2-calendrical.md).

Four tools for the Hindu lunisolar, Hindu solar, Bikram Sambat and Nepal Sambat calendars: One Day, Three Month Names (one ISO day in the three lunisolar reckonings, and each built back), Bikram Sambat Date Check (a date from either side, how sure its year is, and the month lengths of the year), When Each Solar Month Begins (month starts in the four Hindu solar rules and Bikram Sambat) and India and Nepal, Day by Day (the civil days on which India's lunar day and Nepal Sambat's differ). Bikram Sambat is also a row of the calendrical registry. The calendar-systems guide covers all four calendars in its own section, which ends with links to the four tools.

## Rules

- **No tool picks a reckoning or a rule.** Every read of a lunisolar or solar date shows all of them. India and Nepal, Day by Day reads India in one reckoning, because the other two print the same half and day.
- **The library answers; the site draws.** No month length, month start or date arithmetic on the site. A month start is a day the library reads as day 1: every day of the year is read, and no start is worked out from a length. The printed call is the call made.
- **A prediction says so in words.** `data/nepal-evidence.ts` is the only home of what is confirmed and what is predicted. The tools and the guide read it, and page text that names the first predicted day is tested against `NEPAL_LAST_PUBLISHED`. Do not shorten or strengthen a claim about how sure a span of years is.
- **Words.** No calendar is called wrong or corrected, no body or person is named, and on-screen text never calls the library "GMT". `lib/south-asian-words.test.ts` reads the files.
- **Month names are Dox data** (`data/hindu-calendars.ts`, `data/nepal-calendars.ts`), read through `lib/month-names.ts`. Neither data file has a value import from the library.
- **A day differs when the half or the lunar day differs.** A repeated day alone is no difference, and month codes are never compared: each calendar numbers its months from its own new year.
- **Typed values pass as typed.** Text the library refuses is NO SIGNAL; a date outside a calendar's range is a plain answer. In the Date Check the side edited last is the source, and that field is never rewritten.
- **Only Bikram Sambat is in the registry.** `CALENDRICAL_OUTSIDE_REGISTRY` says why the other three are not, so the Converter and the Bench do not take them.

## Shared blocks

| Block | Home | What it holds |
| --- | --- | --- |
| Loader | `lib/day-lib.ts` | `loadDayLib` and `WidgetLoadError`; each tool's `*-lib.ts` adds the calendar functions it calls |
| One-day mount | `lib/dated-day-mount.ts`, `lib/dated-day-inputs.ts` | Preset menu, date stepper, day slider and paged chart for a tool that reads one day |
| Presets | `lib/dated-presets.ts` | Presets whose whole state is one ISO day, kept as given |
| Lunisolar reading | `lib/lunisolar-reading.ts` | One shape for a day of either lunisolar calendar |
| Lunar-day rail | `lib/lunar-day-rail.ts` | One calendar's lunar days over civil days, skipped numbers included |
| Month names | `lib/month-names.ts` | Every list of month names in the site is read through it |
| Published limit | `lib/published-limit.ts` | Which years rest on a published source, for any calendar |
| Date fields | `widgets/families/calendrical/calendar-date-fields.ts` | Year slot, month select and typed day, with their read and paint |
| Threads | `widgets/families/calendrical/day-threads.ts` | Two rails joined by threads; optional third rail `below` and `marked` feet |

## The tools

**One Day, Three Month Names** keeps a window of days either side of the date last set by anything but the slider, so dragging does not move the window.

**Date Check** takes a Bikram Sambat date or an ISO date and fills the other side.

**Solar Month Begins** keeps the days it has read, so a date in the same year reads nothing twice.

**India and Nepal** steps by Nepal Sambat months, within its range. Its overview reads every day of that range in slices that the mount signal aborts.
