# CORE-136: Dox audit

What the calendar tools do differently from each other, and how four pages should change. Paths are under `apps/dox/src/` unless they say otherwise.

**How it was checked.** By reading source and data. **No page was viewed in a browser**, so every statement about what sits above the fold or wraps at 390px is a design target, not an observation. No build, gate or test was run. The columns "close", "links" and "guide" come from a file search per tool. Findings already in [spike C](./spike-c-sensitivity.md) are cited, not repeated.

## 1. Calendar tools

56 pages carry `topic: calendars-*`. One more uses a calendar function: `holiday-rule-builder`.

**Already consistent, leave alone.** Every one of the 56 has a chat starter, a chat widget entry and a WebMCP tool, and `lib/chat-starters.test.ts` holds starters and registry together. 55 of 56 mount through `lib/calendar-tool-mount.ts` or a family mount on top of it. Year fields share `year-input`. All 56 print their calls.

### Matrix

- **Opens on**: the calendar, version or authority shown first. "all" = every version side by side.
- **Reason**: does the page say why? "n/a" = nothing is chosen for the reader.
- **Close**: how the calls block is built. F = `toolFooter`, S = `callsSection`, H = by hand.
- **Links**: the tool offers "open in another tool". **Guide**: the page links the calendar guide.
- **Source**: an outside source is named in the page or its preset data.

| Tool | Opens on | Reason | Close | Links | Guide | Source |
| --- | --- | --- | --- | --- | --- | --- |
| calendar-converter | Chinese preset; picker shows raw ids | no | H | no | yes | TC39 |
| calendrical-converter | registry order | no | S | no | yes | no |
| calendrical-arithmetic-bench | registry order | no | S | no | yes | no |
| lunar-birthday | Chinese | no | H | no | yes | TC39 |
| where-29-february-goes | all | yes | S | yes | no | no |
| lunar-anniversary-dates | Vietnamese beside Chinese | n/a | S | no | no | no |
| lunar-calendars-compared | Chinese beside Vietnamese | n/a | S | no | no | no |
| lunar-new-year-finder | Chinese | no | H | no | no | no |
| lunar-wall-calendar | Vietnamese, Chinese on a switch | n/a | S | no | no | no |
| rokuyo-calendar, rokuyo-day-finder | all 2033 readings | yes | S | yes | no | no |
| winter-2033-split | all | yes | S | yes | no | no |
| balinese-birthday, galungan-across-the-years, pawukon-cycle-map, ten-weeks-side-by-side | one calendar | n/a | F | yes | no | yes |
| javanese-month-starts | both counts | n/a | F | yes | no | in data |
| weton-wheel | no count needed | n/a | F | yes | no | in data |
| eight-year-windu | **Asapon** | **no** | F | yes | yes | in data |
| one-day-two-kurup | both counts | n/a | F | yes | yes | in data |
| buddhist-year-check | all, alphabetical | yes | H | yes | yes | no |
| four-moon-days-planner | **Khmer** | **no** | H | yes | no | no |
| holy-day-across-three-calendars | all three | n/a | H | yes | no | in data |
| lent-window-across-years, new-year-inside-tagu, watat-year-map | Burmese | n/a | S | yes | no | no |
| waxing-and-waning-dates | Burmese, alphabetical | yes | S | yes | yes | no |
| bangla-anniversary-dates, bangla-rule-split, printed-bangla-date-check | all rules | yes | S | yes | no | no |
| bikram-sambat-date-check | one calendar | n/a | S | no | yes | in data |
| india-and-nepal-day-by-day | both | yes | S | no | yes | in data |
| one-day-three-month-names, when-each-solar-month-begins | all | n/a | S | no | yes | no |
| nanakshahi-dates-across-years | one calendar | n/a | S | yes | no | yes |
| printed-nanakshahi-date-check | one calendar | n/a | S | yes | no | no |
| almanac-year-grid, same-lunar-day | **Tibetan** | **no** | S | yes | no | no |
| skipped-and-repeated-days | **Tibetan** | **no** | S | no | no | no |
| losar-and-tsagaan-sar | both | n/a | S | no | no | no |
| announced-month-start | worked examples | yes | F | yes | yes | yes |
| crescent-month-starts, crescent-threshold-map, ramadan-across-years | worked examples | yes | F | yes | yes | in data |
| calendar-lag-ruler, fixed-feast-finder | Julian beside Gregorian | n/a | S | no | lag ruler only | no |
| moving-feasts | both reckonings | n/a | H | yes | no | no |
| nineteen-day-year, twin-birthdays-finder | one calendar | n/a | S | yes | no | in data |
| sunset-day-switch | one calendar | n/a | S | yes | yes | in data |
| birthday-by-sunrise, days-before-new-year, one-festival-three-dates | all three | n/a | S | no | no | in data |
| calendar-round-finder | no correlation chosen | yes | S | no | no | no |
| long-count-odometer | preset names its correlation | yes | S | yes | yes | no |
| maya-correlation-split, maya-twin-wheels | no correlation chosen | yes | H | yes | split only | no |
| holiday-rule-builder (outside the topic) | picker shows raw ids | not checked | H | yes | not checked | not checked |

