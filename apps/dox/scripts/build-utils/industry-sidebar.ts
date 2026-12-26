/**
 * A sidebar section grouped by industry: Tools, Scenarios, Mistakes and the industry Guides.
 *
 * The section's index page comes first. Then each industry with at least one page gets a
 * divider and its pages, in the tag order (`INDUSTRY_TAG_IDS`: core, then the industries in
 * declared order) and, inside an industry, by title. A caller that passes Core's topics
 * (`data/core-topics.ts`) gets those sections, in their order, in place of the one Core
 * heading, a section with subheadings holding its pages under them. The tools index groups
 * through the same `pageSections`, so the menu and the index never disagree.
 *
 * A divider is a link entry marked `data-gmt-divider`, the API Reference's "By industry"
 * mechanism: `SidebarSublist.astro` draws it as a label, not a link, and `Sidebar.astro`
 * keeps it out of the previous and next links. An industry's divider also carries
 * `data-gmt-industry` and a topic section's `data-gmt-topic`, so the label shows its icon; a
 * subheading's carries `data-gmt-subheading`, the second level. Its link, `#<section>-<id>`,
 * is never followed; it only gives the label a page-unique id.
 */

import type { CoreSubtopic, CoreTopic } from "../../src/data/core-topics";
import {
  CORE_INDUSTRY,
  INDUSTRY_TAG_IDS,
  industryTag,
} from "../../src/lib/industry-tags";

/** A page in a section, as its frontmatter states it. */
export interface SectionPage {
  /** The file name without `.mdx`. */
  slug: string;
  /** The `sidebar.label` when the page states one, else its `title`. */
  title: string;
  /** The frontmatter's `title`, only when a `sidebar.label` replaces it above. */
  pageTitle?: string;
  /** The frontmatter's `description`; empty when the page states none. The hubs list it. */
  description: string;
  industries: readonly string[];
  /** The Core heading the page names. */
  topic?: string;
}

/** One heading and what it holds: pages of its own, or subheadings. */
export interface PageSection<Page extends SectionPage> {
  kind: "industry" | "topic" | "subheading";
  id: string;
  label: string;
  /** The industry's or the topic's one line; a subheading has none. */
  definition?: string;
  guide?: string;
  pages: Page[];
  subsections: PageSection<Page>[];
}

/** The sections Core's pages make, or an error naming the first page with no usable topic. */
function topicSections<Page extends SectionPage>(
  pages: readonly Page[],
  topics: readonly CoreTopic[],
): PageSection<Page>[] {
  const headings = topics.flatMap(
    (topic): readonly CoreSubtopic[] => topic.subtopics ?? [topic],
  );
  for (const page of pages) {
    if (!headings.some(({ id }) => id === page.topic)) {
      throw new Error(
        `[sidebar] ${page.slug}.mdx is a Core page: its \`topic\` must be one of ${headings.map(({ id }) => id).join(", ")}`,
      );
    }
  }
  const under = (id: string) => pages.filter((page) => page.topic === id);
  return topics.flatMap((topic): PageSection<Page>[] => {
    const subsections = (topic.subtopics ?? []).flatMap(
      ({ id, label }): PageSection<Page>[] => {
        const members = under(id);
        if (members.length === 0) return [];
        return [
          {
            kind: "subheading",
            id,
            label,
            pages: members,
            subsections: [],
          },
        ];
      },
    );
    const members = topic.subtopics ? [] : under(topic.id);
    if (members.length === 0 && subsections.length === 0) return [];
    const { id, label, definition } = topic;
    return [
      { kind: "topic", id, label, definition, pages: members, subsections },
    ];
  });
}

/** The headings of a section of the site, in display order, each with its pages by title. */
export function pageSections<Page extends SectionPage>(
  pages: readonly Page[],
  topics?: readonly CoreTopic[],
): PageSection<Page>[] {
  const byTitle = [...pages].sort((a, b) =>
    a.title.localeCompare(b.title, "en"),
  );
  return INDUSTRY_TAG_IDS.flatMap((id): PageSection<Page>[] => {
    const tag = industryTag(id);
    const members = byTitle.filter((page) => page.industries.includes(id));
    if (!tag || members.length === 0) return [];
    if (topics && id === CORE_INDUSTRY) return topicSections(members, topics);
    const { label, definition, guide } = tag;
    return [
      {
        kind: "industry",
        id,
        label,
        definition,
        guide,
        pages: members,
        subsections: [],
      },
    ];
  });
}

