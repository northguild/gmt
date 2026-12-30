# Tier 2: Javanese calendar tools

Part of [built/index.md](index.md). Tool rules: [tier-2-tools.md](tier-2-tools.md). The calendrical tools: [tier-2-calendrical.md](tier-2-calendrical.md).

The shared blocks of the tools for `calendrical/javanese`, the calendar of Sultan Agung. The calendar-systems guide has its section.

## Rules

- **Two counts, neither the default.** Every calendar call names a kurup. A tool that shows both writes Asapon first. A weton, the weekday with the five-day pasaran, is the same in both and takes no kurup.
- **Not in the registry.** The kurup is a required argument, so there is no `CALENDRICAL_CALENDARS` row; `CALENDRICAL_OUTSIDE_REGISTRY` lists the module.
- **The library does the calendar.** No month length, leap year or range is worked out on the site.
- **Three kinds of answer.** Text `isValidDate` refuses is NO SIGNAL, in amber. A count with no date says "no date", muted, and is a correct answer, beside the other count's date or in both. Every other answer is a date.
- **Announced starts.** The site holds no announced date and names nobody who announced one. It never fills the announced-start field, except in a preset shown as an example to try.
- **Who uses each count** is said in the words of `KURUP_USERS` and `RULE_NOTE`, or a shortening of them, with nothing added. No count is called correct, official or the only one a place uses, and no source is presented as the government's dates. No day is called lucky or auspicious, and no number (neptu) is given to it.
- **The notes.** `SUNSET_NOTE` is on every page, `RULE_NOTE` on every page that reads a kurup: "These dates follow the calendar's fixed rule. A palace can hold a feast on another day, and the Mangkunegaran palace of Surakarta can differ: its eve of 1 Sura was a day earlier in 2023, and on the same day in 2022, 2024 and 2025. One source says the palaces changed some month lengths around each Dal year, the fifth year of the windu; these dates do not. Two dates printed in 1937 and 1940 are a day behind the Asapon rule." `lib/javanese-words.test.ts` holds the words and takes in each tool's page when it exists.

## Page order

The choice, then the answer (plates first, then one picture), then any list, then the calls. The intro says what question the page answers, explains kurup, windu, weton and pasaran once, and says what to do; function names belong to "In code".

## Shared blocks

| Block | Home | What it holds |
| --- | --- | --- |
| Loader | `lib/javanese-lib.ts` | `loadJavaneseLib`: the eight Javanese calls and the day functions |
| Reader | `lib/javanese-reader.ts` | `KURUPS`, `readEach`, `buildDay`, `readWeton`, `findOnOrAfter`, `findOnOrBefore`, `readersJavaneseYear`, `javaneseDateText`, `wetonText` |
| Facts | `data/javanese-names.ts` | `MONTHS`, `WINDU`, `PASARAN`, `KURUP_NAMES`, `KURUP_USERS` with its links, the three notes |
| Ranges | `data/calendar-ranges.ts` | `KURUP_RANGE`, each count's first and last Javanese year |
| Count identity | `widgets/families/javanese/count-identity.ts` | `COUNT_IDENTITY` (Asapon series 1 solid, Aboge series 2 hatch, Islamic rule series 3 dotted), `countKey`, `countSwatch`, `countMark` (filled where a month begins, plain otherwise); a count is always named beside its colour |
| Plates | `widgets/families/javanese/kurup-plates.ts` | `countPlate`: a large `signalPlates` plate in a count's identity, `muted` for "no date". Its sheet: `pair`, two plates side by side, and `line` |
| Month title row | `widgets/families/calendrical/month-stepper.ts` | `monthTitleRow`: the month's title between "Previous month" and "Next month"; the month page under it takes `titled: false` |
| Tool links | `widgets/families/javanese/javanese-links.ts` | `javaneseLinks(slug)`: the other three tools, one order |
| Day controls | `lib/dated-day-inputs.ts`, `lib/dated-day-mount.ts` | Preset and stepper; `unit: "day"` and no slider where the picture picks the day (`wireDatedControls`) |
| Month rows, picked panel | `widgets/families/calendrical/` | Shared with the crescent and Pawukon tools |
| Judging a typed month start | `lib/crescent-announced-start.ts` | `judge`, `dateError`, `DATE_ERRORS` |

`variantReader`'s `line`, `lines` and `standingsOf` are written for three variants, and these tools do not use them. A crescent tool that opens on an example other than the first passes its id to `criterionArgs`, `isOwnCriterion` and `criterionKeys`.

## The four tools

- **Javanese Month Starts** (`/tools/javanese-month-starts/`, `read_javanese_month_starts`): the
  first day of each month of a Javanese year by Asapon, Aboge and a crescent rule, and what a typed
  start of one Islamic month moves. The controls are the year; the rule and the announced start sit
  in "More options", which opens when a preset or a link uses them. The answer is three plates for
  the month shown, then a row for each month with a mark for each first day, one line for each
  count, and the days they are apart (`lib/javanese-month-starts-picture.ts`).
  `lib/javanese-month-starts.ts` reads them (`-read.ts` the three counts), `-text.ts` holds the words
  the page tool shares, and `lib/crescent-announced-start.ts` judges the typed date. Holds:
  `scripts/javanese-month-starts-holds.browser.test.ts`.
- **The Eight-Year Windu** (`/tools/eight-year-windu/`, `read_javanese_windu`): the eight years of the windu a Javanese year stands in, the weton each begins on in Asapon and in Aboge, and their months. Both counts are drawn from the start, and the year is the only choice. The month lengths are a table of the eight years by twelve months for each count (`lib/eight-year-windu-lengths.ts`): a cell is filled at 30 days and outlined at 29, in its count's series colour, so colour names a count and fill names a length. The shown year's month tables follow, one for each count. `lib/eight-year-windu.ts` reads each year once. Holds: `scripts/eight-year-windu-holds.browser.test.ts`.
- **Weton Wheel** (`/tools/weton-wheel/`, `find_weton_dates`): the weton of a birth date or a chosen pair (whichever the reader set last; a birth's weton shows in the two menus), the dates with it on both sides of a search date, a ring and a month over one round, side by side where there is room, and the next returns. The birth and search dates have day steppers (`monthStepper` with `names`); the title row's buttons move one return (`monthTitleRow` with `labels`). Purple is the reader's weton, hatched blue the weekday, dotted green the pasaran, each named in the key or under the ring. The first return says how many days off it is. `lib/weton-wheel.ts` reads them; `lib/next-returns.ts` (`returnsFrom`) walks the returns, as Balinese Birthday does; a birth is never its own return. Holds: `scripts/weton-wheel-holds.browser.test.ts`.
- **One Day, Two Kurup** (`/tools/one-day-two-kurup/`, `compare_javanese_counts`): one ISO day read in Asapon and in Aboge, with the weton they share, and a civil month with each day's number in both counts, the first day of a Javanese month filled. A day arrow by the field moves a day, the buttons on the month's title row (`monthTitleRow`) move a month, and a pressed day is picked. Only a day that begins a Javanese month is filled; the key says Asapon is the upper number and Aboge the lower. A plate with no date gives its count's range in its own line. `lib/one-day-two-kurup.ts` reads the day (`dayOf`) and the month (`monthOf`, `spansOf`). Holds: `scripts/one-day-two-kurup-holds.browser.test.ts`.
