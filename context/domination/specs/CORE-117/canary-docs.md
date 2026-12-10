# Slice 5 — Weekly canary against native Temporal; docs; licence notice

Index: [index.md](index.md). Canary rules: [context/canary/overview.md](../../../canary/overview.md)
§ Rules every canary follows.

## The canary is the native oracle, extended

The native oracle (`temporal-oracle.yml`, job `oracle`, cron `17 6 * * 1`, which is weekly)
already compares GMT's public calendar functions with Chromium's built-in Temporal. It keeps one
rolling issue for the workflow. This slice adds the two calendars to it, so no new workflow,
issue key or report path is needed.

- **`scripts/temporal-compat/scan-body.js`, `scanBody`:** add `"chinese"` and `"dangi"` to
  `calendars`. The edge, stride and grid scans then run on both calendars, from limit to limit.
- **Lunisolar daily scan (new export `lunisolarScan(T)`).** It runs in the same Chromium page.
  For each calendar:
  - every ISO day from 1900-01-01 to 2102-12-31, read and rebuilt with `from({ calendar, year,
    monthCode, day }, { overflow: "reject" })`;
  - every 7th day from −2000 to 1899 and from 2103 to 4000 (the mean-motion range that #132
    checked);
  - for each New Year in 1900–2102: `add` with `P1M`, `P1Y` and `P13M`, and `until` by month and
    by year to the next three New Years.

  Each row uses the existing positional format and the `"ERR"` sentinel.
- **`scripts/temporal-compat.mjs`:**
  - add `chinese: "chinese"` and `dangi: "dangi"` to `GMT_CALENDAR`;
  - add a `runTwin` branch for `lunisolarScan` that compares each row with the public GMT
    functions: the five field readers, `buildCalendarDateFromYear`, `addDate`, `diffDate`;
  - give the twin's era build an expected `""` for both calendars, as for `iso8601`.
- **Cost.** About 148 000 daily reads, 2 × 74 000, plus the sparse rows. The job's timeout is 60
  minutes. Measure one local run with `--calendars=chinese,dangi` and give the time in the PR.
  If it passes 10 minutes, change the stride on the sparse rows only, never the daily window.
- **Disagreements.** A mismatch is a GMT bug, exit 1, and goes in the rolling issue, as for every
  other calendar. If native Temporal is the one that is wrong against a clause (nodejs/node#67457
  is the known case), add a `TAGGED_MISMATCHES` entry with its test262 file, as the oracle
  already requires. If no test262 file covers it, the row is not tagged, and the owner is asked.
- **The native suite** (`native-suite` job) already runs the whole library suite on built-in
  Temporal in Node, Chromium, Firefox and WebKit. The rows and the guard test from slices 2–4 ride
  on it with no change. Check that no `native-suite-tags.mjs` entry is needed. A failure there is
  a GMT bug to fix.
- **`scripts/lib/pulse.mjs`, Native oracle row:** in *Checks*, add "and `chinese` / `dangi` day by
  day for 1900–2102". Run `pnpm pulse:sync`.
- **Retirement.** The oracle row's *Retires* cell ends with "#316"; the lunisolar scan must not
  retire with it. Append to that cell: "The `chinese` and `dangi` scan stays while GMT computes
  those calendars." The scan's header says the same. The scan has no retirement and is never
  tied to #316.
- **Tests:** add rows for the new scan and the `GMT_CALENDAR` entries to
  `apps/dox/scripts/canary/*.test.ts`. Do a dry run with the existing dispatch input, which files
  a labelled `[dry run]` issue only from `main`, after merge.

## Docs

- **`context/coding-standards/calendar-strings.md` lines 57–58:**
  - remove `chinese` and `dangi` from the unsupported list (`islamic` and `islamic-rgsa` stay);
  - add one sentence: GMT computes these two calendars' fields from the ICU4X tables for
    1900–2102 and the mean-motion rule outside them, as the Intl era/monthCode §1.1 Table 1
    allows. Link `internal/lunisolar/yearTables.ts`.
- **`context/coding-standards/runtime-workarounds.md`** is frozen, and agents cannot write to it.
  The owner adds the exception and re-pins with `node scripts/frozen.mjs pin` before
  implementation starts (index § Scope). The approved text, for step 4, after the Hebrew and
  Indian exceptions:
  > `chinese` and `dangi` are computed by GMT from the ICU4X year tables and mean-motion rule
  > (`internal/lunisolar/`), always on, with no probe. The native oracle compares them with native
  > Temporal each week. Their text uses the host's names only (`internal/lunisolarText.ts`).
- **`internal/temporalCompat/README.md`:** delete D33 (slice 4). Add one line under the
  workaround list: the lunisolar engine is not a workaround, and it lives in `internal/lunisolar/`.
- **`packages/gmt/skills/`:** run `/tanstack-intent`, so the calendar skill lists the two ids and
  `buildCalendarDateFromEra`'s narrowed type.
- **`issues/CORE-117.md`:** no edit to `## What gmt provides`, since the plan consumes what it
  lists. `pnpm deps:sync` is not needed.

## Licence notice

The year tables are ICU4X data under the Unicode License v3.

- **New file `packages/gmt/THIRD_PARTY_NOTICES.md`:**
  - the Unicode License v3 text, in full;
  - the copyright line from ICU4X's `LICENSE`;
  - the crate and file the tables come from;
  - the release.
- **`packages/gmt/package.json` `files`:** add `"THIRD_PARTY_NOTICES.md"`.
- **`yearTables.ts` header:** a pointer to that file, plus the SPDX identifier
  `Unicode-3.0`.
- **`pnpm pack --dry-run`:** the file is in the tarball.

The root MIT `LICENSE` stays as it is.

## Done when

- `pnpm compat:oracle --calendars=chinese,dangi` exits 0 locally against Chromium.
- `pnpm pulse:check` and the canary script tests pass.
- The notice ships in the tarball.
- `calendar-strings.md` no longer calls the two calendars unsupported.
