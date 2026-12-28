import rehypeHeadingId, { readHeadingIds } from "./rehype-heading-id";

const comment = (text: string) => ({
  type: "mdxFlowExpression",
  value: `/* ${text} */`,
});
const newline = { type: "text", value: "\n" };
const heading = (tagName = "h2") => ({
  type: "element",
  tagName,
  properties: {} as Record<string, unknown>,
  children: [],
});

const run = (children: object[]) => {
  const tree = { type: "root", children: [...children] };
  rehypeHeadingId()(tree as never, { path: "page.mdx" });
  return tree.children;
};

describe("rehypeHeadingId", () => {
  it("sets the heading's id and removes the comment, across blank lines", () => {
    const second = heading("h3");
    const out = run([comment("heading-id: support-us"), newline, second]);
    expect(second.properties.id).toBe("support-us");
    expect(out).toEqual([newline, second]);
  });

  it("leaves a heading with no comment alone", () => {
    const plain = heading();
    expect(run([comment("a note"), plain])).toHaveLength(2);
    expect(plain.properties).toEqual({});
  });

  it.each`
    name                         | children                                                         | message
    ${"an id that is not slugs"} | ${[comment("heading-id: Support Us"), heading()]}                | ${'page.mdx: heading-id "Support Us" is not lower-case words joined by hyphens'}
    ${"no heading below"}        | ${[comment("heading-id: a"), { type: "element", tagName: "p" }]} | ${'page.mdx: heading-id "a" has no heading directly below it'}
  `("refuses $name", ({ children, message }) => {
    expect(() => run(children)).toThrow(message);
  });
});

describe("readHeadingIds", () => {
  it("reads each set id by its heading's text, and no fenced code", () => {
    const body = [
      "{/* heading-id: support-us */}",
      "",
      "## Sponsor us",
      "",
      "```mdx",
      "{/* heading-id: in-code */}",
      "## Not a heading",
      "```",
      "",
      "## Plain",
    ].join("\n");
    expect([...readHeadingIds(body)]).toEqual([["Sponsor us", "support-us"]]);
  });

  it.each`
    body                                    | message
    ${"{/* heading-id: A B */}\n## x"}      | ${"is not lower-case words"}
    ${"{/* heading-id: a */}\ntext\n## x"}  | ${"has no heading directly below it"}
    ${"{/* heading-id: a */}\n"}            | ${"has no heading directly below it"}
    ${"## x\n{/* heading-id: a */}\n## x"}  | ${'heading-id "a" is on a heading whose text, "x", is used more than once'}
    ${"{/* heading-id: a */}\n### x\n## x"} | ${"is used more than once"}
  `("refuses $body", ({ body, message }) => {
    expect(() => readHeadingIds(body, "page.mdx")).toThrow(message);
  });
});
