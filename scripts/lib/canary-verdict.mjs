/**
 * The JSON each canary writes for the issue reporter (CORE-81).
 *
 * Pure builders plus two writers; Node built-ins and `./format-json.mjs` only. No verdict carries a
 * timestamp: the run link dates it, and the files stay deterministic for tests.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { formatJson } from "./format-json.mjs";
import { CLDR_SWEEP_SOURCES } from "./cldr-sweep-report.mjs";

/** Where each source's verdict goes, relative to the repo root. Written on every run. */
export const VERDICT_FILES = {
  "temporal-compat-check": "artifacts/temporal-compat-check.json",
  "temporal-compat-chromium": "artifacts/temporal-compat-chromium.json",
  "temporal-compat-firefox": "artifacts/temporal-compat-firefox.json",
  "temporal-compat-webkit": "artifacts/temporal-compat-webkit.json",
  "temporal-compat-webkit-macos": "artifacts/temporal-compat-webkit-macos.json",
  "temporal-compat-bun": "artifacts/temporal-compat-bun.json",
  "temporal-oracle": "artifacts/temporal-oracle-verdict.json",
  "leap-seconds": "artifacts/leap-seconds.json",
  "us-clock-watch": "artifacts/us-clock-watch.json",
  "calendar-ids-node": "artifacts/calendar-ids-node.json",
  "calendar-ids-chromium": "artifacts/calendar-ids-chromium.json",
  "calendar-ids-firefox": "artifacts/calendar-ids-firefox.json",
  "calendar-ids-webkit": "artifacts/calendar-ids-webkit.json",
  "calendar-ids-webkit-macos": "artifacts/calendar-ids-webkit-macos.json",
  "calendar-ids-sources": "artifacts/calendar-ids-sources.json",
  "native-suite-node": "artifacts/native-suite-node.json",
  "native-suite-chromium": "artifacts/native-suite-chromium.json",
  "native-suite-firefox": "artifacts/native-suite-firefox.json",
  "native-suite-webkit": "artifacts/native-suite-webkit.json",
  "native-suite-webkit-macos": "artifacts/native-suite-webkit-macos.json",
  "native-suite-node-next": "artifacts/native-suite-node-next.json",
  "native-suite-bun": "artifacts/native-suite-bun.json",
  "temporal-polyfill-swap-node": "artifacts/temporal-polyfill-swap-node.json",
  "temporal-polyfill-swap-chromium":
    "artifacts/temporal-polyfill-swap-chromium.json",
  "temporal-polyfill-swap-firefox":
    "artifacts/temporal-polyfill-swap-firefox.json",
  "temporal-polyfill-swap-webkit":
    "artifacts/temporal-polyfill-swap-webkit.json",
  ...Object.fromEntries(
    CLDR_SWEEP_SOURCES.map((source) => [source, `artifacts/${source}.json`]),
  ),
};

/**
 * How many untagged oracle mismatches a verdict names. 50 rows keep an issue body far below any
 * size problem while naming enough rows to start; the full list stays in the dated oracle report.
 */
export const UNTAGGED_ROWS_IN_VERDICT = 50;

/** The committed snapshot the verdict says is or is not current (`temporal-compat.mjs snapshot`). */
const SNAPSHOT_PATH = "apps/dox/src/data/temporal-compat.json";

/**
 * @typedef {{ workaround: { defects: string[], title: string, trigger: string, steps: string[],
 *     engines?: string[] },
 *   results: unknown[], passing: number,
 *   state: "still-needed" | "removable" | "out-of-scope" }} CompatGroup
 */

/**
 * How many groups are in each state.
 * @param {CompatGroup[]} groups
 */
function compatCounts(groups) {
  const inState = (state) => groups.filter((g) => g.state === state).length;
  return {
    workarounds: groups.length,
    stillNeeded: inState("still-needed"),
    removable: inState("removable"),
    outOfScope: inState("out-of-scope"),
  };
}

/**
 * One verdict row per workaround group, in script order.
 * @param {CompatGroup[]} groups
 */
function compatRows(groups) {
  return groups.map(({ workaround, results, passing, state }) => ({
    id: workaround.defects.join("+"),
    defects: workaround.defects,
    title: workaround.title,
    trigger: workaround.trigger,
    state,
    probes: results.length,
    failing: results.length - passing,
    ...(workaround.engines ? { engines: workaround.engines } : {}),
    steps: workaround.steps,
  }));
}

/**
 * The `check` verdict: the probes on Node, whose engine is V8 (`engineId`, the name a group's
 * `engines` uses).
 *
 * @param {{ runtime: { polyfill: string, node: string, icu: string | null },
 *           groups: CompatGroup[], snapshotCurrent: boolean }} input
 */
