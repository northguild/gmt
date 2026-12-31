# Tiers 0–1 · Hand-written pages

Rules and traps for the guides, About, comparison and migration pages. Index: [index.md](index.md).

- Guides under `src/content/docs/guides/` hold every feature's explanation; READMEs hold none, so
  a story that changes a function adds to a guide, never to a README. Industry guides are the
  generated `guidesIndustriesSidebar`.
- DST walkthroughs and holiday presets lead with London and Sydney; New York appears only as a
  labelled peer or where the subject is a US code.
- How-to guides carry `industries: [core]` and avoid generic words in titles and descriptions
  (the refusal tests in `search.test.ts` count weak matches).
- `/about/` (`content/docs/about.mdx`, `prev: false`, no `industries`) has the sections of
  northguild.dev's About page: headings in MDX, one component each in `src/components/about/`.
  People, repos, projects, addresses and wording live only in `src/data/about.ts`, which the
  components, the `.md` twin (`mdx-jsx.ts`) and `astro.config.mjs` read, so its imports are
  relative. Class and id names follow
  [tier-3-chrome.md § Names ad blockers hide](tier-3-chrome.md#names-ad-blockers-hide), held by
  `scripts/about-built.test.ts`.
  - **Owner order** (`src/lib/owner-order.ts`): the owners are equal partners, so an inline script
    shuffles them before first paint, then the one with the newest merged pull request across
    `OWNER_REPOS` goes first. It sends one small GitHub search per owner; listing each repo's pull
    requests downloads megabytes and can miss an owner. Unless every owner has an answer, or with no
    JavaScript, the list stands. The
    swap moves no box (`scripts/about-owners-holds.browser.test.ts`) and is skipped while focus is
    inside the list.
  - **Fiscal host logo**: the host's white logo, unchanged (its guidelines ban stretching,
    cropping, recolouring and effects). No plate in the dark theme, a dark plate in the light one
    and in forced colours, same box in all. Its credit is `OSE_LOGO` in `data-credits.ts`.
- `/compare/` and its text twin render from the same builders (`library-compare-tables.ts`,
  `mdx-jsx.ts`); measured figures come only from `gmt-stats.json` and `library-measurements.json`
  (`src/data/library-measurements.json` is the one source; a re-measurement edits it alone, then
  `pnpm stats:sync`). Its card list is `gmt-compare-grid`, not `-cards` (the site frames every
  class holding `card`).
- Its Calendars section has three lists. GMT's calendars and counts are worked out from the code
  (`data/calendar-coverage.ts`, with ranges and limits from `CALENDAR_FACTS`), and the other
  libraries' lists from their measurements. Packages outside the page are a hand-kept, dated list
  (`data/calendar-survey.ts`). Gregorian and ISO 8601 are not counted.
- A count of calendars sits beside its limits or a link to them. A hand-written "most calendars"
  claim says it counts date arithmetic: a converter-only package lists more calendars than GMT.
- Migration pages draw data and compute nothing. Facts and links only, no adjective about another
  library; clauses cite tc39.es, rfc-editor.org, unicode.org or iso.org only. The date-fns and
  Luxon pages say `isValidDate("20240212")` is `false` on purpose. A page quotes a behaviour case
  by id (`checkedLine("<id>")`), never by retyped result. Migration pages are not in the chat corpus.
- **Behaviour matrix runner.** `scripts/behaviour-matrix/` is outside the workspace with exact
  pins and its own `pnpm-workspace.yaml`; run it by hand with `TZ=Asia/Kolkata pnpm matrix`. It
  exits 2 when the polyfill and native Temporal disagree or `TZ` is UTC. `date-ban`, oxlint's
  date-library rule, fallow and Renovate skip it.
- **`/native-engines/` runtime figures are dated.** Table cells are structural facts with no
  version. A version or figure goes only in a `### Bun` / `### Deno` section that opens "Measured
  on <date> with <runtime version>", in the past tense, and is not refreshed each release
  (`native-engines.test.ts`). When re-measuring, move date, versions and figures together. Deno's
  `process.versions.tz` and `.icu` are fixed strings, so never quote them; count a language only
  when `Intl.getCanonicalLocales` returns its code unchanged.
- Each measured figure and the first-day install commands are on one page only (the latter on
  `/install/`, which types no version). Deno's flag is `--minimum-dependency-age`, not its alias.
- The engines `/bundle-size/` says the polyfill's retirement (#316) waits for do not include Bun or
  an unreleased Node line, although the weekly run tests both.
- `agent-prompt.test.ts` keeps `AGENT_PROMPT` equal to the fenced prompt in `README.md`,
  `packages/gmt/README.md` and `CONTRIBUTING.md`; change all three in one edit.