The invalid and out-of-range texts vary inside single files, so they are findings T5 to T8 and not a column.

### Findings, heaviest first

**What a reader sees**

**T1. Two pickers show raw ids, and calendars have no single name.** `lib/calendar-converter-mount.ts:100` and `lib/holiday-rule-builder-mount.ts:229` print `islamic-tbla`, `roc`, `ethioaa` as labels. The reader names exist, in `data/calendar-coverage.ts:31-44`, where only the chart reads them. *Owner:* `lib/calendar-systems.ts` becomes one list of `{ id, label }`; `calendar-coverage.ts` and both pickers read it.

**T2. One calendar has two or three names.**

| Calendar | Names in use |
| --- | --- |
| `dangi` | "Dangi" `data/calendar-coverage.ts:44`; "Korean" `lib/lunar-calendars.ts:45` |
| Khmer, Lao, Thai | "Khmer lunar" `lib/calendrical-calendars.ts:142,158,174`; "Khmer" `lib/lunar-calendars.ts:72,79,86`, `data/four-moon-days-planner-presets.ts:13-15`, `data/holy-day-across-three-calendars-presets.ts:69,90,114` |
| Baháʼí | "Baháʼí" `lib/calendrical-calendars.ts:84`; "Badíʿ day" `lib/nineteen-day-year-view.ts:80`, `lib/sunset-day-switch-view.ts:91`; a third apostrophe `lib/sunset-day-switch-mount.ts:154` (see also spike C F13) |
| `islamic-umalqura` | "Islamic (Umm al-Qura)" `data/calendar-coverage.ts`; "Umm al-Qura calendar" `lib/crescent-month-starts.ts:50` |

*Owner:* one label per id, in `lib/calendar-systems.ts` (Temporal) and `lib/calendrical-calendars.ts` (computed). `LUNAR_CALENDARS`, `MOON_DAY_CALENDARS` and the holy-day presets hold ids and read the label. "Badíʿ" may stay as the calendar's own name if one sentence explains it.

**T3. Four orders for the same kind of list, and only the alphabetical one is explained.** `CALENDAR_SYSTEMS` (`lib/calendar-systems.ts:10`) keeps "the Holiday Rule Builder's" order, `CALENDRICAL_CALENDARS` groups by kind, `LUNAR_CALENDARS` puts Chinese first. Only `buddhist-year-check` (`lib/buddhist-year-check-template.ts:54`) and `waxing-and-waning-dates.mdx:21` say "in alphabetical order". *Owner:* one `byLabel` sort in `lib/calendar-systems.ts`, used by every picker, with the words "in alphabetical order" in the shared field hint. A list of a calendar's own versions keeps its present order when all versions show at once.

