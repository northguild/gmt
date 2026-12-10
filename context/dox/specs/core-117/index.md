---
story: CORE-117
issue: 610
status: approved
---

# CORE-117 (Dox): Chinese and Korean dates on screen

The library story makes GMT compute `chinese` and `dangi` itself
([library spec](../../../domination/specs/CORE-117/index.md)). GMT now gives the same answer on
every machine, leap months included. Before, the polyfill read these dates from the host's `Intl`,
which on some hosts is a day off. These slices put both facts on screen, and take the refusal
text off the site. All of it lands in this PR as phases, never as a follow-up story.

## Phases

| # | Slice | What the reader gets | Waits for library slice |
| --- | --- | --- | --- |
| 1 | [Lunar New Year Finder](./s1-lunar-new-year-finder.md) | Slide a year to see Chinese New Year and Seollal, the year's months with any leap month, and the browser's built-in Temporal beside GMT, one year or the whole slider | 2 (fields, builders, `addDate`, `diffDate`) |
| 2 | [Calendar Converter](./s2-calendar-converter.md) | An ISO date in any of the 16 calendars: its fields, its RFC 9557 string, its text in a locale, the date rebuilt from the fields, and the browser's Temporal beside GMT | 4 (formatting from twins) |
| 3 | [Lunar Birthday](./s3-lunar-birthday.md) | A birthday in a Chinese or Korean leap month, and the day it falls on in eight years, exact or moved | 2 (`addDate` `overflow`) |
| 4 | [Retire the refusal text](./s4-retire-refusal-text.md) | The calendar guide, the upstream page, the D33 site data and the deck stop saying GMT refuses these calendars | 4 and 5 (D33 deleted, compat snapshot) |

**Order.** Slice 1 adds the shared loader and the native-Temporal reader. Slice 2 reuses both and
adds the shared calendar list. Slice 3 reuses slice 1's year control. Slice 4 is last.

**Sequencing with the library.** Dox tests and the owner's dev server resolve `@northguild/gmt` to
`packages/gmt/dist`. A rebuild breaks his open dev tools. So the Dox slices start only after
library slices 1–5 are all in the working tree. The main session warns the owner, then builds
`packages/gmt` **once**, and does not build again during the Dox slices. The table above gives
each slice's real dependency, in case the owner wants an earlier start. Slice 4 Part A (site data
and the canary test) lands **with** library slice 4, before any full `validate`:
`upstream-filings.test.ts` and `workaround-state.test.ts` fail as soon as D33 is deleted.