export function compatCheckVerdict({ runtime, groups, snapshotCurrent }) {
  return {
    source: "temporal-compat-check",
    status: "ran",
    engineId: "v8",
    runtime,
    counts: compatCounts(groups),
    snapshot: { path: SNAPSHOT_PATH, current: snapshotCurrent },
    workarounds: compatRows(groups),
  };
}

/**
 * The `temporal-compat-<leg>` verdict: the same probes run in one browser of the native suite
 * (`scripts/lib/native-suite-compat.mjs`), against the polyfill GMT ships. No snapshot: the
 * committed one is Node's.
 *
 * @param {{ leg: "chromium" | "firefox" | "webkit" | "webkit-macos" | "bun", engine: string,
 *           engineId: "v8" | "firefox" | "webkit",
 *           runtime: { polyfill: string, node: string, playwright: string | null },
 *           groups: CompatGroup[] }} input
 */
export function browserCompatVerdict({
  leg,
  engine,
  engineId,
  runtime,
  groups,
}) {
  return {
    source: `temporal-compat-${leg}`,
    status: "ran",
    leg,
    engine,
    engineId,
    runtime,
    counts: compatCounts(groups),
    workarounds: compatRows(groups),
  };
}

/**
 * The `oracle` verdict. `groups` and `untagged` are the tally's: `groups` as
 * `{ key, count, example }` entries and `untagged` as the first untagged mismatches in tally order
 * (the tally keeps its own list, so tagged mismatches can never crowd them out).
 *
 * @param {{ runtime: object, chromium: string, calendars: string[],
 *           counts: { comparisons: number, mismatches: number, tagged: number, untagged: number },
 *           groups: Array<{ key: string, count: number, example: object }>,
 *           untagged: Array<{ [field: string]: unknown }>,
 *           report: string }} input
 */
export function oracleVerdict({
  runtime,
  chromium,
  calendars,
  counts,
  groups,
  untagged: tallied,
  report,
}) {
  const untagged = tallied.slice(0, UNTAGGED_ROWS_IN_VERDICT);
  return {
    source: "temporal-oracle",
    status: "ran",
    runtime,
    chromium,
    calendars,
    counts,
    untaggedGroups: groups
      .filter((g) => !g.key.endsWith(" [tagged]"))
      .map(({ key, count, example }) => ({ key, count, example })),
    untagged,
    untaggedTruncated: counts.untagged > untagged.length,
    report,
  };
}

/** How many characters of a failure message a native-suite verdict keeps. */
const MESSAGE_CHARS_IN_VERDICT = 300;

/**
 * @typedef {{ file: string, test: string, message: string }} NativeFailure
 * @typedef {{ kind: "divergence", file: string, test: string, defect: string, upstream: string | null }
 *   | { kind: "host", group: string, reason: string }} NativeStaleTag
 */

/**
 * The verdict of one native-suite leg. `untagged`, `hostUntagged` and `controlOnly` come in full
 * from `classify`; the verdict keeps the first 50 of each, with each message cut to 300 characters, and
 * says when it cut. The counts stay the full numbers. Raw Vitest reports stay in `artifacts/`.
 *
 * @param {{ leg: "node" | "chromium" | "firefox" | "webkit" | "webkit-macos" | "node-next" | "bun", engine: string,
 *           runtime: { node: string, vitest: string, playwright: string | null },
 *           counts: { files: number, tests: number, passed: number, tagged: number,
 *                     untagged: number, hostTagged: number, hostUntagged: number,
 *                     controlOnly: number, staleTags: number },
 *           tagged: Array<{ file: string, test: string, defect: string }>,
 *           untagged: NativeFailure[],
 *           hostTagged: Array<{ group: string, count: number, reason: string }>,
 *           hostUntagged: NativeFailure[],
 *           controlOnly: NativeFailure[],
 *           staleTags: NativeStaleTag[] }} input
 */
export function nativeSuiteVerdict({
  leg,
  engine,
  runtime,
  counts,
  tagged,
  untagged,
  hostTagged,
  hostUntagged,
  controlOnly,
  staleTags,
}) {
  const keep = (/** @type {NativeFailure[]} */ rows) =>
    rows.slice(0, UNTAGGED_ROWS_IN_VERDICT).map(({ file, test, message }) => ({
      file,
      test,
      message: message.slice(0, MESSAGE_CHARS_IN_VERDICT),
    }));
  return {
    source: `native-suite-${leg}`,
    status: "ran",
    leg,
    engine,
    runtime,
    counts,
    tagged,
    untagged: keep(untagged),
    untaggedTruncated: untagged.length > UNTAGGED_ROWS_IN_VERDICT,
    hostTagged,
    hostUntagged: keep(hostUntagged),
    hostUntaggedTruncated: hostUntagged.length > UNTAGGED_ROWS_IN_VERDICT,
    controlOnly: keep(controlOnly),
    controlOnlyTruncated: controlOnly.length > UNTAGGED_ROWS_IN_VERDICT,
    staleTags,
  };
}