**T4. Four families open on one calendar without a reason.**
- `lib/eight-year-windu.ts:47` and again `lib/eight-year-windu-mount.ts:86`: Asapon. The page says the library's count "has no default" (`content/docs/tools/eight-year-windu.mdx:37`) and does not say why the tool has one. Plates and grid show both counts; the month lengths, month table and calls follow the choice.
- `lib/four-moon-days-planner-state.ts:50`: Khmer. "First by name" is said only in a code comment (`data/four-moon-days-planner-presets.ts:9`).
- `lib/lunar-birthday-presets.ts:26`, `lib/calendar-converter-presets.ts:23`, `lib/lunar-new-year-finder-presets.ts:29`: Chinese.
- `data/almanac-year-grid-presets.ts:13`, `data/skipped-and-repeated-days-presets.ts:13`, `data/same-lunar-day-presets.ts:23`: Tibetan.

*Owner:* `ToolLayout` intro text, plus an `openingNote` on the preset list. Either state the reason in one line ("opens on the first by name") or open on a preset picked for what it shows and say so.

**T5. A valid year with no date reads as an error.** The rule is: amber `NO SIGNAL` only for text the library refuses; a readable number outside the range is "no date in this calendar".
- `lib/nineteen-day-year-view.ts:187-190`, from `lib/nineteen-day-year-read.ts:91`: an out-of-range year and a day the month lacks are both "NO SIGNAL".
- `lib/twin-birthdays-finder-view.ts:313-314`, from `lib/twin-birthdays-finder-read.ts:327`.
- `lib/moving-feasts.ts:529`: "NO SIGNAL: the library takes years X to Y".

*Owner:* the two readers return `outside` as well as `refused`, as `lib/galungan-across-the-years.ts:133` and `lib/watat-year-map.ts:149` already do.

**T6. The range is told to the reader in five tools of 56.** `waxing-and-waning-dates-view.ts:267`, `watat-year-map-view.ts:225`, `new-year-inside-tagu-view.ts:230`, `bikram-sambat-date-check.ts:344` and moving-feasts say which years work. The rest say only that there is no date, and four use their own words ("outside the crescent functions' years", `javanese-month-starts-read.ts:107`; "No day past the range", `long-count-odometer-view.ts:168`; `weton-wheel-view.ts:278`; "outside this map"). *Owner:* `rangeSentence(first, last)` in `lib/calendrical-text.ts`.

**T7. About 20 different sentences for one refused input.** For example "the library read no such year", "the text is no year", "the typed text is no year", "the library reads no such year": `galungan-across-the-years-view.ts:202`, `rokuyo-day-finder-view.ts:132`, `losar-and-tsagaan-sar-view.ts:194`, `crescent-month-starts-plates.ts:135`, `announced-month-start-view.ts:213`, `calendar-converter-mount.ts:206`, `calendrical-converter-mount.ts:162`, `lunar-birthday-mount.ts:195`, `buddhist-year-check-view.ts:126`, `pawukon-cycle-map-view.ts:126`, `ten-weeks-side-by-side-view.ts:162`, `watat-year-map-view.ts:217`. *Owner:* `refusedSentence(what)` in `lib/calendrical-text.ts`.

**T8. The two standard texts are typed again in about 30 places.** "no date" and "no date in this calendar" belong to `lib/calendrical-text.ts:17,20`; they are redeclared in `lent-window-view.ts:36`, `same-lunar-day.ts:194`, `lunar-calendars-compared-view.ts:42`, `almanac-year-grid-view.ts:38`, `crescent-tool-view.ts:20`, `calendar-converter.ts:37`, `one-day-three-month-names-view.ts:33`, `losar-and-tsagaan-sar-view.ts:37`, `month-rows-page.ts:10`, and typed inline in `calendar-lag-ruler.ts:137`, `calendrical-bench.ts:177`, `lunar-birthday-model.ts:31`, `twin-birthdays-finder-view.ts:223`, `javanese-month-starts-view.ts:118`, `birthday-by-sunrise-figure.ts:70`, `lunar-new-year-finder-scan.ts:50`, `widgets/families/calendrical/month-rows.ts:72`. The amber text belongs to `SIGNAL_TEXT` (`widgets/families/holiday/signal-plates.ts:18`); it is redeclared in `maya-correlation-split-mount.ts:81`, `maya-twin-wheels-view.ts:19`, `widgets/families/maya/maya-plates.ts:43`, `calendar-round-finder-view.ts:36`, `lunar-new-year-finder-tables.ts:39`, `moving-feasts-mount.ts:105`, `calendrical-bench.ts:322`, `long-count-odometer-view.ts:209`, `sunset-day-switch-view.ts:39`, `printed-date-check.ts:193`, `printed-date-check-template.ts:34`, `crescent-announced-start.ts:146`. *Owner:* move `SIGNAL_TEXT` to `lib/calendrical-text.ts`; everything imports from there.

