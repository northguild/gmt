# Canary: the scheduled checks that watch what GMT depends on

A canary is a scheduled job that checks something GMT does not control: the engines it runs on,
the polyfill it ships, the data tables it carries. It never fails a pull request. It reports
through GitHub issues. Load only what the task needs:

- [overview.md](overview.md) — every canary, what it checks and files, the rules they share, and
  which engine covers which browser. **Start here.**
- [us-clock-watch.md](us-clock-watch.md) — how the US clock-change watch reads its sources, carries
  its snapshot forward and retires.
- [hand-checks.md](hand-checks.md) — Nepal's calendar tables, which a person compares each year.
- [tracker.md](tracker.md) — the `CNRY-*` stories and the earlier canary stories, with status.

Story IDs for canary work are `CNRY-<n>`. The canary stories built before this epic keep their
`CORE-*` IDs; the tracker lists them.
