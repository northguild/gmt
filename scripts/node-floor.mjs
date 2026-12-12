/**
 * The lowest Node release of each supported line, read from `packages/gmt/package.json`
 * `engines.node` (CORE-127). The full gmt suite passes from these releases up and fails below
 * them (tz data older than tzdb 2026e); the `gmt-floor` CI job installs exactly these.
 *
 * Node built-ins only: CI runs it on the runner's own Node, before `pnpm install`. Nothing runs
 * on import, so a test can import it.
 *
 * Usage: node scripts/node-floor.mjs <line>   (prints the floor, e.g. `22.23.4`)
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GMT_MANIFEST = "packages/gmt/package.json";

// A number has no leading zero, as in node-semver. A set is `^X.Y.Z` (X >= 1, closes its own
// line), `>=X.Y.Z <N` where N closes the set's own line (X+1, X+1.0.0 or X+1.0.0-0), or an
// unbounded `>=X.Y.Z`, which is only exact for the highest line in the range.
const NUM = "(0|[1-9]\\d*)";
const SET = new RegExp(
  `^(\\^|>=)${NUM}\\.${NUM}\\.${NUM}(?:\\s+<${NUM}(?:\\.0\\.0(?:-0)?)?)?$`,
);

/**
 * The floor of each Node line in a range: { 22: "22.23.4", 24: "24.22.1", 26: "26.11.0" }.
 * @param {string} range
 * @returns {Record<number, string>}
 */
export function lineFloors(range) {
  /** @type {Record<number, string>} */
  const floors = {};
  const unbounded = [];
  for (const raw of String(range).split("||")) {
    const set = raw.trim();
    const match = SET.exec(set);
    const fail = (why) =>
      new Error(`unsupported comparator "${set}" in "${range}"${why}`);
    if (!match) {
      throw fail("");
    }
    const [, op, line, minor, patch, upper] = match;
    if (op === "^" && (line === "0" || upper !== undefined)) {
      throw fail(
        ": a caret range takes a line of 1 or more and no upper bound",
      );
    }
    if (upper !== undefined && Number(upper) !== Number(line) + 1) {
      throw fail(
        `: an upper bound must close line ${line} (<${Number(line) + 1})`,
      );
    }
    if (line in floors) {
      throw new Error(`two floors for Node ${line} in "${range}"`);
    }
    if (op === ">=" && upper === undefined) {
      unbounded.push({ set, line: Number(line) });
    }
    floors[line] = `${line}.${minor}.${patch}`;
  }
  const highest = Math.max(...Object.keys(floors).map(Number));
  for (const { set, line } of unbounded) {
    if (line !== highest) {
      throw new Error(
        `unsupported comparator "${set}" in "${range}": an unbounded range admits every later line, so it must be the highest`,
      );
    }
  }
  return floors;
}

/** The floor of `line` in packages/gmt/package.json's engines.node; throws if the line has none. */
export function floorOf(line) {
  const manifest = JSON.parse(
    readFileSync(path.join(ROOT, GMT_MANIFEST), "utf8"),
  );
  const floors = lineFloors(manifest.engines.node);
  const floor = Object.hasOwn(floors, String(line))
    ? floors[String(line)]
    : undefined;
  if (!floor) {
    throw new Error(`${GMT_MANIFEST} engines.node has no Node ${line} line`);
  }
  return floor;
}

/** Problems with the three manifests' floors, as messages; [] when they agree. Called by the test only. */
export function agreementProblems({ gmt, root, dox }) {
  const reference = lineFloors(gmt.engines.node);
  const problems = [];
  for (const [name, manifest] of [
    ["root", root],
    ["Dox", dox],
  ]) {
    const floors = lineFloors(manifest.engines.node);
    for (const line of Object.keys(reference)) {
      if (!(line in floors)) {
        problems.push(
          `${name} has no Node ${line} line; the package floor is ${reference[line]}`,
        );
      } else if (floors[line] !== reference[line]) {
        problems.push(
          `${name} Node ${line} floor is ${floors[line]}; the package floor is ${reference[line]}`,
        );
      }
    }
    for (const line of Object.keys(floors)) {
      if (!(line in reference)) {
        problems.push(
          `${name} has Node ${line} (${floors[line]}); the package has no Node ${line} line`,
        );
      }
    }
  }
  return problems;
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    console.log(floorOf(process.argv[2]));
  } catch (error) {
    console.error(error.message);
    process.exit(2);
  }
}