**T9. Most tools do not name what the dates were checked against.** No source is visible, in page or data, for the Bangla, Tibetan, Mongolian, Burmese, Maya, Japanese, lunar and Julian tools, the four-moon planner and `buddhist-year-check`. The Balinese and announced-month tools link theirs. *Owner:* new `data/calendar-evidence.ts`: per calendar, the reference, its link and the last year it covers (moving the existing `published` field). One `EvidenceNote.astro` prints it on every page. The references come from the library's own JSDoc and spike A, not from new research.

**T10. Page text has fallen behind the tool.** `content/docs/tools/lunar-birthday.mdx:3,23` names six calendars; the picker offers all nine of `LUNAR_CALENDARS`, with presets for Khmer, Lao and Thai (`lib/lunar-birthday-presets.ts:94,104,113`). `content/docs/tools/calendrical-converter.mdx` types out its function list. *Owner:* generate the names from the list, or describe the kind without names.

**T11. The converter does not lead to ten calendars it leaves out.** `CALENDRICAL_OUTSIDE_REGISTRY` (`lib/calendrical-calendars.ts`, near line 231) names them, but the picker does not say they exist. *Owner:* a line under the picker, generated from that list, linking each to its tool.

**T12. Closing block: three builds, and 20 tools without onward links.** 12 tools use `widgets/families/calendrical/tool-footer.ts`; about 33 use `callsSection`; the rest write the section by hand: `calendar-converter-mount.ts:182`, `lunar-birthday-mount.ts:171`, `lunar-new-year-finder-mount.ts:196`, `maya-correlation-split-mount.ts:163`, `maya-twin-wheels-template.ts:113`, `four-moon-days-planner-template.ts:140`, `moving-feasts-mount.ts:344`, `buddhist-year-check-view.ts`, `holy-day-across-three-calendars-view.ts`. The 20 are the "no" rows in the Links column. The Zoroastrian tools have none, though all three answer questions about the same day. *Owner:* `toolFooter`, for all 56.

**T13. Page furniture differs.** 20 of 56 pages link the calendar-systems guide. "Worth trying" is missing from `buddhist-year-check`, `four-moon-days-planner` and `holy-day-across-three-calendars`. `waxing-and-waning-dates.mdx` alone has a `## Month codes` heading. *Owner:* `ToolLayout` prints the guide link from the page's `topic`, using `data/core-topics.ts`.

**Code only**

**T14. `moving-feasts` stands outside the shared code.** No `calendar-tool-mount`, own calls path, 820 lines (`lib/moving-feasts.ts`) and 618 (`lib/moving-feasts-mount.ts`): the only calendar modules over 400 lines. *Owner:* split into the usual state, read, view and mount files on the shared mount.

**T15. Own CSS is heaviest in the newest families.** `ten-weeks-side-by-side` 340 lines, `weton-wheel` 303, `galungan-across-the-years` 284, `eight-year-windu` 242, `balinese-birthday` 237. Most tools have under 80. *Owner:* check for repeated plate and ring rules, then `widgets/families/`.

**T16. Presets in the wrong folder.** `lib/calendar-converter-presets.ts`, `lib/lunar-birthday-presets.ts`, `lib/lunar-new-year-finder-presets.ts`; all others are in `data/`.