/**
 * The verdict of one upgrade-check leg (CORE-92, CORE-108): the newest `temporal-polyfill` (the
 * candidate, `version`) against the pinned one (`pinned`). `failing` is what fails on the candidate
 * and passes on the control in the same runtime; the verdict keeps the first 50, each message cut to 300
 * characters, and says when it cut. `counts.failed` is the full number. `both` and `fixed` are
 * counts only: their rows stay in the uploaded Vitest reports. `sweep` (the offset sweep) and
 * `calendarSweep` (the calendar sweep, CORE-110) are `null` off Node.
 * `entryLoaded` is whether the swap pass's own check passed: the seam's `Temporal` was the
 * candidate's object. Without it the counts say nothing about the candidate.
 *
 * @param {{ leg: "node" | "chromium" | "firefox" | "webkit", version: string, pinned: string, entry: string,
 *           entryLoaded: boolean,
 *           runtime: { node: string, vitest: string, playwright: string | null,
 *                      browser: string | null },
 *           counts: { files: number, tests: number, passed: number, skipped: number,
 *                     failed: number, both: number, fixed: number },
 *           failing: NativeFailure[],
 *           sweep: null | { status: "ran", [field: string]: unknown }
 *                | { status: "could-not-run", message: string },
 *           calendarSweep: null | { status: "ran", [field: string]: unknown }
 *                | { status: "could-not-run", message: string } }} input
 */
export function polyfillSwapVerdict({
  leg,
  version,
  pinned,
  entry,
  entryLoaded,
  runtime,
  counts,
  failing,
  sweep,
  calendarSweep,
}) {
  return {
    source: `temporal-polyfill-swap-${leg}`,
    status: "ran",
    leg,
    version,
    pinned,
    entry,
    entryLoaded,
    runtime,
    counts,
    failing: failing
      .slice(0, UNTAGGED_ROWS_IN_VERDICT)
      .map(({ file, test, message }) => ({
        file,
        test,
        message: message.slice(0, MESSAGE_CHARS_IN_VERDICT),
      })),
    failingTruncated: failing.length > UNTAGGED_ROWS_IN_VERDICT,
    sweep,
    calendarSweep,
  };
}

/**
 * The `leap-seconds check` verdict. `differences` is the exact `problems` list the command prints:
 * source parse problems, IERS parse problems, then the row comparisons, each string unchanged.
 *
 * @param {{ from: "IERS Leap_Second.dat" | "IANA leap-seconds.list", header: string | null, gmtRows: number, iersRows: number, differences: string[] }} input
 *        `from` is the file the table was read from; `header` is its IERS "Updated through …"
 *        line, or null when the file has none
 */
export function leapSecondsVerdict({
  from,
  header,
  gmtRows,
  iersRows,
  differences,
}) {
  return {
    source: "leap-seconds",
    status: "ran",
    from,
    header,
    rows: { gmt: gmtRows, iers: iersRows },
    differences: [...differences],
  };
}

/**
 * @typedef {{ status: "ran", differences: string[], [field: string]: unknown }
 *   | { status: "could-not-run", message: string }} ClockWatchPart
 */

/**
 * The `us-clock-watch check` verdict: one part per source (`federal`, `state`, `tz`), each either
 * ran with its `differences` (bill lines for the first two, zone names for `tz`) or could not run.
 * A source that failed does not stop the others from reporting.
 *
 * @param {{ federal: ClockWatchPart, state: ClockWatchPart, tz: ClockWatchPart }} parts
 */
export function usClockWatchVerdict({ federal, state, tz }) {
  return { source: "us-clock-watch", status: "ran", federal, state, tz };
}

/**
 * What a command that exited 2 leaves behind: a canary that cannot run is a finding, not a silence.
 *
 * The swap check adds `sweep` and `calendarSweep` to a Node leg that stopped after those sweeps ran.
 *
 * @returns {{ source: string, status: "could-not-run", message: string }}
 */
export function couldNotRunVerdict(source, message) {
  return { source, status: "could-not-run", message };
}

/** Writes `formatJson(verdict)` to `<root>/<VERDICT_FILES[verdict.source]>`, creating the folder. */
export function writeVerdict(root, verdict) {
  const path = join(root, VERDICT_FILES[verdict.source]);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, formatJson(verdict));
}

/**
 * `writeVerdict` that only reports a failure, on stderr as `<prefix>: cannot write verdict: …`.
 * The file is an extra for the issue step: when it cannot be written, the console text and the
 * exit code of the command that ran stand, and a write inside an error path cannot mask the error.
 *
 * @param {string} root
 * @param {Parameters<typeof writeVerdict>[1]} verdict
 * @param {string} prefix the command name that leads the stderr line
 */
export function saveVerdict(root, verdict, prefix) {
  try {
    writeVerdict(root, verdict);
  } catch (error) {
    console.error(`${prefix}: cannot write verdict: ${error.message}`);
  }
}
