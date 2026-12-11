# Slice 6 · Twin, description, chat text, gates and close-out

**Agent:** `dox-builder`, then `dox-tester` once. Needs slices 2–5. Paths are under `apps/dox/`
unless stated.

## 1. Markdown twin (`src/lib/mdx-jsx.ts` + test)

- **Fix the heading bug.** `keyPointsMarkdown(cards)` always writes `## Key points`, but the
  Sunshine page's heading is "If the clocks stop changing". Change `keyPointsMarkdown` in
  `src/data/clock-change-text.ts` to take the heading as a required second argument, matching
  `keyPoints(idPrefix, cards, heading)`.
  - Canada and Morocco pass `KEY_POINTS_HEADING`.
  - Sunshine passes `US_GUIDANCE_HEADING`.
  - Update `clock-change-text.test.ts`.
- **National lines.** `NATIONAL.effects` and `OTHER_NATIONAL` are now `KeyPart[][]`. Write them
  with `partsMarkdown`, so their research links reach the twin.
- **Sources line.** The Proposals `sources` line from slice 2 is added to the twin under the
  national sections, as `Sources: …`, through `partsMarkdown`.
- **New section.** Add `replaceElements(out, "SunshineImplications", () =>
  keyPointsMarkdown(sunshineImplicationCards(), IMPLICATIONS_HEADING))`. The cards come from the
  same memoised call the component uses. Export one `sunshineImplicationCards()` from the data
  module, and have both callers use it.
- **Twin test.** The twin holds:
  - `## If the clocks stop changing`
  - `## Programmatic implications`
  - one `###` heading per implication card, in page order
  - the tz version string from `runtimeTzVersion()`
  - every `SOURCE` href that the page renders

  Build that last set from the rendered HTML's anchors, not from a literal list.

## 2. Front-matter and intro (`src/content/docs/check/us-sunshine-protection-act.mdx`)

- **Description.** Set it to: "See which US time zones change their clocks today, which states
  want to stop, what a change would disrupt, and what it means for code that stores and shows
  times." It must be 160 characters or fewer; trim the tail if not.
- **Unchanged.** Keep the title, slug, sidebar label and the naming sentence as they are.
- **Related list.** Add `getDstTransitions` and `formatZonedToParts` if they are not already
  linked. Every link ends in a slash.

## 3. Chat tool text (`src/lib/dox-tool-schemas.ts`)

- **`showUsSunshineProtectionAct.purpose`.** End it with: "Below both: what research and the tz
  maintainers say about a change, each with its source, and programmatic implications computed
  from the site build's tz data." State no figure: the chat widget renders no implications.
- **`when`.** Add: "what a rule change does to stored instants, zone names, daylight-saving
  checks or calendar invitations".
- **Unchanged.** Keep `args` and the input schema.
- **`CHAT_STARTERS` and the widget registration** stay as they are: the tool already has its
  pill.

## 4. Wording test (`src/data/sunshine-protection-act-wording.test.ts`)

Scan everything the page now renders:

- the implication cards: headings, `partsText` of every block, and the link texts
- the `sources` lines
- the new MDX component line

Keep the banned list as it is. Add no exception.

## 5. Gates, run once ([gates once at the end](../../built/tier-2-gates.md#the-gate-set-is-closed))

1. Run `pnpm dox:test`, `pnpm dox:lint` and `pnpm dox:check`, then `pnpm dox:build`. Warn the
   main session before the build: the owner's dev server reads `packages/gmt/dist`, and this
   build does not rebuild gmt.
2. Run `a11y-axe`, `rendered-links` and `data-credits-check` for `/check/us-sunshine-protection-act/`,
   in both themes, through the existing gate runner (`scripts/gates.mjs`). `data-credits-check`
   is unchanged and must still pass on its existing entry.
3. Run `pnpm run validate`. It must stay green, and `packages/gmt` is untouched (`git diff --stat
   packages/` is empty).
4. Run no local slide-fit gate.

## 6. dox-tester checks (the main session spawns it after the builder)

- **Every link opens.** Make a one-off manual check, with no script committed. List every `href`
  on the built page that leaves the site, and open each with `curl -sIL` or in the browser (the
  esrs.eu PDF returns 403 to curl, so use the browser). Research anchors on GitHub `main` resolve
  only after the merge: check them against the branch's file with `github-slugger` instead, and
  say so in the report.
- **Every claim has a link beside it.** Read the page top to bottom in both themes, at 1280×800
  and 375×812, and list any claim without its own link.
- **Every implication card** names its tz version, and its numbers match the builder's report.
- **Duplication pass across the story:**
  - `rg -n "doi.org|data.iana.org|rfc-editor.org" src` matches only
    `sunshine-protection-act-sources.ts`.
  - No second copy of `keyPoints` markup exists.
  - No new file over 400 lines. The `sunshine-protection-act-mount.ts` line count is at or below
    its `main` count (1053).
- **Bevelled full-border cards.** No left-border accent (check the computed `border-left` against
  the other borders).
- **Lifetimes:** no test in the story leaves a timer, listener or stub behind (`vi.unstubAllGlobals`
  is in `afterEach`).

## 7. Close-out (`dox-builder`, in this slice)

- **`context/dox/built/index.md`, the page-scoped exception.** Replace "Citations live only in
  `context/domination/research/us-permanent-daylight-time.md`." with: "A claim that rests on law
  links its heading in `context/domination/research/us-permanent-daylight-time/`; every other
  claim links its primary source beside it. The page still names no statute, bill or docket."
- **`context/dox/built/tier-2-tools.md` § Clock-change checkers.** Add these points, in present
  tense, with one-line reasons:
  - The US page's "Programmatic implications" are computed at build time in Node, which names
    its tz and ICU versions.
  - The facts live in `lib/clock-change-implications.ts`, the coverage in
    `lib/zone-region-coverage.ts` and the lag data in `data/tz-update-lag.ts`. All three are
    shared, so a second checker adds only a config.
  - Every source link has one home, in `data/sunshine-protection-act-sources.ts`.
  - Tests compare against independent `Intl` sampling (`tz-sampling.test-helper.ts`).
- **`context/domination/issues/CORE-90.md`, decision 6 only.** Replace it with "Each claim links
  its own source; law-based claims link the research file's heading; the page names no statute,
  bill or docket."
- **Changeset.** Add `.changeset/<kebab-name>.md` with empty front matter (`---` / `---`) and one
  plain-English line describing the Dox change. No package bump.
- **Tracker.** Leave the existing uncommitted row 41 in `context/dox/tracker.md` as it is. The
  finalizer sets its status and runs `pnpm deps:sync`.
- **Git.** Stage, commit and push nothing.

## Definition of done

- All of sections 1–7 are done.
- The gates in section 5 pass in both themes. `validate` is green.
- dox-tester reports no open defect. There are at most two builder-tester rounds.
