/**
 * The home page's frontmatter as the docs collection reads it, for code that runs outside Astro:
 * the share-image script and the tests. The hero's tagline is typed there and nowhere else.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

const HOME = resolve(
  fileURLToPath(import.meta.url),
  "../../src/content/docs/index.mdx",
);

export function homeEntry() {
  const front = /^---\n([\s\S]*?)\n---/.exec(readFileSync(HOME, "utf8"))?.[1];
  if (!front) throw new Error(`${HOME} has no frontmatter`);
  const data = parse(front) as {
    title: string;
    description: string;
    hero: { tagline: string };
  };
  return { id: "index", data };
}
