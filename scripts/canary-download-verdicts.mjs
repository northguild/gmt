#!/usr/bin/env node
/**
 * Downloads the verdict artifacts of one workflow run for a report job, the newest per name, and
 * skips an artifact that an earlier attempt uploaded for a job that was rerun. A rerun of the
 * failed jobs uploads a second artifact under the same name, and `actions/download-artifact`
 * keeps whichever of the two it meets first. One script serves every report job, so the rerun
 * rule exists once.
 *
 *   node scripts/canary-download-verdicts.mjs --run <id> --attempt <n> \
 *        --map "Native Temporal suite (*)=native-suite-*" \
 *        --map "Native Temporal oracle=temporal-oracle" [--dir artifacts]
 *
 * A `--map` is `<job name>=<artifact name>`. A `*` stands for the matrix leg, and appears once on
 * each side or on neither. A job uploads the artifact named by its map plus `-<run id>`.
 *
 * An artifact whose job started in this attempt after the artifact was created is an earlier
 * attempt's upload of a rerun job: it is skipped, so a rerun leg that uploads nothing leaves no
 * verdict rather than its earlier one. A job that was not rerun keeps the start time of the
 * attempt it last ran in, so its artifact stays. If no job of the attempt can be read, the newest
 * artifact per name stands.
 *
 * Exit 0 even when a download fails (said on stderr): the reporter turns a missing verdict into a
 * could-not-run finding. Exit 2 on a usage error.
 *
 * Node built-ins only and no `Date`: the report jobs install nothing. Timestamps are ISO 8601 UTC
 * strings from the GitHub API, which sort as text. `gh` authenticates from `GH_TOKEN`.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execGh, messageOf } from "./lib/gh.mjs";

/**
 * @typedef {{ job: string, artifact: string }} VerdictMap
 * @typedef {{ name: string, started_at?: string | null }} JobInfo
 * @typedef {{ id: number | string, name: string, created_at: string, expired: boolean }} ArtifactInfo
 * @typedef {(args: string[], options?: { binary?: boolean }) => string | Buffer} Gh
 */

/**
 * Splits `<job name>=<artifact name>` into its two sides. Returns `null` when it has no `=`,
 * a side is empty, a side holds more than one `*`, or only one side holds a `*`.
 * @param {string} text
 * @returns {VerdictMap | null}
 */
export function parseMap(text) {
  const at = text.indexOf("=");
  if (at < 1 || at === text.length - 1) return null;
  const job = text.slice(0, at);
  const artifact = text.slice(at + 1);
  const stars = (/** @type {string} */ side) => side.split("*").length - 1;
  if (stars(job) > 1 || stars(artifact) > 1) return null;
  if (stars(job) !== stars(artifact)) return null;
  return { job, artifact };
}

/**
 * The text a `*` stood for when `name` fits `pattern`, `""` for a pattern with no `*`, or `null`
 * when the name does not fit.
 * @param {string} pattern
 * @param {string} name
 * @returns {string | null}
 */
function matchPattern(pattern, name) {
  const star = pattern.indexOf("*");
  if (star < 0) return pattern === name ? "" : null;
  const prefix = pattern.slice(0, star);
  const suffix = pattern.slice(star + 1);
  if (name.length < prefix.length + suffix.length) return null;
  if (!name.startsWith(prefix) || !name.endsWith(suffix)) return null;
  return name.slice(prefix.length, name.length - suffix.length);
}

/**
 * The same pattern with its `*` replaced by `leg`.
 * @param {string} pattern
 * @param {string} leg
 */
function fill(pattern, leg) {
  return pattern.replace("*", leg);
}

/**
 * Which artifacts of a run to download.
 * @param {{ runId: string | number, maps: VerdictMap[], jobs: JobInfo[], artifacts: ArtifactInfo[] }} input
 * @returns {{
 *   keep: { name: string, id: number | string, created_at: string }[],
 *   skipped: { name: string, id: number | string, why: string }[],
 *   jobsKnown: boolean
 * }}  `jobsKnown` is false when no job of the attempt matched a map, so rule 2 was not applied.
 */
export function pickArtifacts({ runId, maps, jobs, artifacts }) {
  const suffix = `-${runId}`;

  // Start time of each job, keyed by the artifact name it uploads.
  /** @type {Map<string, string>} */
  const started = new Map();
  for (const job of jobs) {
    if (typeof job.started_at !== "string" || job.started_at === "") continue;
    for (const map of maps) {
      const leg = matchPattern(map.job, job.name);
      if (leg === null) continue;
      started.set(`${fill(map.artifact, leg)}${suffix}`, job.started_at);
      break;
    }
  }

  /** @type {Map<string, { id: number | string, created_at: string }>} */
  const newest = new Map();
  /** @type {{ name: string, id: number | string, why: string }[]} */
  const skipped = [];
  for (const artifact of artifacts) {
    if (artifact.expired) continue;
    if (!artifact.name.endsWith(suffix)) continue;
    const stem = artifact.name.slice(0, artifact.name.length - suffix.length);
    if (!maps.some((map) => matchPattern(map.artifact, stem) !== null))
      continue;
    const start = started.get(artifact.name);
    if (start !== undefined && artifact.created_at < start) {
      skipped.push({
        name: artifact.name,
        id: artifact.id,
        why: `uploaded ${artifact.created_at} before its job started at ${start}`,
      });
      continue;
    }
    const best = newest.get(artifact.name);
    if (best === undefined || artifact.created_at > best.created_at) {
      newest.set(artifact.name, {
        id: artifact.id,
        created_at: artifact.created_at,
      });
    }
  }

  const byName = (
    /** @type {{ name: string }} */ a,
    /** @type {{ name: string }} */ b,
  ) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
  return {
    keep: [...newest].map(([name, v]) => ({ name, ...v })).sort(byName),
    skipped: skipped.sort(byName),
    jobsKnown: started.size > 0,
  };
}

