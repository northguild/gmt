#!/usr/bin/env node
/**
 * Writes one CLDR-sweep leg's verdict (`artifacts/cldr-sweep-<leg>.json`) from what its steps left
 * behind, so the report job can file the rolling `cldr-sweep` issue. It runs whatever the sweep
 * steps did, so it needs no install and no build: Node built-ins and `scripts/lib/*` only.
 *
 * Environment: `LEG` (one of `CLDR_SWEEP_LEGS`), `SETUP_FAILED` (the first failed setup step's
 * name, or empty), and per step `<STEP>_OUTCOME`, `<STEP>_EXIT`, `<STEP>_REPORT` and
 * `<STEP>_STDERR` (file paths) with STEP = `WEEK_YEAR` | `RANGE_FIELDS`.
 *
 * Always exits 0 once the leg is known, so it never changes the leg's result. An unknown `LEG`
 * exits 2 with a usage line and writes nothing.
 *
 * Retired with the sweep's report job (see `scripts/lib/cldr-sweep-report.mjs`).
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { saveVerdict } from "./lib/canary-verdict.mjs";
import {
  CLDR_SWEEP_LEGS,
  CLDR_SWEEP_STEPS,
  cldrSweepVerdict,
  stepDue,
} from "./lib/cldr-sweep-report.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** The file's text, or `null` when the path is empty or the file is missing. */
function readText(path) {
  if (!path) return null;
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
}

/**
 * @param {Record<string, string | undefined>} env
 * @param {{ root?: string, read?: (path: string) => string | null,
 *   versions?: Record<string, string | undefined>, version?: string,
 *   stderr?: (line: string) => void }} [io]
 * @returns {number} the exit code
 */
export function main(env, io = {}) {
  const root = io.root ?? ROOT;
  const read = io.read ?? readText;
  const versions = io.versions ?? process.versions;
  const error = io.stderr ?? ((line) => console.error(line));
  const row = CLDR_SWEEP_LEGS.find((entry) => entry.leg === env.LEG);
  if (!row) {
    error(
      `usage: LEG=<${CLDR_SWEEP_LEGS.map((entry) => entry.leg).join("|")}> node scripts/cldr-sweep-verdict.mjs`,
    );
    return 2;
  }
  const steps = CLDR_SWEEP_STEPS.map((step) => {
    const prefix = step.toUpperCase().replace("-", "_");
    const text = read(env[`${prefix}_REPORT`] ?? "");
    let report = null;
    let note = "";
    if (text !== null) {
      try {
        report = JSON.parse(text);
      } catch {
        note = "report is not valid JSON";
      }
    }
    const stderr = read(env[`${prefix}_STDERR`] ?? "");
    return {
      step,
      due: stepDue(step, row.shard),
      outcome: env[`${prefix}_OUTCOME`] ?? "",
      exit: (env[`${prefix}_EXIT`] ?? "").trim(),
      report,
      stderr: note ? `${note}\n${stderr ?? ""}` : stderr,
    };
  });
  const verdict = cldrSweepVerdict({
    leg: row.leg,
    runtime: {
      node: io.version ?? process.version,
      v8: versions.v8 ?? null,
      icu: versions.icu ?? null,
      cldr: versions.cldr ?? null,
    },
    setup: env.SETUP_FAILED || null,
    steps,
  });
  saveVerdict(root, verdict, "cldr-sweep-verdict");
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exit(main(process.env));
}
