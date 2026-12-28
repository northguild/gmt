import { parse as parseYaml } from "yaml";
import { industryLabels } from "./industry-tags";
import { renderMdxComponents } from "./mdx-jsx";
import { pageHref, withBase } from "./site";

/**
 * Pure helpers for converting MDX/Markdown pages to clean Markdown output.
 *
 * Kept free of `import.meta.glob` / Astro globals so vitest can import them
 * directly.
 */

/**
 * The home page's heading in its Markdown twin and in `llms.txt`: the package name, so an agent
 * reading either knows what to install. The hero's own words are for people.
 */
export const HOME_HEADING = "@northguild/gmt";

// ---------------------------------------------------------------------------
// Frontmatter stripping
// ---------------------------------------------------------------------------

/**
 * Strip a leading `---`-delimited frontmatter block from raw page content.
 *
 * Returns the frontmatter's top-level fields as text and the body that follows the closing `---`.
 * The block is read as YAML, so a folded `>` or literal `|` value is one string, as Astro reads it.
 * A list is written `[a, b]`; a nested map is left out.
 */
export function stripFrontmatter(raw: string): {
  data: Record<string, string>;
  body: string;
} {
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m) return { data: {}, body: raw };

  const parsed: unknown = parseYaml(m[1]);
  const data: Record<string, string> = {};
  if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value === "string") data[key] = value.trim();
      else if (typeof value === "number" || typeof value === "boolean") {
        data[key] = String(value);
      } else if (Array.isArray(value)) {
        data[key] = `[${value.map(String).join(", ")}]`;
      }
    }
  }

  return { data, body: m[2] };
}

// ---------------------------------------------------------------------------
// MDX → Markdown stripping
// ---------------------------------------------------------------------------

/**
 * Apply `transform` to the parts of `body` that are not inside a fenced code block.
 *
 * Every other rule here works on MDX syntax, and a code sample is not MDX: a guide that shows
 * `import { addDate } from "@northguild/gmt";` means that line to be read, and the mistake and
 * scenario cards are made almost entirely of such samples. Running the import and component rules
 * over them silently deleted the sample's first line.
 */
function outsideFences(
  body: string,
  transform: (part: string) => string,
): string {
  return body
    .split(/(^[ \t]*```[\s\S]*?^[ \t]*```)/m)
    .map((part, i) => (i % 2 === 1 ? part : transform(part)))
    .join("");
}

/**
 * Drop `{ … .map( … ) … }` JSX blocks, brace by brace so a nested object literal or template
 * literal inside one does not end the block early.
 */
function dropMapBlocks(body: string): string {
  let out = "";
  let index = 0;

  while (index < body.length) {
    const open = body.indexOf("{", index);
    if (open === -1) break;

    let depth = 0;
    let cursor = open;
    let inBacktick = false;
    let quote = "";
    for (; cursor < body.length; cursor += 1) {
      const char = body[cursor];
      if (body[cursor - 1] === "\\") continue;
      if (quote) {
        if (char === quote) quote = "";
        continue;
      }
      if (inBacktick) {
        if (char === "`") inBacktick = false;
        continue;
      }
      if (char === "`") inBacktick = true;
      else if (char === '"' || char === "'") quote = char;
      else if (char === "{") depth += 1;
      else if (char === "}") {
        depth -= 1;
        if (depth === 0) break;
      }
    }

    const block = body.slice(open, cursor + 1);
    out += body.slice(index, open);
    if (!block.includes(".map(")) out += block;
    index = cursor + 1;
  }

  return out + body.slice(index);
}

/**
 * MDX → Markdown for the text surfaces (`.md`, `llms.txt`, `llms-full.txt`, retrieval chunks),
 * which are built from the raw `.mdx` and so see everything Astro would have evaluated.
 *
 * Drops:
 * - `import …` / `export …` statements, however many lines they span
 * - `{/* … *\/}` MDX comments
 * - JSX blocks that map over data (`{rows.map(…)}`) — the generated tables and charts, whose
 *   numbers the surrounding prose already states
 * - The `<div class="gmt-ref-table">` wrapper round a generated table (the table stays)
 * - The `<span class="gmt-nobreak">` round a quoted, hyphenated literal (the text stays)
 * - Starlight component tags (`<Card>`, `<HomeCard>`, `<CardGrid>`, `<Tabs>`, `<TabItem>`, `<Aside>`,
 *   `<Steps>`, `<Playground>`, `<Icon>`) — keeps inner text
 *
 * Renders the components that carry prose of their own (`<Mistake>`, `<Scenario>`) to Markdown,
 * and substitutes `{gmtVersion}` plus any `values` given, so a figure stated as an expression
 * reaches the text surfaces as the figure.
 */
