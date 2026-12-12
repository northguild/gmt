import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import GithubSlugger from "github-slugger";
import {
  proposalSources,
  SOURCE,
  TODAY_SOURCES,
  type SourceLink,
} from "./sunshine-protection-act-sources";

const entries = Object.entries(SOURCE) as [string, SourceLink][];
const RESEARCH = resolve(
  __dirname,
  "../../../../context/domination/research/us-permanent-daylight-time",
);

/** The GitHub slugs of a research file's headings. */
function slugsOf(file: string): Set<string> {
  const slugger = new GithubSlugger();
  const slugs = new Set<string>();
  for (const line of readFileSync(join(RESEARCH, file), "utf8").split("\n")) {
    const heading = /^#{1,6} (.+)/.exec(line);
    if (heading?.[1] !== undefined) slugs.add(slugger.slug(heading[1]));
  }
  return slugs;
}

/** The text of every source file of the page's data and kit, but this one and the tests. */
function readers(): string {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (
        /\.(ts|astro)$/.test(name) &&
        !name.endsWith(".test.ts") &&
        name !== "sunshine-protection-act-sources.ts"
      )
        out.push(readFileSync(path, "utf8"));
    }
  };
  walk(resolve(__dirname, ".."));
  return out.join("\n");
}

describe("SOURCE", () => {
  it("links only over https", () => {
    for (const [, source] of entries)
      expect(new URL(source.href).protocol).toBe("https:");
  });

  it("points every research link at a heading of its file", () => {
    const research = entries.filter(([, s]) => s.href.includes("/research/"));
    expect(research.length).toBeGreaterThan(0);
    for (const [id, source] of research) {
      const match = /\/([a-z-]+\.md)#(.+)$/.exec(source.href);
      expect(match, id).not.toBeNull();
      expect(slugsOf(match?.[1] ?? "has"), id).toContain(match?.[2]);
    }
  });

  it("gives one address to each link text", () => {
    const byText = new Map<string, string>();
    for (const [, { text, href }] of entries) {
      expect(byText.get(text) ?? href).toBe(href);
      byText.set(text, href);
    }
  });

  it("names its source in the link text, never a bare word", () => {
    for (const [, { text }] of entries)
      expect(text).not.toMatch(/^(sources?|link|here)$/i);
  });

  it("has a reader for every entry", () => {
    const code = readers();
    for (const [id] of entries)
      expect(code, id).toMatch(new RegExp(`["']${id}["']`));
  });
});

describe("the maps' sources", () => {
  it("links the tz database under Today", () => {
    expect(TODAY_SOURCES[0]).toMatchObject({ href: SOURCE.tzLink.href });
  });

  it("labels each Proposals link with its class's words, then the Navajo Nation", () => {
    const parts = proposalSources({
      "daylight-if-allowed": "A",
      "daylight-conditional": "B",
      "standard-proposed": "C",
      "standard-all-year": "D",
      "no-position": "E",
    });
    const links = parts.filter((part) => typeof part === "object");
    expect(links.map((part) => ("link" in part ? part.link : ""))).toEqual([
      "A",
      "B",
      "C",
      "D",
      "E",
      "Navajo Nation",
    ]);
  });
});
