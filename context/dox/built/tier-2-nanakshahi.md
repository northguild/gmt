# Tier 2: Nanakshahi and leap-day tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical tools: [tier-2-calendrical.md](tier-2-calendrical.md).

Two tools for the Nanakshahi calendar of 2003: Printed Nanakshahi Date Check (does this calendar give this printed pair) and Nanakshahi Dates Across Years (the weekday of one Nanakshahi day over eight years, and one to four years on). Where 29 February Goes belongs to no calendar: it fixes one leap year and compares calendars. The calendar is also a `solarMonth` row in the registry, so the Converter and the Bench show it.

## Rules

- **One calendar, one sentence about the other.** The other calendar is only ever: "Another calendar has been published under the same name since 2010. Its months start on other days, so its dates differ. No tool here computes it." No tool shows, estimates or hints at one of its dates.
- **No verdict.** A pair the calendar does not give reads "The Nanakshahi calendar of 2003 does not give this pair." No text says which calendar a paper follows, or that a paper is wrong. No calendar is called right, correct, official, authentic, original or recommended. The dates of its official use are a fact and stand in the guide only.
- **No organisation or author is named** on a page, widget, preset, chat text or the guide. `lib/nanakshahi-words.test.ts` reads the files.
- **Observances.** Presets hold only observances with a fixed Nanakshahi date: New Year Day, every Parkash entry and both Shaheedi entries that name a Guru, with the names as the linked list prints them. An observance on a lunar date is left out.
- **The library answers; the site draws.** No month length, leap rule or year offset on the site; `1468` appears nowhere in `apps/dox/src`.
- **Dates before 1999, year 0 and negative years are computed** like any other, and the page says so once.
- **Month names are Dox data** (`data/nanakshahi-calendar.ts`). A slot reads `M12 Phagun`; a printed call holds `"M12"`.
- **No Nanakshahi lane in When Each Solar Month Begins.** Its months start on the same dates every year.

## Where 29 February Goes

- **Which calendars.** Every registry row of kind `gregoryMonth`, `fixedMonth` or `solarMonth`, in registry order, then each Bangla rule. It is a rule, not a list: a new solar calendar appears from its registry row. Calendars whose months follow the Moon are left out, because their dates move every year. No lane is a default or a reference.
- **What a day is.** `same`, `different` or `none` against the same ISO month and day a year before, found with `addDate`; 29 February is `leap`, with nothing to compare. The sentences are chosen from the facts and hold for any pattern of days.
- **Common years** keep the last leap year's lanes, drawn quieter, and say so. The leap year is found through the library (`leapYearAtOrBefore` in `lib/year-input.ts`).
- **29 February sits in the lane's second row** (`under` on `monthLane`), or it covers the Baháʼí `M18L` label.

## Shared blocks

The printed check and the dates-across-years tool are bindings of the two shared cores that [tier-2-bangla.md](tier-2-bangla.md#shared-blocks) lists. A second fixed-month calendar adds a data file, a loader, a reader, one binding per core, presets, a page and registry rows, and edits no shared file.