**T17. Four chat ids differ from their page.** In `components/ask/widget-registry.ts`: `lunar-new-year` (`:1464`), `lent-window` (`:1689`), `feasts` for moving-feasts (`:1288`), and `calendrical-bench`. Rename only if saved chats survive it; otherwise leave and drop this finding.

**Rough size.** T1 to T8: one medium slice, mostly deletions. T9: one medium slice. T10 to T13: one medium slice. T14: one medium slice. T15 to T17: small.

## 2. Page proposals

For all four pages: full bevelled borders or bottom borders, never a left edge alone. Every number comes from data. **Trap:** each new `.astro` figure needs a renderer in `lib/mdx-jsx.ts`, or it goes missing from the `.md` pages, `llms.txt` and the chat's corpus.

### /upstream (medium to large)

Today: four paragraphs, a table, three more sections, the tracker, then 17 hand-written bullets.

Section order:
1. **One sentence, then the figures.** "If you use GMT, there is nothing here for you to do." Tiles: reports and fixes sent (`filedByUs`), other people's reports we added evidence to (`contributions`), closed (`filingsByState`), answered by a maintainer (`filingsWithMaintainerResponse`), calendars proposed to the standards (new count, below), and bugs GMT does not cover (`unguardedInGmt`), so the page stays honest. Date from `checkedOn`. Target: all six above the fold as 2 × 3 at 390px and one row at 1440px.
2. **What we sent.** The tracker as cards, filtered by three buttons: Temporal and polyfills, engines and language data, calendars proposed. A card at rest shows the state, the title in plain words and one line of effect. Summary, chips and meta open on demand. Long groups page.
3. **Bugs in the built-in engines.** Generated (below); one row per bug, a column per engine.
4. **Bugs GMT still works around** (`UpstreamDefects`, unchanged).
5. **How it works.** The present "How a fix reaches you", "Why this polyfill", "What this means", "What kind of bugs" and "How we check each fix", cut to about half.
6. **Beyond Temporal** (`UpstreamListings`).

Components: extract `WhyGmtFigures.astro` into a shared `FigureTiles.astro` taking `figures` and `label`, used by both pages. New `UpstreamCard.astro` replaces `UpstreamFilingRow.astro`, keeping `lib/upstream-badges.ts`. New `EngineBugs.astro`.

