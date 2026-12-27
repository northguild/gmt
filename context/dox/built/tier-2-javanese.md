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
- **The notes.** `SUNSET_NOTE` is on every page, `RULE_NOTE` on every page that reads a kurup: "These dates follow the calendar's fixed rule. A palace can hold a feast on another day, and the Mangkunegaran court can differ by a day. Aboge dates before 24 March 1936 are not palace dates. One source says the palaces changed some month lengths around each Dal year, the fifth year of the windu; these dates do not. Two dates printed in 1937 and 1940 are a day behind the Asapon rule." `lib/javanese-words.test.ts` holds the words and takes in each tool's page when it exists.

## Shared blocks

| Block | Home | What it holds |
| --- | --- | --- |
| Loader | `lib/javanese-lib.ts` | `loadJavaneseLib`: the eight Javanese calls and the day functions |
| Reader | `lib/javanese-reader.ts` | `KURUPS`, `readEach`, `buildDay`, `readWeton`, `findOnOrAfter`, `findOnOrBefore`, `readersJavaneseYear`, `javaneseDateText`, `wetonText` |
| Facts | `data/javanese-names.ts` | `MONTHS`, `WINDU`, `PASARAN`, `KURUP_NAMES`, `KURUP_RANGE`, `KURUP_USERS` with its links, the three notes |
| Plates | `widgets/families/javanese/kurup-plates.ts` | `javanesePlates`: Asapon and Aboge from `variantPlates`; `answered` takes a value or `null` for each |
| Month rows, picked panel | `widgets/families/calendrical/` | Shared with the crescent and Pawukon tools |
| Judging a typed month start | `lib/crescent-announced-start.ts` | `judge`, `dateError`, `DATE_ERRORS` |

`variantReader`'s `line`, `lines` and `standingsOf` are written for three variants, and these tools do not use them. A crescent tool that opens on an example other than the first passes its id to `criterionArgs`, `isOwnCriterion` and `criterionKeys`.

## The four tools

- **Javanese Month Starts** (`/tools/javanese-month-starts/`, `read_javanese_month_starts`): the first day of each month of a Javanese year by Asapon, Aboge and a crescent rule, and what a typed start of one Islamic month moves. `lib/javanese-month-starts.ts` reads them (`-read.ts` the three rows), `-text.ts` holds the words the page tool shares, and `lib/crescent-announced-start.ts` judges the typed date. Holds: `scripts/javanese-month-starts-holds.browser.test.ts`.
- **The Eight-Year Windu** (`/tools/eight-year-windu/`, `read_javanese_windu`): the eight years of the windu a Javanese year stands in, the weton each begins on in Asapon and in Aboge, and their months. `lib/eight-year-windu.ts` reads each year once; the count chips change only the month lanes. Holds: `scripts/eight-year-windu-holds.browser.test.ts`.
- **Weton Wheel** (`/tools/weton-wheel/`, `find_weton_dates`): the weton of a birth date or a chosen pair, the dates with it on both sides of a search date, a ring and a month over one round, and the next returns. `lib/weton-wheel.ts` reads them; `lib/next-returns.ts` (`returnsFrom`) walks the returns, as Balinese Birthday does; a birth is never its own return. Holds: `scripts/weton-wheel-holds.browser.test.ts`.
- **One Day, Two Kurup** (`/tools/one-day-two-kurup/`, `compare_javanese_counts`): one ISO day read in Asapon and in Aboge, with the weton they share and the seven days around it. `lib/one-day-two-kurup.ts` reads the day and its window; month names that are too long for a day node are shortened there only, with a note under the key. Holds: `scripts/one-day-two-kurup-holds.browser.test.ts`.
