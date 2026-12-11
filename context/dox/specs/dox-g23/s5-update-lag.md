# Slice 5 · Figure 7: update lag and the tz copies

**Agent:** `dox-builder`. Needs slice 1 (research anchors and dates) and slice 3 (cards and
`sourceLine`). Paths are under `apps/dox/`.

## Goal

Add card `sunshine-impl-lag` after `sunshine-impl-split`, making the order: zones, winter,
names, dst-check, past, split, lag, invite. A new rule reaches a device in three steps: tz
publishes a release, a runtime or operating system ships it, and the device installs it. For
each recent change researched in slice 1, the card shows three counts of days:

- from the published decision to the tz release
- from the tz release to the first clock change
- from the decision to the first clock change

It then names the separate copies a change must reach.

## Data: `src/data/tz-update-lag.ts` (+ test)

This data is shared by the checkers. The Canada and Morocco pages can import it as it is.

```ts
export interface TzUpdateLagRow {
  readonly place: string;            // "British Columbia", from the research row
  readonly decided: string;          // PlainDate, published decision (research 6.1)
  readonly release: string;          // "2026b"
  readonly released: string;         // PlainDate, NEWS release header date
  readonly clocksDiffer: string;     // PlainDate, first day clocks differ under the new rule
  readonly research: SourceLink;     // research 6.1 anchor, via SOURCE
}
export const TZ_UPDATE_LAG: readonly TzUpdateLagRow[];
```

- **Rows.** Only the rows slice 1 sourced. Leave out any change the researcher could not source,
  and list the omissions in the report.
- **Dates.** These are cited historical dates: literals that do not age, each with its research
  link.
- **No sums.** No count of days is stored. Every number is computed.
- **Links.** Extend `SOURCE` (slice 2) with the 6.1 and 6.2 research anchors and each vendor's
  primary page from research 6.2. The vendors are ICU, Java tzdata / TZUpdater and Windows.

## Facts and wording

- **Fact function.** In `clock-change-implications.ts`, add `updateLag(rows)`. For each row it
  returns `{ ...row, decisionToRelease, releaseToClocks, decisionToClocks }`, using `diffDate`
  from `@northguild/gmt/plain/calculate`. A negative count stays negative: tz sometimes models a
  change before the decision date. The wording says "before" or "after" from the sign, never by
  hand.
- **Card wording.**
  - One `ol` item per row: place, release (`{code}`), and the three counts in words. The item
    links to its research row and to tz `NEWS`.
  - Say in one sentence that tz modelled British Columbia's change on 1 November 2026 rather than
    on its legal date. Write "rather than the day it took effect", because the wording test bans
    "legal".
  - Name the copies: ICU in browsers and Node, Java's tzdata, Windows' own time-zone registry,
    and the operating-system tzdata packages. Give each one its primary link.
  - Link the Canada checker's runtime-minimums card for which runtime versions carry each
    change. Use its existing anchor, or add an `id` on that card if it has none: one attribute,
    with no copied rows.
  - `sourceLine` names the build's tz version and `diffDate`.
- **Dated and tense-free.** Write "tz 2026b, released 22 April 2026, modelled …". Format dates
  with `longDate`.

## Tests: an independent count

- **Counts.** Each count equals `Temporal.PlainDate.from(a).until(b).days` (the polyfill, not
  gmt), with the sign kept.
- **Row shape.** `released` falls on or after `decided` whenever the research row says so. Each
  `research.href` fragment is a real heading slug in `update-lag.md` (reuse the slugger check
  from the slice 2 sources test, extended to that file).
- **Agreement with the runtime.** For each row whose `release` sorts at or before
  `runtimeTzVersion()` (compare release names as strings, `2026b` < `2026e`), the helper's
  `changeDays` for that place's zone must show no change in the year after `clocksDiffer`. The
  exception is a row the research marks as a reintroduction of changes. The row needs a `zone`
  field for this: add it, taken from the tz files.
- **Cards.** The card test, with fixture rows, covers a negative count and a zero count.
- **No network.**

## Definition of done

- The card renders with every row and every copy linked. All eight implication cards are present,
  in order.
- **Lifetimes:** pure and synchronous.
- **Duplication pass:**
  - `rg -n "TZUpdater|zoneinfo64|time-zone registry" src` matches only the data, the wording and
    their tests.
  - `rg -n "diffDate\(" src/data` is empty: computation stays in the lib.
- `pnpm --filter @gmt/dox exec vitest run <changed tests>`, `pnpm dox:lint` and `pnpm dox:check`
  pass.
- Report back each row's three counts as rendered.
