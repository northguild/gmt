import type { APIRoute, GetStaticPaths } from "astro";
import { gmtVersion } from "~/generated/versions";
import { calendarGuideHref } from "~/lib/core-topics";
import {
  HOME_HEADING,
  pageToMarkdown,
  stripFrontmatter,
  stripMdx,
} from "~/lib/page-markdown";
import { docsRelPath, markdownTwinSlug } from "~/lib/md-twin";
import { industriesByPath } from "~/lib/page-industries";
import { pageExpressionValues } from "~/lib/page-expression-values";

/** The splash pages' figures, evaluated once per build. */
const values = pageExpressionValues();

const RAW = import.meta.glob("../content/docs/**/*.{md,mdx}", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** The tags each page shows, resolved once so a directory index's twin matches its page. */
const tags = industriesByPath(RAW);

const pages = Object.entries(RAW).flatMap(([path, raw]) => {
  const rel = docsRelPath(path);
  const { data, body } = stripFrontmatter(raw);
  // A page with a `slug:` (the generated reference) is served at it; the home page at `index.md`.
  const slug = markdownTwinSlug(path, data.slug);
  const md = stripMdx(body, { gmtVersion, values });
  return [
    {
      slug,
      markdown: pageToMarkdown({
        // The home page's `title` is the page's `<title>`; its heading is the package name.
        title: rel === "index" ? HOME_HEADING : (data.title ?? slug),
        body: md,
        industries: tags.get(rel),
        guide: calendarGuideHref(data.topic),
      }),
    },
  ];
});

export const getStaticPaths: GetStaticPaths = () =>
  pages.map((p) => ({
    params: { slug: p.slug },
    props: { markdown: p.markdown },
  }));

export const GET: APIRoute = ({ props }) =>
  new Response(props.markdown as string, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
