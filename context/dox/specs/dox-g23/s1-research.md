# Slice 1 · Research: update lag and tz copies

**Agent:** `researcher` ([research skill](../../../../.agents/skills/research/SKILL.md)). Runs
alongside slices 2–4. Slice 5 needs its output.

## Why this slice exists

Figure 7 measures the days from a published decision to the tz release that models it. No code
can compute a decision date: it is a dated fact from a government publication, which is law. So
the date lives in the research file, and the page links it there ([index decision 2](./index.md)).
The tz release dates come from the `Release` headers in tz `NEWS`.

## Output

1. **New file** `context/domination/research/us-permanent-daylight-time/update-lag.md`, holding
   section `## 6. How fast a rule change reaches tz` (number it after `corrections.md` §5). It is
   long-lived and cited from the page, so it states facts only: no plan or story wording.
   - **`### 6.1 Decisions and tz releases`.** A table with one row per change:
     place, the decision, the date the decision was published, its primary link, the tz release
     that models it, that release's date (from the `NEWS` header), and the date clocks first
     differ. Include, as a minimum:
     - British Columbia (2026b)
     - Alberta (2026c)
     - Northwest Territories (2026d)
     - Manitoba (2026e)
     - Mexico 2022 (2022f; law published 2022-10-28, clocks changed 2022-10-30;
       [bodies 1.1 row 3](../../../domination/research/us-permanent-daylight-time/bodies.md))
     - the Chihuahua border strip (2022g)
     - Cuba (2026f)

     Add other changes in `NEWS` from 2022 to 2026, such as Kazakhstan (2024a) and Paraguay
     (2024b/2025a), but only where the government's own publication can be found. For each row,
     say whether tz modelled the change on its legal date or on another date. For British
     Columbia, tz NEWS 2026b says the model uses 2026-11-01 02:00 instead of the legal date. That
     is the "temporary hack" for CLDR 48 / ICU 78.
   - **`### 6.2 The copies a change must reach`.** For each copy: who ships it, how a change
     reaches a device, and one primary link.
     - ICU's `zoneinfo64` in browsers and Node
     - Java's tzdata, including the `TZUpdater` tool
     - Windows' own time-zone registry, updated through Windows Update
     - the operating-system tzdata packages

     Link the Canada checker's runtime-minimums card for the per-runtime versions; never repeat
     its rows.
   - **`### 6.3 Sources`.** Every link, primary only.
2. **Index:** add one row for `update-lag.md` to `context/domination/research/us-permanent-daylight-time.md`,
   in the same shape as the rows for `bodies.md`, `us-law.md` and `corrections.md`.
3. **Link check of the page's existing primary links**, recorded in 6.3 as "opened on <date>":
   - the DOIs in `bodies.md` 1.2, 1.3, 3.1 and 3.2
   - the European Commission summertime page
   - the four tz files
   - the esrs.eu PDF. It returns 403 to automated clients, so open it in a browser and keep the
     archive capture as the second link.

   Record any link that fails, with its working replacement, in `corrections.md` §5.

## Rules

- International bodies first, then multinational, then each national government as a labelled
  peer.
- Primary sources only. Never cite a peer date library, a news summary or Wikipedia.
- Dates are ISO 8601 calendar dates. Say which calendar day a timestamp falls on when its zone
  matters, for example a `NEWS` header in −07:00.
- Headings must give stable GitHub slugs: no punctuation beyond what `github-slugger` keeps
  predictably. Slices 2 and 5 link `#61-decisions-and-tz-releases` and
  `#62-the-copies-a-change-must-reach`. If a heading changes, report the new slug.
- Nothing in the file names this story, its issue or its spec. Planning files are deleted at
  close-out.

## Definition of done

- `update-lag.md` exists with 6.1–6.3. Every row in 6.1 has a decision date, a primary link, a tz
  release and its `NEWS` date.
- The index row is added. `pnpm exec oxfmt --check` passes on the changed Markdown files.
- The report back lists:
  - the final anchors
  - every row's three dates
  - any change the researcher could not source, so slice 5 leaves it out rather than guessing
- No file under `apps/` is touched.
