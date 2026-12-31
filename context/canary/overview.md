# Canary overview

## The canaries

The list of checks is `scripts/lib/pulse.mjs`. The table below is generated from it by
`pnpm pulse:sync`, and `pnpm pulse:check` fails when the two differ. The schedule of each check is
in its workflow file; the page `/pulse/` shows it, with the recent runs.

<!-- pulse:start -->

| Canary | Where | Checks | Finds | Retires | Story |
| --- | --- | --- | --- | --- | --- |
| Workaround check (Node) | `temporal-oracle.yml` job `oracle` | Each workaround's probes on Node: is the polyfill defect still there? | Lists each workaround that every engine in its scope no longer needs in the workflow's rolling issue. | When the last workaround is gone. | CORE-81 |
| Native oracle | `temporal-oracle.yml` job `oracle` | GMT's calendar results against Chromium's built-in Temporal, and `chinese` / `dangi` day by day for 1900–2102. The test262 suite decides a disagreement. | Lists the mismatches no workaround accounts for in the same issue. | When every engine ships Temporal and the polyfill is removed from GMT (#316). The `chinese` and `dangi` scan stays while GMT computes those calendars. | CORE-81 |
| Native suite | `temporal-oracle.yml` job `native-suite` | The whole library test suite on built-in Temporal and on the polyfill, in Node, the newest Node line, Bun, Chromium, Firefox and WebKit. Bun and each browser also run the workaround probes. | Lists, in the same issue, a section per engine for a difference no workaround accounts for, one for a host that failed and one for a stale tag. | When every engine ships Temporal and the polyfill is removed from GMT (#316). | CORE-82 |
| Polyfill swap | `temporal-oracle.yml` job `polyfill-swap` | The suite on the newest `temporal-polyfill`, beside `@js-temporal/polyfill`. The Node run also sweeps every zone's offsets and every calendar's years against Node. | Adds a section when every run passes: the swap is due. | When the fixes GMT waits on have shipped in `temporal-polyfill` and GMT has moved to it. | CORE-92 |
| Calendar-id watch | `temporal-oracle.yml` job `oracle` | Whether CLDR, ICU4X or an engine now names a calendar GMT computes without an id, starting with Julian, Revised Julian, Armenian, Baháʼí, Vietnamese, Burmese, Maya, Japanese lunisolar, Thai, Lao, Khmer, Tibetan, Mongolian, Bangla, Islamic by crescent criteria, Hindu lunisolar, Hindu solar, Bikram Sambat, Nepal Sambat, Zoroastrian, Nanakshahi, Balinese Pawukon and Javanese. | Adds a Calendar ids section to the workflow's rolling issue naming the id, the source and the story. | When every calendar GMT computes without an id has a CLDR id that every engine accepts, and GMT uses it. | CORE-118 |
| CLDR locale sweep | `cldr-sweep-weekly.yml` job `sweep` | Every locale and calendar in `cldr-dates-full`: week-of-year years, V8 aborts, and range text that drops, repeats or garbles a field of one date. | Opens or rewrites the workflow's rolling issue when a leg crashes, cannot run or a detector misses, and closes it after a clean run. The job summary lists the locales that newly break and the ones fixed since the last run. | When workarounds D23, D24, D29 are gone. | CORE-112 |
| Leap-second table | `leap-seconds.yml` job `canary` | GMT's leap-second table against the IERS `Leap_Second.dat` file, or IANA's `leap-seconds.list` when IERS is down. | Lists each difference in its rolling issue. | When the table is closed for good: IERS publishes the file format for continuous UTC. | CORE-81 |
| US clock-change watch | `us-clock-watch.yml` job `canary` | Federal and state bills on ending the clock changes, and the time zone rules of every US zone, against the last snapshot it saw. | Lists a section per kind (federal, state, tz) for a difference, and one for a source that could not run, in its rolling issue. | When the US clock-change checker ships, and the proposals data on the Sunshine Protection Act page is removed or replaced. | CORE-90 |
| Runtime time zone data | `runtime-tz-canary.test.ts` | That the test machine's time zone database gives the offsets the Canada and Morocco pages state. | Fails the Dox tests with "Update Node." | When the oldest Node GMT supports ships the time zone data those pages state. | Dox epic |
| Dox weekly gate sweep | `dox-gates-weekly.yml` job `sweep` | Every Dox page's gates in Chromium, Firefox and WebKit, in both themes. | Opens or updates `dox-gate` issues. | Stays. A page can break without a change to it, so the sweep stays while the site does. | Dox epic |
| Daily rebuild | `deploy-dox.yml` job `deploy` | Rebuilds and deploys the site, so the upstream filing states on `/upstream/` are read again. | Fails the run when the build or the deploy fails. | Stays. The filing states change without a commit, so the page has to be rebuilt to show them. | Dox epic |

<!-- pulse:end -->

## US clock-change watch

How it reads its sources, carries its snapshot forward and retires: [us-clock-watch.md](us-clock-watch.md).

## Which browsers and runtimes the canaries cover

A browser's date results come from its engine: the `Temporal` and `Intl` code, and the ICU and
time zone data built with it. Most browsers share one of three engines, so a leg per engine
covers them.

| Browser                                                        | Engine underneath                                             | Leg                      |
| -------------------------------------------------------------- | ------------------------------------------------------------- | ------------------------ |
| Chrome, Edge, Brave, Opera, Vivaldi, Arc, Samsung Internet     | Chromium (V8, bundled ICU)                                    | `chromium`               |
| Firefox, Tor Browser, LibreWolf, Zen, Waterfox                 | Gecko (SpiderMonkey, bundled ICU)                             | `firefox`                |
| Safari, and every browser on iOS                               | WebKit (JavaScriptCore, Apple's ICU and time zone data)       | `webkit-macos`           |
| DuckDuckGo                                                     | The system engine: WebKit on macOS and iOS, WebView2 (Chromium) on Windows, Chromium WebView on Android | `webkit-macos`, `chromium` |
| Node, Deno, Cloudflare Workers                                 | V8                                                            | `node`                   |
| Node, the newest line (an alpha while one is out)              | V8                                                            | `node-next`              |
| Bun on Linux                                                   | JavaScriptCore, with the ICU that Bun carries                 | `bun`                    |

The `webkit` leg runs Playwright's WebKit on Ubuntu, which takes its ICU and time zone data from
the runner's system ICU (`libicu78` on `ubuntu-latest`, Ubuntu 26.04). The `webkit-macos` leg runs the same browser on a macOS runner, which uses
the ICU and time zone data Safari takes from macOS and iOS. The two differ (the tags in
`scripts/lib/native-suite-tags.mjs` record where), so each leg tests the data it names.

Bun has its own leg because its ICU is newer than the one Linux WebKit reads. `node-next` is
skipped, and the report says so, when the newest Node is the version `node` runs.

## Rules every canary follows

- **Manual and scheduled only.** Never part of `ci.yml` or `pnpm run validate`: "upstream still
  broken" must never fail a build, and those runs have no network.
- **Issues only from `main`.** A run on another branch lists what it would file in the job
  summary and files nothing.
- **One rolling issue per workflow.** A hidden marker on the issue's first line names the
  workflow (`scripts/lib/canary-issues.mjs`). A failing run rewrites that issue with every finding
  and comments one line: how many are new, still there or gone. With none open, it opens one. A
  clean run comments and closes it. Old per-finding issues are closed with a link to it.
- **State findings drop, event findings stay.** A state finding is detected again on every run
  while its cause holds, so the rewrite drops it once gone. An event finding is reported once and
  waits for a person: the US clock-change watch's federal and state lists, which hold only what is
  new since the carried snapshot. The rolling issue keeps its lines in a hidden marker, each run
  adds its new lines, and a clean run keeps the issue open while it lists any. Closing the issue
  clears them. Older lines are dropped, and the body says so, past about 24,000 stored characters.
- **Dry runs are labelled.** Every dispatch input that forces a finding files a `[dry run]`
  issue with the `canary-dry-run` label and changes no probe, tally or exit code.
- **Only the report job writes.** Jobs that install the workspace and run browsers hold a
  read-only token; `report` runs first-party Node and `gh` alone, with `issues: write`.
- **A tag sorts, never skips.** A known failure is tagged in `scripts/lib/native-suite-tags.mjs`
  with its evidence. The test still runs on every leg, and the tag goes stale, with a finding,
  once the test stops failing that way. A control-only failure is never tagged: it is a wrong
  answer GMT gives that runtime's users, and gets fixed.
- **Tags match Vitest titles exactly.** After any Vitest upgrade, check every tag against a
  listing from the new Vitest.
- **A canary names its retirement.** A canary for a closed table or a temporary workaround says
  in its header what retires it (the leap-second canary: IERS publishing its continuous-UTC
  format).

## Shared code

- `scripts/canary-report.mjs` — the report job's entry point.
- `scripts/lib/canary-issues.mjs` — findings, issue keys, titles and bodies.
- `scripts/lib/canary-verdict.mjs`, `scripts/lib/canary-summary.mjs` — the verdict files the
  jobs write, and the job summaries.
- `scripts/lib/cldr-sweep-report.mjs`, `scripts/cldr-sweep-verdict.mjs` — the CLDR sweep's
  verdicts and findings.
- `scripts/canary-download-verdicts.mjs` — the report jobs' rerun-safe download.
- `scripts/lib/gh.mjs` — `execGh` and `messageOf`, the one way both scripts run `gh`.
- `scripts/node-next-version.mjs` — names the two Node versions of the native-suite legs, ordered
  by `compareVersions` (`scripts/lib/release-order.mjs`).
- `scripts/lib/child-exit.mjs` — how the week-year sweep reads a child's exit, signal and timeout.
- `scripts/native-suite.mjs`, `scripts/lib/native-suite-compat.mjs`,
  `scripts/lib/native-suite-tags.mjs` — the native-suite legs, the in-browser workaround check,
  the known-failure tags.
- `scripts/lib/workarounds.mjs` — the workaround groups, their engine scope and removal triggers.
- Tests: `apps/dox/scripts/canary/*.test.ts`.
