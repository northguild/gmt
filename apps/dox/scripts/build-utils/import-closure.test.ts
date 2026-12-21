import { describe, expect, it } from "vitest";
import { resolve } from "node:path";
import { referenceInputs } from "../build-reference";
import { importClosure } from "./import-closure";

const appRoot = resolve(import.meta.dirname, "..", "..");
const app = (path: string) => resolve(appRoot, path);

describe("importClosure", () => {
  const closure = importClosure(app("scripts/build-reference.ts"), appRoot);

  it("follows imports through every layer, aliases and data files included", () => {
    expect(closure).toEqual(
      expect.arrayContaining([
        app("scripts/build-reference.ts"),
        // imported by build-reference.ts itself
        app("scripts/build-utils/unique-descriptions.ts"),
        app("scripts/build-utils/generated-files.mjs"),
        app("src/lib/site.ts"),
        // two layers down: build-reference → index-pages → namespace-summary
        app("src/lib/namespace-summary.ts"),
        // imported data, read but not followed
        app("src/data/gmt-stats.json"),
        app("src/data/industries.json"),
      ]),
    );
  });

  it("skips packages and the import lines inside template strings it writes out", () => {
    expect(closure.every((path) => path.startsWith(appRoot))).toBe(true);
    expect(closure).not.toContain(app("scripts/gmt-corpus.json"));
    expect(closure.some((path) => path.includes("node_modules"))).toBe(false);
  });
});

describe("referenceInputs", () => {
  it("hashes the generator's whole import closure", () => {
    const inputs = referenceInputs();
    const closure = importClosure(app("scripts/build-reference.ts"), appRoot);
    const outputs = app("src/generated/reference");
    expect(inputs).toEqual(
      expect.arrayContaining(
        closure.filter((path) => !path.startsWith(outputs)),
      ),
    );
    // a file the generator writes is never one of its inputs
    expect(inputs.some((path) => path.startsWith(outputs))).toBe(false);
    expect(closure).toContain(
      app("src/generated/reference/live-playground-templates.ts"),
    );
    expect(inputs).toContain(
      resolve(appRoot, "..", "..", "packages", "gmt", "package.json"),
    );
  });
});
