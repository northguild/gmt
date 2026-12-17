import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/** `vi.mock` and `vi.doMock` hoist a module replacement that would leak into the next file in a shared worker. */
const MODULE_REPLACEMENT = /vi\.(?:mock|doMock)\(/;

/** `vi.stubGlobal` and `vi.stubEnv` change process-wide state that the setup file does not restore. */
const GLOBAL_STUB = /vi\.stub(?:Global|Env)\(/;

/** Whether a test file's source replaces a module or a global, so it needs a worker of its own. */
export function needsIsolation(source: string): boolean {
  return MODULE_REPLACEMENT.test(source) || GLOBAL_STUB.test(source);
}

/** Every `*.test.ts` under `packageDir/src`, relative to `packageDir`, in path order. */
export function listTestFiles(packageDir: string): string[] {
  return readdirSync(path.join(packageDir, "src"), { recursive: true })
    .map((file) => path.join("src", file.toString()))
    .filter((file) => file.endsWith(".test.ts"))
    .sort();
}

/** The test files under `packageDir/src`, relative to `packageDir`, split by whether they need isolation. */
export function splitTestFiles(packageDir: string): {
  isolated: string[];
  shared: string[];
} {
  const isolated: string[] = [];
  const shared: string[] = [];
  for (const file of listTestFiles(packageDir)) {
    const source = readFileSync(path.join(packageDir, file), "utf8");
    (needsIsolation(source) ? isolated : shared).push(file);
  }
  return { isolated, shared };
}

/** A value import of a `node:` built-in, static or dynamic. A type-only import is erased. */
const NODE_BUILTIN_IMPORT =
  /(?:^|[;\s])import\s+(?!type\s)[^"';]*?\bfrom\s+["']node:|(?:^|[;\s])import\s+["']node:|(?:^|[;\s(=])import\(\s*["']node:/m;

/**
 * Whether a test file imports a Node built-in, which no browser can load: the browser config leaves
 * such a file out.
 */
export function importsNodeBuiltin(source: string): boolean {
  return NODE_BUILTIN_IMPORT.test(source);
}

/** The relative specifier of each `vi.mock` or `vi.doMock` call. */
const MOCK_TARGET = /vi\.(?:mock|doMock)\(\s*["'](\.[^"']+)["']/g;

/**
 * A relative import that loads a module as soon as the importer loads: `import … from`,
 * `export … from` or a bare `import "…"`. A type-only import or export is erased, so it is skipped,
 * and a dynamic `import()` waits until its code runs.
 */
const STATIC_IMPORT =
  /(?:^|[;\s])(?:import|export)\s+(type\s+)?[^"';]*?\bfrom\s+["'](\.[^"']+)["']|(?:^|[;\s])import\s+["'](\.[^"']+)["']/gm;

/** The file a relative specifier names from `importer`: the path with `.ts` added, or its `index.ts`. */
function resolveRelative(importer: string, specifier: string): string | null {
  const base = path.resolve(path.dirname(importer), specifier);
  return (
    [base, `${base}.ts`, path.join(base, "index.ts")].find(
      (file) => file.endsWith(".ts") && existsSync(file),
    ) ?? null
  );
}

/** The source files a test file replaces with `vi.mock` or `vi.doMock`, as absolute paths. */
export function mockTargets(testFile: string, source: string): string[] {
  return [...source.matchAll(MOCK_TARGET)]
    .map((match) => resolveRelative(testFile, match[1]))
    .filter((file) => file !== null);
}

/** What one module contributes to an import walk: the files it loads statically, and whether it imports a Node built-in. */
export interface ModuleFacts {
  imports: string[];
  nodeBuiltin: boolean;
}

/** One answer per module path, shared by every walk that is given it. */
export type ModuleFactsMemo = Map<string, ModuleFacts>;

/** Read `file` once: its static relative imports and whether it imports a Node built-in. */
function moduleFacts(file: string, memo: ModuleFactsMemo): ModuleFacts {
  let facts = memo.get(file);
  if (facts === undefined) {
    const source = readFileSync(file, "utf8");
    const imports: string[] = [];
    for (const match of source.matchAll(STATIC_IMPORT)) {
      if (match[1]) continue;
      const target = resolveRelative(file, match[2] ?? match[3]);
      if (target) imports.push(target);
    }
    facts = { imports, nodeBuiltin: importsNodeBuiltin(source) };
    memo.set(file, facts);
  }
  return facts;
}

/**
 * Every source file `entry` loads through static relative imports, `entry` included, as absolute
 * paths, leaving out each file in `skip` and what only it imports. A browser page runs the setup file before the test file, so a module in the setup file's
 * graph is already loaded when the test file's `vi.mock` would replace it.
 *
 * @param memo one answer per module, so a caller that walks many entries reads each file once; a
 * fresh one is used when omitted
 */
export function staticImportGraph(
  entry: string,
  skip: ReadonlySet<string> = new Set(),
  memo: ModuleFactsMemo = new Map(),
): Set<string> {
  const seen = new Set<string>();
  const queue = [path.resolve(entry)];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file) || skip.has(file)) continue;
    seen.add(file);
    queue.push(...moduleFacts(file, memo).imports);
  }
  return seen;
}

/**
 * Whether a test file reaches a Node built-in through its own imports or those of any module it
 * loads statically. A browser cannot load such a file, however deep the import sits. `twins` lists
 * the modules the browser config replaces with a browser twin: they are not entered.
 *
 * @param memo one answer per module, shared across test files so a run reads each module once
 */
export function reachesNodeBuiltin(
  testFile: string,
  twins: ReadonlySet<string>,
  memo: ModuleFactsMemo = new Map(),
): boolean {
  return [...staticImportGraph(testFile, twins, memo)].some(
    (file) => moduleFacts(file, memo).nodeBuiltin,
  );
}
