# Runbooks: weekly sweep, local chat, deploy, Not doing

Part of [built/index.md](index.md). Dev server, gates, Firefox: [tier-6-runbooks.md](tier-6-runbooks.md).

## The weekly gate sweep

`.github/workflows/dox-gates-weekly.yml` runs every page, three browsers, both themes, and files what fails in one rolling `dox-gate` issue.

- Triggers: a Sunday cron (`41 4 * * 0`) and `workflow_dispatch` with `force_finding` (also files one `[dry run]` issue). It always runs; there is no skip rule. The workflow stays disabled until the owner says to enable it. Claude never enables it and dispatches a run only when asked.
- Locally, `/dox-full-sweep` runs `pnpm --filter dox gates --all --browsers chromium,firefox,webkit --themes dark,light` on request. It prints a findings summary and files no issues. A gate with `fullBrowsers` gets every page in those browsers and the sample pages in the others; a gate whose `browsers` leave out an engine is dropped for it.
- On every Dox story, `dox-tester` runs the same command without `--all` on the pages the branch changes, in three browsers, and quotes the result. The PR job checks those pages in Chromium only.
- Legs: `pnpm --filter dox gates --all --browsers <b> --themes dark,light --retries 1 --shard i/n --deadline 140`, `timeout-minutes: 150`, `fail-fast: false`. `--shard` splits each gate's pages, so every leg of a browser runs every gate on its share, round-robin by name from the gate's place in the registry. `--deadline 140` leaves 10 minutes for the summary and the upload, so a leg that runs long files `out-of-time` instead of being killed with nothing. The upload carries the gate logs (`*.log`) beside `summary.json` and the findings.
  - Under `--all`, Chromium gets every page of every gate. WebKit and Firefox get every page of `data-credits-check` and the six-page sample of `a11y-axe` (`fullBrowsers`); `rendered-links` is Chromium-only.
  - Layout: one leg per browser (`chromium-1`, `firefox-1`, `webkit-1`, shard `1/1`). Chromium's `a11y-axe` on every page in both themes takes about 100 minutes; a weekly run has no one waiting, so it stays one leg.
  - The WebKit leg also runs the `*.browser.test.ts` files except the `*.chromium.browser.test.ts` files (`DOX_BROWSERS=webkit`) against the site the gates built and adds a `browser-tests` row to its summary; PRs run them in Chromium only. A retry starts only when the time left exceeds the first attempt's duration (tier 2, The runner).
- Report: job `report` (`issues: write`) downloads the newest `dox-gates-<leg>-<run id>` artifact of each leg (`summary.json`, `*.ndjson`) and runs `apps/dox/scripts/gates/file-issues.mjs --legs <all three>` (`ci-legs.test.ts` checks the list against the matrix).
  - Only `FAIL` rows file; `FLAKY` is listed in the step summary.
  - One rolling issue, marker `<!-- dox-gate rolling="weekly" -->` on line 1. A failing run opens it, or rewrites its title and body and comments `Still failing at <sha>`; a clean run closes it with `Clean at <sha>: <run>`. The body is a table of the findings grouped by gate and rule, then one section per finding, cut to fit GitHub's body limit with the table kept whole.
  - A finding's key is `<gate>:<rule>:<page>:<target>`. The target is the element's identity key (tier 2, "Element identity"), never a class or an `nth` position. Browsers, widths and themes are not in the key, so one section tables every place a finding was seen.
  - A `force_finding` dispatch keeps its own rolling `[dry run]` issue (label `dox-gate-dry-run`), never closed by a clean run. An open issue from the earlier one-per-finding filing (marker `key="…"`) is closed as folded into the rolling issue, or as clean.
  - A leg with no readable `summary.json` is sorted by its job (`gh api .../runs/<id>/jobs`, read only then). If its `Check the summary was written` step passed, the upload or download lost the file and the leg is listed as `dox-gate:not-uploaded:all:`. Otherwise it is listed as `dox-gate:could-not-run:<leg>` with how the job ended and the first step that did not succeed. A job list that cannot be read lists could-not-run with the cause unknown.
  - A leg whose runner reached its `--deadline` (a row with `outOfTime`) is listed as `dox-gate:out-of-time:<leg>` with every gate's status and minutes; the findings it reached are listed on their own keys.
  - Any other `FAIL` with no structured finding is listed as `<gate>:unstructured:all:` with its log tail.
- Issues: label `dox-gate` (created when missing, with `dox-gate-dry-run`) and no issue type. The title is `Dox gates: <n> failures in <g> groups`. Every body and comment goes through `fitBody` (60,000 characters, cut on a line boundary, the grouped table kept whole); `file-issues` exits 1 before any write when one still passes GitHub's 65,536.
- Dry run: `node apps/dox/scripts/gates/file-issues.mjs --print --dry-run-finding <summary.json>` plans against the live open-issue list (needs `gh` signed in), prints one line per action and files nothing. `--offline` makes no `gh` call and implies `--print`. Outside GitHub Actions it only plans; without `--print` it exits 2 ("run with --print locally; issues are filed by the weekly workflow"). An unreadable summary path (without `--legs`) or one with no leg folder also exits 2. In CI, dispatch with `force_finding`: one rolling `[dry run]` issue appears (label `dox-gate-dry-run`); a second dispatch rewrites it and comments.

