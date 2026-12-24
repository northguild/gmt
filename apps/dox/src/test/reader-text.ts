/**
 * The source files of a tool as a reader meets them, for the tests that ban words from its pages.
 * The test names the files by pattern and states its own words.
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const SRC = path.resolve(import.meta.dirname, "..");

/** The source files under `src` whose path matches `tool`: no test, and nothing generated. */
export const readerFiles = (tool: RegExp): string[] =>
  readdirSync(SRC, { recursive: true, encoding: "utf8" })
    .filter(
      (file) =>
        tool.test(file) &&
        /\.(ts|astro|mdx)$/.test(file) &&
        !file.includes(".test.") &&
        !file.startsWith("content/docs/reference") &&
        !file.startsWith("generated"),
    )
    .sort();

/** A source file without its comments: what is left holds every string it puts on screen. */
export const readerText = (file: string): string =>
  readFileSync(path.join(SRC, file), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
