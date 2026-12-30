/**
 * Whose calendar each page names, over the guides, the tool pages and the chat: a calendar is not
 * called a country's, Burmese is not called by the country's name, and Baháʼí is spelled with
 * U+02BC.
 */
import { evidenceEntries } from "~/lib/evidence-note";
import { readerFiles, readerText } from "~/test/reader-text";

const BANNED = [
  /\bIndia[’']s (lunar )?calendar\b/i,
  /\bGMT does not compute it\b/i,
  /\bMyanmar years?\b/i,
  /Bahá[’']í/,
  /Bahá.?u'll/,
];

const files = readerFiles(
  /^(content\/docs\/(guides|tools)\/|lib\/(chat-constants|dox-tool-schemas|calendar-introductions)\.)/,
);

describe("whose calendar the words name", () => {
  it("is read for the guide, the tools and the chat", () => {
    expect(files).toContain(
      "content/docs/guides/core-date-operations/calendar-systems.mdx",
    );
    expect(files).toContain("content/docs/tools/weton-wheel.mdx");
    expect(files).toContain("lib/chat-constants.ts");
  });

  it.each(files)("holds in %s", (file) => {
    // The span that keeps a renamed heading's old anchor is not read by anyone.
    const text = readerText(file).replace(/<span id="[^"]*"><\/span>/g, "");
    for (const banned of BANNED) expect(text).not.toMatch(banned);
  });
});

describe("the note under the Zoroastrian tools", () => {
  it("says who keeps which variant", () => {
    const [entry] = evidenceEntries(["zoroastrian"]);
    expect(entry.computed).toContain("Many Parsis keep Shahenshahi.");
    expect(entry.computed).toContain(
      "A family or community may differ, so ask.",
    );
  });
});
