# CORE-136 — Core: Calendar audit before 1.27.0: accuracy, consistency and neutrality

**Scope:** Audit every calendar feature in `packages/gmt` and on the Dox site for accuracy,
consistency, political and cultural sensitivity, and neutrality, and fix every finding in this
story's PR. Bring the Dox pages that present the calendars up to date with them. Runs after
CORE-132 to CORE-135 and carries the 1.27.0 `Cut`. The full text is GitHub issue #674.

## Gap

Release 1.27.0 ships the calendars built since 1.26.0 (CORE-118 to CORE-135). Each story was
checked on its own; none has been checked side by side, or for how the library and Dox describe
the communities that use them. The site also still presents calendars as a side feature.

## Scope

- **Accuracy:** dates match the calendar's authority or a published source at epochs, leap
  months, skipped and repeated days and range ends; documented ranges match the code.
- **Consistency:** one function set, naming, invalid-input value, option set, era and month-code
  style, holiday-rule kind and JSDoc shape across calendars; computed calendars work wherever
  Temporal calendars do; shared logic lives once.
- **Sensitivity:** community terms, Unicode and CLDR naming, correct spelling; no side taken on
  territory, statehood or religious authority; beliefs described as beliefs.
- **Neutrality:** the caller names the version or authority, GMT picks no default; no fixed
  ordering by community, country or region; every claim sourced, each side of a dispute cited.

## Dox pages

The four checks above apply to all of this text too.

- **Calendar tools:** the same things work the same way in every tool: the calendar picker, names
  and order; the choice of version or authority, with none preselected; the text for a date
  outside the range; sources; the chat button; layout and copy output. Shared parts live once.
- **`/upstream`:** the headline figures come before the prose, visible on a phone and a laptop
  without scrolling. Today they sit inside the tracker, the page's fourth section. Tables and the
  long native-engine list become cards that show the project, the bug in one line, its status and its
  link. Figures come from `upstream-filings.json`, never typed in.
- **`/why-gmt`:** the calendar section moves up from near the end of the page, and shows what a
  caller can do (convert, add, subtract, name the version, build holiday rules) with a live
  example, before the coverage chart.
- **Comparison with other libraries:** `/compare` has calendars only as one line in its covers
  row. Add a calendar-by-library table: converts and adds, only prints, or neither. Re-measure
  every library once the last calendar has merged. Also survey the calendar plugins and the npm
  packages made only for calendars, which the current measurement leaves out.
- **Homepage hero:** decide whether calendars belong in the headline, the tagline, the page
  description and the "World calendars" card, which names four calendars today. The owner picks
  the wording from candidates. A "most calendars" claim ships only if the survey above supports
  it, worded to match what was measured, and it links to the comparison.

The owner's tagline: "The most tested date and time library for JavaScript. Time zones, transport and
the world's calendars." "Give Me Temporal" stays as the title.

## Phases

1. **Pre-audit spike** — findings in
   [research/CORE-136.md](../research/CORE-136.md), written before the story starts.
2. **Fix** every spike finding still present once CORE-135 has merged, test first.
3. **Independent audit** by a reviewer that has seen neither the spike nor the fixes.
4. **Fix again**; repeat 3 and 4 until an audit finds nothing.
5. **Dox pages:** the tools are audited with the calendars in phases 1 to 4. The page changes
   and the re-measured comparison come after the function names are final, and before the last
   audit, so that audit covers them.
6. **Upstream** defects in CLDR, ICU or a Temporal engine are drafted for filing.

## What gmt provides (do not re-implement)

- Calendar fields (`CORE-116`), chinese and dangi (`CORE-117`), the computed-calendar base
  (`CORE-118`)

## Verification

- The spike and each audit have a findings list; every finding is fixed or answered with a
  source.
- The last audit finds nothing.
- Each Dox page above is changed as described, and the owner has approved the hero wording.
- Every comparison figure is generated from a dated measurement.
- The same tests pass on Node and in every browser engine; `pnpm run validate` is green.
- At close the research file is deleted; lasting rules move to code comments or
  `context/coding-standards/`.
