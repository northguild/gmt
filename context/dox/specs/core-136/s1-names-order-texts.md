# Slice 1: names, order and shared texts

Findings T1, T2, T3, T5, T6, T7, T8, T16. Paths are under `apps/dox/src/`. Mostly deletions.
**Shares files with** slices 2 and 3 (tool views) and 7 (`data/calendar-coverage.ts`): finish this one
first.

## 1. One name per calendar (T1, T2)

- `lib/calendar-systems.ts` becomes the home of Temporal calendar names: one list of `{ id, label }`,
  moved from `TEMPORAL_NAMES` in `data/calendar-coverage.ts:31-44`. Keep the type check that fails
  `astro check` when `CalendarSystem` gains an id. Type-only import from gmt, so no polyfill.
- Computed calendars keep their label in `lib/calendrical-calendars.ts` (row or
  `CALENDRICAL_OUTSIDE_REGISTRY`). `data/calendar-coverage.ts` reads both and holds no names.
- Label changes:

| Id | Label | Was |
| --- | --- | --- |
| `dangi` | Dangi (Korean) | "Dangi" in the chart, "Korean" in `lib/lunar-calendars.ts:45` |
| `khmer-lunar`, `lao-lunar`, `thai-lunar` | Khmer lunar, Lao lunar, Thai lunar | also "Khmer", "Lao", "Thai" |
| `bahai` | Baháʼí (U+02BC) | also "Badíʿ" |
| `islamic-*` | Islamic (civil), (tabular), (Umm al-Qura) | also "Umm al-Qura calendar"; see the owner decision in [index.md](./index.md#decisions) |

- These hold ids and read the label: `lib/lunar-calendars.ts`, `data/four-moon-days-planner-presets.ts`,
  `data/holy-day-across-three-calendars-presets.ts`, `lib/crescent-month-starts.ts:50`,
  `lib/calendar-converter-mount.ts:100`, `lib/holiday-rule-builder-mount.ts:229`.
- "Badíʿ" stays only as the calendar's own name, explained in one sentence on
  `tools/nineteen-day-year.mdx` and `tools/sunset-day-switch.mdx`. Controls and plates
  (`lib/nineteen-day-year-view.ts:80`, `lib/sunset-day-switch-view.ts:91`, `-mount.ts:154`) say "Baháʼí".
- Ids in chat schemas, WebMCP and permalinks **do not change**. Only the printed names do.

## 2. One order, and it says so (T3)

- `byLabel(rows)` in `lib/calendar-systems.ts`: `localeCompare` with a fixed `"en"` locale.
- Every picker, lane list and legend of different calendars uses it: `CALENDAR_SYSTEMS`,
  `CALENDRICAL_CALENDARS`, `LUNAR_CALENDARS`, `MOON_DAY_CALENDARS`, both presets files above.
  Sort where the list is built, once, not in each mount.
- The shared picker field's hint reads "In alphabetical order." `lib/buddhist-year-check-template.ts:54`
  and `tools/waxing-and-waning-dates.mdx:21` use that text.
- Versions of one calendar shown side by side (both kurup, three Bangla rules, three Zoroastrian
  variants) keep their order.
- Look for code that reads "the first row" as a default (`LUNAR_CALENDARS[0]` and the like). An opening is
  named by id in a preset, never by position.

## 3. Shared texts (T6, T7, T8)

`lib/calendrical-text.ts` already has `NO_CALENDAR_DATE`, `NO_DATE` and `NO_LOCALE_TEXT`. Add:

| Export | Text |
| --- | --- |
| `SIGNAL_TEXT` | moved from `widgets/families/holiday/signal-plates.ts:18`, unchanged |
| `refusedSentence(what)` | "The library cannot read this year." with `what` as `year`, `date`, `month` or `Long Count` |
| `rangeSentence(first, last)` | "This calendar has dates from {first} to {last}." |

- Replace the sentences listed in T7 and the redeclared texts listed in T8 (about 30 places, all with
  file and line in the [audit](../../../domination/research/CORE-136/dox-audit.md)).
- Every tool that can answer "no date in this calendar" shows `rangeSentence` beside it, with the range
  from the calendar's own `*_RANGE` constant. Slice 2 gives those constants one home; import them
  where they are now.
- Check that no text that is held as a width sample (`lib/lent-window-view.ts:196` and its like) loses its
  sample.

## 4. Amber means refused (T5)

The readers of `nineteen-day-year` (`-read.ts:91`), `twin-birthdays-finder` (`-read.ts:327`) and
`moving-feasts.ts:529` return `outside` as well as `refused`. Copy the shape of
`lib/galungan-across-the-years.ts:133`. `outside` prints `NO_CALENDAR_DATE` and `rangeSentence` in plain
ink. The WebMCP tools call the same reader, so their answers gain the same state.

## 5. Presets folder (T16)

Move `lib/{calendar-converter,lunar-birthday,lunar-new-year-finder}-presets.ts` to `data/`.

## Tests

- `lib/calendar-systems.test.ts`: every id has one label; labels are unique across Temporal and computed
  lists together; `byLabel` puts "Coptic" before "Dangi (Korean)" before "Ethiopic".
- One table test over the calendar pickers' rendered options: sorted by label, no option text equal to its
  raw id, hint present.
- `lib/calendrical-text.test.ts`: the three new exports.
- The three readers: a year outside the range gives `outside`; letters give `refused`.
- Update tests that pin the old labels or order. Do not delete an assertion to make one pass.

## Acceptance

- [ ] Every calendar tool takes "NO SIGNAL" and "no date in this calendar" from `lib/calendrical-text.ts`. Kit builders and tools outside the calendar pages keep their own literal, so the calendar registry stays out of their bundles.
- [ ] No list in a widget prints `islamic-tbla`, `roc` or `ethioaa` as its text.
- [ ] Old permalinks to the converter, birthday and new-year tools still open the same state.
- [ ] Duplication pass: diff adds under 600 lines; `/ui-standards` is clean; `dox-tester` greps for a second
      name map, a second `localeCompare` sort and any new sentence starting "the library read".
