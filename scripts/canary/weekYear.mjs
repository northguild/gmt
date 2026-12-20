#!/usr/bin/env node
/**
 * The weekly sweep for D23 and D24 (CORE-112): CLDR date patterns that print the week-of-year year
 * where the calendar year is meant, and V8 without commit 0426b0d1045d aborting the process in
 * `formatToParts` on them (nodejs/node#67076).
 *
 * The recorded repros in `temporalCompat/repros.ts` cannot see a new locale's `Y`. This sweep can:
 * the locale list is the directory listing of the `cldr-dates-full` package for the CLDR version
 * the engine reports, fetched at run time with `npm pack` into a temporary directory, never a
 * dependency and never shipped, then filtered by `Intl.DateTimeFormat.supportedLocalesOf`.
 *
 * For every locale and calendar, over a set of option shapes:
 *
 * 1. In this process, `format` and the guard's parts only. A formatter the guard replaces must give
 *    non-empty parts that join to its own `format`, and a `format` that keeps its digit runs.
 * 2. In one child process per locale: the engine's own `formatToParts` on every formatter the
 *    guard left alone. A child ended by a signal (a V8 abort is SIGTRAP) or with a non-zero exit is
 *    a guard false negative and fails the run.
 *
 * The D23 reading is confirmed on Node: `resolvedOptions().year` of a week-year pattern and a child
 * process that calls `formatToParts` must agree (an abort with no year, exit 0 with one), else a
 * signal GMT relies on has changed and the run fails.
 *
 * Needs `packages/gmt/dist` (run `pnpm build` first). Options: `--locales gd,ksh` for a quick run,
 * `--calendars gregory,hebrew`, `--out report.json` (writes `{ engine, counts, failures, crashes }`
 * as JSON before the run exits, for the sweep's issue reporter; `crashes` lists the locales whose
 * child process timed out or could not start, as in the `rangeFields.mjs` report). `islamic` and
 * `islamic-rgsa` are never swept (D30, `sweptCalendars` in `scripts/lib/cldr-locales.mjs`): GMT
 * never gives them to an engine as they are.
 *
 * Exits 1 on any failure, 2 when it cannot run: a missing build, or a child process that timed out
 * or could not start while nothing else failed (a timeout says nothing about the engine, so it is
 * never a false negative). A run with a failure and a timeout exits 1 and still names the timeout
 * on stderr.
 */
import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { childReading, sweepExitCode } from "../lib/child-exit.mjs";
import { argument, localeList, sweptCalendars } from "../lib/cldr-locales.mjs";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
const DIST = join(ROOT, "packages/gmt/dist");

const OPTION_SETS = [
  { year: "numeric", month: "short" },
  { year: "numeric", month: "long" },
  { year: "numeric", month: "numeric" },
  { year: "2-digit", month: "2-digit" },
  { year: "numeric", month: "numeric", day: "numeric" },
  { year: "numeric", month: "short", day: "numeric", weekday: "short" },
  {
    era: "short",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  },
  { year: "numeric", month: "short", hour: "numeric", minute: "numeric" },
  { year: "numeric" },
  { era: "short" },
  { dateStyle: "full" },
  { dateStyle: "long" },
  { dateStyle: "medium" },
  { dateStyle: "short" },
  { dateStyle: "full", timeStyle: "short" },
];

const DATES = [1735554000000, 1798798800000, 1782901200000, 1798755600000];

/** Exit status of a child process running `source`. */
function exitOf(source) {
  return spawnSync(process.execPath, ["--input-type=module", "-e", source], {
    encoding: "utf8",
    timeout: 60_000,
  });
}

if (!existsSync(join(DIST, "internal/weekYearGuard.js"))) {
  console.error("packages/gmt/dist is missing: run pnpm build first");
  process.exit(2);
}
const { guardDateTimeFormat } = await import(
  pathToFileURL(join(DIST, "internal/weekYearGuard.js")).href
);

const failures = [];
/** Children that timed out or could not start: not a finding about the engine. */
const crashes = [];
const counts = { formatters: 0, flagged: 0, unflagged: 0, crashed: 0 };
const calendars = sweptCalendars(argument("calendars"));

for (const locale of localeList()) {
  const unflagged = [];
  for (const calendar of calendars) {
    for (const options of OPTION_SETS) {
      const full = { ...options, calendar, timeZone: "UTC" };
      let native;
      try {
        native = new Intl.DateTimeFormat(locale, full);
      } catch {
        continue;
      }
      counts.formatters++;
      const guarded = guardDateTimeFormat(native, full);
      if (guarded === native) {
        counts.unflagged++;
        unflagged.push({ calendar, options: full });
        continue;
      }
      counts.flagged++;
      for (const ms of DATES) {
        const text = guarded.format(ms);
        const parts = guarded.formatToParts(ms);
        if (
          parts.length === 0 ||
          parts.map((part) => part.value).join("") !== text
        ) {
          failures.push({
            locale,
            calendar,
            options,
            ms,
            why: "parts do not join to the text",
            text,
            parts,
          });
        }
      }
    }
  }
  if (unflagged.length > 0) {
    const run = exitOf(
      `for (const o of ${JSON.stringify(unflagged)}) for (const ms of ${JSON.stringify(DATES)})` +
        ` new Intl.DateTimeFormat(${JSON.stringify(locale)}, { ...o.options }).formatToParts(ms);`,
    );
    const reading = childReading(run);
    if (reading.state === "failed") {
      counts.crashed++;
      failures.push({
        locale,
        why: `unflagged formatter crashed (${reading.text}): a guard false negative`,
      });
    } else if (reading.state !== "ok") {
      const note = { locale, why: `child process ${reading.text}` };
      crashes.push(note);
      console.error(`${locale}: ${note.why}`);
    }
  }
}

// The D23 reading and the abort must agree (Node only).
const gd = { year: "numeric", month: "short", timeZone: "UTC" };
const resolvedYear = new Intl.DateTimeFormat("gd", gd).resolvedOptions().year;
const child = exitOf(
  `new Intl.DateTimeFormat("gd", ${JSON.stringify(gd)}).formatToParts(0);`,
);
const reading = childReading(child);
const aborts = reading.state === "failed";
console.log(
  `V8 ${process.versions.v8 ?? "none"}: resolvedOptions().year ${resolvedYear}, formatToParts ${reading.state === "ok" ? "exit 0" : reading.text}`,
);
if (reading.state === "timeout" || reading.state === "error") {
  const note = { locale: "gd", why: `D23 check child process ${reading.text}` };
  crashes.push(note);
  console.error(`${note.locale}: ${note.why}`);
} else if ((resolvedYear === undefined) !== aborts) {
  failures.push({
    why: "resolvedOptions().year and the abort disagree: the D23 crash signal no longer holds",
  });
}

console.log(JSON.stringify(counts));
for (const failure of failures) {
  console.log(JSON.stringify(failure));
}
if (crashes.length > 0 && failures.length > 0) {
  console.error(
    `${crashes.length} child process(es) timed out or could not run, besides the failures above`,
  );
}
const out = argument("out");
if (out !== null) {
  const engine = {
    node: process.version,
    v8: process.versions.v8 ?? null,
    icu: process.versions.icu ?? null,
    cldr: process.versions.cldr ?? null,
  };
  writeFileSync(
    out[0],
    `${JSON.stringify({ engine, counts, failures, crashes }, null, 1)}\n`,
  );
}
process.exit(sweepExitCode(failures.length, crashes.length));
