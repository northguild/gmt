/**
 * The page contract every gate script answers (`context/dox/built/tier-2-gates.md`, "Gates"):
 *
 *   --list-pages      print a JSON array of site paths (`/tools/dwell-ledger/`, no `/gmt` prefix)
 *                     and exit 0, without launching a browser;
 *   --pages <a,b,..>  run only those paths; a path the gate does not know is an error (exit 2), so
 *                     a typo never passes as an empty run.
 *
 * `applyPageContract` is awaited once, near the top of a script, with the gate's own page list. It
 * exits for `--list-pages` and a bad `--pages`; otherwise it returns the requested paths, or null when the flag is absent (the gate
 * then runs its whole list).
 */

/**
 * Resolves once everything written to stdout so far has reached it. A pipe on macOS takes stdout
 * asynchronously, so `process.exit` straight after a long `console.log` cuts the output at the
 * pipe's 64 KiB: the runner reads a page list through a pipe. Await it before an exit that follows printed output.
 */
export function stdoutDrained() {
  return new Promise((resolve) => process.stdout.write("", resolve));
}

/** The value after `--name`, or undefined. */
function valueOf(argv, name) {
  const i = argv.indexOf(`--${name}`);
  return i === -1 ? undefined : argv[i + 1];
}

/**
 * @param {{ gate: string, pages: string[], argv?: string[] }} options
 * @returns {Promise<string[] | null>}
 */
export async function applyPageContract({
  gate,
  pages,
  argv = process.argv.slice(2),
}) {
  if (argv.includes("--list-pages")) {
    console.log(JSON.stringify(pages));
    await stdoutDrained();
    process.exit(0);
  }
  const raw = valueOf(argv, "pages");
  if (raw === undefined) {
    if (argv.includes("--pages")) {
      console.error(`${gate}: --pages needs a comma list of site paths`);
      process.exit(2);
    }
    return null;
  }
  const wanted = raw.split(",").filter(Boolean);
  const unknown = wanted.filter((page) => !pages.includes(page));
  if (!wanted.length || raw.startsWith("--") || unknown.length) {
    console.error(
      `${gate}: --pages ${unknown.length ? `"${unknown.join(",")}" is not a page this gate checks` : "needs a comma list of site paths"}; known: ${pages.join(", ")}`,
    );
    process.exit(2);
  }
  return wanted;
}

/**
 * One shard of a list, sorted. The shards of one list cover it exactly once. `shard` is `{ i, n }`
 * with `1 <= i <= n`, or null for the whole sorted list.
 *
 * Shard `i` is every entry whose sorted index plus `offset` is `i - 1` modulo `n`. The runner
 * passes a gate's `registry.mjs` index as `offset`, so the one-page gates, which all have sorted
 * index 0, start on different shards instead of crowding the first.
 *
 * @param {string[]} list
 * @param {{ i: number, n: number } | null | undefined} shard
 * @param {number} [offset]
 * @returns {string[]}
 */
export function shardOf(list, shard, offset = 0) {
  const sorted = [...list].sort();
  if (!shard) return sorted;
  return sorted.filter((_, idx) => (idx + offset) % shard.n === shard.i - 1);
}
