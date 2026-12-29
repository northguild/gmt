# Tier 2: Japanese lunisolar and rokuyō tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical registry tools: [tier-2-calendrical.md](tier-2-calendrical.md).

Three tools for the Japanese lunisolar calendar: Rokuyō Calendar (a month with the name of every day), Winter 2033 Split (one day under every resolution, and the only tool that builds a date from a lunar date) and Rokuyō Day Finder (the days of a year that have one name). The calendar-systems guide links all three.

## Rules

- **Not in the registry.** `calendrical/japanese-lunisolar` is not a `CALENDRICAL_CALENDARS` row, because the registry adapters have no place for a required `resolution`. The Calendrical Converter, the Bench, Lunar Calendars Compared and the Lunar Wall Calendar do not read it.
- **No tool picks a resolution.** No tool has a resolution control, default, preset or argument. Every read asks all the resolutions. Where they agree, one answer is shown; where they differ, every distinct answer is shown with the resolutions that give it, the word "differs" and a hatch or a half fill.
- **The library answers; the site draws.** No tool holds a `mod 6`, a month table or a cycle rule. The printed call is the call made. `null` or `""` decides what is outside the range; `JAPANESE_RANGE` only bounds a slider or a year field.
- **Written names are Dox data.** The library returns a rokuyō code and no display name. `data/rokuyo-names.ts` holds the written forms, shown beside the code and never inside a printed call. This is a named exception to the ordinals-only rule of the [Maya tools](tier-2-maya.md). `rokuyoText` (`widgets/families/japanese/rokuyo-text.ts`) is the one way to write a name, with `lang="ja"` and the `--gmt-font-ja` system font stack.
- **The narrow cell shows the written name alone.** `rokuyoText(code, { writtenOnly: "narrow" })` hides the code from sight while its size container is narrow and keeps it in the accessible name.
- **The names order is the cycle's.** Options, lanes and lists follow the key order of `ROKUYO_NAMES`, the cycle from day 1 of the first month. No name is called lucky or unlucky, ranked or given its own colour. `lib/rokuyo-words.test.ts` reads every page and string of the three tools for this.
- **Three kinds of missing answer.** Text the library refuses is NO SIGNAL, in amber. A real ISO date outside the range reads "no date" in the plates in muted ink, and the line under them says "No date in this calendar."; a slot with room reads `NO_CALENDAR_DATE`. A lunar date a resolution does not have reads "no date".
- **No institution is named.** Each page links the reference page of `JapaneseLunisolarResolution`, where the source is.

## Shared blocks

| Block | Home | What it holds |
| --- | --- | --- |
| Loader | `lib/japanese-lib.ts` | `loadJapaneseLib`: the three library calls and the calendar functions |
| Reader | `lib/japanese-reader.ts` | `RESOLUTIONS`; `rokuyoDay`, the name under each resolution, for a month or a year; `readDay`, the full reading of one day; `callsOf`; `lunarDateText` |
| Facts | `data/japanese-lunisolar.ts` | `RESOLUTION_LABELS`; no value import from the library |
| Range | `data/calendar-ranges.ts` | `JAPANESE_RANGE` |
| Plates | `widgets/families/japanese/resolution-plates.ts` | The reading of the shown day, one plate per resolution: three across from a 34rem container, one across below it. `variantPlates` (`widgets/families/calendrical/variant-plates.ts`) is the shared part |
| Month | `lib/iso-month.ts`, `widgets/families/calendrical/month-stepper.ts` | An ISO month as the library counts it, and the arrows either side of a date; neither names a calendar |

## The tools

Each tool links the other two with `toolLinks`, carrying the date in the permalink.

The Day Finder reads a whole year once and keeps the last year read. A day every resolution gives the name and a day only some give it are counted apart and never added; the grid fills the first solid and the second by half, and the list names the resolutions that give a partial day. Its year grid is a picture, and the month pages below it are where a day is picked. It opens with no day name chosen, and no default or preset supplies one: the reader picks the name.
