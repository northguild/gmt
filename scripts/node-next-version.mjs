#!/usr/bin/env node
/**
 * Finds the two Node versions of a weekly run: the one the `node` leg runs, and the newest one,
 * which the `node-next` leg runs. Says whether they are the same, so there is nothing more to test.
 *
 * Run by the `node-versions` job of .github/workflows/temporal-oracle.yml, which sets
 * `GITHUB_OUTPUT`. It writes `node=<version>` (the Node running this script), `next=<version>`
 * and `skip=true|false`, all three or none. It reads https://nodejs.org/dist/index.json.
 */
import { appendFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { compareVersions } from "./lib/release-order.mjs";

const INDEX_URL = "https://nodejs.org/dist/index.json";

/**
 * The version of an index entry without its `v`, or null when the entry has no usable version or
 * no Linux x64 build.
 * @param {any} entry
 * @returns {string | null}
 */
function linuxVersion(entry) {
  const { version, files } = entry ?? {};
  if (typeof version !== "string" || !version.startsWith("v")) return null;
  if (!Array.isArray(files) || !files.includes("linux-x64")) return null;
  const bare = version.slice(1);
  try {
    compareVersions(bare, bare);
  } catch {
    return null;
  }
  return bare;
}

/**
 * The newest Node version with a Linux x64 build: an alpha of the next line while one is out, the
 * newest release otherwise. Both come from one rule, because an alpha of the next major sorts above
 * every release before it.
 * @param {unknown} entries  the parsed `https://nodejs.org/dist/index.json`
 * @returns {string}  without the leading `v`
 * @throws {Error} when the index is not a list or holds no usable version
 */
export function pickNodeNextVersion(entries) {
  if (!Array.isArray(entries)) {
    throw new Error("the Node distribution index is not a list");
  }
  let newest = null;
  for (const entry of entries) {
    const version = linuxVersion(entry);
    if (version === null) continue;
    if (newest === null || compareVersions(version, newest) > 0) {
      newest = version;
    }
  }
  if (newest === null) {
    throw new Error(
      "the Node distribution index lists no Node version with a linux-x64 build",
    );
  }
  return newest;
}

/**
 * Both Node versions of a run, and whether `node-next` has nothing of its own to test.
 * @param {unknown} entries
 * @param {string} node  the exact version the `node` leg runs, without the leading `v`
 * @returns {{ node: string, next: string, skip: boolean }}  `skip` is true only when `next === node`
 */
export function planNodeVersions(entries, node) {
  const next = pickNodeNextVersion(entries);
  return { node, next, skip: next === node };
}

/** @returns {Promise<number>} the process exit code */
async function main() {
  try {
    const response = await fetch(INDEX_URL, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) {
      throw new Error(`${INDEX_URL} answered ${response.status}`);
    }
    const { node, next, skip } = planNodeVersions(
      await response.json(),
      process.versions.node,
    );
    const lines = `node=${node}\nnext=${next}\nskip=${skip}\n`;
    if (process.env.GITHUB_OUTPUT)
      appendFileSync(process.env.GITHUB_OUTPUT, lines);
    else process.stdout.write(lines);
    if (skip && process.env.GITHUB_STEP_SUMMARY) {
      appendFileSync(
        process.env.GITHUB_STEP_SUMMARY,
        `\`node-next\` is skipped: the newest Node, ${next}, is what \`node\` runs.\n`,
      );
    }
    return 0;
  } catch (error) {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    );
    return 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  process.exitCode = await main();