## Local dev and chat

- `pnpm dox:dev` (site and chat Worker) or `pnpm dox:dev:site` (site only), both at `http://localhost:4321/gmt/`. No site build is needed: the Worker reads `/gmt/retrieval-chunks.json` from `astro dev` through `DOX_ASSETS_ORIGIN`.
- Content edits hot-reload. gmt source edits regenerate the reference in place (`src/lib/gmt-reference-watch.ts`); a new export needs a restart. `generate` steps skip when their inputs are unchanged, and `upstream refresh` makes no network calls while its live file is under 6 h old (`UPSTREAM_REFRESH=force`).
- `dev-all.mjs` only stops its own children. If another `astro dev` holds this project's lock (per project, not per port) it exits; run `astro dev stop` first. A taken Worker port needs `DOX_WORKER_PORT` (default 8787).
- Astro proxies `/gmt/api/...` to the Worker (`src/lib/dev-worker-proxy.ts`). The proxy key is `^/api`, not `/gmt/api`, because Astro's dev base middleware strips `/gmt` before Vite's proxy runs; `rewrite` puts the base back. `dev-worker-proxy.test.ts` starts the real `astro dev` CLI against a stub Worker and fails if Astro reorders its middleware.
- Local chat: `pnpm dev:chat` (build, then `wrangler dev`), or `npx wrangler dev --port 8799` with `dist/` built. `.dev.vars` holds `NORTHGUILD_GMT_GEMINI_API_KEY` and `DOX_DEV_KEY` (`.dev.vars.example`).
- Dev bypass: `npx wrangler secret put DOX_DEV_KEY` in production, the same value in `.dev.vars` locally, then visit `/gmt/api/brains?key=<secret>` once per browser. It exempts you from the visitor cap, never from the shared pool.
- Run the chat evals against a local Worker (spends real quota): [apps/dox/evals/README.md § Run the live evals](../../../apps/dox/evals/README.md#run-the-live-evals).
- Refresh the Gemini list after Google ships models: `curl "https://generativelanguage.googleapis.com/v1beta/models?key=$NORTHGUILD_GMT_GEMINI_API_KEY"`, then run `eval-live.ts` on the new ids. A 429 proves a model exists as well as a 200 does; drop anything that answers 404 or 400. Leave out the `-latest` aliases (their quota bucket is unknown).

## After a deploy

- Large site data lives in `src/assets/` and loads by `?url`, so it gets a hashed, immutable URL; `public/` is for files that need a fixed URL.
- `/dox/` loads, and a grounded answer's citation opens the right page.
- `/api/brains` counts move and survive a reload, and the badge reads `● live`.
- `curl -s <url>/dox/ | grep -c GEMINI` prints `0`.
- The first deploy with the `ai` binding confirms the CI token may bind Workers AI.
- Page tools ([tier-2-webmcp.md](tier-2-webmcp.md)), in Chrome 149 or later on `https://northguild.dev` with the trial token live or `chrome://flags/#enable-webmcp-testing` on, and the Model Context Tool Inspector open: a tool page lists exactly one tool, named as its page's `def.name`; calling it with the page's `def.example` returns `ok: true`; the landing page and a guide list none.

## Owed verification

- The Firefox and WebKit legs of `data-credits-check` and `a11y-axe`, on a machine where Firefox launches.
- The tier 3 keyboard-only, reduced-preference and Firefox/Safari pass.
- The Dox PR jobs (`ci.yml`): `dox-site` uploads `dox-site`; the `dox-gates` job passes inside its limit with its build row `SKIP --no-build`; a PR touching nothing under `apps/dox/` or `pnpm-lock.yaml` shows the jobs skipped.
- The weekly sweep, once the file is on `main`: a `force_finding` dispatch finishes every leg, Firefox included, and files one `[dry run]` rolling issue with the marker on line 1; a second dispatch rewrites it and comments; every leg finishes inside its 140-minute deadline, with no `out-of-time` entry.

## Not doing

- Chat: an every-page chat dock; a scrubber or playground chat tool; wiring `Sources` / `InlineCitation`; React Query or TanStack Form (`useChat` covers both); baking the whole corpus into the prompt; auto-linking bold phrases; a separate chat origin.
- Site: TypeDoc; Octane; Nextra; a custom domain; per-page OG images; a second discovery page beside the guides index; a feedback loop.
- Motion and 3D: a boot sequence, scanlines or grain; a full-bleed 3D globe behind panels (the globe stays an object on the page: the landing hero, `/tools/zoned-earth/` and the `/dox` rail); a photoreal Earth (the look is a grid globe).
- Audio and voice: a synced voice visualizer. No browser exposes `speechSynthesis` output to Web Audio ([WebAudio#1764](https://github.com/WebAudio/web-audio-api/issues/1764), [mediacapture-main#654](https://github.com/w3c/mediacapture-main/issues/654)).
