---
story: CORE-121
issue: 617
status: approved
---

# CORE-121 Dox — Tibetan and Mongolian calendars, four tools

The [library spec](../../../domination/specs/CORE-121/index.md) adds `calendrical/tibetan` and
`calendrical/mongolian`. This spec puts both calendars in the registry and ships four tools. The two
calendars print a day number twice, or leave one out, and print the leap month before its namesake.
No calendar on the site does either today, so the first slice extends the shared layer.

| Slice | File | Depends on | Size |
| --- | --- | --- | --- |
| 1. Shared layer, both calendars registered | [s1-shared.md](s1-shared.md) | library slices 1–3, `dist` built | medium |
| 2. Skipped and Repeated Days | [s2-skipped-and-repeated-days.md](s2-skipped-and-repeated-days.md) | 1 | medium |
| 3. Losar and Tsagaan Sar | [s3-losar-and-tsagaan-sar.md](s3-losar-and-tsagaan-sar.md) | 1 | medium |
| 4. Same Lunar Day Every Month | [s4-same-lunar-day.md](s4-same-lunar-day.md) | 1 | medium |
| 5. Almanac Year Grid | [s5-almanac-year-grid.md](s5-almanac-year-grid.md) | 1, 2 | small |

Slices 2, 3 and 4 can run in any order. All land in the story's one PR.

## Sequencing with the library

- Dox reads `packages/gmt/dist`. Build it once, after library slices 1–3 are green, and tell the owner
  first: a rebuild breaks open tools on his dev server.
- **`bo-CN` belongs to [library slice 5](../../../domination/specs/CORE-121/5-locale-bo.md)**: the script
  family, its chart style and colour token, and the regenerated stats. No slice here edits
  `locale-families.ts`, `render-charts.ts`, `gmt-charts.css` or `gmt-stats.json`.
- [Library slice 6](../../../domination/specs/CORE-121/6-wiring-and-upstream.md) owns
  `upstream-filings.json`, the canary, READMEs and the generated reference.

## The four tools stay distinct

| Tool | Question | Unit on screen |
| --- | --- | --- |
| Skipped and Repeated Days | Which printed numbers does this month lack or double, and which date is each? | one month |
| Losar and Tsagaan Sar | When do the two New Years fall on different days, and how far apart? | one year per row, two calendars |
| Same Lunar Day Every Month | I keep day 25 every month. Which dates is that, and what happens when it is skipped? | 13 steps from one date |
| Almanac Year Grid | What does a whole year of skips and repeats look like? | one year, months by numbers |

## Shipped tools are right today

`walkMonths` and `compareRuns` assume that every month starts on day 1, that numbers run without a gap,
and that every year starts with `M01`. Those hold for the four calendars that use them. The check read
library source directly: every day of Vietnamese years 1970–2100 and Burmese 1950–2100, and every
month of Chinese and Korean 1950–2100. It found no break. The defects are latent: they give wrong
output only when a Tibetan or Mongolian row joins, so slice 1 lands before any tool.

## Reuse

### Existing pieces

| Piece | Home (`apps/dox/src/`) | Used by |
| --- | --- | --- |
| `dayGrid`, `monthLane`, `scanLanes`, `lanesPager` | `widgets/families/calendrical/` | 3, 4, 5 |
| `yearControl`, `callsFrame`, `yearTable`, `presetChoices` | `widgets/families/yearly/` | all |
| `platesReadout`, `signalPlates`, `heldText`, `reservedText` | `widgets/families/holiday/` | all |
| `lane`, `axis`, `mark`, `chartKey`, `toolLinks`, `hold` | `widgets/builders/` | all |
| `scanLunarYears`, `runsIn`, `compareRuns`, lunar readers | `lib/lunar-scan.ts`, `lib/lunar-reader.ts` | 3 |
| `sampleRuns`, `createSlicer`, `slidingBounds`, `readCall` | `lib/` | all |
| `defineSliderHolds` | `apps/dox/scripts/lib/slider-holds.ts` | all |

### New shared pieces