**Turning the engine list into data.**
- Add two hand-written fields to a filing, named in `HAND_WRITTEN_FIELDS` (`data/upstream-filings.ts:213`): `engines` (from `node`, `chromium`, `firefox`, `webkit`) and `effect` (one plain sentence).
- Add a small `engineBugs` list to `upstream-filings.json` for bugs with no filing of ours: `effect`, `engines`, optional `url`, and `reported: "by-others" | "no"`. The tracker file lacks: icu4x#8620, boa-dev/temporal#529, ICU-23341, ICU-23327, ICU-20548, Bugzilla 1998020, the Node 26 `America/Goose_Bay` rounding bug, and the ICU support-list post.
- `EngineBugs` shows every filing with `engines` and every `engineBugs` row. `effect` is required when `engines` is set; the existing data test checks that. No new gate.
- Group "calendars proposed" by a third field, `calendar` (the calendar's id), on the ICU4X and CLDR requests. /why-gmt reads the same field.

**Wrong today, whatever is decided:** the prose says two WebKit reports are "pending". Both are filed and in the data: WebKit bugs 331725 and 331726. "We report each one we find" is also untrue of the Goose_Bay item, which has no report. WebKit bug 330688 is closed as fixed in the data; the prose does not say so.

### /why-gmt (medium)

Section order: intro → figures (add a calendar tile from `calendarFigures().total`) → "The bug is the `Date` object" → **"One day, in the world's calendars"** → CI volume → API surface → zones → locales → correct at the edges → "What this means" (add a calendar row).

The calendar section:
1. **Live example.** A date field that opens on today, one picker with every calendar in alphabetical order and previous and next buttons. One plate shows the date in that calendar, and the call that made it. To favour nobody, the opening calendar is the day of the year modulo the number of calendars, and a line says "a different calendar each day". Reuses `calendar-tool-mount`, `signalPlates`, `callsFrame` and the converter's adapters. The ten calendars outside the registry need a reader each, or the picker says what it leaves out.
2. **The chart that exists** (`calendar-coverage`), then the sentence on how it was measured.
3. **What is behind it**, as three short facts: calendars Temporal has, calendars GMT computes, calendars no other measured library works in. All three from `calendarFigures`.
4. Links: the table on /compare, the guide, the calendar tools.

The heading "Calendars beyond Temporal" is wrong today, because its first figure counts Temporal's calendars too. The long list of names (`onlyNames`) moves to /compare. The page description gains "calendars".

### /compare (small to medium)

New section "Calendars" after "What each library covers", with an anchor for the hero to link to.

1. A lead sentence from `calendarFigures`, with the date and versions measured.
2. **Table A, calendars more than one library has:** one row per Temporal calendar, one column per library. Three marks with text, not colour alone: "works in" (converts and adds), "prints only", and an empty cell read out as "no".
3. **Figure B, calendars only GMT has:** one bar, split into regions using the sidebar's own topic groups (`data/core-topics.ts`). Pressing a region lists its calendars, linked to guide and tool. This avoids a table of some 20 rows with one mark each.
4. Notes: plugins and calendar-only packages, from the survey; Luxon's "prints only" depends on the runtime.

Data: `GMT_CALENDARS`, `libraryCalendars` and `onlyGmtCalendars` already hold all of A and B except the region, which is one new field per calendar. The builder is a new table id, `calendars`, in `lib/library-compare-tables.ts`, so the text twin comes free. Survey rows go in `library-measurements.json` with version, date and method, or in a separate list if they were only read and not run. "Prints only" must not be counted as support.

### Homepage hero (small)

- **Title** stays "Give Me Temporal".
- **Description** (`index.mdx:3`): add "calendars" after "DST". The same sentence is the `description` in `packages/gmt/package.json`, so change both. That file is library-pipeline work.
- **"World calendars" card** (`index.mdx:83-85`): names four communities first. Replace with "{total} calendar systems besides the Gregorian, with date arithmetic in each." from `calendarFigures`, linked to the /compare section.
- **"Built on the standards" lead paragraph:** add one clause, "and published references for the calendars Temporal does not have".
- **Duplicate to remove:** `lib/og-cards.ts:12` types the tagline's first sentence again. Read it from the page's frontmatter, or the share card keeps the old claim.

Tagline candidates:

| | Text | Needs |
| --- | --- | --- |
| A | The most tested date and time library for JavaScript, with more calendar systems than any other. | The survey must support it, plugins and calendar-only packages included |
| B | Time zones, business days and the world's calendars, in one tested JavaScript library. | Nothing |
| C | The most tested date and time library for JavaScript. Time zones, transport and the world's calendars. | Only today's "most tested" claim |
| D | Dates in the calendar they were written in. Tested, typed and built on Temporal. | Nothing |

**Recommended:** A if the survey holds, else C. A drops "most precise" to make room, and links "more calendar systems" to the /compare section. The hero sets the tagline at base to extra-large size (`components/HeroCopy.astro:62`); check that it stays within three lines at 390px.

## 3. Order of work

1. T1 to T3 first: the label list feeds the pickers, the /why-gmt example and the /compare table.
2. T4 to T13, then T14 to T17.
3. `FigureTiles`, then /upstream, /why-gmt and /compare.
4. The hero last, when the survey and the final function names are in.

Everything lands in this story's PR as phases. The Dox changes need no version bump but do need a changeset.

## 4. Decisions for the owner

1. **Tagline.** Recommended: A if the survey holds, else C.
2. **Order in every calendar picker.** Recommended: alphabetical by reader name, stated on screen.
3. **Label for `dangi`.** Recommended: "Korean (Dangi)", so both the people and the id are findable.
4. **Engine bugs we have not reported.** Recommended: show them, marked "not reported by us".
5. **Opening calendar of the /why-gmt example.** Recommended: a different one each day.
