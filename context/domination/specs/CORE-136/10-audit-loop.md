# Slice 10: independent audit, repeated until clean

Phases 3 and 4 of [the issue](../../issues/CORE-136.md). **Last**: after slices 1 to 9 and the Dox slices, so that it covers the pages too.

## Who audits

A fresh `gmt-reviewer` each round. It gets the brief below and the working tree, and nothing else. **Never** give it this spec folder, `context/domination/research/CORE-136*`, the issue's findings, the Dox spec, or a list of what changed, and tell it not to open those paths. Later rounds use a new agent that has not seen the earlier findings. A reviewer that knows the
answers only confirms them.

## Brief (hand over as it stands)

> Audit every calendar feature of `packages/gmt` (source, JSDoc, tests, changesets, Intent skills, READMEs) and of the Dox site (`apps/dox`: tools, guides, slides, generated data). Do not read `context/domination/` or `context/dox/specs/`. Four checks:
>
> 1. **Accuracy.** Dates agree with the calendar's authority or a published source: epochs, leap months, skipped and repeated days, range ends. Documented ranges and examples match the code: run them.
> 2. **Consistency.** One function set, naming, invalid-input value, option set, era and month-code style, holiday-rule kind and JSDoc shape across calendars. Shared logic lives once.
> 3. **Sensitivity.** Community terms, Unicode and CLDR naming, correct spelling and characters. No side taken on territory, statehood or religious authority. Beliefs are described as beliefs.
> 4. **Neutrality.** The caller names the version or authority; GMT picks no default. No ordering by community, country or region. Every claim has a source, and each side of a dispute is cited.
>
> For each finding give: file and line, what is wrong, how you showed it (a command or a source you opened), severity, a fix. Do not report taste. Then list what you did not check. "Nothing found" is a valid result.

Split a round among three auditors if one cannot cover it: computed calendars; Temporal calendars with formatting, parsing and holiday rules; Dox. Each gets the same brief plus its area.

## Areas a round must cover

Give the auditor this list as areas only, with no hint of expected results:

- Festival dates of the Thai, Lao and Khmer calendars against government holiday lists or gazettes, at least five years each, one with a leap month.
- At least 40 spot dates over all computed calendars, each against a table **opened** in this round, not remembered.
- The two lunisolar code paths, line by line: `packages/gmt/src/internal/lunisolar/` and the code chinese and dangi use.
- The bundle size check's `absent` lists: does each `calendrical` entry list every other calendar's data?
- `apps/dox/src/content/docs/guides/**/calendar-systems.mdx` in full, every slide that shows a calendar, and every calendar tool page.
- Round trips, for every calendar: convert, build, convert; add then subtract; diff then add; format then parse with the calendar named.
- The caller's view: call each public calendar function with a missing, misspelt or wrongly typed argument.
- Two texts the earlier work could not open: the Texas Tech page on the Vietnamese calendar and the World Council of Churches' Aleppo statement of 1997 on the date of Easter. If still closed, no GMT text may rest on them.

## After each round

1. The main session sorts findings: **fix** or **answer with a source** the reader can open. "By design" needs the standard or the recorded GMT rule. Nothing is deferred, turned into a new issue, skipped or marked `todo`.
2. A wrong result is fixed as a class: test first, and the same test over every calendar. `tdd-dev` for code, `tester` for the matrix, `dox-builder` for pages.
3. A question only the owner can settle is asked at once, with a recommended answer.
4. Start the next round with a fresh auditor. A round counts as clean only if it finds nothing in **all** areas and its "not checked" list is empty or answered.

## Upstream

None is known today. If a finding turns out to be a fault in CLDR, ICU or a Temporal engine: reproduce it on the engine alone, search its tracker for a duplicate, write the exact text and show it to the
owner. File only on the owner's approval. GMT adds no guard ([runtime-workarounds.md](../../../coding-standards/runtime-workarounds.md)).

## Close-out, once, after the clean round

One run serves this spec and the Dox spec's slice 8; do not run the gates twice.

- Tell the owner before the single build: the dev server reads `packages/gmt/dist`.
- `pnpm run validate`; `pnpm size`; the bench rows of slice 5; the same tests on Node and in all browser engines.
- `entries.root.minified` may be raised only by a reviewed edit; expect growth from slices 6 and 7 and less from slice 5.
- One changeset pass over the calendar changesets: they were written story by story, so check they state the final names (`reckoning`, `computus`, `M19`, `M20`, leap codes) and no retired ones.
- `finalizer`: lasting rules go to code comments or `context/coding-standards/`; then the issue file, this folder and the research files are deleted and the tracker row is closed.
