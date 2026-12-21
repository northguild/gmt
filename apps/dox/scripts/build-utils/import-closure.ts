import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve, sep } from "node:path";
import ts from "typescript";

/** The endings tried, in order, for an import written without one. */
const ENDINGS = ["", ".ts", ".tsx", ".mjs", ".js", "/index.ts", "/index.mjs"];

/**
 * The file `specifier` names when `from` imports it, or `undefined` when it is a package
 * or lies outside `root`. `~/` is the app's alias for `<root>/src/`.
 */
function resolveLocal(
  specifier: string,
  from: string,
  root: string,
): string | undefined {
  const base = specifier.startsWith("~/")
    ? resolve(root, "src", specifier.slice(2))
    : specifier.startsWith(".")
      ? resolve(dirname(from), specifier)
      : undefined;
  if (base === undefined || !base.startsWith(root + sep)) return undefined;
  const stem = base.replace(/\.js$/, "");
  for (const ending of ENDINGS) {
    for (const path of [base + ending, stem + ending]) {
      if (existsSync(path) && statSync(path).isFile()) return path;
    }
  }
  return undefined;
}

/**
 * Every file under `root` that `entry` reaches through its static imports, `entry`
 * included. Imports are read by the TypeScript scanner, so an `import` line inside a
 * template string (text a generator writes out) is not followed. JSON and other data
 * files are included when imported but not followed.
 */
export function importClosure(entry: string, root: string): string[] {
  const seen = new Set<string>([entry]);
  const queue = [entry];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (!/\.(m?[jt]sx?)$/.test(file)) continue;
    const { importedFiles } = ts.preProcessFile(
      readFileSync(file, "utf8"),
      true,
      true,
    );
    for (const { fileName } of importedFiles) {
      const path = resolveLocal(fileName, file, root);
      if (path !== undefined && !seen.has(path)) {
        seen.add(path);
        queue.push(path);
      }
    }
  }
  return [...seen].sort();
}