/** One sidebar entry, in Starlight's user config shape. */
export type IndustrySidebarEntry =
  | { slug: string }
  | {
      label: string;
      link: string;
      attrs: { "data-gmt-divider": "true" } & Partial<
        Record<
          "data-gmt-industry" | "data-gmt-topic" | "data-gmt-subheading",
          string
        >
      >;
    };

/** The attribute each kind of divider adds to `data-gmt-divider`. */
const DIVIDER_KIND = {
  industry: (id: string) => ({ "data-gmt-industry": id }),
  topic: (id: string) => ({ "data-gmt-topic": id }),
  subheading: () => ({ "data-gmt-subheading": "true" }),
};

/**
 * The entries for `section` (a docs directory such as `tools`, or `guides/industries`), in
 * display order.
 */
export function industrySidebarEntries(
  section: string,
  pages: readonly SectionPage[],
  topics?: readonly CoreTopic[],
): IndustrySidebarEntry[] {
  const entries = (
    heading: PageSection<SectionPage>,
  ): IndustrySidebarEntry[] => [
    {
      label: heading.label,
      link: `#${section.replace(/\//g, "-")}-${heading.id}`,
      attrs: {
        "data-gmt-divider": "true",
        ...DIVIDER_KIND[heading.kind](heading.id),
      },
    },
    ...heading.pages.map((page) => ({ slug: `${section}/${page.slug}` })),
    ...heading.subsections.flatMap(entries),
  ];
  return [{ slug: section }, ...pageSections(pages, topics).flatMap(entries)];
}

/** The generated module `astro.config.mjs` imports for `section`, exporting `name`. */
export function industrySidebarSource(
  name: string,
  section: string,
  pages: readonly SectionPage[],
  topics?: readonly CoreTopic[],
): string {
  const lines = industrySidebarEntries(section, pages, topics).map(
    (entry) => `  ${JSON.stringify(entry)},`,
  );
  return [
    "// GENERATED FILE — do not edit by hand.",
    "// Produced by apps/dox/scripts/build-industry-sidebars.ts.",
    'import type { StarlightUserConfig } from "@astrojs/starlight/types";',
    "",
    'type SidebarItem = NonNullable<StarlightUserConfig["sidebar"]>[number];',
    "",
    `export const ${name}: SidebarItem[] = [`,
    ...lines,
    "];",
    "",
  ].join("\n");
}

/**
 * A page's title, description, industries and topic from its raw frontmatter, or an error naming
 * the file when it states no industry. Quoted values lose their quotes.
 */
export function readSectionPage(slug: string, source: string): SectionPage {
  const frontmatter = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const field = (name: string): string =>
    frontmatter.match(new RegExp(`^${name}:\\s*(.*)$`, "m"))?.[1]?.trim() ?? "";
  const unquote = (value: string): string =>
    /^(["']).*\1$/.test(value) ? value.slice(1, -1) : value;
  // `description: >` folds the indented lines after it into one.
  const description = (): string => {
    const value = field("description");
    if (!/^[>|][+-]?$/.test(value)) return unquote(value);
    const lines = frontmatter.split("\n");
    const start = lines.findIndex((line) => line.startsWith("description:"));
    const folded: string[] = [];
    for (const line of lines.slice(start + 1)) {
      if (!/^\s+\S/.test(line)) break;
      folded.push(line.trim());
    }
    return folded.join(" ");
  };
  // `sidebar: { label }` in the block form names the page in the sidebar when its title is longer.
  const sidebarLabel = (): string => {
    const lines = frontmatter.split("\n");
    const start = lines.findIndex((line) => line.startsWith("sidebar:"));
    if (start === -1) return "";
    for (const line of lines.slice(start + 1)) {
      if (!/^\s+\S/.test(line)) break;
      const found = line.match(/^\s+label:\s*(.*)$/)?.[1]?.trim();
      if (found) return unquote(found);
    }
    return "";
  };
  const industries = field("industries")
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
  if (industries.length === 0) {
    throw new Error(
      `[sidebar] ${slug}.mdx has no \`industries\` in its frontmatter`,
    );
  }
  const pageTitle = unquote(field("title")) || slug;
  const title = sidebarLabel() || pageTitle;
  const topic = unquote(field("topic"));
  return {
    slug,
    title,
    ...(title !== pageTitle && { pageTitle }),
    description: description(),
    industries,
    ...(topic && { topic }),
  };
}