Per slice, `dox-builder` runs only that slice's tests, lint and `astro check`, and the owner does
his own pass. The full gates ([Run the gates](../../built/tier-6-runbooks.md#run-the-gates)),
`pnpm run validate` and `dox-tester` run once, after slice 4.

## Reuse

**Existing pieces, by path** (search first, [rule 1](../../built/index.md#reuse-never-reinvent)):

| Piece | Path | Used by |
| --- | --- | --- |
| Tool page frame | `src/components/ToolLayout.astro` | 1, 2, 3 |
| Loader pattern (`GMT_MODULES`, `pickFunctions`, `WidgetLoadError`) | `src/lib/month-day-lib.ts`, `gmt-pick.ts`, `widget-mount.ts` | 1 |
| Year slider and its helpers (`range`, `sliderRange`, `readersYear`, `yearNumber`) | `src/widgets/primitives/range/`, `src/lib/moving-feasts.ts` | 1, 3 |
| Readout plates, held text, reserved text, frame | `src/widgets/families/holiday/{signal-plates,held-text,reserved-text,holiday-frame}.ts` | 1, 2, 3 |
| Builders: field, select, date input, table, code frame, tool links, verdict | `src/widgets/builders/` | 1, 2, 3 |
| Preset, chips, grow, copy | `src/widgets/primitives/{preset,chips,grow,copy}/` | 1, 2, 3 |
| Sliced work with a time budget | `createSlicer` in `src/lib/yield-to-main.ts` | 1 |
| Locale list | `CONVERTER_LOCALES` in `src/lib/curated-timezones.ts` | 2 |
| Year rows of Leap-Day Birthday | `src/lib/leap-day-birthday{,-mount}.ts` (lifted in slice 3) | 3 |
| Permalinks, page tool offer | `src/lib/widget-permalink.ts`, `src/lib/webmcp/{offer,page-tool}.ts` | 1, 2, 3 |
| Hold-still browser test pattern | `scripts/code-b-day-ruler-holds.browser.test.ts`, `scripts/lib/browser-launch.mjs` | 1, 3 |

**New shared pieces.** None of them holds content.

| Piece | Home | Interface | Slice |
| --- | --- | --- | --- |
| `loadCalendarLib` | `src/lib/calendar-lib.ts` | `() => Promise<CalendarLib>`: the 5 `parse*FromCalendarDate`, `buildCalendarDateFromYear`, `buildCalendarDateFromEra`, `convertDateToCalendar`, `addDate`, `diffDate`, `isValidCalendarDate`, `isValidDate`, `formatDate`, `formatDateToParts`, each from its module | 1 |
| `nativeTemporal` | `src/lib/native-temporal.ts` (pure) | `(scope?: object) => NativeTemporal \| null`: the host's own `Temporal` global, or `null` when it has none; the narrow structural type covers only `PlainDate.from`, `withCalendar`, the field getters and `toString` | 1 |
| `yearControl` / `wireYearControl` | `src/widgets/families/yearly/year-control.ts` (+ css, test) | the typed year plus the slider over `sliderRange(readersYear())`, lifted out of Moving Feasts and Leap-Day Birthday, which both switch to it. `readersYear`, `sliderRange` and `yearNumber` move to `src/lib/year-input.ts`, and `moving-feasts.ts` re-exports nothing | 1 |
| `CALENDAR_SYSTEMS` | `src/lib/calendar-systems.ts` | `readonly CalendarSystem[]`, with a type-level check that it lists every member of the library's `CalendarSystem` (a new id fails `astro check`). It replaces `CALENDARS` in `holiday-rule-builder-mount.ts` | 2 |
| `yearRows` | `src/lib/year-rows.ts` (pure) + `src/widgets/families/yearly/year-rows.ts` (+ css, test) | `yearSpan(start, count, rowOf)`, `ROW_COUNT`, `yearTable<K>({caption, columns, rows})`, `heldDate(value, samples)`, `heldWord(word, words)`, `blankRows(count, blank)`, lifted out of Leap-Day Birthday, which switches to them | 3 |

**Layer of every new file.** Shared: the rows above. Each tool's own files: its component, its pure
facts module, its mount, its CSS Module in `src/widgets/tools/`, its WebMCP tool, its presets and
its MDX page. The slices list them.

**Second-instance test.** A fourth calendar tool, for example a Hebrew year reader, adds its own
component, facts, mount, presets and page, plus one row in each chat list. It reuses
`loadCalendarLib`, `nativeTemporal`, `yearControl`, `yearRows` and `CALENDAR_SYSTEMS` unchanged.
If it needs anything more from the shared layer, the design is wrong.

## Design rules for all three tools

- **The library computes every date.** A month's length is `diffDate` in days between the first
  days of two months, never `getDaysInMonth` (that function reads ISO dates only). A year's months
  come from `addDate({ months: 1 })` steps that stop when `parseYearFromCalendarDate` changes. The
  site holds no month-code grammar, no leap rule, no year table and no list of calendars with eras.
  A function is called with an era only when `parseEraFromCalendarDate` returned one.
- **The browser's built-in Temporal is shown as itself.** `nativeTemporal()` reads the host's
  global, and nothing else. If the browser has none, the column says "This browser has no built-in
  Temporal" in words, with no figure, and nothing stands in for it: no `Intl`, no polyfill, no
  stored answer. `same` and `differs` come from comparing the two strings the two calls returned.
  The comparison only puts what each one said side by side; it is never a verdict on GMT. Tests
  pass a fake scope, both with a Temporal and without one.
- **Time:** the reader's year comes from `readersYear()` (the polyfill's `Temporal.Now`), and
  nothing else. No `Date.now` and no `Intl` stand-in.
- **gmt off first paint:** only the mounts import `calendar-lib.ts`, dynamically. Add it, and each
  tool's pure module, to the `heavy` list in `widget-graph.test.ts`.
- **NO SIGNAL** (amber) only for typed text the library refuses. A missing leap month in a year,
  or a `reject` that returns `""`, is a correct answer and is shown as "no date".
- **Cards:** builder panels with a full bevelled border, or a bottom-edge accent. No card, row,
  cell or result block has an accent on its left edge only.
- **Readouts hold still.** Paired plates are pinned with `justify-content: space-between`. Values
  sit in `hold` ghosts sized to the widest text, with tabular figures and `white-space: nowrap`.
  Every region is present in every state.
- **International first.** Locales are regionless (`zh`, `ko`, `he`, `fa`, `ja`). No preset opens
  on `en-US` or a US example. The text names no observatory or national body as an authority. The
  guide cites the Intl era/monthCode proposal.
- **Industry tag** `core`. Each WebMCP tool calls the facts function its mount calls.
- **Async lifetimes.** Each mount takes an `AbortSignal` and starts no timer, interval or observer.
  Its pending work is the `loadCalendarLib()` promise, its listeners and, in slice 1, the sliced
  scan. Each test awaits the mount's ready (or scan-done) state, and aborts the signal in
  `afterEach`, so the abort runs even when an assertion fails. No fake or real sleeps.

## Registering each tool (slices 1–3)

Follow [Registering a new tool](../../built/tier-2-tools.md#registering-a-new-tool) in full, plus
the chat side ([tier-6-chat-tools](../../built/tier-6-chat-tools.md)): the schema in
`dox-tool-schemas.ts` (calendar ids as `z.enum(CALENDAR_SYSTEMS)`), the Worker tool, the
`widget-registry.ts` entry, `WidgetKind`, the permalink kind, and **one `CHAT_STARTERS` card per
tool, so each one gets its Dox chat button**. Append, never insert, to `DOX_TOOL_DOCS`,
`CHAT_STARTERS` and `ENABLED_TOOL_NAMES`. No new starter goes in the first five
(`CORE_TOOL_COUNT`). The lists kept by hand are `MOUNTS`, the `heavy` list, the forced-colours rules
and, after a build, the `mdx-jsx.ts` dropped-components list.

## Definition of done (story)

- Every slice's own definition of done holds.
- **Duplication pass, each slice:** [rule 10](../../built/index.md#reuse-never-reinvent) and
  `/ui-standards`. The tester greps for:
  - `globalThis.Temporal` and `"Temporal" in`: only in `native-temporal.ts`;
  - `"islamic-umalqura"` inside a list: only in `calendar-systems.ts`;
  - `sliderRange(` markup and `range({` with a year label: only in `year-control.ts`;
  - `getDaysInMonth(`: in none of the three tools;
  - a second copy of the year-row table, or of the held date or word cell markup.
- After slice 4: the full Dox gates, `pnpm run validate` and `dox-tester`, once.
- Changeset: the library's `minor` changeset covers the PR (library spec § Finalizer).
- Close-out: `built/tier-2-tools.md` gains "Calendar tools (Finder, Converter, Birthday)": the
  native-column rule, the month-length rule and the shared calendar list, in present tense.
  `tier-2-platform.md` lists the `yearly` family. Delete this folder and its line in
  [`../index.md`](../index.md) at finalize. The main session sets the library index's `dox:` field.

## Decisions

1. **The issue's "Dox calendars probe" is the Lunar New Year Finder.** No such probe exists. The
   Finder's whole-slider check shows GMT against the browser's built-in Temporal in both
   directions. `issues/CORE-117.md` § Verification says so.
2. **The check covers the slider's range** (the reader's year, plus or minus a century), never a
   fixed 1900–2102 window, so nothing ages.
3. **Names:** "Lunar New Year Finder" (`/tools/lunar-new-year-finder/`), "Calendar Converter"
   (`/tools/calendar-converter/`), "Lunar Birthday" (`/tools/lunar-birthday/`).
