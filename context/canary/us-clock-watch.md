# US clock-change watch

`scripts/us-clock-watch.mjs` and `.github/workflows/us-clock-watch.yml` (on a schedule, and
manual) keep the Sunshine Protection Act page's evidence honest. They compare three sources with
a snapshot, which starts as the committed `scripts/us-clock-watch.snapshot.json`:

- **federal:** Congress.gov bills whose title names the subject, found on the Congress.gov list or
  by a GovInfo title search, and each one's latest action;
- **state:** Open States bills that match the subject terms, and their latest action;
- **tz:** the rules of every zone in `apps/dox/src/lib/us-region-zones.json`, read from the IANA
  `northamerica`, `australasia` and `backward` files.

The script holds subject keywords only. A bill's number and title appear in the snapshot and in
issue bodies as data the APIs returned, never in the script, the site or its tests.

- **The snapshot is carried forward.** `check --carry=<file>` compares with each federal or state
  part in `<file>` that is newer than the committed one, then writes the parts it brought up to
  date back to `<file>`. The workflow downloads that file from the last main run (artifact
  `us-clock-watch-carry`, kept 90 days) and uploads the new one once the issues are filed. So each
  change is reported once, no one runs `refresh`, and nothing is committed. A source that could not
  run, or got no `Date` header, carries its part forward unchanged. The tz part is always the
  committed one. With no artifact (the first run, or 90 days without a run), `check` starts from
  the committed snapshot, which stays the seed and the tests' fixture.
- **Commands.** `check` compares and writes the verdict file; `refresh` rewrites the federal and
  state parts of the committed snapshot in full, to reset the seed, and keeps the tz part;
  `snapshot-tz --dir=<folder>` rewrites only the tz part from an unpacked tzdata release, the one
  `us-region-zones.json` names, and needs no network or key. `check` exits 0 for no difference, 1
  for a difference and 2 when a source could not run (a network or HTTP error, a 429, a body that
  does not parse, a spent request budget or a missing secret); the other sources still report.
- **How `check` finds the federal bills.** A Congress.gov list item carries one title, often a
  short title with no subject term, so a GovInfo search (collection `BILLS`, the current congress)
  first finds every bill whose official or short title names the subject. GovInfo stems each word,
  so `daylight saving` also finds `daylight savings`. Then `check` asks Congress.gov for bills
  updated since the snapshot's date at 00:00:00Z (`fromDateTime`); a new congress reads its list
  whole and lists each bill on it as new. It keeps a bill whose list title names the subject, or whose number the snapshot or the
  search holds, and takes `latestAction` from the list item. Any new action moves a bill's
  `updateDate`, so a changed bill is always on the list; a snapshot bill missing from it is kept as
  it was. A search match on neither is new and is read on its own, from
  `/bill/{congress}/{type}/{number}`.
- **Secrets**, read from the environment and sent only in a request header: `CONGRESS_GOV_API_KEY`
  (an api.data.gov key, which Congress.gov and GovInfo both take; GovInfo gets at most 10 requests)
  and `OPEN_STATES_API_KEY`, both repository secrets. A missing one makes that source could-not-run.
  Open States allows 10 requests a minute per key, so requests go 7 seconds apart, and 250 a day: at
  most 60 for a `check` and 190 for a `refresh`, which lists about 100 pages, so both fit in one
  day. A search can take most of a minute, so each Open States request may run 120 seconds; other
  hosts get 30. A 502, 503, 504 or timed-out request to any of the three APIs is sent twice more, 10
  seconds apart, and each try counts against the budget. A 429 is could-not-run, with no retry. A
  `check` stops itself at 45 minutes, inside the job's 60-minute timeout: whatever has not run by
  then is could-not-run, and its issue is still filed.
- **Issues.** One rolling issue holds a section per kind (federal, state, tz) for a difference,
  and one for a source that could not run, filed by `canary-report.mjs` from `main` only. The federal and state issues ask for a
  review: edit the Proposals data module by hand if a position changed, then close the issue; the
  canary edits nothing in the repo. Their bodies say which snapshot date the list runs from, and the
  issue keeps every change a run listed until you close it, so close it after editing the data. The tz issue asks for `snapshot-tz` once the checker's
  data is updated. The `force_difference` dispatch input files a `[dry run]` federal issue.
- **The tz issue is the signal for phase 2.** A change to a US zone's rules means a tz release
  models the clock change, so the full US clock-change checker
  ([CORE-90](../domination/issues/CORE-90.md)) can be built.
- **Retirement.** The tz part retires when that checker ships. The federal and state parts retire
  when the Proposals view's data is removed or replaced.
