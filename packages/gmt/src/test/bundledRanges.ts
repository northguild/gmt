import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

/*
 * A range pattern can hold the week-year letter `Y` where the single pattern does not, and V8 then
 * aborts the process in `formatRangeToParts` (nodejs/node#67076). An abort cannot be caught, so a
 * test that must survive one calls the range functions from a bundle, in a child process.
 */

const src = path.resolve(import.meta.dirname, "..");
const pkg = path.resolve(src, "..");

/** Rolldown's build in a child process (see `rangeBundle.test.ts`). */
const buildScript = `
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
const [entry, cwd, out] = process.argv.slice(1);
const fromTsdown = createRequire(createRequire(cwd + "/package.json").resolve("tsdown/package.json"));
const { rolldown } = await import(pathToFileURL(fromTsdown.resolve("rolldown")).href);
const built = await rolldown({ input: entry, cwd, logLevel: "silent", platform: "node" });
await built.write({ file: out, format: "esm" });
`;

/** Calls one exported range function and prints its text as JSON. */
const runScript = `
const [bundle, name, args] = process.argv.slice(1);
const built = await import(bundle);
process.stdout.write(JSON.stringify(built[name](...JSON.parse(args))));
`;

/**
 * Builds the range functions once for a test file and gives a call of one of them in a child
 * process. Call it at the top of a `describe`: it registers the build and its removal.
 *
 * @param name a name for the bundle, different in each test file
 */
export function bundledRanges(
  name: string,
): (exported: string, args: unknown[]) => string {
  let dir = "";
  // The output sits in the package so its `temporal-polyfill` import resolves.
  const out = path.join(pkg, `.${name}-bundle-${process.pid}.mjs`);

  beforeAll(() => {
    dir = mkdtempSync(path.join(tmpdir(), `gmt-${name}-bundle-`));
    const entry = path.join(dir, "entry.ts");
    writeFileSync(
      entry,
      [
        `export { formatDateRange } from "${src}/plain/format/formatDateRange.ts";`,
        `export { formatDateTimeRange } from "${src}/plain/format/formatDateTimeRange.ts";`,
        `export { formatZonedRange } from "${src}/zoned/format/formatZonedRange.ts";`,
      ].join("\n"),
    );
    execFileSync(
      process.execPath,
      ["--input-type=module", "-e", buildScript, entry, pkg, out],
      { stdio: "pipe" },
    );
  }, 120_000);

  afterAll(() => {
    rmSync(out, { force: true });
    rmSync(dir, { recursive: true, force: true });
  });

  return (exported, args) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--input-type=module",
          "-e",
          runScript,
          pathToFileURL(out).href,
          exported,
          JSON.stringify(args),
        ],
        { encoding: "utf8", stdio: "pipe" },
      ),
    ) as string;
}
