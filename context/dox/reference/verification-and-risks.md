# Verification and risks — epic-wide

> Load for reviews. What each tier ships is in [built/](../built/index.md).

## Checks that apply to any Dox change

- `pnpm run validate` (root) is green, **including the CI timezone matrix (10 zones × Node 22/24/26 — the `gmt-matrix` job in `.github/workflows/ci.yml`)** — Dox must
  not perturb `packages/gmt`. Run it as `node scripts/verdict.mjs validate`, and the Dox
  package alone as `node scripts/verdict.mjs run dox test` (and `check`, `lint`).
- **Generator:** the generated `startOfZoned` page matches
  `packages/gmt/src/zoned/calculate/startOfZoned.ts` line by line (options table, and its first
  `@example`: a function page shows the first example only, and the corpus that feeds chat
  retrieval holds them all). `getDstTransitions`'s multi-line example renders; `weekOfYear.ts`'s two exports get
  two pages. The route manifest equals the generated page set. The count test fails when a
  function is added without re-extraction.
- **Search:** `addBusinessDays` in the deployed Pagefind index lands on its page (Pagefind does
  not run in dev).
- **Keyboard:** every control is reachable, focus is visible and not obscured, there is no trap,
  and arrow keys move every handle. The widget tests cover each element's keyboard model; a human
  pass covers a new interaction pattern.
- **Contrast** on real rendered pages, widget surfaces included: body text is at least 7:1, every
  `--gmt-ice-dim` text use is at least 7:1 and every disabled field's border at least 3:1.
  `a11y-axe` measures what axe can; a new surface gets a hand pass in both themes.
- **a11y and media:** `a11y-axe` (WCAG 2.2 AA tags; exclusions for false positives only). Reduced
  motion, reduced transparency, more contrast and forced colours are checked by hand.
- **Tables and plates fit:** no table scrolls sideways at 1440 px, and no cell or readout plate
  spills out of its box at any width from 320 to 1920 px. A tool's column count and breakpoints are
  sized to its widest reading across its whole input range, and a value that may be wider than its
  plate wraps instead of scrolling. A table or plate feature's own browser test holds this.
- **Visual changes** after any CSS or widget-markup change: look at the pages by hand (see
  [design-system.md](design-system.md)).
- **Where they run:** a Dox PR runs the three gates on its changed pages in Chromium (the
  `dox-gates` job), and `dox-gates-weekly.yml` sweeps every page in three browsers. See
  [CI jobs for Dox](../built/tier-2-runner-and-ci.md#ci-jobs-for-dox) and
  [The weekly gate sweep](../built/tier-6-ops.md#the-weekly-gate-sweep).
- **Gate findings:** a finding's key is `gate:rule:page:target`, where the target is the element's
  identity key. A widget root without `data-widget` makes every finding under it fall back to the
  page, so one weekly issue hides several; every new widget root carries `data-widget`, a `region`
  role and an `aria-label`.
- **Gate locators:** a gate finds a control by role and exact accessible name inside its widget
  root, and a part with neither by its `data-gate` hook; no gate names a style class or a
  `data-role`. Renaming a control's label or removing a hook shows as a `--resolve-only` miss
  naming the locator.
- **Chat:**
  - The offline evals pass: `pnpm --filter @gmt/dox exec vitest run evals/`. A changed floor in
    `evals/baseline.json` is explained in the PR, and a lowered floor is a finding.
  - An out-of-corpus question is **refused, not improvised**.
  - A hallucinated route renders as **plain text**, never a broken link.
  - Nonsense tool arguments, an unknown tool name and an `output-error` part each render an
    error state without crashing.
  - An exhausted brain fails over inside the request, and `/api/brains` counts move.
  - A reference page loads **no React bundle** (network panel).
  - Tailwind Preflight is absent from the build.
  - No model key appears in `dist/` or in any `/api/chat` response.
  - Live checks spend real quota. When the diff touches a file named in
    `built/tier-6-evals.md` § When the live run is required, check that the PR carries a fresh
    `evals/live-<brainId>.json` and that no case regressed. Run `evals:live` only on the
    owner's word.
- **Bundle:** the Worker stays under Cloudflare's 3 MB compressed limit
  (`wrangler deploy --dry-run`).

## Live risks

- **The exports map.** Import `@northguild/gmt` at module granularity only. Per-function paths
  are forbidden, and a namespace barrel loads every module of its namespace.
- **Merging to `main` deploys.** `deploy-dox.yml` runs when the Release workflow completes on
  `main`, which Release does on every push. It also runs daily at 06:00 UTC and from a manual
  `workflow_dispatch`. It has no path filter.
- **Free-tier quotas move.** Gemini withdraws models from new keys without notice, and Workers
  AI's allocation is per account. Re-run `eval-live.ts --brains all` after provider releases (runbook in
  `built/tier-6-evals.md`).
- **Stay on the Workers Free plan.** There an exhausted Workers AI allocation fails; on Workers
  Paid it bills, and nothing in code can see which plan is active.
- **AI Elements are vendored.** Upstream fixes do not arrive on their own, and a re-sync is a
  merge. `prompt-input.tsx` carries a local change (reset deferred to success) that must survive
  it. Never run bare `npx ai-elements@latest` — it installs all 48 components.
- **Tailwind leaking out of the island.** Any new unlayered GMT selector that matches chat
  markup joins the collision list in `design-system-chat.md`.
- **Astro/Starlight churn.** Pin Astro, Starlight and its markdown peer; re-check
  `src/virtual-starlight.d.ts` on every Starlight upgrade.
- **Zone data ages.** The globe's coordinates come from tzdata, which releases several times a
  year.
- **Mouse-shaped widgets.** A globe, a draggable timeline and a scrubber each need a keyboard
  path and a typed-input equivalent — decided when built, not retrofitted.
- **A Cloudflare account is a hard dependency** for deployment, not only for the chat.
