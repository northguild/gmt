# Slice 4 — Retire the refusal text

Index: [index.md](./index.md). Waits for library slice 4 (D33 deleted: `lunisolarRefusal.ts`, its
repros and its `scripts/lib/workarounds.mjs` entry) and library slice 5 (`calendar-strings.md`,
the compat snapshot).

This slice has no tool. It changes the site's text and data to stop saying that GMT refuses
`chinese` and `dangi`. It has two parts, and they land at different times.

## Part A — site data and tests, in the same change as library slice 4

When library slice 4 deletes D33, three Dox tests break. Part A lands **with** library slice 4,
before any full validate, never after it:

| File | Change |
| --- | --- |
| `apps/dox/src/data/upstream-filings.json`, `fullcalendar/temporal-polyfill#128` and `#132` | `gmtGuard: "D33"` → `null`; `gmtNote` → "GMT computes Chinese and Dangi dates itself, so this difference can't affect GMT." (`upstream-filings.test.ts`: every `gmtGuard` must exist in `repros.ts`, and a filing has exactly one of the two.) Keep `outcome`, `fixedIn` and `state` unchanged. |
| `apps/dox/src/data/temporal-compat.ts` line 183 | Delete the `D33` description. |
| `apps/dox/src/data/temporal-compat.json` | Not edited by hand: library slice 4 regenerates it (`pnpm compat:snapshot`). Part A checks that it has no `D33` group. |
| `apps/dox/scripts/canary/workaround-state.test.ts` | Delete the `the D33 group in scripts/lib/workarounds.mjs` describe block. Keep the shared `workaroundState` rows above it. If no other test exercises a group without `engines` once it is gone, move that one case into the table above, using a group that still exists. |

`grep -rn "D33" apps/dox --exclude-dir=node_modules --exclude-dir=generated` finds nothing. The
library's own grep (`packages scripts context`) does not cover `apps/dox`, so this one is needed.

## Part B — guide, upstream page and deck, after library slices 4 and 5

### `guides/core-date-operations/calendar-systems.mdx` (lines 37–47)

- **The union:** 16 ids, in the order `packages/gmt/src` declares `CalendarSystem`. The builder
  copies them from the source and does not retype them.
- **"`chinese`, `dangi`, `islamic` and `islamic-rgsa` are not supported."** becomes
  "`islamic` and `islamic-rgsa` are not supported."
- **The paragraph about observatories and empty values** (from "On a runtime that prints a
  Chinese or Dangi date…" to "…keeps its own text.") is replaced by:

  > GMT computes `chinese` and `dangi` dates itself: from the ICU4X year tables for 1900–2102,
  > and from the mean motion of the Sun and Moon outside them. Every runtime gives the same
  > year, month code and day. A format function prints those fields in the runtime's own words,
  > so two runtimes may spell a month differently, but both name the same month.
  > [Lunar New Year Finder](/gmt/tools/lunar-new-year-finder/) compares GMT's dates with the
  > browser's built-in Temporal.

- If the guide lists the calendars on a page section, or in a table, add the two ids there too.
  The builder reads the whole file, not only lines 37–47.

### `upstream.mdx` (line 68)

Cut the sentence "On a runtime whose Chinese or Dangi dates differ, GMT's formatters return their
empty value for such a date instead of a date that depends on the runtime." In its place:

> GMT computes Chinese and Dangi dates itself, from the same ICU4X year tables, so its dates do
> not change with the runtime.

The rest of the paragraph (the #128 report, #132 and the maintainer's decision) stays as it is.
It is a record of what happened.

### The deck (`apps/dox/src/slides/give-me-temporal/`)

**`intl-date-calendars.json` does not change.** It records how `@internationalized/date` handles
`chinese` (it falls back to `gregory`), not how GMT does. `stand-ins.ts` throws if that ever
changes. The deck's stale refusal text is in three other places:

| File | Today | Becomes |
| --- | --- | --- |
| `Deck0.astro` lines 361–363, the `gmt-run-note` | "GMT gives no date here, on purpose. Its calendar functions do not support the Chinese calendar, so this call returns nothing on every machine. No date is better than a wrong one." | "GMT works out the Chinese calendar itself, so this call gives 6 February on every machine." |
| `Deck0.astro` line 374, the speaker note after "Press →: back to the Earth, with GMT's code." | The same refusal, plus "GMT's format functions print a Chinese date only on a runtime that agrees with the Purple Mountain Observatory. Anywhere else they return an empty string." | Say: "GMT works out the Chinese calendar itself, so this call gives 6 February on every machine, whatever the browser's own calendar data says." |
| `content.test.ts` lines 144–158 | The title says "except the Chinese holiday GMT's calendar functions do not take"; it expects `dayOff: ["lost"]`; there is a comment explaining why | Title: "gets every expected value". `dayOff: ["right"]`: `holidayDates` with `chinese M01 1` in 2027 returns `["2027-02-06"]`, which is the step's `want`. Delete the comment. |

- The note's "6 February" is the step's `want`. If it is not already read from `GMT_CALLS`, the
  builder reads it from there, as the deck's other notes read their dates. It is never typed in
  twice.
- Slide text is for the audience: a line that helps a listener, with no data-model detail. The
  deck's rules are in [slides](../../built/slides.md).
- **Never run `slides-check` or `table-fit` locally.** CI runs them.

### Other text

- Search the site for "not support", "Purple Mountain", "KASI", "sentinel" and "empty value"
  near `chinese` or `dangi`: `rg -n -i "chinese|dangi|lunisolar" apps/dox/src --glob '!generated/**'`.
  Rewrite each hit that still describes the refusal. Leave history alone: the upstream
  record, and the deck's account of the polyfill's 7 February.
- The generated reference pages come from JSDoc. Library slice 4 rewrites that JSDoc; the site
  only regenerates the pages and edits nothing by hand.
- The chat corpus is generated too (`gmt-corpus.json`). Regenerate it; never patch it.

## Files

| File | Layer | Part |
| --- | --- | --- |
| `src/data/upstream-filings.json` | site data | A |
| `src/data/temporal-compat.ts` | site data | A |
| `scripts/canary/workaround-state.test.ts` | test | A |
| `src/content/docs/guides/core-date-operations/calendar-systems.mdx` | content | B |
| `src/content/docs/upstream.mdx` | content | B |
| `src/slides/give-me-temporal/Deck0.astro` | deck | B |
| `src/slides/give-me-temporal/content.test.ts` | test | B |

## Definition of done

- Part A: `upstream-filings.test.ts`, `temporal-compat` tests and `workaround-state.test.ts`
  pass after library slice 4. The `D33` grep above finds nothing.
- Part B:
  - `content.test.ts` passes with `dayOff: ["right"]`, on the rebuilt gmt `dist`.
  - The guide's union matches the source: the reference generator's corpus lists 16 ids for
    `CalendarSystem`, and the guide shows the same 16.
  - The `rg` search above finds no refusal text.
  - `rendered-links` passes for the new link to the Finder. The Finder page must exist first,
    so slice 1 lands before Part B.
- Own tests, lint and `astro check`. The full gates run once at the end of the story.
