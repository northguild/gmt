# Slice 3: follow the library, and split `moving-feasts`

Findings T14, A1, A2, A5, A6, A7, B-F1 to B-F4, B-F8, and the callers for B-F5 and B-F11, on the site side. Paths are under `apps/dox/src/`.
**Starts when** the library slices for these are finished. Read the final signatures from
`packages/gmt/src`; the names below are the ones expected. **Shares files with** slices 1, 2 and 4.

**Warn the owner first.** His dev server reads `packages/gmt/dist`, so a rebuild breaks open tool pages.
Rebuild once, after the last library change, and tell him before it starts.

## 1. Month codes (A1, A2)

Baháʼí Ayyám-i-Há is `M19` and ʿAláʾ is `M20`. Files that use `M18L` or `M19` today:

- Pages: `tools/nineteen-day-year.mdx:32`, `tools/calendrical-arithmetic-bench.mdx:35,63`,
  `tools/calendrical-converter.mdx:41,65`, guide `calendar-systems.mdx:240-241`.
- Data: `data/calendrical-bench-presets.ts:143,159,173,175`, `data/calendrical-converter-presets.ts:111`,
  `data/nineteen-day-year-presets.ts:31,40,49`.
- Code: `lib/sunset-day-switch-view.ts:52`.
- Tests: `lib/nineteen-day-year.test.ts`, `lib/calendrical-converter-strip.test.ts:115`,
  `lib/where-29-february-goes.test.ts:54`, `data/bahai-calendar.test.ts:22`,
  `lib/webmcp/parity-nineteen-day-year.test.ts:65-67`.

Wherever a page prints `M20`, one line says: "The community counts ʿAláʾ as the 19th month. Its code here is
M20, because Ayyám-i-Há has a code of its own." Read the code from the library where a page can; type it
only in a preset.

**The leap code changes for Tibetan, Mongolian, Nepal Sambat and Hindu lunisolar.** `MnnL` now means the
month after `Mnn`, as Temporal's codes do. So a Tibetan leap month printed "5" before the ordinary month 5
was `M05L` and becomes `M04L`. The days do not move; only the code does. For each affected file:

- Pages and text: `tools/calendrical-converter.mdx:51`, guide:353-354, and any leap code in
  `almanac-year-grid`, `skipped-and-repeated-days`, `losar-and-tsagaan-sar`, `same-lunar-day`,
  `india-and-nepal-day-by-day` and `one-day-three-month-names`.
- Data: `almanac-year-grid-presets.ts`, `losar-and-tsagaan-sar-presets.ts`,
  `calendrical-converter-presets.ts`, `calendrical-bench-presets.ts`, and `calendrical-calendars.ts`.
- The printed name must not follow the code. An almanac calls that month "leap 5", so a view that builds a
  name from the code's digits (`lib/month-names.ts`, `lib/same-lunar-day-view.ts`,
  `lib/one-day-three-month-names-view.ts`) needs the printed number, and says both once: "The almanac's
  second 5th month; code M04L". Check this in each view; it is the likely fault here.
- `lib/calendar-introductions.ts:50,54` describe the printed numbering, not the code. They stay.
- `M00L` is a real code: the leap month that opens a year (Tibetan New Year 2000 and 2019). A view that
  reads the code's number must handle 0.
- In the Hindu `vikram-purnimanta` count the leap month falls inside the ordinary month. Say so once, in the
  guide, with the library's own line.

**Old links.** A permalink that holds a month code of these five calendars must open the same day. First
list which tools keep a month code in their state. If none does, say so and skip this. If one does, new
links carry a version mark, and a link without it is read by the old codes (`M19` alone is ambiguous).
Use one shared decoder for all of them, and test both forms.

## 2. Reckoning and core fields (A5, A6)

- Every site call to Hindu lunisolar add, subtract or diff passes the reckoning the reader chose. Printed
  calls show it.
- Results gain `monthsInYear` and other core fields. Update expected objects in tests, and any width sample
  they widen. A tool shows a new field only where it helps its question.

## 3. Easter reckoning (B-F1, B-F2)

- `computus` is always passed and always shown in the printed call: `easterSunday(year, "gregory")`, positional,
  no options object. The values are `gregory` and `julian`.
