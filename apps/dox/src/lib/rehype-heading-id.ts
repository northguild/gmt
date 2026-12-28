/**
 * Rehype plugin: sets a heading's id from an MDX comment that reads `heading-id: <id>`, on its own
 * line directly above the heading (blank lines allowed), and removes the comment. The id then
 * feeds the heading's anchor link and the page's contents list, so the address stays put while the
 * heading's words are free to say something else.
 *
 * `readHeadingIds` reads the same comments from a page's source, for readers that never build the
 * page (the chat's corpus).
 */

/** The text of the comment, without its `{` `}`. */
const COMMENT = String.raw`\/\*\s*heading-id:(.*?)\*\/`;
const NODE_VALUE = new RegExp(`^${COMMENT}$`);
const SOURCE_LINE = new RegExp(String.raw`^\{\s*${COMMENT}\s*\}$`);

const VALID_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HEADING_LINE = /^#{1,6}[ \t]+(.+)$/;
const FENCE = /^\s*(`{3,}|~{3,})/;

function checkedId(raw: string, file: string): string {
  const id = raw.trim();
  if (!VALID_ID.test(id))
    throw new Error(
      `${file}: heading-id "${id}" is not lower-case words joined by hyphens`,
    );
  return id;
}

const noHeading = (id: string, file: string): Error =>
  new Error(`${file}: heading-id "${id}" has no heading directly below it`);

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

const isBlank = (node: HastNode): boolean =>
  node.type === "text" && (node.value ?? "").trim() === "";

function setIds(node: HastNode, file: string): void {
  const children = node.children;
  if (children === undefined) return;
  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    const match =
      child.type === "mdxFlowExpression"
        ? NODE_VALUE.exec((child.value ?? "").trim())
        : null;
    if (match === null) {
      setIds(child, file);
      continue;
    }
    const id = checkedId(match[1], file);
    const next = children.slice(i + 1).find((other) => !isBlank(other));
    if (next?.type !== "element" || !/^h[1-6]$/.test(next.tagName ?? ""))
      throw noHeading(id, file);
    next.properties = { ...next.properties, id };
    children.splice(i, 1);
    i -= 1;
  }
}

export default function rehypeHeadingId() {
  return (tree: HastNode, file?: { path?: string }) => {
    setIds(tree, file?.path ?? "page");
  };
}

/**
 * Each heading's set id, by the heading's text. Fenced code is not read. A set id whose heading
 * text is used twice on the page throws, because the text would not say which heading it is for.
 */
export function readHeadingIds(
  rawBody: string,
  file = "page",
): Map<string, string> {
  const ids = new Map<string, string>();
  const seen = new Set<string>();
  const repeated = new Set<string>();
  let fence: string | undefined;
  let pending: string | undefined;
  for (const line of rawBody.split(/\r?\n/)) {
    const marker = FENCE.exec(line)?.[1];
    if (fence !== undefined) {
      if (marker?.startsWith(fence)) fence = undefined;
      continue;
    }
    if (line.trim() === "") continue;
    const comment = SOURCE_LINE.exec(line.trim());
    const heading = HEADING_LINE.exec(line);
    const text = heading?.[1].trim();
    if (text !== undefined) (seen.has(text) ? repeated : seen).add(text);
    if (pending !== undefined) {
      if (text === undefined) throw noHeading(pending, file);
      ids.set(text, pending);
      pending = undefined;
    }
    if (comment !== null) pending = checkedId(comment[1], file);
    fence = marker;
  }
  if (pending !== undefined) throw noHeading(pending, file);
  for (const [text, id] of ids)
    if (repeated.has(text))
      throw new Error(
        `${file}: heading-id "${id}" is on a heading whose text, "${text}", is used more than once`,
      );
  return ids;
}