export function stripMdx(
  body: string,
  vars: { gmtVersion?: string; values?: Record<string, string> },
): string {
  let md = renderMdxComponents(body);

  // Drop whole import statements, not just their first line. A multi-line
  // import (`import {\n  a,\n  b,\n} from "x";`) used to leave every
  // continuation line — including the closing `} from "...";` — behind as
  // literal text, because the old regex only matched a single line. Matching
  // non-greedily up to the first `;` after `import` consumes the whole
  // statement regardless of how many lines it spans; no import specifier in
  // this codebase embeds a `;` of its own.
  md = outsideFences(md, (part) =>
    part
      .replace(/^[ \t]*import\b[\s\S]*?;[ \t]*$/gm, "")
      // `export` statements span lines too (`export const x = {\n …\n};`), and a single-line
      // rule left every continuation behind as prose.
      .replace(/^[ \t]*export\b[\s\S]*?;[ \t]*$/gm, "")
      // The wrapper the generator puts round an Options or Members table (a styling hook); the
      // table inside stays.
      .replace(/<div class="gmt-ref-table"[^>]*>\s*([\s\S]*?)\s*<\/div>/g, "$1")
      // Any other `<div …>` or `</div>` alone on a line is a layout hook (the home page's grid,
      // a reveal group); the text between stays.
      .replace(/^[ \t]*<\/?div\b[^>]*>[ \t]*$/gm, "")
      // The span the generator puts round a quoted, hyphenated literal in prose (`"4-5-4"`) so
      // it never wraps after the hyphen; the text stays.
      .replace(/<span class="gmt-nobreak">([^<]*)<\/span>/g, "$1")
      // An old anchor kept for a renamed heading.
      .replace(/<span id="[^"]*"><\/span>\n\n/g, "")
      // Remove Starlight + playground component tags (keep inner text)
      .replace(
        /<\/?(Card|HomeCard|CardGrid|Tabs|TabItem|Aside|Steps|Playground|Icon)\b[^>]*>/g,
        "",
      ),
  );

  // MDX comments: `{/* … */}`, which are authoring notes, never page text.
  md = outsideFences(md, (part) =>
    part.replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, ""),
  );

  // Figures the pages state as expressions: `{gmtVersion}` and any `values` given. A backtick
  // span is skipped, because MDX prints its braces as written; resolving one here would hide
  // from the text surfaces a figure the page itself shows as `{name}`.
  const values = { ...vars.values };
  if (vars.gmtVersion != null) values.gmtVersion = vars.gmtVersion;
  md = outsideFences(md, (part) =>
    part
      .replace(
        /(`[^`\n]*`)|\{([^{}\n]+)\}/g,
        (
          whole,
          codeSpan: string | undefined,
          expression: string | undefined,
        ) => {
          if (codeSpan !== undefined || expression === undefined) return whole;
          return values[expression.trim()] ?? whole;
        },
      )
      // `{" "}` is JSX line-break padding.
      .replace(/\{"\s*"\}/g, " "),
  );

  // Prose that names a function from a figure writes it as `<code>{name}</code>`, because a
  // backtick span cannot hold an expression. Once the value is in, it is a code span again.
  md = outsideFences(md, (part) =>
    part.replace(/<code>([^<>\n]+)<\/code>/g, "`$1`"),
  );

  // A `.map(…)` block is a generated table or chart, whose figures the prose already states.
  md = outsideFences(md, dropMapBlocks);

  // Dropped tags and blocks leave runs of blank lines; one is enough. Lines holding only spaces
  // count as blank.
  md = outsideFences(md, (part) => part.replace(/\n(?:[ \t]*\n){2,}/g, "\n\n"));

  return prefixMarkdownLinks(md);
}

/** A link: prefixed, and given the trailing slash when it names a page. `//host` is left alone. */
const linkUrl = (url: string) => (url.startsWith("//") ? url : pageHref(url));

/** A `src`: prefixed only. `//host` is left alone. */
const srcUrl = (url: string) => (url.startsWith("//") ? url : withBase(url));

/** Prefix the links in one stretch of prose that holds no code span. */
function prefixProse(part: string): string {
  return (
    part
      // Inline links and images: `](/x "title")`, `](</x>)`. A title after the URL is left as
      // written. An image keeps its form: its last segment has a dot, so `pageHref` adds no slash.
      .replace(
        /\]\((<?)(\/[^)\s>]*)/g,
        (_m, open: string, url: string) => `](${open}${linkUrl(url)}`,
      )
      // Reference definitions at line start: `[id]: /x`, `[id]: </x>`.
      .replace(
        /^([ \t]{0,3}\[[^\]\n]+\]:[ \t]+<?)(\/[^\s>]*)/gm,
        (_m, head: string, url: string) => `${head}${linkUrl(url)}`,
      )
      // Raw HTML left in the text.
      .replace(
        /\b(href|src)=(["'])(\/[^"']*)\2/g,
        (_m, attr: string, quote: string, url: string) =>
          `${attr}=${quote}${attr === "href" ? linkUrl(url) : srcUrl(url)}${quote}`,
      )
  );
}

/**
 * Put the site base in front of every root-absolute link in Markdown text, so the `.md` twins and
 * `llms*.txt` link to `/gmt/…` like the rendered pages do (the rehype plugin does that for HTML;
 * both call `pageHref` for a link and `withBase` for a `src`). A link to a page also gets the
 * trailing slash the static host serves it at. Code in fences and inline code spans is never
 * rewritten; `//host`, `#…` and `https:` links are left alone.
 */
export function prefixMarkdownLinks(md: string): string {
  return outsideFences(md, (part) => {
    let out = "";
    let last = 0;
    for (const span of part.matchAll(/(`+)(?:(?!\1)[\s\S])+?\1(?!`)/g)) {
      out += prefixProse(part.slice(last, span.index)) + span[0];
      last = span.index + span[0].length;
    }
    return out + prefixProse(part.slice(last));
  });
}

// ---------------------------------------------------------------------------
// Page → Markdown wrapper
// ---------------------------------------------------------------------------

/**
 * Wrap a page's title and body into a single Markdown string with an H1
 * heading. `industries` is the page's raw frontmatter value: a page that has
 * one gets the line its tags under the title say on the site.
 */
export function pageToMarkdown({
  title,
  body,
  industries,
  guide,
}: {
  title: string;
  body: string;
  industries?: string;
  /** The guide link the page prints after its own text, on a calendar tool page. */
  guide?: string | null;
}): string {
  const labels = industryLabels(industries);
  const tags = labels.length > 0 ? `Industry: ${labels.join(", ")}\n\n` : "";
  const after = guide ? `\n\n[How these calendars work](${guide})` : "";
  return `# ${title}\n\n${tags}${body.trim()}${after}\n`;
}