- Callers: `lib/moving-feasts.ts:331-332,361-368,785-811`, `lib/holiday-lib.ts:39-41`,
  `lib/holiday-rule-builder.ts:202,271`, `lib/holiday-rule-builder-mount.ts:300`,
  `lib/dox-tool-schemas.ts:1017`, `lib/webmcp/tools/moving-feasts.ts`, `test/holiday-lib.ts`,
  `tools/moving-feasts.mdx` links.
- `lib/holiday-codec.ts:170,245,263,309`: old links left the Gregorian reckoning out or wrote `gregorian`.
  Both still decode, to `gregory`. New links always write the value.
- In the holiday rule builder, a new Easter rule starts with no reckoning chosen and is refused with one
  sentence until the reader picks one.
- Presets that use Easter state the reckoning in their label.

## 4. Holiday rules for computed calendars (A7, B-F3, B-F4)

The rule builder's calendar picker offers every calendar the new rule kind accepts, from slice 1's list,
alphabetical, with the version field shown for a calendar that needs one and nothing chosen in it. The heavy
adapters load only when such a calendar is picked.

The library's new kinds, `computedFixed` and `computedCycle`, hold functions
([library slice 5](../../../domination/specs/CORE-136/05-computed-holiday-rules.md)), so a link cannot store them.
The codec stores plain data (calendar id, version, month code and day, or the cycle position) and one shared
module builds the rule's functions after that calendar has loaded.

`julianFixed` and `revisedJulianFixed` are gone from the library. An old link that holds one decodes to the
same stored data for the `julian` or `revised-julian` calendar and gives the same dates. Users of the old kinds:
`fixed-feast-finder`, `holiday-rule-builder`, `lib/holiday-codec.ts`, `lib/dox-tool-schemas.ts`,
`calendrical-calendars.ts` and two guides (grep `ulianFixed`). The chat and WebMCP schemas take the stored data too,
never a function.

If the library accepts a day counted from the end (`-1`), the day field offers "Last day of the month".

## 5. Callers of the locale-name readers and the pattern parsers (B-F5, B-F8, B-F11)

`getLocaleMonthNames` and `getLocaleEraNames` now read `-u-ca-`. The pattern parsers give `""` for `th-TH` and `fa-IR`
unless the tag names a calendar. Check every caller and every printed example: `ssim-date-reader`, `ccsds-*`,
`code-b-day-ruler`, `aviation-lib`, `edi-widgets`, the formatting, parsing and month-day guides, `mistakes/`,
`scenarios/` and `migrate/`. A tool that offers those locales passes the tag with its calendar named, and shows it.

## 6. Split `moving-feasts` (T14)

`lib/moving-feasts.ts` (820 lines) and `lib/moving-feasts-mount.ts` (618) become the usual files:
`-state.ts`, `-read.ts`, `-view.ts`, `-mount.ts`, on `lib/calendar-tool-mount.ts` (`latestScan`, `wireCalls`,
`wireResults`) and `toolFooter`. No module over 400 lines, no closure over 150. No change to what the
reader sees beyond slices 1 and 2. Its mount test must pass unchanged, except for `gregory`, before and
after the split. Do the split as its own step, before section 3's edits in the same file.

## Tests

- A Baháʼí year: codes run `M01` to `M20`; the converter, bench and year tool agree.
- A Tibetan year with a leap month: the code is that of the month before it, and the printed name is the
  almanac's number.
- Codec round trips: Easter rule with each reckoning; an old link with none; an old `gregorian`; an old
  `julianFixed` and `revisedJulianFixed` link, same dates as before; one `computedFixed` and one `computedCycle` rule.
- Rule builder: Easter with no reckoning is refused; a computed-calendar rule returns the library's dates.
- Bundle: the rule builder's first load does not include `calendrical/*` modules (extend the existing module
  graph test; no new script).

## Acceptance

- [ ] `grep -rn "M18L" src` finds only the old-link decoder and its test.
- [ ] `grep -rn '"gregorian"' src` finds only the codec's old-link case and unrelated prose.
- [ ] Generated reference pages, corpus and playground seeds are regenerated, not edited.
- [ ] Duplication pass: `dox-tester` greps the split files for a copy of `latestScan` or a second calls block.
