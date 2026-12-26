/**
 * Core's topics (`src/data/core-topics.ts`) against the pages that name them, and the two
 * generated views of them: the Tools menu and the tools index, which `pnpm generate` writes.
 */

import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { CORE_TOPICS } from "../src/data/core-topics";
import { toolsSidebar } from "../src/generated/tools-sidebar";
import {
  CORE_TOPIC_PAGE_IDS,
  TOPIC_ICON_PATHS,
  isCoreTopicPageId,
} from "../src/lib/core-topics";
import { INDUSTRY_ICON_PATHS } from "../src/lib/industry-tags";
import { TRANSPORT_ICON_PATHS } from "../src/lib/transport-icons";
import { readSectionPage } from "./build-utils/industry-sidebar";

const docs = path.resolve(import.meta.dirname, "..", "src", "content", "docs");

const read = (section: string) =>
  readdirSync(path.join(docs, section))
    .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
    .map((file) => ({
      section,
      ...readSectionPage(
        file.replace(/\.mdx$/, ""),
        readFileSync(path.join(docs, section, file), "utf8"),
      ),
    }));

const tools = read("tools");
const pages = [...tools, ...read("check")];

/** One heading as a view shows it: its label, its level and the pages right under it. */
interface Heading {
  label: string;
  level: number;
  pages: string[];
}

const menu = (): Heading[] => {
  const out: Heading[] = [];
  for (const entry of toolsSidebar as ReadonlyArray<{
    slug?: string;
    label?: string;
    attrs?: Record<string, string>;
  }>) {
    if (entry.attrs) {
      const level = entry.attrs["data-gmt-subheading"] ? 2 : 1;
      out.push({ label: entry.label!, level, pages: [] });
    } else if (entry.slug !== "tools") {
      out.at(-1)!.pages.push(entry.slug!);
    }
  }
  return out;
};

/** The index's headings, without the checkers the menu does not list. */
const index = (): Heading[] => {
  const out: Heading[] = [];
  const source = readFileSync(path.join(docs, "tools", "index.mdx"), "utf8");
  for (const line of source.split("\n")) {
    const heading = line.match(/^(##+) (.+)$/);
    if (heading) {
      out.push({
        label: heading[2]!,
        level: heading[1]!.length - 1,
        pages: [],
      });
    }
    const link = line.match(/^- \[.*?\]\(\/(tools\/[^/]+)\/\)/);
    if (link) out.at(-1)!.pages.push(link[1]!);
  }
  return out;
};

describe("Core's topics", () => {
  it("has a topic a page can name on every Core tool and checker, and none on an industry's", () => {
    for (const page of pages) {
      const id = `${page.section}/${page.slug}`;
      if (page.industries.includes("core")) {
        expect(isCoreTopicPageId(page.topic ?? ""), id).toBe(true);
      } else {
        expect(page.topic, id).toBeUndefined();
      }
    }
  });

  it("has a page under every heading a page can name", () => {
    expect(
      CORE_TOPIC_PAGE_IDS.filter((id) => !pages.some((p) => p.topic === id)),
    ).toEqual([]);
  });

  it("uses each id once, and gives each section a glyph of its own", () => {
    const ids = CORE_TOPICS.flatMap((t) => [t, ...(t.subtopics ?? [])]).map(
      (t) => t.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    const glyphs = CORE_TOPICS.map((t) => TOPIC_ICON_PATHS[t.icon]);
    expect(glyphs).not.toContain(undefined);
    const all = [
      ...glyphs,
      ...Object.values(INDUSTRY_ICON_PATHS),
      ...Object.values(TRANSPORT_ICON_PATHS),
    ];
    expect(new Set(all).size).toBe(all.length);
  });

  it("lists every tool in the menu once", () => {
    const listed = menu().flatMap((heading) => heading.pages);
    expect([...listed].sort()).toEqual(
      tools.map((page) => `tools/${page.slug}`).sort(),
    );
  });

  it("puts the six sections before the industries", () => {
    expect(
      menu()
        .filter((heading) => heading.level === 1)
        .slice(0, CORE_TOPICS.length)
        .map((heading) => heading.label),
    ).toEqual(CORE_TOPICS.map((topic) => topic.label));
  });

  it("gives the menu and the tools index the same headings, order and members", () => {
    expect(index()).toEqual(menu());
  });
});
