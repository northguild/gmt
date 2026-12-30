/**
 * Free text for one cell of a Markdown pipe table, so it reads the way the HTML page shows it.
 *
 * A backslash goes before each character Markdown would act on inside a cell: `\`, `` ` ``, `*`,
 * `_`, `~`, `[`, `]`, `<`, `&` and the `|` that ends a cell. Without it a reason such as
 * `a_b_c` or `[x](y)` becomes emphasis or a link in the `.md`, `llms.txt` and retrieval-chunk
 * output while the page prints the same words literally. Plain prose, digits, parentheses, `.`
 * and `#` pass through unchanged.
 */
export const escapeMarkdownInline = (text: string): string =>
  text.replace(/[\\`*_~[\]<&|]/g, "\\$&");
