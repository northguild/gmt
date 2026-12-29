import type { APIRoute } from "astro";
import { SITE_URL } from "~/lib/site";
import { corpus } from "~/generated/reference/corpus";
import {
  namespaceEntries,
  namespaceIndexLinks,
  renderLlmsTxt,
  type LlmsSection,
} from "~/lib/llms";
import {
  industryPages,
  migratePages,
  docsRelativePath,
  topLevelPages,
} from "~/lib/top-level-pages";
import { namespaceSummary } from "~/lib/namespace-summary";
import { RAW, directoryLinks, linkTo } from "~/lib/llms-pages";
import { ABOUT } from "~/lib/section-order";

/** What the first line under the title says the package is. */
const SUMMARY =
  'GMT (`@northguild/gmt`) is a date and time library for JavaScript and TypeScript built on TC39 Temporal. Functions take ISO 8601 strings and return ISO 8601 strings or plain values; invalid input returns a typed fallback (`""`, `null`, `false` or `[]`) instead of throwing.';

export const GET: APIRoute = () => {
  const base = SITE_URL;

  // Top-level pages in sidebar order, all under "Start here"; Install is first among them.
  const top = topLevelPages(RAW).map(({ slug, source }) => ({
    slug,
    link: linkTo(base, slug, source),
  }));
  const startHere = [
    ...top.filter(({ slug }) => slug === "install"),
    ...top.filter(({ slug }) => slug !== "install"),
  ];

  const migrateLinks = migratePages(RAW).map(({ slug, source }) =>
    linkTo(base, slug, source),
  );

  const industryLinks = industryPages(RAW).map(({ slug, source }) =>
    linkTo(base, slug, source),
  );

  const about = Object.entries(RAW)
    .filter(([key]) => docsRelativePath(key) === ABOUT)
    .map(([, source]) => linkTo(base, ABOUT, source));

  const sections: LlmsSection[] = [
    { heading: "Start here", links: startHere.map(({ link }) => link) },
    // The guides index is a list of the guides below it.
    {
      heading: "Guides",
      links: directoryLinks(base, "guides", { indexFirst: false }),
    },
    // One file per namespace, so an agent reads only the namespace it needs.
    {
      heading: "Reference",
      links: namespaceIndexLinks(
        namespaceEntries(corpus),
        base,
        namespaceSummary,
      ),
    },
    { heading: "Industries", links: industryLinks },
    // One subpath file lists every tool, so the root file stays inside its 64 KiB budget as tools are added.
    {
      heading: "Tools",
      links: [
        ...directoryLinks(base, "tools", { indexFirst: true }).slice(0, 1),
        {
          title: "Every tool",
          url: `${base}/tools/llms.txt`,
          description:
            "One line per interactive tool on the site: what it shows and which GMT functions it calls.",
        },
      ],
    },
    {
      heading: "Scenarios",
      links: directoryLinks(base, "scenarios", { indexFirst: false }),
    },
    {
      heading: "Mistakes",
      links: directoryLinks(base, "mistakes", { indexFirst: false }),
    },
    { heading: "Migrate", links: migrateLinks },
    {
      heading: "Checks",
      links: directoryLinks(base, "check", { indexFirst: true }),
    },
    // The release record, last as in the sidebar: linked here so an agent can fetch it, left out of llms-full.txt.
    // `Optional` is the llmstxt.org name for links a reader may skip when context is short.
    {
      heading: "Optional",
      links: [
        ...directoryLinks(base, "changelog", {
          indexFirst: true,
          indexPagesOnly: true,
        }),
        // Who builds GMT and how to support the work: no help with writing code, so last.
        ...about,
      ],
    },
  ];

  return new Response(
    renderLlmsTxt({
      title: "@northguild/gmt",
      summary: SUMMARY,
      sections: sections.filter((section) => section.links.length > 0),
    }),
    { headers: { "content-type": "text/plain; charset=utf-8" } },
  );
};
