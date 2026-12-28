# Slice 5: /upstream

Owner's request 2: readable cards, with figures above the fold. Paths are under `apps/dox/src/`.
**Independent of slices 1 to 4**; can run beside them. It makes `FigureTiles`, which slice 6 uses.
**Shares** `lib/mdx-jsx.ts` with slices 6 and 7. No filing to anyone comes from this slice.

## 1. The new page order (`content/docs/upstream.mdx`)

1. **One sentence and six figures.** "When a test finds a bug in Temporal, in an engine or in the language data,
   we report it. For most of them, GMT already gives the standard's answer; the figures count the ones it does not." Then `FigureTiles`: reports filed by us,
   contributions to other people's reports, closed, answered by a maintainer, calendars proposed, and not
   guarded in GMT. All from data. Two by three at 390px, one row at 1440px, whole block above the fold.
2. **What we sent** (`UpstreamTracker`), as cards.
3. **Bugs in the built-in engines**, generated. **Keep the id `native-engines`**: `upstream.mdx:45` and
   `native-engines.mdx:15` link to it.
4. **Bugs GMT still works around** (`UpstreamDefects`, unchanged).
5. **How it works.** One section from today's "How a fix reaches you", "Why this polyfill", "What this means
   for you", "What kind of bugs" and "How we check each fix", cut to about half. Keep every generated
   figure, the weekly-runs link and the Pulse link. Keep an old heading's id where another page links it;
   grep first.
6. **Beyond Temporal** (`UpstreamListings`, unchanged).

## 2. The cards

`UpstreamCard.astro` replaces `UpstreamFilingRow.astro`. On the card: status badge, title in plain words as the
link, who filed it and when, and what GMT does (one line). Behind a `<details>`: summary, chips, linked
references, last checked. Two columns at 1440px, staggered by content height, one at 390px. Full bevelled
border; **no coloured left edge**; status is in the badge's text, not only its colour.

Three buttons filter: "Temporal and polyfills", "Engines and language data", "Calendars proposed". The group
comes from `filingGroup(f)` plus the new `calendar` field. All cards are in the HTML, so the page works
without JavaScript; the script only hides. Show 12, then "Show all {n}". The filter is a real button group
(`aria-pressed`), announces its count in a polite live region, and takes an `AbortSignal`.

## 3. Data (`data/upstream-filings.json`, `data/upstream-filings.ts`)

- New hand-written filing fields: `engines` (list of `node`, `chromium`, `firefox`, `webkit`), `effect` (one
  sentence) and `calendar` (list of calendar ids or names; one filing can cover several). Add them to **both**
  copies of `HAND_WRITTEN_FIELDS`: `data/upstream-filings.ts:213` and the repo's `scripts/upstream.mjs:150`
  (with `EMPTY_HAND_WRITTEN`). `data/upstream-filings.test.ts:524` holds them equal.
- Calendar proposals to mark. icu4x: 9013, 9030, 9039, 9053, 9054, 9069, 9084, 9085, 9086. CLDR: 7710, 8081,
  19966, 19972, 19974, 19975, 19976, 19983, 19984, 19986 to 19990. Read each to name its calendars.
- New list `engineBugs`: `{ effect, engines, url?, reported: "by-others" | "no", fixedIn? }`, for bugs with no
  filing of ours. `EngineBugs.astro` prints filings that have `engines`, then this list.

## 4. The engine list, checked on 28 December 2026

Re-check each state on its own page when building, and re-run each case on the newest Node. **A closed report
does not mean an engine ships the fix.**

| Bug | State | Row |
| --- | --- | --- |
| nodejs/node#67457 | closed, fixed; right on Node 26.14.0 and 26.15.0 | ours; "fixed in Node 26.14.0" |
| nodejs/node#67076 | open | ours |
| tc39/ecma402#1116 | open | ours; about the standard, so no engine column |
| ICU-23609, 23619, 23620, 23621 | New | ours |
| CLDR-19873 | fixed in CLDR 49.1 | contribution. Scottish Gaelic's full date prints 2024 on Node 26.15.0; re-run the page's own case before calling it wrong |
| WebKit 330688 | fixed 10 December 2026 | ours; "fixed, waiting for a release" |
| WebKit 331724 | fixed 24 December 2026 | ours; the hours at the start of 1 AH print as year 0. Missing from today's page. "Fixed, waiting for a release" |
| WebKit 331725 (Islamic years before the Hijra), 331726 (last day of Chaitra) | New | ours; they replace the two "report to WebKit is pending" lines. Each record names its ICU report, 23626 and 23627: check those states too |
| unicode-org/icu4x#8620 | closed 20 October 2026; Node 26.15.0 still rejects `[a=bc]` | reported by others |
| boa-dev/temporal#529 | closed 18 December 2026; on Node 26.8.2 to 26.15.0 `withCalendar("islamic")` is rejected | reported by others. Re-run with a string annotation; if Node rejects that too, drop Node from the row |
| ICU-23327, ICU-20548 | Accepted | reported by others |
| ICU-23341 | fixed in ICU 79.1 | reported by others |
| Bugzilla 1998020 | New | reported by others |
| Bugzilla 2085525 | Unconfirmed | ours, in the filings data |
| Day rounding on a date that starts twice (`America/Goose_Bay`) | no report; fails on Node 26.8.2 to 26.13.1, right on 26.14.0 | **"not reported by us"**, "fixed in Node 26.14.0" |

The table is a start, not the full list: read every engine, ICU and CLDR filing in the data (ICU-23622 to 23625
among them) and give each one that an engine still shows its `engines` and `effect`.

Each row shows: the effect in one sentence, the engines, the state, and one of "reported by us", "reported by
others" or "not reported by us". Delete "We report each one we find". A bug fixed in every engine listed
moves behind "Fixed in current versions".

Table on wide screens, stacked rows with a bottom border at 390px, no sideways scroll of the page.

## 5. Reuse

`FigureTiles.astro` is `WhyGmtFigures.astro` with its list as input (`figures`, `label`) and a neutral class name;
`WhyGmtFigures.astro` becomes a two-line use of it. Badge, status and summary text come from the three
`lib/upstream-*.ts` modules. `lib/mdx-jsx.ts`: update `renderUpstreamTracker`, add renderers for the
tiles and `EngineBugs`. That file is over 900 lines, so put the new renderers in `lib/mdx-jsx-upstream.ts`.

## Tests and acceptance

- [ ] Data tests: an `engineBugs` row has a `url` exactly when `reported` is "by-others"; each filing with
      `engines` has an `effect`; the figure "calendars proposed" counts distinct calendars, not filings.
- [ ] `lib/date-ban.test.ts:125` and `scripts/llms.test.ts:571,1118` pass with the new component names.
- [ ] The `.md` twin holds the six figures, every card's title and link, and every engine row.
- [ ] Filter test: each button shows its group; counts add up; abort in `afterEach`.
- [ ] No sentence says "pending" about a report that exists, and no typed count is left in the page.
- [ ] Duplication pass: `/ui-standards` clean; `dox-tester` greps for a second tile stylesheet and for the old
      `gmt-why-figures` rules.