| Piece | Home | Interface | Slice |
| --- | --- | --- | --- |
| Kind `lunisolarPrintedDay` | `lib/calendrical-calendars.ts`, `lib/calendrical-adapters.ts` | registry kind; `buildFromYear(year, monthCode, day, repeatedDay?)` | 1 |
| Range facts | `data/kalacakra-calendars.ts` | `KALACAKRA_RANGE: Record<"tibetan" \| "mongolian", CalendarRange>` | 1 |
| `yearBoundsAround` | `lib/calendar-year-bounds.ts` (replaces `burmese-year-bounds.ts`) | `(range, anchor) => {min, max}` | 1 |
| `printedDaySteps` | `lib/lunar-printed-steps.ts` | `(adapter, plain) => WalkSteps` | 1 |
| `printedMonth` | `lib/printed-days.ts` | `(lib, id, year, code, calls) => PrintedMonth` | 2 |
| `dayThreads` | `widgets/families/calendrical/day-threads.ts` | takes plain rows, returns `SafeHtml` | 2 |

### Layer of every new file

- Shared code (`lib/`, `widgets/families/`) takes rows and ids as input. It holds no preset, year or
  page copy ([rule 3](../../built/index.md#reuse-never-reinvent)).
- Facts that several tools share (the two ranges) live once in `src/data/kalacakra-calendars.ts`.
- Each tool's presets live in its own `src/data/<slug>-presets.ts` and reach the mount as an argument.

### Second-instance test

A Bhutanese or Tsurphu calendar would add a registry row, a range entry and a `LUNAR_CALENDARS` row,
then appear in the calendar choice of tools 2, 4 and 5 with no new code. Those tools list the registry
rows of kind `lunisolarPrintedDay`; none switches on an id. Tool 3 takes its pair as data.

## Rules for all four

- Codes and numbers only: `M09`, `M09L`, day 30. No month name in a widget, preset or chat doc.
- `""` for a skipped number reads "no date". `null` for a valid date outside the range reads "no date
  in this calendar". NO SIGNAL is only for refused typed text.
- `repeatedDay` reads "first of two", "second of two" or "printed once", never "leap day".
- Name no almanac publisher, monastery, ministry or authority on screen. "Tibetan" is explained once
  per page as the Phugpa calendar, and "Mongolian" as the New Genden calendar.
- Every page says once that a printed almanac can differ by one number when a lunar day ends close to dawn.
- Cards have bevelled corners and a full border or a bottom border. Plates sit at opposite edges with
  reserved widths and tabular figures. Nothing moves or resizes while a slider is dragged.
- State is never colour alone: skipped, repeated and chosen each have a pattern or a ring.

## Expected values

A date marked **S** cites a sourced row of [library slice 2](../../../domination/specs/CORE-121/2-convert-and-build.md)
or [slice 4](../../../domination/specs/CORE-121/4-oracle.md). A date marked **R** comes from the rule or
the planning prototype. `dox-tester` re-derives every **R** value from the month tables before pinning
it. A test never copies an **R** value from this spec unchecked.

## Registering each tool

Follow [Registering a new tool](../../built/tier-2-tools.md#registering-a-new-tool). Each tool ships its
page, its `CHAT_STARTERS` pill (`area: "core"`, appended, not in the first five), its chat widget, two eval
questions and its WebMCP tool with a parity test. Append to `DOX_TOOL_DOCS`; never insert.

## Definition of done

- Each slice's own list, then once at the end: `pnpm dox:test`, `pnpm dox:check`, lint, format,
  [`ui-standards`](../../../../.agents/skills/ui-standards/SKILL.md) PASS, `dox-tester`, `pnpm run validate`.
- No new gate, gate rule or measuring script. Every check is in a feature test.
- Duplication pass per slice, by grep. Expect one home each for: a build call with `"second"`
  (`printed-days.ts`, the adapter), the `dayOfYear` rewind (`lunar-printed-steps.ts`), a range literal
  (`data/kalacakra-calendars.ts`), and thread geometry (`day-threads.ts`).
- The library's minor changeset covers the PR.
- Close-out: `built/tier-2-calendrical.md` gains a section on both calendars and the four tools;
  `built/tier-2-lunar.md` states the new walk and comparison rules. Present tense, no history.

## Settled scope

- **Almanac Year Grid is its own tool.** It answers a question about a year, where tool 1 answers one
  about a month, and it gets its own chat pill and WebMCP tool.
- **Both calendars join Lunar Birthday**, which lists every lunar calendar in the shared registry.
- **Slide line** (`slides/give-me-temporal/calendars.ts`, `NEXT_CALENDARS`, and its test): "Coming to GMT:
  calendars Temporal does not cover, such as Hindu, Thai, Lao and Khmer."