/**
 * @param {string[]} argv
 * @returns {{ runId: string, attempt: string, maps: VerdictMap[], dir: string } | { error: string }}
 */
export function parseArgs(argv) {
  /** @type {VerdictMap[]} */
  const maps = [];
  let runId = "";
  let attempt = "";
  let dir = "artifacts";
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (value === undefined) return { error: `${flag} needs a value` };
    if (flag === "--run") runId = value;
    else if (flag === "--attempt") attempt = value;
    else if (flag === "--dir") dir = value;
    else if (flag === "--map") {
      const map = parseMap(value);
      if (map === null) {
        return {
          error: `--map "${value}" is not <job name>=<artifact name> with a * on both sides or neither, at most one each`,
        };
      }
      maps.push(map);
    } else return { error: `unknown option ${flag}` };
  }
  if (!/^\d+$/.test(runId)) return { error: "--run needs a run id" };
  if (!/^\d+$/.test(attempt)) return { error: "--attempt needs a number" };
  if (maps.length === 0) return { error: "at least one --map is needed" };
  return { runId, attempt, maps, dir };
}

/**
 * Runs `gh`. A binary call returns the raw bytes: a zip is never decoded as text.
 * @type {Gh}
 */
export function realGh(args, options = {}) {
  return execGh(args, {
    stdin: "ignore",
    binary: options.binary,
    maxBuffer: 512 * 1024 * 1024,
  });
}

/**
 * @param {string} zipPath
 * @param {string} dir
 */
export function realUnzip(zipPath, dir) {
  execFileSync("unzip", ["-o", "-q", zipPath, "-d", dir], {
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/**
 * One JSON object per line, as `gh api --paginate --jq '.x[]'` prints them, whatever the page.
 * @param {string | Buffer} text
 */
function parseLines(text) {
  return String(text)
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => JSON.parse(line));
}

/**
 * @param {string[]} argv
 * @param {{
 *   env: Record<string, string | undefined>,
 *   gh: Gh,
 *   unzip?: (zipPath: string, dir: string) => void,
 *   stdout: (text: string) => void,
 *   stderr: (text: string) => void,
 * }} deps
 * @returns {number}
 */
export function main(argv, deps) {
  const { env, gh, stdout, stderr } = deps;
  const unzip = deps.unzip ?? realUnzip;
  const args = parseArgs(argv);
  if ("error" in args) {
    stderr(`canary-download-verdicts: ${args.error}\n`);
    return 2;
  }
  const repo = env.GITHUB_REPOSITORY;
  if (!repo) {
    stderr("canary-download-verdicts: GITHUB_REPOSITORY is not set\n");
    return 2;
  }
  const { runId, attempt, maps, dir } = args;
  const run = `repos/${repo}/actions/runs/${runId}`;

  /** @type {JobInfo[]} */
  let jobs = [];
  try {
    jobs = parseLines(
      gh([
        "api",
        "--paginate",
        `${run}/attempts/${attempt}/jobs?per_page=100`,
        "--jq",
        ".jobs[]",
      ]),
    );
  } catch (error) {
    stderr(`canary-download-verdicts: job list failed: ${messageOf(error)}\n`);
  }

  /** @type {ArtifactInfo[]} */
  let artifacts = [];
  try {
    artifacts = parseLines(
      gh([
        "api",
        "--paginate",
        `${run}/artifacts?per_page=100`,
        "--jq",
        ".artifacts[]",
      ]),
    );
  } catch (error) {
    stderr(
      `canary-download-verdicts: artifact list failed: ${messageOf(error)}\n`,
    );
    return 0;
  }

  const { keep, skipped, jobsKnown } = pickArtifacts({
    runId,
    maps,
    jobs,
    artifacts,
  });
  if (!jobsKnown) {
    stderr(
      `attempt ${attempt} job list unavailable: newest artifact per name\n`,
    );
  }
  for (const { name, id, why } of skipped) {
    stderr(`${name}: artifact ${id}, ${why}, skipped\n`);
  }

  mkdirSync(dir, { recursive: true });
  for (const { name, id, created_at } of keep) {
    stdout(`${name}: artifact ${id}, uploaded ${created_at}\n`);
    const work = mkdtempSync(join(tmpdir(), "verdict-zip-"));
    try {
      const zip = join(work, `${name}.zip`);
      writeFileSync(
        zip,
        /** @type {Buffer} */ (
          Buffer.from(
            /** @type {Buffer} */ (
              gh(["api", `repos/${repo}/actions/artifacts/${id}/zip`], {
                binary: true,
              })
            ),
          )
        ),
      );
      unzip(zip, dir);
    } catch (error) {
      stderr(`canary-download-verdicts: ${name} failed: ${messageOf(error)}\n`);
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  process.exitCode = main(process.argv.slice(2), {
    env: process.env,
    gh: realGh,
    stdout: (text) => process.stdout.write(text),
    stderr: (text) => process.stderr.write(text),
  });
}
