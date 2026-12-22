import { HOME_HEADING, stripFrontmatter, stripMdx } from "~/lib/page-markdown";
import { docsRelativePath } from "~/lib/top-level-pages";
import { pageExpressionValues } from "~/lib/page-expression-values";
import type { LlmsLink } from "~/lib/llms";

/**
 * The docs pages the root `llms.txt` and its subpath files list, and how each becomes one line.
 * One home for both, so `tools/llms.txt` lists the tools exactly that the root file links to.
 */

/** The splash pages' figures, evaluated once per build. */
const values = pageExpressionValues();

export const RAW = import.meta.glob("../content/docs/**/*.{md,mdx}", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** One list entry for a page: its title, its `.md` twin and its description on one line. */
export function linkTo(base: string, slug: string, source: string): LlmsLink {
  const { data, body } = stripFrontmatter(source);
  const md = stripMdx(body, { gmtVersion: "", values });
  const description = data.description ?? md.split("\n")[0] ?? "";
  return {
    title: slug === "index" ? HOME_HEADING : (data.title ?? slug),
    url: `${base}/${slug}.md`,
    description: String(description).replace(/\s+/g, " ").trim(),
  };
}

/**
 * The pages of one directory of `content/docs/`, index page first, the rest by title.
 * `indexPagesOnly` keeps only the pages named `index` at any depth: the changelog has a page per
 * release line next to each package's index, and that index lists them.
 */
export function directoryLinks(
  base: string,
  directory: string,
  {
    indexFirst,
    indexPagesOnly = false,
  }: { indexFirst: boolean; indexPagesOnly?: boolean },
): LlmsLink[] {
  const pages = Object.entries(RAW)
    .map(([path, source]) => ({ slug: docsRelativePath(path), source }))
    .filter(({ slug }) => slug.startsWith(`${directory}/`))
    .filter(({ slug }) => !indexPagesOnly || slug.endsWith("/index"));
  const index = pages.filter(({ slug }) => slug === `${directory}/index`);
  const rest = pages
    .filter(({ slug }) => slug !== `${directory}/index`)
    .map(({ slug, source }) => linkTo(base, slug, source))
    .sort((a, b) => a.title.localeCompare(b.title));
  return [
    ...(indexFirst
      ? index.map(({ slug, source }) => linkTo(base, slug, source))
      : []),
    ...rest,
  ];
}
